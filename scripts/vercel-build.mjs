import { execSync } from "node:child_process";

const run = (command) => execSync(command, { stdio: "inherit" });

// ビルドに失敗した時に DB だけが先に変わらないよう、DB の変更は後に当てる。
// プレビューは、本番とは別の、プレビュー専用の DB につながる
run("npx next build");
run("npx prisma migrate deploy");
