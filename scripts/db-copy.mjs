// DB の控えを手元に取り、戻す。控えには利用者の情報が入るので、リポジトリの外に置く。
//   取る: node scripts/db-copy.mjs save <フォルダ> [環境変数のファイル]
//   戻す: node scripts/db-copy.mjs load <控えのファイル> <環境変数のファイル>
// 戻す先は、マイグレーションを当てた、中身が空の DB に限る。今あるデータは消さない。
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { Pool } from "@neondatabase/serverless";
import { parse } from "dotenv";

// ほかの表から参照される物を、先に書く
const TABLES = [
  "user",
  "session",
  "account",
  "verification",
  "rate_limit",
  "item",
  "change",
];

const [mode, path, envFile = mode === "save" ? ".env.local" : ""] =
  process.argv.slice(2);
if (!["save", "load"].includes(mode) || !path || !envFile) {
  throw new Error("使い方は、このファイルの先頭にあります");
}
const pool = new Pool({
  connectionString: parse(readFileSync(envFile)).DATABASE_URL,
});
const db = await pool.connect();

async function save() {
  const inside = relative(process.cwd(), resolve(path));
  if (!inside.startsWith("..") && !isAbsolute(inside)) {
    throw new Error("リポジトリの外のフォルダを渡してください");
  }
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const { rows } = await db.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'",
  );
  const missing = rows
    .map((r) => r.tablename)
    .filter((name) => !TABLES.includes(name));
  if (missing.length) {
    throw new Error(`TABLES に足してください: ${missing.join(", ")}`);
  }
  const data = {};
  for (const name of TABLES) {
    const result = await db.query(
      `SELECT coalesce(json_agg(t), '[]')::text AS rows FROM "${name}" t`,
    );
    data[name] = JSON.parse(result.rows[0].rows);
  }
  await db.query("COMMIT");
  mkdirSync(path, { recursive: true });
  const time = new Date().toISOString().replace(/[:.]/g, "-");
  const file = join(path, `syokuzai-${time}.json`);
  writeFileSync(file, JSON.stringify(data));
  console.log(`控えを取りました: ${file}`);
  return data;
}

async function load() {
  const data = JSON.parse(readFileSync(path, "utf8"));
  await db.query("BEGIN");
  for (const name of TABLES) {
    const { rows } = await db.query(`SELECT 1 FROM "${name}" LIMIT 1`);
    if (rows.length) throw new Error(`${name} が空ではないので、やめました`);
    await db.query(
      `INSERT INTO "${name}" SELECT * FROM json_populate_recordset(NULL::"${name}", $1)`,
      [JSON.stringify(data[name])],
    );
  }
  await db.query("COMMIT");
  return data;
}

try {
  const data = await (mode === "save" ? save() : load());
  for (const name of TABLES) console.log(`${name}: ${data[name].length}件`);
} finally {
  db.release(true);
  await pool.end();
}
