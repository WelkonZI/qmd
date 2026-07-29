import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export type QmdCliResult = {
  success: boolean;
  exitCode: number;
  stdout: string;
  stderr: string;
};

export type SelfInvocationOptions = {
  execPath: string;
  cliEntryPath: string;
  isBun: boolean;
};

export function buildSelfInvocation(
  options: SelfInvocationOptions = {
    execPath: process.execPath,
    cliEntryPath: fileURLToPath(new URL(
      fileURLToPath(import.meta.url).endsWith(".ts") ? "../cli/qmd.ts" : "../cli/qmd.js",
      import.meta.url,
    )),
    isBun: Boolean((process.versions as Record<string, string | undefined>).bun),
  },
): { command: string; argsPrefix: string[] } {
  if (options.cliEntryPath.endsWith(".ts") && !options.isBun) {
    const tsxLoader = join(
      dirname(options.cliEntryPath),
      "..",
      "..",
      "node_modules",
      "tsx",
      "dist",
      "esm",
      "index.mjs",
    );
    return {
      command: options.execPath,
      argsPrefix: ["--import", pathToFileURL(tsxLoader).href, options.cliEntryPath],
    };
  }

  return {
    command: options.execPath,
    argsPrefix: [options.cliEntryPath],
  };
}

let commandQueue: Promise<void> = Promise.resolve();

function executeQmdCli(args: string[], env?: NodeJS.ProcessEnv): Promise<QmdCliResult> {
  const invocation = buildSelfInvocation();

  return new Promise((resolve) => {
    const child = spawn(invocation.command, [...invocation.argsPrefix, ...args], {
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      env: env ? { ...process.env, ...env } : process.env,
    });
    let stdout = "";
    let stderr = "";
    let settled = false;

    child.stdout.on("data", chunk => { stdout += chunk.toString(); });
    child.stderr.on("data", chunk => { stderr += chunk.toString(); });

    child.on("error", error => {
      if (settled) return;
      settled = true;
      resolve({
        success: false,
        exitCode: -1,
        stdout,
        stderr: stderr || error.message,
      });
    });

    child.on("close", code => {
      if (settled) return;
      settled = true;
      const exitCode = code ?? 1;
      resolve({
        success: exitCode === 0,
        exitCode,
        stdout,
        stderr,
      });
    });
  });
}

export function runQmdCli(args: string[], env?: NodeJS.ProcessEnv): Promise<QmdCliResult> {
  const result = commandQueue.then(
    () => executeQmdCli(args, env),
    () => executeQmdCli(args, env),
  );
  commandQueue = result.then(() => undefined, () => undefined);
  return result;
}
