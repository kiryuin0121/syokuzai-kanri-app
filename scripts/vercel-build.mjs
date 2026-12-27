import { execSync, spawnSync } from "node:child_process";

const run = (command) => execSync(command, { stdio: "inherit" });

/** DB の形が、このブランチの schema.prisma と同じか */
function inSync() {
  try {
    run(
      "npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code",
    );
    return true;
  } catch {
    return false;
  }
}

/** まだ当てていない DB の変更があるか。分からない時も true を返し、検査を待つ側に倒す */
const hasPendingMigrations = () =>
  spawnSync("npx prisma migrate status", { shell: true, stdio: "inherit" })
    .status !== 0;

/**
 * GitHub の「検査」に合格するまで待つ。
 * 先に DB を変えると、検査に落ちた時に、古いアプリと新しい DB の組み合わせになるため
 */
async function waitForChecks() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: repo } =
    process.env;
  if (!sha || !owner || !repo) {
    throw new Error("DB の変更は、main に取り込んで公開してください");
  }
  const url = `https://api.github.com/repos/${owner}/${repo}/commits/${sha}/check-runs?check_name=${encodeURIComponent("検査")}`;
  const deadline = Date.now() + 25 * 60_000;
  while (Date.now() < deadline) {
    const res = await fetch(url).catch(() => undefined);
    // GitHub Actions が作った物だけを信じる
    const check =
      res?.ok &&
      (await res.json()).check_runs.find(
        (c) => c.app?.slug === "github-actions" && c.status === "completed",
      );
    if (check) {
      if (check.conclusion === "success") return;
      throw new Error(
        `検査が ${check.conclusion} なので、DB を変えずに止めます`,
      );
    }
    console.log(`検査の合格を待っています（GitHub の応答 ${res?.status}）`);
    await new Promise((resolve) => setTimeout(resolve, 30_000));
  }
  throw new Error("検査の結果が分からないので、DB を変えずに止めます");
}

/** 本番の値のない、プレビュー専用の DB につながっているか。migrate が使うのは UNPOOLED の方 */
const isPreviewDatabase =
  process.env.VERCEL_ENV === "preview" &&
  ["DATABASE_URL", "DATABASE_URL_UNPOOLED"].every(
    (name) =>
      !!process.env[name] &&
      process.env[name] === process.env[`PREVIEW_${name}`],
  );

// ビルドに失敗した時に DB だけが先に変わらないよう、DB の変更は後に当てる
run("npx next build");

if (process.env.VERCEL_ENV === "production") {
  if (hasPendingMigrations()) {
    await waitForChecks();
    run("npx prisma migrate deploy");
  }
} else if (isPreviewDatabase && !inSync()) {
  // ほかの PR が DB の形を変えていたら、空から作り直す。偽のデータしかない
  run("npx prisma migrate reset --force");
}
