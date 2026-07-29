import { describe, expect, test } from "vitest";
import { buildSelfInvocation, runQmdCli } from "../src/mcp/cli-runner.js";

describe("MCP CLI runner", () => {
  test("uses the current runtime and a tsx loader for TypeScript under Node", () => {
    const invocation = buildSelfInvocation({
      execPath: "C:\\Program Files\\nodejs\\node.exe",
      cliEntryPath: "D:\\qmd\\src\\cli\\qmd.ts",
      isBun: false,
    });

    expect(invocation.command).toBe("C:\\Program Files\\nodejs\\node.exe");
    expect(invocation.argsPrefix).toEqual([
      "--import",
      "file:///D:/qmd/node_modules/tsx/dist/esm/index.mjs",
      "D:\\qmd\\src\\cli\\qmd.ts",
    ]);
  });

  test("uses the current runtime directly for built JavaScript", () => {
    const invocation = buildSelfInvocation({
      execPath: "/usr/bin/node",
      cliEntryPath: "/opt/qmd/dist/cli/qmd.js",
      isBun: false,
    });

    expect(invocation).toEqual({
      command: "/usr/bin/node",
      argsPrefix: ["/opt/qmd/dist/cli/qmd.js"],
    });
  });

  test("captures output from the existing CLI", async () => {
    const result = await runQmdCli(["--version"]);

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toMatch(/^qmd \d+\.\d+\.\d+/m);
    expect(result.stderr).toBe("");
  });

  test("returns non-zero CLI failures without throwing", async () => {
    const result = await runQmdCli(["collection", "remove"]);

    expect(result.success).toBe(false);
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toContain("Usage: qmd collection remove <name>");
  });
});
