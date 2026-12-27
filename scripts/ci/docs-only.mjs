// 文書だけの変更かを見分け、重い検査とビルドを省く。文書だけなら 0、違うか分からない時は 1 で終わる。
//   変えたファイルの名前を渡す: git diff --name-only A B | node scripts/ci/docs-only.mjs
//   Vercel のビルドの前（vercel.json の ignoreCommand）: node scripts/ci/docs-only.mjs vercel
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** 人が読む文書と画像だけ。AI は docs/ の中の AGENTS.md と CLAUDE.md も読む。
 * AGENTS.md、.agents/、docs/ の .toml は、AI の動きを変えるので含めない */
const DOCS =
  /^(?:README\.md|docs\/(?!(?:.*\/)?(?:AGENTS|CLAUDE)[^/]*$).+\.(?:md|svg|png|jpe?g|gif|webp))$/;

/** @param {string[]} files */
export const isDocsOnly = (files) =>
  files.length > 0 && files.every((file) => DOCS.test(file));

/** 前に公開した版から変わったファイル。ブランチの初めての公開では、main と比べる */
function changedOnVercel() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  let from = process.env.VERCEL_GIT_PREVIOUS_SHA;
  if (!from) {
    if (process.env.VERCEL_ENV === "production") return "";
    const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: repo } =
      process.env;
    git(
      "fetch",
      "-q",
      "--depth=1",
      `https://github.com/${owner}/${repo}.git`,
      "main",
    );
    from = "FETCH_HEAD";
  }
  return git("diff", "--no-renames", "--name-only", from, "HEAD");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  let names = "";
  try {
    names =
      process.argv[2] === "vercel"
        ? changedOnVercel()
        : readFileSync(0, "utf8");
  } catch (error) {
    console.error(`比べられないので、省かずに進めます: ${error}`);
  }
  process.exitCode = isDocsOnly(names.split(/\r?\n/).filter(Boolean)) ? 0 : 1;
}
