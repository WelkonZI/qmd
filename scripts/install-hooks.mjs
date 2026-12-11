#!/usr/bin/env node
// Self-installing git hooks for qmd
// Called from the package.json "prepare" script after install
import { chmodSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("..", import.meta.url)));
const hooksDir = join(root, ".git", "hooks");

if (!existsSync(hooksDir)) {
  console.log("Not a git repository, skipping hook install");
  process.exit(0);
}

const destination = join(hooksDir, "pre-push");
copyFileSync(join(root, "scripts", "pre-push"), destination);
try {
  chmodSync(destination, 0o755);
} catch {
  // Windows may not support POSIX executable bits; copying the hook is enough.
}
console.log("Installed git hooks: pre-push");
