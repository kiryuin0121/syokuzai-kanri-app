import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

/**
 * 書き方の基準（.agents/skills/write-code/SKILL.md）のうち、Biome で調べられないものを調べる。
 * 外れる理由がある時は、その行か、すぐ上の2行までに「基準の例外 5-1: 理由」と、10文字以上で書く。
 * 例外を増やす PR は、.github/exceptions.json にも理由を書き、kiryuin0121 の承認を得る
 */
type Rule = {
  /** 基準の番号 */
  id: string;
  message: string;
  files: RegExp;
  /** 違反している行の中身を返す */
  find: (text: string) => string[];
  /** 必ず見つけるべき書き方 */
  bad: string;
  /** 見つけてはいけない書き方 */
  good: string;
};

const SELF = /code-rules\.test\.ts$/;
const APP = /^src\/.*\.tsx?$/;
const SERVER = /^src\/features\/[^/]+\/server\.ts$/;
const E2E = /^e2e\/.*\.ts$/;
const TEST = /^(src|e2e)\/.*\.(test|spec)\.ts$/;

const matches = (pattern: RegExp) => (text: string) =>
  [...text.matchAll(pattern)].map((m) => m[0]);

/** 公開している関数を、1つずつの本文に分ける */
const exportsOf = (text: string) =>
  text
    .split(/^(?=export |\/\*\*|const |function |async function )/m)
    .filter((part) => /^export (?:async )?(?:const|function)/.test(part));

/** 開いたかっこに対応する所までの中身 */
function inParens(text: string, from: number) {
  let depth = 0;
  for (let at = from; at < text.length; at++) {
    if ("({[".includes(text[at])) depth++;
    if (")}]".includes(text[at]) && --depth === 0) return text.slice(from, at);
  }
  return text.slice(from);
}

/** DB の読み書きのうち、userId で絞っていない物 */
function unscopedQueries(text: string) {
  const calls = text.matchAll(/^.*\b(?:tx|prisma)\.\w+\.\w+(\().*/gm);
  return [...calls].flatMap((m) => {
    const open = m.index + m[0].indexOf("(", m[0].search(/\b(?:tx|prisma)\./));
    const args = inParens(text, open);
    // const where = { userId, ... } を渡す書き方は、すぐ上の定義も見る
    const where = /\bwhere\b(?!:)/.test(args)
      ? (text
          .slice(0, open)
          .match(/const where = \{.*/g)
          ?.at(-1) ?? "")
      : "";
    return /\buserId\b/.test(args + where) ? [] : [m[0]];
  });
}

/** 期待する値を1つも確かめていないテスト */
const emptyTests = (text: string) =>
  text
    .split(/^(?=\s*(?:test|it)(?:\.each\(.*?\))?\()/m)
    .filter(
      (part) => /^\s*(?:test|it)[.(]/.test(part) && !/\bexpect\b/.test(part),
    )
    .map((part) => part.trimStart().split("\n")[0]);

const rules: Rule[] = [
  {
    id: "1-1",
    message: '先頭に import "server-only" を書く',
    files: SERVER,
    find: (text) =>
      text.startsWith('import "server-only";') ? [] : [text.split("\n")[0]],
    bad: 'import { prisma } from "@/lib/prisma";',
    good: 'import "server-only";\nimport { prisma } from "@/lib/prisma";',
  },
  {
    id: "1-2",
    message: "公開する関数は、はじめの引数で userId を受け取り、本人の物に絞る",
    files: SERVER,
    find: matches(
      /^export (?:async )?(?:const|function) \w+\b(?! = (?:async )?\(\s*userId: string)(?!\(\s*userId: string).*/gm,
    ),
    bad: "export const getItem = (id: string) => read(id);",
    good: "export const getItem = (userId: string, id: string) => read(userId, id);",
  },
  {
    id: "1-2",
    message: "受け取った userId を、本文で必ず使う",
    files: SERVER,
    find: (text) =>
      exportsOf(text)
        .filter((part) => (part.match(/\buserId\b/g) ?? []).length < 2)
        .map((part) => part.split("\n")[0]),
    bad: "export const getAll = (userId: string) => read();",
    good: "export const getAll = (userId: string) => read(userId);",
  },
  {
    id: "1-2",
    message: "DB の読み書きは、1つずつ userId で絞る",
    files: SERVER,
    find: unscopedQueries,
    bad: "  const items = await tx.item.findMany();",
    good: "  const items = await tx.item.findMany({ where: { userId } });",
  },
  {
    id: "1-3",
    message:
      "API は @/lib/api の handler か getHandler で作る（ログインと入力を確かめる）",
    files: /^src\/app\/api\/(?!auth\/).*route\.ts$/,
    find: matches(
      /^export (?!const [A-Z]+ = (?:handler|getHandler)\().*(?:GET|POST|PUT|PATCH|DELETE).*/gm,
    ),
    bad: "export async function POST(request: Request) {",
    good: "export const POST = handler(addSchema, addItems);",
  },
  {
    id: "1-5",
    message: "NEXT_PUBLIC_ の値は src/env.ts だけで扱う",
    files: /^src\/(?!env\.ts$).*\.tsx?$/,
    find: matches(/^.*NEXT_PUBLIC_.*/gm),
    bad: "const key = process.env.NEXT_PUBLIC_KEY;",
    good: "const key = env.KEY;",
  },
  {
    id: "1-8",
    message: "SQL は $queryRaw`...` で書き、値をパラメーターで渡す",
    files: APP,
    find: matches(/^.*\$(?:query|execute)RawUnsafe.*/gm),
    bad: "await prisma.$queryRawUnsafe(sql);",
    good: "await prisma.$queryRaw`SELECT 1`;",
  },
  {
    id: "2-3",
    message:
      "ブラウザからの通信は features/*/state/api.ts にまとめ、Server Action を混ぜない",
    files: /^src\/(?!features\/[^/]+\/state\/api\.ts$).*\.tsx?$/,
    find: matches(/^.*(?:(?<![\w.])fetch\(|^["']use server["']).*/gm),
    bad: 'const res = await fetch("/api/items");',
    good: "const snapshot = await fetchSnapshot(signal);",
  },
  {
    id: "4-5",
    message: "store をモジュールの直下に作らず、関数の中で作る",
    files: APP,
    find: matches(/^(?:export )?const \w+ = create(?:Store)?(?:<|\().*/gm),
    bad: "export const useUi = create<State>()(() => ({}));",
    good: "export const createUi = () => {\n  const store = createStore<State>(() => ({}));",
  },
  {
    id: "5-1",
    message: "色は src/app/globals.css の @theme に定義する",
    files: APP,
    find: matches(
      /^.*(?:["'`[:]#[0-9a-fA-F]{3,8}\b|(?:rgb|hsl|oklch)a?\().*/gm,
    ),
    bad: '<p className="bg-[#f0f0f0]">',
    good: '<p className="bg-hover">',
  },
  {
    id: "5-3",
    message: "クラス名を組み立てず、完全な名前を値ごとに対応させる",
    files: /^src\/.*\.tsx$/,
    find: matches(
      /^.*\b(?:bg|text|border|outline|fill|stroke|shadow|rounded|[pm][trblxy]?|[wh]|size|gap|grid-cols|flex|top|left|right|bottom|z|opacity)-\[?\$\{.*/gm,
    ),
    // biome-ignore lint/suspicious/noTemplateCurlyInString: 調べる書き方の例
    bad: "className={`bg-${color}`}",
    good: "className={colors[color]}",
  },
  {
    id: "6-3",
    message: "何でも通る確認で済ませず、期待する値を確かめる",
    files: TEST,
    find: matches(/^.*\.(?:toBeDefined|toBeTruthy|toBeFalsy)\(\).*/gm),
    bad: "expect(item).toBeDefined();",
    good: 'expect(item.name).toBe("豆腐");',
  },
  {
    id: "6-3",
    message: "どのテストも、期待する値を1つ以上確かめる",
    files: TEST,
    find: emptyTests,
    bad: 'test("開く", async ({ page }) => {\n  await page.goto("/");\n});',
    good: 'test("足す", () => {\n  expect(add(1, 2)).toBe(3);\n});',
  },
  {
    id: "6-5",
    message: "getByRole や getByLabel など、利用者に見えるもので探す",
    files: E2E,
    find: matches(/^.*(?:getByTestId\(|\.locator\(\s*["'`]|\.\$\$?\().*/gm),
    bad: 'await page.locator(".tile").click();',
    good: 'await page.getByRole("button", { name: "追加" }).click();',
  },
];

/** 理由を書いて外れている行か */
function isExcused(text: string, found: string, id: string) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.includes(found.split("\n")[0]));
  return lines
    .slice(Math.max(0, at - 2), at + 1)
    .some((line) => new RegExp(`基準の例外 ${id}: .{10}`).test(line));
}

const violations = (rule: Rule, text: string) =>
  rule.find(text).filter((found) => !isExcused(text, found, rule.id));

const files = ["src", "e2e"]
  .flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: "utf8" }).map(
      (f) => `${dir}/${f.replaceAll("\\", "/")}`,
    ),
  )
  .filter((f) => /\.tsx?$/.test(f))
  // 悪い例を書いた、このファイル自身は除く
  .filter((f) => !f.startsWith("src/generated/") && !SELF.test(f))
  .map((path) => ({
    path,
    text: readFileSync(path, "utf8").replaceAll("\r\n", "\n"),
  }));

test("どの API も、ほかの人のデータに触れないことを確かめている", () => {
  const spec = readFileSync("e2e/isolation.spec.ts", "utf8");
  const missing = files.flatMap(({ path, text }) => {
    const api = path.match(/^src\/app(\/api\/(?!auth\/).*)\/route\.ts$/)?.[1];
    if (!api) return [];
    return [...text.matchAll(/^export const ([A-Z]+)/gm)]
      .map((m) => `["${m[1]}", "${api}"]`)
      .filter((endpoint) => !spec.includes(endpoint));
  });
  expect(missing).toEqual([]);
});

describe.each(rules)("基準 $id: $message", (rule) => {
  test("今のコードに、違反がない", () => {
    const targets = files.filter((f) => rule.files.test(f.path));
    expect(targets).not.toHaveLength(0);
    expect(
      targets.flatMap((f) =>
        violations(rule, f.text).map((line) => `${f.path}: ${line.trim()}`),
      ),
    ).toEqual([]);
  });

  test("違反を見つけ、正しい書き方は通す", () => {
    expect(violations(rule, rule.bad)).toHaveLength(1);
    expect(violations(rule, rule.good)).toEqual([]);
  });

  test("理由を書いた例外だけを通す", () => {
    const comment = `// 基準の例外 ${rule.id}:`;
    if (rule.id === "1-1") return;
    expect(
      violations(
        rule,
        `${comment} 端末に渡す値で、ほかの書き方ができない\n${rule.bad}`,
      ),
    ).toEqual([]);
    expect(violations(rule, `${comment} あ\n${rule.bad}`)).toHaveLength(1);
  });
});
