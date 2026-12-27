import { describe, expect, test } from "vitest";
import { findProblems, parseDiff } from "../../scripts/ci/check-pr.mjs";

const change = (
  path: string,
  added: string[] = [],
  removed: string[] = [],
) => ({
  status: "M",
  path,
  added,
  removed,
});
const migration = (sql: string) => ({
  ...change("prisma/migrations/2_x/migration.sql", [sql]),
  status: "A",
});

describe("止める変更", () => {
  test.each([
    [
      "テストの行を消す",
      change("e2e/pc.spec.ts", [], ["  expect(a).toBe(1);"]),
    ],
    [
      "検査の例外を増やす",
      change("src/a.tsx", ["// biome-ignore lint/x: 理由"]),
    ],
    ["型の検査を外す", change("src/a.ts", ["// @ts-expect-error"])],
    ["列を消す", migration('ALTER TABLE "item" DROP COLUMN "due";')],
    [
      "既定値のない必須の列",
      migration('ALTER TABLE "item" ADD COLUMN "a" TEXT NOT NULL;'),
    ],
    [
      "当てた後のマイグレーションを変える",
      change("prisma/migrations/1/migration.sql", ["--"]),
    ],
    ["秘密の情報のファイル", change(".env.local", ["A=1"])],
  ])("%s", (_, file) => {
    expect(findProblems([file], [])).toHaveLength(1);
  });

  test("理由が短すぎる時も止める", () => {
    const file = change("src/a.ts", ["// @ts-expect-error"]);
    const reasons = [{ file: "src/a.ts", reason: "あ" }];
    expect(findProblems([file], reasons)).toHaveLength(1);
  });
});

describe("通す変更", () => {
  test.each([
    ["テストを足す", change("e2e/pc.spec.ts", ['test("a", () => {});'])],
    ["ふつうの変更", change("src/a.ts", ["const a = 1;"], ["const a = 2;"])],
    ["空でよい列", migration('ALTER TABLE "item" ADD COLUMN "a" TEXT;')],
    [
      "既定値のある列",
      migration('ALTER TABLE "item" ADD COLUMN "a" INT NOT NULL DEFAULT 0;'),
    ],
  ])("%s", (_, file) => {
    expect(findProblems([file], [])).toEqual([]);
  });

  test("理由を書いた例外", () => {
    const file = change("src/a.ts", ["// @ts-expect-error"]);
    const reasons = [
      { file: "src/a.ts", reason: "ライブラリの型が誤っているため" },
    ];
    expect(findProblems([file], reasons)).toEqual([]);
  });
});

test("差分を、ファイルごとの増えた行と消えた行に分ける", () => {
  const diff = [
    "diff --git a/src/a.ts b/src/a.ts",
    "--- a/src/a.ts",
    "+++ b/src/a.ts",
    "@@ -1 +1 @@",
    "-old",
    "+new",
    "diff --git a/b.test.ts b/b.test.ts",
    "deleted file mode 100644",
    "--- a/b.test.ts",
    "+++ /dev/null",
    "@@ -1 +0,0 @@",
    "-gone",
    "",
  ].join("\n");
  expect(parseDiff(diff)).toEqual([
    { status: "M", path: "src/a.ts", added: ["new"], removed: ["old"] },
    { status: "D", path: "b.test.ts", added: [], removed: ["gone"] },
  ]);
});
