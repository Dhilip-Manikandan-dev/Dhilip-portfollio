import { execFileSync } from "node:child_process";

const CODE_EXTENSIONS = /\.(js|jsx|ts|tsx|mjs|cjs|mts|cts)$/i;
const ALLOWED_ENV_FILES = /^\.env(\.[^.]+)?\.(example|template)$/i;
const FORBIDDEN_SECRET_FILES =
  /(^|\/)(\.env(\..+)?|.*\.(pem|key|p12|pfx))$/i;

const CONFLICT_MARKER_REGEX = /^(<{7}|={7}|>{7})(\s|$)/m;
const PRIVATE_KEY_REGEX = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/;
const DEBUGGER_REGEX = /^\s*debugger\s*;?\s*$/m;
const CONSOLE_DEBUG_REGEX = /\bconsole\.(log|debug)\s*\(/;

function getStagedFiles() {
  const raw = execFileSync(
    "git",
    ["diff", "--cached", "--name-only", "--diff-filter=ACM", "-z"],
    { encoding: "utf8" }
  );
  return raw.split("\0").filter(Boolean);
}

function getStagedContent(filePath) {
  return execFileSync("git", ["show", `:${filePath}`], {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
}

function isBinaryBuffer(content) {
  return content.includes("\0");
}

function main() {
  const stagedFiles = getStagedFiles();
  if (stagedFiles.length === 0) {
    return;
  }

  const violations = [];

  for (const filePath of stagedFiles) {
    const normalizedPath = filePath.replace(/\\/g, "/");
    const baseName = normalizedPath.split("/").pop() ?? "";

    if (
      FORBIDDEN_SECRET_FILES.test(normalizedPath) &&
      !ALLOWED_ENV_FILES.test(baseName)
    ) {
      violations.push(
        `[secret-file] Do not commit sensitive file: ${normalizedPath}`
      );
      continue;
    }

    let content;
    try {
      content = getStagedContent(filePath);
    } catch {
      continue;
    }

    if (isBinaryBuffer(content)) {
      continue;
    }

    if (CONFLICT_MARKER_REGEX.test(content)) {
      violations.push(
        `[conflict-marker] Unresolved merge conflict marker in: ${normalizedPath}`
      );
    }

    if (PRIVATE_KEY_REGEX.test(content)) {
      violations.push(
        `[private-key] Potential private key detected in: ${normalizedPath}`
      );
    }

    if (
      CODE_EXTENSIONS.test(normalizedPath) &&
      normalizedPath !== "scripts/pre-commit-check.mjs"
    ) {
      if (DEBUGGER_REGEX.test(content)) {
        violations.push(
          `[debugger] Remove debugger statement in: ${normalizedPath}`
        );
      }

      if (
        normalizedPath.startsWith("src/") &&
        CONSOLE_DEBUG_REGEX.test(content)
      ) {
        violations.push(
          `[console] Remove console.log/console.debug in: ${normalizedPath}`
        );
      }
    }
  }

  if (violations.length > 0) {
    console.error("\nPre-commit validation failed:\n");
    for (const issue of violations) {
      console.error(`  - ${issue}`);
    }
    console.error("\nFix the issues above before committing.\n");
    process.exit(1);
  }
}

main();
