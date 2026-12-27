// 変えたファイルから、関係のある検査だけを選ぶ。変えたファイルの名前を1行ずつ渡す。
//   scope.mjs             要る検査を code=true の形で書き出す
//   scope.mjs skip build  その検査が要らなければ 0、要るか分からなければ 1 で終わる
//   scope.mjs vercel      Vercel のビルドの前（vercel.json の ignoreCommand）。省いてよければ 0
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** code: 書き方・型・部品のテスト、database: DB の変更、screen: 画面のテスト、build: 公開 */
const ALL = ["code", "database", "screen", "build"];

/** 上から順に、初めに当てはまった物を使う。どれにも当てはまらないファイルは、全部を動かす */
const RULES = [
  // Biome が書式を調べる物。崩れたまま main に入ると、後の関係のない PR が落ちる
  [
    /^(?:\.agents|\.codex|\.claude|\.github\/exceptions)\/.*\.(?:[cm]?[jt]sx?|jsonc?|css)$/,
    ["code"],
  ],
  // 人と AI が読む物。アプリの動きは変わらない
  [/^docs\/.+\.(?:md|toml|svg|png|jpe?g|gif|webp)$/, []],
  [/^(?:README|AGENTS|CLAUDE)\.md$/, []],
  [/^(?:\.agents|\.codex|\.claude)\//, []],
  [/^(?:\.worktreeinclude|LICENSE)$/, []],
  // GitHub の設定。アプリのテストでは確かめられない
  [/^\.github\/(?:CODEOWNERS|pull_request_template\.md|dependabot\.yml)$/, []],
  [/^\.github\/workflows\/(?:claude|images|watch)\.yml$/, []],
  // テストと、検査の道具
  [
    /^scripts\/ci\/(?:check-(?:migrations|data|pr)\.\w+|seed\.sql)$/,
    ["code", "database"],
  ],
  [/^scripts\/ci\/(?:neon-proxy\.mjs|compare-shots\.sh)$/, ["code", "screen"]],
  [/^scripts\/ci\/(?:base|post-images|smoke|watch)\.sh$/, []],
  [/^scripts\/ci\/(?:image-list|risk|scope)\.mjs$/, ["code"]],
  [/^scripts\/db-copy\.mjs$/, ["code"]],
  [/^\.git(?:ignore|attributes)$/, ["code"]],
  // 公開の設定。画面のテストは、これを通さずにビルドする
  [/^(?:scripts\/vercel-build\.mjs|vercel\.json)$/, ["code", "build"]],
  [/^(?:src\/(?:.+\/)?__tests__\/|biome\.json$|vitest\.config\.)/, ["code"]],
  [/^(?:e2e\/|playwright\.config\.)/, ["code", "screen"]],
  // アプリ。DB の検査は、prisma/ と部品が変わった時だけでよい
  [/^(?:src|public)\//, ["code", "screen", "build"]],
];

/** @param {string[]} files */
export function findNeeds(files) {
  // 何が変わったか分からない時は、省かない
  if (!files.length) return ALL;
  const needs = new Set(
    files.flatMap(
      (file) => RULES.find(([pattern]) => pattern.test(file))?.[1] ?? ALL,
    ),
  );
  return ALL.filter((need) => needs.has(need));
}

/** 前に公開した版から変わったファイル。ブランチの初めての公開では、main と比べる */
function changedOnVercel() {
  const git = (...args) =>
    execFileSync("git", ["-c", "core.quotepath=off", ...args], {
      encoding: "utf8",
    });
  let from = process.env.VERCEL_GIT_PREVIOUS_SHA;
  if (!from) {
    if (process.env.VERCEL_ENV === "production") return "";
    const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: repo } =
      process.env;
    const url = `https://github.com/${owner}/${repo}.git`;
    git("fetch", "-q", "--depth=1", url, "main");
    from = "FETCH_HEAD";
  }
  return git("diff", "--no-renames", "--name-only", from, "HEAD");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [mode, target = "build"] = process.argv.slice(2);
  let names = "";
  try {
    names = mode === "vercel" ? changedOnVercel() : readFileSync(0, "utf8");
  } catch (error) {
    console.error(`比べられないので、省かずに進めます: ${error}`);
  }
  const needs = findNeeds(names.split(/\r?\n/).filter(Boolean));
  if (mode) {
    process.exitCode = needs.includes(target) ? 1 : 0;
  } else {
    for (const need of ALL) console.log(`${need}=${needs.includes(need)}`);
  }
}
