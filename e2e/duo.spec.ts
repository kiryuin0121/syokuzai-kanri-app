import type { Page } from "@playwright/test";
import { CATALOG } from "../src/features/pantry/catalog";
import { expect, shot, test } from "./account";

/** Safari の表示の大きさ（WebKit の公表値） */
const OPEN = { width: 951, height: 585 };
const OPEN_PORTRAIT = { width: 669, height: 867 };
const CLOSED = { width: 382, height: 580 };
const CLOSED_LANDSCAPE = { width: 594, height: 368 };

test.beforeEach(async ({ page }) => {
  // 肉の後にも分類が続くよう、卵・乳製品までの候補を入れる
  const end = CATALOG.findIndex((c) => c.category === "大豆製品・こんにゃく");
  const items = CATALOG.slice(0, end).map(({ id, reading: _, ...c }) => ({
    ...c,
    id: crypto.randomUUID(),
    candidateId: id,
    state: "aru",
    due: null,
  }));
  const res = await page.request.post("/api/items", {
    data: {
      items,
      changeIds: items.map(() => crypto.randomUUID()),
      at: new Date().toISOString(),
    },
  });
  expect(res.ok()).toBe(true);
  await page.reload({ waitUntil: "networkidle" });
});

const item = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}、`) });

test("開いて横にすると3列になり、一覧を見ながら変えられる", async ({
  page,
}) => {
  await item(page, "にんじん").tap();
  const panel = page.getByRole("region", { name: "状態を変える" });
  await panel.getByRole("radio", { name: "ない", exact: true }).tap();
  await shot(page, "duo-item");
  await expect(item(page, "だいこん")).toBeInViewport();
  await panel.getByRole("button", { name: "決定" }).tap();
  await expect(
    page.getByRole("button", { name: "にんじん、ない" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "食材を追加", exact: true }).tap();
  await page.getByRole("button", { name: "候補にない食材を登録" }).tap();
  await expect(
    page.getByRole("button", { name: "登録して選ぶ" }),
  ).toBeInViewport({ ratio: 1 });
  await shot(page, "duo-register");
});

test("何品選んでも、まとめて変える操作が画面に収まる", async ({ page }) => {
  const tiles = page.locator("main [data-key]");
  const box = await tiles.nth(0).boundingBox();
  if (!box) throw new Error("品が見つかりません");
  // Shift を押しながらのクリックで、複数選択を始める
  await page.keyboard.down("Shift");
  await page.mouse.click(box.x + 40, box.y + 50);
  await page.keyboard.up("Shift");
  for (let n = 1; n < 8; n++) await tiles.nth(n).tap();
  await expect(
    page.getByRole("heading", { name: /8\s*品を選択中/ }),
  ).toBeVisible();
  await shot(page, "duo-multi");
  for (const name of ["決定", "一覧から外す", "選択をやめる"]) {
    await expect(page.getByRole("button", { name })).toBeInViewport({
      ratio: 1,
    });
  }
});

test("開閉や回転をしても、見ていた品が画面に残る", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "分類" });
  await nav.getByRole("button", { name: /^肉/ }).tap();
  const heading = page.getByRole("heading", { name: /^肉/ });
  await expect(heading).toBeInViewport();
  await page.waitForTimeout(1_200);
  for (const [name, size] of Object.entries({
    CLOSED,
    OPEN_PORTRAIT,
    CLOSED_LANDSCAPE,
    OPEN,
  })) {
    await page.setViewportSize(size);
    await page.waitForTimeout(700);
    await shot(page, `duo-fold-${name}`);
    await expect(heading).toBeInViewport();
    await expect(nav.locator("[aria-current]")).toHaveText(/^肉/);
  }
});

test("開閉しても、入力の途中の内容と「戻る」の順が残る", async ({ page }) => {
  // 変えかけの状態
  await item(page, "にんじん").tap();
  await page.getByRole("radio", { name: "少ない" }).tap();
  await page.setViewportSize(CLOSED);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("radio", { name: "少ない" })).toBeChecked();
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();

  // 在庫の検索
  await page.setViewportSize(OPEN);
  await page.getByLabel("在庫を探す").fill("ねぎ");
  await item(page, "たまねぎ").tap();
  await page.setViewportSize(CLOSED);
  const search = page.getByRole("dialog", { name: "在庫を探す" });
  await expect(page.getByRole("dialog", { name: "たまねぎ" })).toBeVisible();
  await page.goBack();
  await expect(search.getByRole("textbox")).toHaveValue("ねぎ");
  await page.setViewportSize(OPEN);
  await expect(page.getByLabel("在庫を探す")).toHaveValue("ねぎ");
  await page.setViewportSize(CLOSED);
  await page.goBack();
  await expect(search).toBeHidden();

  // 候補の検索、選んだ品、登録の入力
  await page.getByRole("button", { name: "食材を追加", exact: true }).tap();
  await page.getByLabel("候補から探す").fill("うどん");
  await page.getByRole("button", { name: "冷凍うどん", exact: true }).tap();
  await page.getByRole("button", { name: "候補にない食材を登録" }).tap();
  await page.getByLabel("名前").fill("ゆず胡椒");
  await page.setViewportSize(OPEN);
  await expect(page.getByLabel("名前")).toHaveValue("ゆず胡椒");
  await page.goBack();
  await expect(page.getByLabel("候補から探す")).toHaveValue("うどん");
  await expect(page.getByRole("button", { name: "1品を追加" })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("在庫を探す")).toHaveValue("");
});

test("閉じて横にしても、操作が画面に収まる", async ({ page }) => {
  await page.setViewportSize(CLOSED_LANDSCAPE);
  await item(page, "にんじん").tap();
  for (const name of ["決定", "一覧から外す"]) {
    await expect(page.getByRole("button", { name })).toBeInViewport({
      ratio: 1,
    });
  }
});
