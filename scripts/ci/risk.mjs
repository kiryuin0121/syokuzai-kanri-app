// 変えたファイルから、画像には写らない危険な変更を見つけ、承認する人が見る所を書き出す。
// 使い方: 変えたファイルの名前を1行ずつ渡す。例: git diff --name-only origin/main...HEAD | node scripts/ci/risk.mjs
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** AGENTS.md の「先に了承が必要な変更」と、同じ範囲にする */
const RISKS = [
  {
    name: "データベースの構造",
    files: /^prisma(?:\/|\.config\.)/,
    look: "本番の DB が変わり、前の版に戻しても DB は戻りません。PR の「元に戻す方法」を読み、マージの前に控えを取ってください（docs/recovery.ja.md の 3）",
  },
  {
    name: "ログインと権限",
    files:
      /^(?:src\/)?(?:lib\/(?:auth|session|api)[^/]*|(?:proxy|middleware)\.ts|features\/auth\/|app\/api\/)/,
    look: "ほかの人のデータが見えたり、ログインできなくなったりするおそれがあります。頼んだ覚えのない変更なら、承認しないでください",
  },
  {
    name: "ページと URL",
    files: /^src\/app\/(?!api\/).+\.tsx?$/,
    look: "ログインしていない人に中身が見えたり、外部のサービスに情報が送られたりするおそれがあります。プレビューを、ログアウトした状態でも開いて確かめてください",
  },
  {
    name: "在庫の保存と同期",
    files:
      /^src\/(?:lib\/prisma[^/]*|features\/pantry\/(?:(?:server|schema|model)\.ts|state\/(?!ui\.ts$|__tests__\/)))/,
    look: "在庫が消えたり、二重になったりするおそれがあります。プレビューで、足す、変える、消す、元に戻す、を試してください",
  },
  {
    name: "使う部品（ライブラリ）",
    files: /^package(?:-lock)?\.json$/,
    look: "新しい部品が増えたか、版が変わりました。何のためかが PR に書いてあるか確かめてください",
  },
  {
    name: "検査とルール",
    files:
      /^(?:\.github\/|\.agents\/|\.codex\/|scripts\/|src\/__tests__\/|docs\/codex-|\.claude\/|\.mcp\.json$|(?:.*\/)?(?:AGENTS|CLAUDE)[^/]*\.md$|(?:biome|tsconfig)\.json$|(?:playwright|vitest)\.config\.)/,
    look: "今後の間違いを止める仕組みが変わります。弱めていないか、理由（.github/exceptions/）を読んでください",
  },
  {
    name: "公開と接続の設定",
    files:
      /^(?:vercel\.|\.npmrc$|\.gitignore|\.worktreeinclude|(?:next|postcss)\.config\.|src\/(?:env|instrumentation[^/]*)\.ts$)/,
    look: "公開のしかたや、接続先が変わるおそれがあります。何のためかが PR に書いてあるか確かめてください",
  },
];

/** @param {string[]} files */
export function findRisks(files) {
  return RISKS.map(({ name, files: pattern, look }) => ({
    name,
    look,
    files: files.filter((file) => pattern.test(file)),
  })).filter((risk) => risk.files.length);
}

/** @param {string[]} files */
export function describeRisks(files) {
  const risks = findRisks(files);
  if (!risks.length) {
    return "## 危険な分類の変更はありません\n";
  }
  // ファイルの名前は PR を出した人が決められるので、記号を取り除く
  const safe = (file) => file.replace(/[^\p{L}\p{N}_./()[\]-]/gu, "?");
  return [
    "## ⚠ 画像だけで承認しないでください",
    "",
    "| 変わる所 | 確かめること | ファイル |",
    "|---|---|---|",
    ...risks.map(({ name, look, files: found }) => {
      const list = found.slice(0, 5).map((file) => `\`${safe(file)}\``);
      const more = found.length > 5 ? ` ほか${found.length - 5}件` : "";
      return `| **${name}** | ${look} | ${list.join("<br>")}${more} |`;
    }),
    "",
    "判断できない時は、承認せずに、PR に「この変更で何が起きるか、失敗したらどう戻すか」と書いて聞いてください。",
    "",
  ].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const files = readFileSync(0, "utf8").split(/\r?\n/).filter(Boolean);
  process.stdout.write(describeRisks(files));
}
