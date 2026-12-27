import type { Page } from "@playwright/test";
import { CATALOG } from "../src/features/pantry/catalog";
import { expect, shot, test } from "./account";
import {
  allView,
  appTitle,
  button,
  candidate,
  firstFoods,
  openPantry,
  option,
  selecting,
  settled,
  tiles,
} from "./pantry";

/** Safari の表示の大きさ（WebKit の公表値） */
const OPEN = { width: 951, height: 585 };
const OPEN_PORTRAIT = { width: 669, height: 867 };
const CLOSED = { width: 382, height: 580 };
const CLOSED_LANDSCAPE = { width: 594, height: 368 };

const addButton = (page: Page) =>
  page.getByRole("button", { name: "食材を追加", exact: true });

test.beforeEach(async ({ page }) => {
  // 肉の後にも分類が続くよう、卵・乳製品までの候補を入れる
  const end = CATALOG.findIndex((c) => c.category === "大豆製品・こんにゃく");
  await openPantry(page, firstFoods(end));
});

test("開いて横にすると、一覧を見ながら状態を変えられる", async ({ page }) => {
  await tiles(page, "にんじん").tap();
  await option(page, "ない").tap();
  await expect(tiles(page, "だいこん")).toBeInViewport();
  await shot(page, "duo-item");
  await button(page, "決定").tap();
  await expect(button(page, "にんじん、ない")).toBeVisible();
});

test("食材が1つもない時の案内が、開いても閉じても画面に収まる", async ({
  page,
}) => {
  await openPantry(page);
  const next = page.getByText("右下の「＋」から");
  await expect(next).toBeInViewport({ ratio: 1 });
  await shot(page, "duo-empty");
  await page.setViewportSize(CLOSED_LANDSCAPE);
  await expect(next).toBeInViewport({ ratio: 1 });
});

test("登録のボタンが、画面に収まる", async ({ page }) => {
  await addButton(page).tap();
  await button(page, "候補にない食材を登録").tap();
  await expect(button(page, "登録して選ぶ")).toBeInViewport({ ratio: 1 });
  await shot(page, "duo-register");
});

test("何品選んでも、まとめて変える操作が画面に収まる", async ({ page }) => {
  const [first, ...rest] = firstFoods(8);
  // Shift を押しながらのクリックで、複数選択を始める
  await tiles(page, first).click({ modifiers: ["Shift"] });
  for (const name of rest) await tiles(page, name).tap();
  await expect(selecting(page, 8)).toBeVisible();
  await shot(page, "duo-multi");
  for (const name of ["決定", "一覧から外す", "選択をやめる"]) {
    await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  }
});

test("閉じて横にしても、操作が画面に収まる", async ({ page }) => {
  await page.setViewportSize(CLOSED_LANDSCAPE);
  await tiles(page, "にんじん").tap();
  for (const name of ["決定", "一覧から外す"]) {
    await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  }
});

test("開閉や回転をしても、見ていた品が画面に残る", async ({ page }) => {
  const meat = page
    .getByRole("navigation", { name: "分類" })
    .getByRole("button", { name: /^肉/ });
  const heading = page.getByRole("heading", { name: /^肉/ });
  await meat.tap();
  await settled(heading);
  await expect(heading).toBeInViewport();
  for (const [name, size] of Object.entries({
    CLOSED,
    OPEN_PORTRAIT,
    CLOSED_LANDSCAPE,
    OPEN,
  })) {
    await page.setViewportSize(size);
    await settled(heading);
    await shot(page, `duo-fold-${name}`);
    await expect(heading).toBeInViewport();
    await expect(meat).toHaveAttribute("aria-current", "true");
  }
});

test("左上のアプリ名を押すと、候補も検索も閉じて「すべて」に戻る", async ({
  page,
}) => {
  await page.getByLabel("在庫を探す").fill("ねぎ");
  await addButton(page).tap();
  await candidate(page, "冷凍うどん").tap();
  await appTitle(page).tap();
  await expect(page.getByLabel("在庫を探す")).toHaveValue("");
  await expect(allView(page)).toBeVisible();
  await expect(tiles(page, "にんじん")).toBeInViewport();
});

test.describe("開閉しても、途中の内容が残る", () => {
  test("変えかけの状態", async ({ page }) => {
    await tiles(page, "にんじん").tap();
    await option(page, "少ない").tap();
    await page.setViewportSize(CLOSED);
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(option(page, "少ない")).toBeChecked();
  });

  test("在庫の検索の語", async ({ page }) => {
    await page.getByLabel("在庫を探す").fill("ねぎ");
    await page.setViewportSize(CLOSED);
    const search = page.getByRole("dialog", { name: "在庫を探す" });
    await expect(search.getByRole("textbox")).toHaveValue("ねぎ");
    await page.setViewportSize(OPEN);
    await expect(page.getByLabel("在庫を探す")).toHaveValue("ねぎ");
  });

  test("候補の検索の語と、選んだ食材", async ({ page }) => {
    await addButton(page).tap();
    await page.getByLabel("候補から探す").fill("うどん");
    await candidate(page, "冷凍うどん").tap();
    await page.setViewportSize(CLOSED);
    await expect(page.getByLabel("候補から探す")).toHaveValue("うどん");
    await expect(button(page, "1品を追加")).toBeVisible();
  });

  test("登録の入力", async ({ page }) => {
    await addButton(page).tap();
    await button(page, "候補にない食材を登録").tap();
    await page.getByLabel("名前").fill("ゆず胡椒");
    await option(page, "少ない").tap();
    await page.setViewportSize(CLOSED);
    await expect(page.getByLabel("名前")).toHaveValue("ゆず胡椒");
    await expect(option(page, "少ない")).toBeChecked();
    await page.setViewportSize(OPEN);
    await expect(page.getByLabel("名前")).toHaveValue("ゆず胡椒");
  });
});

test.describe("開閉しても、「戻る」で1つずつ閉じる", () => {
  test("状態の選択", async ({ page }) => {
    await tiles(page, "にんじん").tap();
    await page.setViewportSize(CLOSED);
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("検索と、その上の状態の選択", async ({ page }) => {
    await page.getByLabel("在庫を探す").fill("ねぎ");
    await tiles(page, "たまねぎ").tap();
    await page.setViewportSize(CLOSED);
    const search = page.getByRole("dialog", { name: "在庫を探す" });
    await expect(page.getByRole("dialog", { name: "たまねぎ" })).toBeVisible();
    await page.goBack();
    await expect(search.getByRole("textbox")).toHaveValue("ねぎ");
    await page.goBack();
    await expect(search).toBeHidden();
  });

  test("登録と、その下の候補", async ({ page }) => {
    await addButton(page).tap();
    await page.getByLabel("候補から探す").fill("うどん");
    await button(page, "候補にない食材を登録").tap();
    await page.setViewportSize(CLOSED);
    await expect(page.getByLabel("名前")).toBeVisible();
    await page.setViewportSize(OPEN);
    await expect(page.getByLabel("名前")).toBeVisible();
    await page.goBack();
    await expect(page.getByLabel("候補から探す")).toHaveValue("うどん");
    await page.goBack();
    await expect(page.getByLabel("在庫を探す")).toHaveValue("");
  });
});

test("開き直した登録と候補には、前の入力が残らない", async ({ page }) => {
  const registerDialog = page.getByRole("dialog", {
    name: "候補にない食材を登録",
  });
  await addButton(page).tap();
  await page.getByLabel("候補から探す").fill("うどん");
  await button(page, "候補にない食材を登録").tap();
  await page.getByLabel("名前").fill("ゆず胡椒");
  await page.goBack();
  await button(page, "候補にない食材を登録").tap();
  await expect(page.getByLabel("名前")).toHaveValue("");
  await page.goBack();
  await expect(registerDialog).toBeHidden();
  await page.getByRole("button", { name: "やめる", exact: true }).tap();
  await addButton(page).tap();
  await expect(page.getByLabel("候補から探す")).toHaveValue("");
});
