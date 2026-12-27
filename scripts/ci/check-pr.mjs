// PR の差分を調べ、検査を弱める変更と、DB を壊す変更を見つける。
// 理由があって行う時は .github/exceptions/ に1件1ファイルで書く。そこは kiryuin0121 の承認が要る。
// 前に main に入った変更を、そのまま取り消すだけの PR は、テストが消えても止めない。
// 使い方: node scripts/ci/check-pr.mjs <比べる元のコミット>
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const EXCEPTIONS = ".github/exceptions/";
const TEST = /^e2e\/|\/__tests__\//;
const MIGRATION = /^prisma\/migrations\//;
const CODE = /\.(?:[cm]?[jt]sx?|css|jsonc?)$/;
// 自分自身と、悪い例を書いたテストは除く
const SELF = /^scripts\/ci\/|(?:code-rules|check-pr)\.test\.ts$/;
const IGNORE =
  /biome-ignore|基準の例外 \d|@ts-(?:ignore|expect-error|nocheck)|eslint-disable/;
// DB の接続先と、よくある鍵の形。手元の検査用の接続先は除く
const SECRET =
  /\bpostgres(?:ql)?:\/\/[^\s:/@]+:[^\s@<$]+@(?!localhost\b|127\.)|\bnpg_\w{8,}|\bsk-[\w-]{20,}|\bgh[opsu]_\w{30,}|\bgithub_pat_\w{30,}|\bAKIA[A-Z0-9]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY|\bBETTER_AUTH_SECRET["']?\s*[=:]\s*["']?(?!only-for-automated-checks)[\w+/=-]{32,}/;
const SKIP =
  /\b(?:test|it|describe)\.(?:describe\.)?(?:skip|fixme|todo|only|fails?|skipIf|runIf)\b/;
// データが消えるか書き換わる、または公開中の1つ前の版が動かなくなる SQL
const DESTRUCTIVE = [
  /\bDROP\s+(?!INDEX\b|DEFAULT\b|NOT\s+NULL\b)/i,
  /\b(?:TRUNCATE|DELETE\s+FROM)\b/i,
  /(?<!\bON\s+)\bUPDATE\s+(?:ONLY\s+)?["\w.]+\s+(?:AS\s+\w+\s+|\w+\s+)?SET\b/i,
  /\bDO\s+UPDATE\b|\bMERGE\s+INTO\b/i,
  /\bSET\s+SCHEMA\b|\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:CONSTRAINT\s+)?TRIGGER\b|\bADD\s+VALUE\b/i,
  /\bRENAME\s+(?:TO|COLUMN|VALUE|CONSTRAINT|"?\w+"?\s+TO)\b/i,
  /\bSET\s+NOT\s+NULL\b/i,
  /\bALTER\s+(?:COLUMN\s+)?"?\w+"?\s+(?:SET\s+DATA\s+)?TYPE\b/i,
];
/** 今ある表に足すと、今のデータによっては本番だけで失敗する決まり */
const CONSTRAINT =
  /\bCREATE\s+UNIQUE\s+INDEX\b|\bADD\s+(?:CONSTRAINT|UNIQUE|CHECK|PRIMARY\s+KEY|FOREIGN\s+KEY)\b|\bADD\s+(?:COLUMN\s+)?(?!CONSTRAINT\b)[^,;]*\b(?:UNIQUE|CHECK)\b/i;
const REQUIRED_COLUMN =
  /\bADD\s+(?:COLUMN\s+)?(?!CONSTRAINT\b)(?:(?!\bDEFAULT\b)[^,;])*\bNOT\s+NULL\b(?![^,;]*\bDEFAULT\b)/i;
const TABLE =
  /(?:TABLE|\bON)\s+(?:IF\s+(?:NOT\s+)?EXISTS\s+)?(?:ONLY\s+)?(?:"?\w+"?\.)?"?(\w+)"?/i;

/** この SQL を当てると、データや公開中のアプリを壊すおそれがあるか */
export function isRiskySql(sql) {
  const statements = sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--.*$/gm, "")
    // DECIMAL(65,30) のような、型の中のコンマで区切らない
    .replace(/\(\s*\d+\s*(?:,\s*\d+\s*)?\)/g, "")
    .split(";");
  // このマイグレーションで作る表は空なので、決まりを足してもよい
  const created = new Set();
  return statements.some((statement) => {
    if (DESTRUCTIVE.some((pattern) => pattern.test(statement))) return true;
    const table = statement.match(TABLE)?.[1];
    if (/\bCREATE\s+TABLE\b(?!\s+IF\s+NOT\s+EXISTS)/i.test(statement)) {
      created.add(table);
      return false;
    }
    if (created.has(table)) return false;
    return CONSTRAINT.test(statement) || REQUIRED_COLUMN.test(statement);
  });
}

const isExcused = (path, reasons) =>
  reasons.some(
    (r) => r.file === path && String(r.reason ?? "").trim().length >= 10,
  );

/**
 * @param {{ status: string, path: string, added: string[], removed: string[] }[]} files
 * @param {{ file: string, reason: string }[]} reasons この PR で書き足した理由
 */
export function findProblems(files, reasons) {
  const problems = [];
  for (const { status, path, added, removed } of files) {
    const need = (message) => {
      if (!isExcused(path, reasons)) problems.push(`${path}: ${message}`);
    };
    if (/(?:^|\/)\.env/.test(path)) {
      problems.push(`${path}: 秘密の情報のファイルは入れられません`);
    }
    if (MIGRATION.test(path)) {
      if (status !== "A") {
        problems.push(
          `${path}: 当てた後のマイグレーションは変えず、新しく作ってください`,
        );
      } else if (isRiskySql(added.join("\n"))) {
        need("データが消えるか、公開中のアプリが止まるおそれがあります");
      }
    }
    if (TEST.test(path) && removed.some((line) => line.trim())) {
      need("今あるテストを、消すか書き換えています");
    }
    if (TEST.test(path) && added.some((l) => SKIP.test(l))) {
      need("動かさないテストがあります");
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

/**
 * 鍵のような文字を足したファイル。後のコミットで消しても、公開した履歴には残るので、途中のコミットも調べる
 * @param {{ path: string, added: string[] }[]} changes
 * @param {{ file: string, reason: string }[]} reasons
 */
export function findSecrets(changes, reasons) {
  const found = changes
    .filter(({ added }) => added.some((line) => SECRET.test(line)))
    .map(({ path }) => path)
    .filter((path) => !isExcused(path, reasons));
  return [...new Set(found)].map(
    (path) =>
      `${path}: 鍵か、DB の接続先のような文字があります。消すコミットを足しても、履歴に残ります。main から新しいブランチを作り、鍵を除いて入れ直してください。もう push した鍵は、作り直してください`,
  );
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

const git = (...args) =>
  execFileSync("git", ["-c", "core.quotepath=off", ...args], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });

/** 差分の指紋。行の位置が変わっても、同じ変更なら同じになる */
function fingerprint(from, to) {
  const diff = git(
    "diff",
    "--no-renames",
    "--no-ext-diff",
    "--no-color",
    // 近くの行が後で変わっていても、同じ変更と分かるよう、前後の行を含めない
    "-U0",
    from,
    to,
    "--",
    ".",
    // DB の変更は取り消さずに残し、例外の理由は戻さなくてよい
    ":(exclude)prisma",
    `:(exclude)${EXCEPTIONS}`,
  );
  if (!diff) return "";
  return execFileSync("git", ["patch-id", "--stable"], {
    input: diff,
    encoding: "utf8",
    maxBuffer: 1 << 28,
  }).split(" ")[0];
}

/** main に入った変更1つを、そのまま取り消しただけなら、そのコミットを返す */
export function findReverted(from, to) {
  const target = fingerprint(from, to);
  if (!target) return;
  const merges = git("rev-list", "--first-parent", "-n", "50", from);
  return merges
    .trim()
    .split("\n")
    .find((commit) => {
      const [, parent] = git("rev-list", "--parents", "-n", "1", commit)
        .trim()
        .split(" ");
      return parent && fingerprint(commit, parent) === target;
    });
}

/** この PR で書き足した理由 */
export function newReasons(from) {
  return git(
    "diff",
    "--no-renames",
    "--name-only",
    "--diff-filter=AM",
    from,
    "HEAD",
    "--",
    EXCEPTIONS,
  )
    .split("\n")
    .filter(Boolean)
    .map((path) => JSON.parse(git("show", `HEAD:${path}`)));
}

function main(base) {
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
  const reasons = newReasons(from);
  const commits = parseDiff(
    git(
      "log",
      "-p",
      "--format=",
      "--no-renames",
      "--no-ext-diff",
      "--no-color",
      "-U0",
      `${from}..HEAD`,
    ),
  );
  // マージの時に入った物は、コミットごとの差分に出ないので、全体の差分も調べる
  const secrets = findSecrets([...files, ...commits], reasons);
  let problems = [...secrets, ...findProblems(files, reasons)];
  if (!problems.length) return;
  const reverted = findReverted(from, "HEAD");
  if (reverted) {
    console.log(`${reverted.slice(0, 7)} をそのまま取り消す変更です`);
    const kept = files.filter(
      (f) => f.path.startsWith("prisma/") || /(?:^|\/)\.env/.test(f.path),
    );
    problems = [...secrets, ...findProblems(kept, reasons)];
    if (!problems.length) return;
  }
  console.error(problems.join("\n"));
  console.error(
    `\n直せない理由がある時だけ、${EXCEPTIONS}<短い英語>.json に { "file": "...", "reason": "..." } を書いてください（kiryuin0121 の承認が必要になります）。`,
  );
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv[2]);
}
