import { execFileSync } from "node:child_process";
import lint from "@commitlint/lint";
import load from "@commitlint/load";
import read from "@commitlint/read";

const ALLOWED_TYPES =
  "feat, fix, chore, refactor, docs, style, perf, test, build, ci, revert";

function getCommentChar() {
  try {
    const out = execFileSync("git", ["config", "core.commentChar"], {
      encoding: "utf8",
    }).trim();
    return out || "#";
  } catch {
    return "#";
  }
}

async function main() {
  const editFile = process.argv[2] || ".git/COMMIT_EDITMSG";
  const messages = await read({ edit: editFile, cwd: process.cwd() });
  const rawMessage = Array.isArray(messages) ? messages[0] ?? "" : messages;
  const loaded = await load({}, { file: "./commitlint.config.mjs", cwd: process.cwd() });

  const parserPreset = loaded.parserPreset?.parserOpts;
  const opts = {
    parserOpts: {
      ...(typeof parserPreset === "object" && parserPreset !== null ? parserPreset : {}),
      commentChar: getCommentChar(),
    },
    plugins: loaded.plugins ?? {},
    ignores: loaded.ignores ?? [],
    defaultIgnores: loaded.defaultIgnores !== false,
  };

  const result = await lint(rawMessage, loaded.rules, opts);

  if (!result.valid) {
    const issueLines = result.errors.map(
      (err) => `  - [${err.name}] ${err.message}`
    );

    const output = [
      "",
      "[commit-msg] Blocked (INVALID_COMMIT_MESSAGE)",
      "",
      `Message: "${result.input.trim()}"`,
      "Errors:",
      ...issueLines,
      "",
      "Rules:",
      `  - types : ${ALLOWED_TYPES}`,
      "  - format: <type>: <lowercase summary> (max 100 chars)",
      "  - case  : strictly lowercase only",
      "",
    ].join("\n");

    console.error(output);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(
    `\n[commit-msg] Blocked (COMMITLINT_ERROR)\n\n${err instanceof Error ? err.message : String(err)}\n`
  );
  process.exit(1);
});
