import { execSync } from "node:child_process";

const run = (command) => execSync(command, { stdio: "inherit" });

// プレビューも本番と同じ DB につながるので、DB の変更は本番への公開の時だけ当てる
if (process.env.VERCEL_ENV === "production") run("npx prisma migrate deploy");
run("npx next build");
