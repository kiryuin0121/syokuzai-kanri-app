import { execSync } from "node:child_process";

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

/** 本番の値のない、プレビュー専用の DB につながっているか */
const isPreviewDatabase =
  process.env.VERCEL_ENV === "preview" &&
  !!process.env.PREVIEW_DATABASE_URL &&
  process.env.DATABASE_URL === process.env.PREVIEW_DATABASE_URL;

// ビルドに失敗した時に DB だけが先に変わらないよう、DB の変更は後に当てる
run("npx next build");

if (process.env.VERCEL_ENV === "production") {
  run("npx prisma migrate deploy");
} else if (isPreviewDatabase && !inSync()) {
  // ほかの PR が DB の形を変えていたら、空から作り直す。偽のデータしかない
  run("npx prisma migrate reset --force");
}
