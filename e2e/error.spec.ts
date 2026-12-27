import type { Page } from "@playwright/test";
import { expect, shot, test } from "./account";
import { button, openPantry, tiles } from "./pantry";

const DETAIL = "画面に出してはいけない詳しい内容";

/** 画面の大きさを調べる所を壊し、描画を必ず失敗させる */
const breakScreen = (page: Page) =>
  page.addInitScript((detail) => {
    const original = window.matchMedia.bind(window);
    Object.assign(window, { broken: true });
    window.matchMedia = (query) => {
      if ("broken" in window && window.broken) throw new Error(detail);
      return original(query);
    };
  }, DETAIL);
const repair = (page: Page) =>
  page.evaluate(() => void Object.assign(window, { broken: false }));

test.beforeEach(async ({ page }) => {
  await openPantry(page, ["にんじん"]);
  await breakScreen(page);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "画面を表示できませんでした" }),
  ).toBeVisible();
});

test("描画に失敗したら、詳しい内容を出さずに伝える", async ({ page }, info) => {
  // 開発時は Next.js が別の枠に詳しい内容を出すので、アプリの画面だけを見る
  const screen = page
    .getByRole("alert")
    .filter({ hasText: "画面を表示できませんでした" });
  await expect(screen).toBeVisible();
  await expect(screen).not.toContainText(DETAIL);
  await shot(page, `${info.project.name}-error`);
});

test("原因がなくなれば、「もう一度読み込む」で元の画面に戻る", async ({
  page,
}) => {
  await repair(page);
  await button(page, "もう一度読み込む").click();
  await expect(tiles(page, "にんじん")).toBeVisible();
});
