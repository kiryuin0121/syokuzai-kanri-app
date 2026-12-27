// PR の差分を調べ、検査を弱める変更と、DB を壊す変更を見つける。
// 理由があって行う時は .github/exceptions.json に書く。そのファイルは kiryuin0121 の承認が要る。
// 使い方: node scripts/ci/check-pr.mjs <比べる元のコミット>
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const EXCEPTIONS = ".github/exceptions.json";
const TEST = /^e2e\/|\/__tests__\//;
const MIGRATION = /^prisma\/migrations\//;
const CODE = /\.(?:[cm]?[jt]sx?|css|jsonc?)$/;
// 自分自身と、悪い例を書いたテストは除く
const SELF = /^scripts\/ci\/|(?:code-rules|check-pr)\.test\.ts$/;
const IGNORE =
  /biome-ignore|基準の例外 \d|@ts-(?:ignore|expect-error|nocheck)|eslint-disable/;
const DESTRUCTIVE =
  /\b(?:DROP\s+(?:TABLE|COLUMN|TYPE|SCHEMA|CONSTRAINT)|TRUNCATE|DELETE\s+FROM|RENAME\s+(?:TO|COLUMN)|SET\s+NOT\s+NULL|ALTER\s+COLUMN\s+\S+\s+(?:SET\s+DATA\s+)?TYPE)\b|\bADD\s+COLUMN\s+(?:(?!DEFAULT)[^,;])*NOT\s+NULL(?!(?:[^,;])*DEFAULT)/i;

/**
 * @param {{ status: string, path: string, added: string[], removed: string[] }[]} files
 * @param {{ file: string, reason: string }[]} reasons この PR で書き足した理由
 */
export function findProblems(files, reasons) {
  const excused = (path) =>
    reasons.some((r) => r.file === path && r.reason.trim().length >= 10);
  const problems = [];
  for (const { status, path, added, removed } of files) {
    const need = (message) => {
      if (!excused(path)) problems.push(`${path}: ${message}`);
    };
    if (/(?:^|\/)\.env/.test(path)) {
      problems.push(`${path}: 秘密の情報のファイルは入れられません`);
    }
    if (MIGRATION.test(path)) {
      if (status !== "A") {
        problems.push(
          `${path}: 当てた後のマイグレーションは変えず、新しく作ってください`,
        );
      } else if (DESTRUCTIVE.test(added.join("\n").replace(/--.*$/gm, ""))) {
        need("データが消えるか、公開中のアプリが止まるおそれがあります");
      }
    }
    if (TEST.test(path) && removed.some((line) => line.trim())) {
      need("今あるテストを、消すか書き換えています");
    }
    if (
      CODE.test(path) &&
      !SELF.test(path) &&
      added.some((l) => IGNORE.test(l))
    ) {
      need("検査の例外を増やしています");
    }
  }
  return problems;
}

/** git diff の出力を、ファイルごとの増えた行と消えた行に分ける */
export function parseDiff(diff) {
  return diff
    .split(/^diff --git .*\n/m)
    .slice(1)
    .map((part) => {
      const [head, ...hunks] = part.split(/^@@ .*\n/m);
      const name = (sign) =>
        head.match(new RegExp(`^[${sign}]{3} "?[ab]/(.+?)"?\\t?$`, "m"))?.[1];
      const lines = hunks.join("").split("\n");
      const pick = (sign) =>
        lines.filter((l) => l.startsWith(sign)).map((l) => l.slice(1));
      const status = /^new file/m.test(head)
        ? "A"
        : /^deleted file/m.test(head)
          ? "D"
          : "M";
      return {
        status,
        path: name("+") ?? name("-") ?? "",
        added: pick("+"),
        removed: pick("-"),
      };
    });
}

function main(base) {
  const git = (...args) =>
    execFileSync("git", ["-c", "core.quotepath=off", ...args], {
      encoding: "utf8",
      maxBuffer: 1 << 28,
    });
  const from = git("merge-base", base, "HEAD").trim();
  const files = parseDiff(
    git(
      "diff",
      "--no-renames",
      "--no-ext-diff",
      "--no-color",
      "-U0",
      from,
      "HEAD",
    ),
  );
  // 中身のないファイルは差分に名前が出ないので、名前だけも調べる
  const names = git("diff", "--no-renames", "--name-only", from, "HEAD");
  for (const path of names.split("\n").filter(Boolean)) {
    if (!files.some((f) => f.path === path)) {
      files.push({ status: "M", path, added: [], removed: [] });
    }
  }
  const read = (text) => JSON.parse(text);
  const now = existsSync(EXCEPTIONS)
    ? read(readFileSync(EXCEPTIONS, "utf8"))
    : [];
  const old = git("ls-tree", "--name-only", from, EXCEPTIONS).trim()
    ? read(git("show", `${from}:${EXCEPTIONS}`)).map((e) => JSON.stringify(e))
    : [];
  const problems = findProblems(
    files,
    now.filter((e) => !old.includes(JSON.stringify(e))),
  );
  if (!problems.length) return;
  console.error(problems.join("\n"));
  console.error(
    `\n直せない理由がある時だけ、${EXCEPTIONS} に { "file": "...", "reason": "..." } を足してください（kiryuin0121 の承認が必要になります）。`,
  );
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv[2]);
}
