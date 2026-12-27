import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { findLostData } from "../../scripts/ci/check-data.mjs";
import { isRiskySql } from "../../scripts/ci/check-pr.mjs";
import { listImages } from "../../scripts/ci/image-list.mjs";
import { describeRisks, findRisks } from "../../scripts/ci/risk.mjs";
import { findNeeds } from "../../scripts/ci/scope.mjs";

describe("DB の変更", () => {
  test.each([
    `UPDATE "item" SET category = 'x';`,
    `UPDATE "item" AS i SET category = 'x';`,
    `ALTER TABLE "item" DROP "due";`,
    `ALTER TABLE "item" DROP CONSTRAINT "a";`,
    `ALTER TABLE "item" RENAME "due" TO "limit";`,
    `ALTER TYPE "ItemState" RENAME VALUE 'suk' TO 'few';`,
    `ALTER TABLE "item" ALTER "name" TYPE INT;`,
    `CREATE UNIQUE INDEX "a" ON "item"("name");`,
    `ALTER TABLE "item" ADD CONSTRAINT "a" CHECK (name <> '');`,
    `ALTER TABLE "item" ADD "a" TEXT NOT NULL;`,
    `DROP TABLE "item"; CREATE TABLE "item" ("id" TEXT NOT NULL);`,
    `INSERT INTO "item" (id) VALUES ('a') ON CONFLICT (id) DO UPDATE SET name = 'x';`,
    `ALTER TABLE "item" ADD COLUMN "p" DECIMAL(65,30) NOT NULL;`,
    `CREATE TABLE "public"."memo" ("id" TEXT); CREATE UNIQUE INDEX "a" ON "public"."item"("name");`,
    `ALTER TYPE "ItemState" ADD VALUE 'few';`,
  ])("理由なしでは止める: %s", (sql) => {
    expect(isRiskySql(sql)).toBe(true);
  });

  test.each([
    `ALTER TABLE "item" ADD COLUMN "a" TEXT;`,
    `ALTER TABLE "item" ALTER COLUMN "name" DROP NOT NULL;`,
    `DROP INDEX "item_userId_idx";`,
    `CREATE INDEX "a" ON "item"("name");`,
    `-- UPDATE "item" SET a = 1;`,
    `CREATE TABLE "memo" ("id" TEXT NOT NULL, "itemId" UUID NOT NULL);
     CREATE UNIQUE INDEX "a" ON "memo"("itemId");
     ALTER TABLE "memo" ADD CONSTRAINT "b" FOREIGN KEY ("itemId") REFERENCES "item"("id") ON DELETE CASCADE ON UPDATE CASCADE;`,
  ])("通す: %s", (sql) => {
    expect(isRiskySql(sql)).toBe(false);
  });

  test("消えた行、変わった値、消えた列を見つける", () => {
    const before = {
      item: [
        { id: "1", category: "野菜", due: "2026-01-31" },
        { id: "2", category: "肉", due: null },
      ],
    };
    const after = { item: [{ id: "1", category: "x" }] };
    expect(findLostData(before, after)).toEqual([
      'item.category: "野菜" → "x"',
      'item.due: "2026-01-31" → なし',
      "item: 行が消えました",
    ]);
  });

  test("列と行が増えただけなら、変わったことにしない", () => {
    const before = { item: [{ id: "1", due: null }] };
    const after = { item: [{ id: "1", due: null, memo: "" }, { id: "2" }] };
    expect(findLostData(before, after)).toEqual([]);
  });
});

describe("関係のある検査だけを動かす", () => {
  const ALL = ["code", "database", "screen", "build"];
  test.each([
    [["README.md", "docs/icons/a.svg"], []],
    [["AGENTS.md", ".agents/skills/submit/SKILL.md"], []],
    [[".codex/agents/reviewer.toml", ".github/CODEOWNERS"], []],
    [["src/features/pantry/__tests__/model.test.ts"], ["code"]],
    [["scripts/ci/watch.sh", "docs/説明.md"], []],
    [[".github/exceptions/a.json"], ["code"]],
    [[".claude/settings.json"], ["code"]],
    [["vercel.json"], ["code", "build"]],
    [["e2e/pc.spec.ts"], ["code", "screen"]],
    [["src/app/page.tsx"], ["code", "screen", "build"]],
    [
      ["AGENTS.md", "src/app/page.tsx"],
      ["code", "screen", "build"],
    ],
    [["prisma/schema.prisma"], ALL],
    [["package-lock.json"], ALL],
    [[".github/workflows/check.yml"], ALL],
    [["docs/a.ts"], ALL],
    [["知らないファイル"], ALL],
    [[], ALL],
  ])("%j", (files, needs) => {
    expect(findNeeds(files)).toEqual(needs);
  });
});

describe("承認する人への警告", () => {
  test.each([
    ["prisma/schema.prisma", "データベースの構造"],
    ["src/lib/auth.ts", "ログインと権限"],
    ["src/lib/api.ts", "ログインと権限"],
    ["src/app/api/items/route.ts", "ログインと権限"],
    ["src/app/share/[id]/page.tsx", "ページと URL"],
    ["src/app/export/route.ts", "ページと URL"],
    ["src/features/pantry/server.ts", "在庫の保存と同期"],
    ["src/features/pantry/model.ts", "在庫の保存と同期"],
    ["src/features/pantry/state/outbox.ts", "在庫の保存と同期"],
    ["package-lock.json", "使う部品（ライブラリ）"],
    [".github/CODEOWNERS", "検査とルール"],
    ["src/env.ts", "公開と接続の設定"],
  ])("%s は「%s」", (file, name) => {
    expect(findRisks([file]).map((risk) => risk.name)).toEqual([name]);
  });

  test("見た目だけの変更では、警告しない", () => {
    const files = ["src/features/pantry/sp/search.tsx", "docs/manual.zh.md"];
    expect(describeRisks(files)).toContain("危険な分類の変更はありません");
  });

  test("ファイル名に仕込んだ記号で、表示を変えられない", () => {
    const text = describeRisks(["prisma/`|<img src=x>.sql"]);
    expect(text).not.toMatch(/<img|`\|</);
  });
});

describe("前の変更の取り消し", () => {
  const script = resolve("scripts/ci/check-pr.mjs");
  let dir: string;
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
      { cwd: dir, encoding: "utf8", stdio: "pipe" },
    ).trim();
  const commit = (files: Record<string, string>) => {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    }
    git("add", "-A");
    git("commit", "-qm", "x");
    return git("rev-parse", "HEAD");
  };
  const check = (base: string) => {
    try {
      execFileSync("node", [script, base], { cwd: dir, stdio: "pipe" });
      return "合格";
    } catch {
      return "不合格";
    }
  };
  const TEST = "e2e/a.spec.ts";

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "guard-"));
    git("init", "-q", "-b", "main");
    git("config", "core.autocrlf", "false");
    commit({ "src/a.ts": "1\n", [TEST]: "old\n" });
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("そのまま取り消すなら通し、ほかの変更が混ざれば止める", () => {
    const feature = commit({ "src/a.ts": "2\n", [TEST]: "old\nnew\n" });
    const main = commit({ "src/b.ts": "later\n" });
    git("revert", "--no-edit", feature);
    expect(check(main)).toBe("合格");
    commit({ [TEST]: "\n" });
    expect(check(main)).toBe("不合格");
  }, 30_000);

  test("DB の変更は、ファイルを残した時だけ取り消せる", () => {
    const sql = "prisma/migrations/1/migration.sql";
    const feature = commit({
      [TEST]: "old\nnew\n",
      [sql]: 'ALTER TABLE "item" ADD COLUMN "a" TEXT;\n',
    });
    git("revert", "--no-edit", feature);
    expect(check(feature)).toBe("不合格");
    git("checkout", feature, "--", "prisma");
    commit({});
    expect(check(feature)).toBe("合格");
  }, 30_000);

  test("近くの行が後で変わっていても、そのままの取り消しは通す", () => {
    commit({ [TEST]: "1\n2\n3\n4\n5\n" });
    const feature = commit({ [TEST]: "1\n2\nx\n4\n5\n" });
    const main = commit({ [TEST]: "1\n2\nx\n4\ny\n" });
    commit({ [TEST]: "1\n2\n3\n4\ny\n" });
    expect(feature).not.toBe(main);
    expect(check(main)).toBe("合格");
  }, 30_000);

  test("テストを足して、ほかのテストを止める変更は止める", () => {
    const base = git("rev-parse", "HEAD");
    commit({ [TEST]: "old\ntest.skip(true);\n" });
    expect(check(base)).toBe("不合格");
  }, 30_000);

  // この検査に当たらないよう、つなげて作る
  const KEY = ["postgresql://user:", "pass", "@db.example.com/x"].join("");
  test("鍵は、後のコミットで消しても止める", () => {
    const base = git("rev-parse", "HEAD");
    commit({ "docs/a.md": `${KEY}\n` });
    expect(check(base)).toBe("不合格");
    commit({ "docs/a.md": "消した\n" });
    expect(check(base)).toBe("不合格");
  }, 30_000);

  test("ログインの鍵と、マージの時に入った鍵も止める", () => {
    const base = git("rev-parse", "HEAD");
    const secret = `BETTER_AUTH_SECRET=${"a1".repeat(16)}\n`;
    git("switch", "-qc", "other");
    commit({ "src/b.ts": "1\n" });
    git("switch", "-q", "main");
    commit({ "src/c.ts": "1\n" });
    git("merge", "-q", "--no-commit", "other");
    commit({ "docs/a.md": secret });
    expect(check(base)).toBe("不合格");
  }, 30_000);

  test("手元の接続先と、書き方の見本は、鍵にしない", () => {
    const base = git("rev-parse", "HEAD");
    const local = KEY.replace("db.example.com", "localhost:5432");
    const sample = KEY.replace("pass", "<パスワード>");
    commit({ "docs/a.md": `${local}\n${sample}\n` });
    expect(check(base)).toBe("合格");
  }, 30_000);

  test("理由は、1件1ファイルで書く", () => {
    const base = git("rev-parse", "HEAD");
    commit({ [TEST]: "changed\n" });
    expect(check(base)).toBe("不合格");
    commit({
      ".github/exceptions/a.json": JSON.stringify({
        file: TEST,
        reason: "確かめる動きが変わったため",
      }),
    });
    expect(check(base)).toBe("合格");
  }, 30_000);
});

test("PR の画像は、横長の画面だけ大きく載せる", () => {
  const dir = mkdtempSync(join(tmpdir(), "image-"));
  const png = (width: number, height: number) => {
    const head = Buffer.alloc(24);
    head.writeUInt32BE(width, 16);
    head.writeUInt32BE(height, 20);
    return head;
  };
  expect(listImages(dir, "u")).toBe("");
  writeFileSync(join(dir, "sp-a.after.png"), png(375, 812));
  writeFileSync(join(dir, "pc-a.before.png"), png(1440, 900));
  writeFileSync(join(dir, "pc-a.after.png"), png(1440, 900));
  writeFileSync(join(dir, "sp-broken.after.png"), Buffer.alloc(8));
  const text = listImages(dir, "u");
  rmSync(dir, { recursive: true });
  expect(text).toContain(
    '| スマホ sp-a | （新しい画面） | <img src="u/sp-a.after.png" width="300"> |',
  );
  expect(text).toContain("### PC pc-a");
  expect(text).toContain('<img src="u/pc-a.before.png" width="800">');
});
