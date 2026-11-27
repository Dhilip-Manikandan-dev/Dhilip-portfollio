import { execFileSync, spawnSync } from "node:child_process";

const CODE_EXTENSIONS = /\.(js|jsx|ts|tsx|mjs|cjs|mts|cts)$/i;
const ALLOWED_ENV_FILES = /^\.env(\.[^.]+)?\.(example|template)$/i;
const FORBIDDEN_SECRET_FILES =
  /(^|\/)(\.env(\..+)?|.*\.(pem|key|p12|pfx))$/i;

const CONFLICT_MARKER_REGEX = /^(<{7}|={7}|>{7})(\s|$)/m;
const PRIVATE_KEY_REGEX = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/;
const DEBUGGER_REGEX = /^\s*debugger\s*;?\s*$/m;
const CONSOLE_DEBUG_REGEX = /\bconsole\.(log|debug)\s*\(/;
const ANSI_REGEX = /\u001b\[[0-9;]*m/g;

function stripAnsi(text) {
  return text.replace(ANSI_REGEX, "");
}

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

function failHook(type, details, fixHint) {
  const lines = [
    "",
    `[pre-commit] Blocked (${type})`,
    "",
    details.trim(),
    "",
    `Fix: ${fixHint}`,
    "",
  ];
  console.error(lines.join("\n"));
  process.exit(1);
}

function checkStagedFiles() {
  const stagedFiles = getStagedFiles();
  if (stagedFiles.length === 0) {
    return;
  }

  const violations = [];
  const selfFiles = new Set([
    "scripts/pre-commit-check.mjs",
    "scripts/commit-msg-check.mjs",
  ]);

  for (const filePath of stagedFiles) {
    const normalizedPath = filePath.replace(/\\/g, "/");
    const baseName = normalizedPath.split("/").pop() ?? "";

    if (
      FORBIDDEN_SECRET_FILES.test(normalizedPath) &&
      !ALLOWED_ENV_FILES.test(baseName)
    ) {
      violations.push(
        `- [secret-file] Do not commit sensitive file: ${normalizedPath}`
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
        `- [conflict-marker] Unresolved merge conflict marker in: ${normalizedPath}`
      );
    }

    if (PRIVATE_KEY_REGEX.test(content)) {
      violations.push(
        `- [private-key] Potential private key detected in: ${normalizedPath}`
      );
    }

    if (CODE_EXTENSIONS.test(normalizedPath) && !selfFiles.has(normalizedPath)) {
      if (DEBUGGER_REGEX.test(content)) {
        violations.push(
          `- [debugger] Remove debugger statement in: ${normalizedPath}`
        );
      }

      if (
        normalizedPath.startsWith("src/") &&
        CONSOLE_DEBUG_REGEX.test(content)
      ) {
        violations.push(
          `- [console] Remove console.log/console.debug in: ${normalizedPath}`
        );
      }
    }
  }

  if (violations.length > 0) {
    failHook(
      "STAGED_FILES",
      violations.join("\n"),
      'clean the staged files above and run "git add" again.'
    );
  }
}

function runCheck(type, args, fixHint) {
  const result = spawnSync(process.execPath, args, {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
    env: {
      ...process.env,
      NO_COLOR: "1",
      FORCE_COLOR: "0",
      VITE_CONFIG_NATIVE_IGNORE_WARNING: "true",
    },
  });

  if (result.status !== 0) {
    const rawOutput = stripAnsi(
      [result.stdout, result.stderr].filter(Boolean).join("\n")
    ).trim();

    const cwd = process.cwd().replace(/\\/g, "/");
    const cleanOutput = rawOutput
      .replace(/\\/g, "/")
      .replaceAll(`${cwd}/`, "");

    const lines = cleanOutput.split(/\r?\n/).filter((line) => line.trim() !== "");
    const maxLines = 25;
    const summary =
      lines.length > maxLines
        ? [...lines.slice(0, maxLines), `... (${lines.length - maxLines} more lines)`].join("\n")
        : lines.join("\n");

    failHook(type, summary || "Command exited with non-zero status.", fixHint);
  }
}

function runLintCheck() {
  const result = spawnSync(
    process.execPath,
    ["./node_modules/eslint/bin/eslint.js", "--max-warnings=0", "--no-color", "--format", "json", "."],
    {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
      env: {
        ...process.env,
        NO_COLOR: "1",
        FORCE_COLOR: "0",
      },
    }
  );

  if (result.status === 0) {
    return;
  }

  const cwd = process.cwd().replace(/\\/g, "/");
  let formatted = [];

  try {
    const report = JSON.parse(result.stdout || "[]");
    for (const file of report) {
      const relPath = (file.filePath || "").replace(/\\/g, "/").replace(`${cwd}/`, "");
      for (const msg of file.messages || []) {
        const level = msg.severity === 2 ? "error" : "warn";
        const rule = msg.ruleId ? ` (${msg.ruleId})` : "";
        formatted.push(`- ${relPath}:${msg.line}:${msg.column} [${level}] ${msg.message}${rule}`);
      }
    }
  } catch {
    formatted = [];
  }

  if (formatted.length === 0) {
    const fallback = stripAnsi([result.stderr, result.stdout].filter(Boolean).join("\n")).trim();
    failHook(
      "LINT",
      fallback || "ESLint failed with non-zero status.",
      'run "npm run lint" to inspect and fix ESLint errors or warnings.'
    );
  }

  const maxLines = 25;
  const details =
    formatted.length > maxLines
      ? [...formatted.slice(0, maxLines), `... (${formatted.length - maxLines} more issues)`].join("\n")
      : formatted.join("\n");

  failHook(
    "LINT",
    details,
    'run "npm run lint" to inspect and fix ESLint errors or warnings.'
  );
}

function main() {
  checkStagedFiles();

  runLintCheck();

  runCheck(
    "TYPECHECK",
    ["./node_modules/typescript/bin/tsc", "--noEmit", "--pretty", "false"],
    'run "npm run typecheck" to inspect and fix TypeScript errors.'
  );

  runCheck(
    "TESTS",
    ["./node_modules/vitest/vitest.mjs", "run", "--reporter=minimal", "--no-color"],
    'run "npm test" to inspect and fix failing tests.'
  );

  process.stdout.write("[pre-commit] Passed: staged files, lint, typecheck, tests\n");
}

main();
