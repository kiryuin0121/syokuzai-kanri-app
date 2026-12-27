// DB の変更の前後で、入っていたデータが1つも消えたり変わったりしていないかを比べる。
// 使い方: node scripts/ci/check-data.mjs <前> <後> <比べる元のコミット>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { newReasons } from "./check-pr.mjs";

/** @typedef {Record<string, Record<string, unknown>[] | null>} Tables */

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * 増えた列と行は数えない
 * @param {Tables} before
 * @param {Tables} after
 */
export function findLostData(before, after) {
  const lost = [];
  for (const [table, rows] of Object.entries(before)) {
    for (const row of rows ?? []) {
      const now = after[table]?.find((other) =>
        "id" in row
          ? other.id === row.id
          : Object.keys(row).every((key) => same(other[key], row[key])),
      );
      if (!now) {
        lost.push(`${table}: 行が消えました`);
        continue;
      }
      for (const [column, value] of Object.entries(row)) {
        if (!same(now[column], value)) {
          lost.push(
            `${table}.${column}: ${JSON.stringify(value)} → ${JSON.stringify(now[column]) ?? "なし"}`,
          );
        }
      }
    }
  }
  return [...new Set(lost)];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [before, after] = process.argv
    .slice(2, 4)
    .map((path) => JSON.parse(readFileSync(path, "utf8")));
  const lost = findLostData(before, after);
  if (lost.length) {
    console.error(`DB の変更で、データが変わります:\n${lost.join("\n")}`);
    // わざと変える時は、理由を書く。承認する人には、PR の警告にも出る
    const excused = newReasons(process.argv[4]).some(
      ({ file, reason }) =>
        file?.startsWith("prisma/migrations/") &&
        String(reason ?? "").trim().length >= 10,
    );
    if (!excused) process.exitCode = 1;
  }
}
