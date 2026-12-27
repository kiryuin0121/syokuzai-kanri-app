// 本番の DB の控えを、手元に取る。控えには利用者の情報が入るので、リポジトリの外に置く。
// 使い方: node scripts/backup-db.mjs <控えを置くフォルダ> [環境変数のファイル]
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parse } from "dotenv";

const [dir, envFile = ".env.local"] = process.argv.slice(2);
if (!dir) throw new Error("控えを置くフォルダを渡してください");
if (!relative(process.cwd(), resolve(dir)).startsWith("..")) {
  const outside = /^[A-Za-z]:/.test(relative(process.cwd(), resolve(dir)));
  if (!outside) throw new Error("リポジトリの外のフォルダを渡してください");
}
const url = parse(readFileSync(envFile)).DATABASE_URL_UNPOOLED;
mkdirSync(dir, { recursive: true });
const name = new Date().toISOString().replace(/[:.]/g, "-");
const file = join(dir, `syokuzai-${name}.dump`);
// パスワードがコマンドの一覧に出ないよう、環境変数で渡す
const { hostname, username, password, pathname } = new URL(url);
execFileSync(
  "pg_dump",
  ["--format=custom", "--no-owner", "--no-acl", "--file", file],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      PGHOST: hostname,
      PGUSER: decodeURIComponent(username),
      PGPASSWORD: decodeURIComponent(password),
      PGDATABASE: pathname.slice(1),
      PGSSLMODE: "require",
    },
  },
);
console.log(`控えを取りました: ${file}`);
