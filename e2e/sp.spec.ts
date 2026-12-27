import type { Page } from "@playwright/test";
import { expect, sent, shot, test } from "./account";
import {
  allView,
  appTitle,
  button,
  candidate,
  countReads,
  firstFoods,
  openPantry,
  option,
  selecting,
  settled,
  tiles,
  touch,
} from "./pantry";

const addScreen = (page: Page) =>
  page.getByRole("dialog", { name: "食材を追加" });
const registerScreen = (page: Page) =>
  page.getByRole("dialog", { name: "候補にない食材を登録" });
const allTiles = (page: Page) => tiles(page);

test.describe("出す品がない時", () => {
  test("食材が1つもなければ、追加のしかたを伝える", async ({ page }) => {
    await openPantry(page);
    await expect(page.getByText("まだ食材がありません")).toBeVisible();
    await expect(page.getByText("右下の「＋」から")).toBeInViewport();
  });

  test("最後の食材を外すと、追加のしかたを伝える", async ({ page }) => {
    await openPantry(page, ["豆腐"]);
    await expect(tiles(page, "豆腐")).toBeVisible();
    await expect(page.getByText("まだ食材がありません")).toBeHidden();
    await tiles(page, "豆腐").click();
    await button(page, "一覧から外す").click();
    await expect(page.getByText("まだ食材がありません")).toBeVisible();
  });

  test("買うものがなければ、何が出る所かを伝える", async ({ page }) => {
    await openPantry(page, ["豆腐"]);
    await button(page, "買うもの(0)").click();
    await expect(page.getByText("今、買うものはありません")).toBeVisible();
    await shot(page, "sp-empty-buy");
  });

  test("期限が近い食材がなければ、何が出る所かを伝える", async ({ page }) => {
    await openPantry(page, ["豆腐"]);
    await button(page, "期限(0)").click();
    await expect(page.getByText("期限が近い食材はありません")).toBeVisible();
    await shot(page, "sp-empty-due");
  });
});

test.describe("食材を加える", () => {
  test("候補から探して選び、まとめて加える", async ({ page }) => {
    await openPantry(page);
    await shot(page, "sp-0-empty");
    await button(page, "食材を追加").click();
    const add = addScreen(page);
    for (const name of ["にんじん", "キャベツ", "豆腐"]) {
      await add.getByLabel("候補から探す").fill(name);
      await candidate(page, name).click();
    }
    await add.getByLabel("候補から探す").fill("");
    await shot(page, "sp-1-add");
    await button(page, "3品を追加").click();
    await expect(add).toBeHidden();
    await expect(allTiles(page)).toHaveCount(3);
    await shot(page, "sp-3-list");
  });

  test("分類を選ばないと、候補にない食材を登録できない", async ({ page }) => {
    await openPantry(page);
    await button(page, "食材を追加").click();
    await button(page, "候補にない食材を登録").click();
    await button(page, "登録して選ぶ").click();
    await expect(page.getByText("分類を選んでください")).toBeVisible();
  });

  test("候補にない食材を、状態を付けて加える", async ({ page }) => {
    await openPantry(page);
    await button(page, "食材を追加").click();
    await button(page, "候補にない食材を登録").click();
    const register = registerScreen(page);
    await register.getByLabel("名前", { exact: true }).fill("ビーツ");
    await register.getByLabel("分類").selectOption({ index: 1 });
    await option(page, "少ない").click();
    await shot(page, "sp-2-register");
    await button(page, "登録して選ぶ").click();
    await expect(register).toBeHidden();
    await button(page, "1品を追加").click();
    await expect(button(page, "ビーツ、少ない")).toBeVisible();
    await expect(button(page, "買うもの(1)")).toBeVisible();
  });

  test("一覧の小分類の「＋」から、その分類の候補を開く", async ({ page }) => {
    await openPantry(page, ["鶏もも", "牛乳"]);
    await button(page, "鶏の食材を追加").click();
    await expect(candidate(page, "鶏むね")).toBeInViewport();
    await shot(page, "sp-plus");
    await candidate(page, "鶏むね").click();
    await button(page, "1品を追加").click();
    await expect(button(page, "鶏むね、ある")).toBeVisible();
    await shot(page, "sp-plus-list");
  });

  test("候補の小分類の「＋」から、その分類を選んだ登録を開く", async ({
    page,
  }) => {
    await openPantry(page);
    await button(page, "食材を追加").click();
    await button(page, "葉ものに食材を登録").click();
    await expect(registerScreen(page).getByLabel("分類")).toHaveValue(
      "野菜\n葉もの",
    );
  });
});

test.describe("状態を変える", () => {
  test("状態と期限を変え、通知を出す", async ({ page }) => {
    await openPantry(page, ["にんじん", "キャベツ"]);
    await button(page, "にんじん、ある").click();
    const sheet = page.getByRole("dialog");
    await option(page, "ない").click();
    await sheet.getByLabel(/^期限/).first().fill("2030-01-05");
    await shot(page, "sp-4-sheet");
    await button(page, "決定").click();
    await expect(page.getByText("にんじんを「ない」にしました")).toBeVisible();
    await expect(button(page, /^にんじん、ない、期限/)).toBeVisible();
    await shot(page, "sp-5-toast");
  });

  test("通知は、上へ払うと消える", async ({ page }) => {
    await openPantry(page, ["にんじん"]);
    await button(page, "にんじん、ある").click();
    await option(page, "ない").click();
    await button(page, "決定").click();
    const toast = page.getByText("にんじんを「ない」にしました");
    const [x, y] = await settled(toast);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 60, { steps: 6 });
    await page.mouse.up();
    await expect(toast).toBeHidden({ timeout: 1_000 });
  });

  test("変えた内容は、読み込み直しても残る", async ({ page }) => {
    await openPantry(page, ["にんじん"]);
    await button(page, "にんじん、ある").click();
    await option(page, "少ない").click();
    await button(page, "決定").click();
    await expect(button(page, "にんじん、少ない")).toBeVisible();
    await sent(page);
    await page.reload();
    await expect(button(page, "にんじん、少ない")).toBeVisible();
  });
});

test.describe("買う", () => {
  test.beforeEach(async ({ page }) => {
    await openPantry(page, [
      { name: "にんじん", state: "nai" },
      { name: "キャベツ", state: "suk" },
      "豆腐",
    ]);
    await button(page, "買うもの(2)").click();
    await expect(allTiles(page)).toHaveCount(2);
  });

  test("品を押すと「買った」になり、もう一度押すと戻る", async ({ page }) => {
    await button(page, "にんじん、ない").click();
    await expect(button(page, "にんじん、買った")).toBeVisible();
    await expect(button(page, "買うもの(1)")).toBeVisible();
    await shot(page, "sp-6-bought");
    await button(page, "にんじん、買った").click();
    await expect(button(page, "買うもの(2)")).toBeVisible();
    await expect(button(page, "買い物を終える")).toBeHidden();
  });

  test("買い物を終えると、買った品が「ある」になる", async ({ page }) => {
    await button(page, "にんじん、ない").click();
    await button(page, "買い物を終える").click();
    await expect(button(page, "にんじん、ある")).toBeVisible();
    await expect(button(page, "キャベツ、少ない")).toBeVisible();
  });

  test("なぞった品が「買った」になり、もう一度なぞると戻る", async ({
    page,
  }) => {
    const finger = await touch(page);
    const from = await settled(tiles(page, "キャベツ"));
    const to = await settled(tiles(page, "にんじん"));
    await finger.drag(from, to, button(page, "キャベツ、買った"));
    await expect(button(page, "買うもの(0)")).toBeVisible();
    await shot(page, "sp-10-buy-drag");
    await finger.drag(from, to, button(page, "キャベツ、少ない"));
    await expect(button(page, "買うもの(2)")).toBeVisible();
  });
});

test.describe("左上のアプリ名を押すと、「すべて」に戻る", () => {
  test("買うものの表示から", async ({ page }) => {
    await openPantry(page, [{ name: "にんじん", state: "nai" }, "豆腐"]);
    await button(page, "買うもの(1)").click();
    await expect(tiles(page)).toHaveCount(1);
    await appTitle(page).click();
    await expect(allView(page)).toBeVisible();
    await expect(tiles(page)).toHaveCount(2);
  });

  test("期限の表示から", async ({ page }) => {
    await openPantry(page, ["にんじん", "豆腐"]);
    await button(page, "期限(0)").click();
    await expect(tiles(page)).toHaveCount(0);
    await appTitle(page).click();
    await expect(allView(page)).toBeVisible();
    await expect(tiles(page)).toHaveCount(2);
  });

  test("一覧の下の方からは、先頭に戻る", async ({ page }) => {
    const names = firstFoods(40);
    await openPantry(page, names);
    await tiles(page, names[39]).scrollIntoViewIfNeeded();
    await expect(tiles(page, names[0])).not.toBeInViewport();
    await appTitle(page).click();
    await expect(tiles(page, names[0])).toBeInViewport({ ratio: 1 });
  });

  test("キーボードだけで", async ({ page }) => {
    await openPantry(page, ["にんじん"]);
    await button(page, "期限(0)").click();
    await expect(allView(page)).toBeHidden();
    // 前にある物へ、Tab で順に戻る
    await expect(async () => {
      await page.keyboard.press("Shift+Tab");
      await expect(appTitle(page)).toBeFocused({ timeout: 100 });
    }).toPass({ intervals: [0] });
    await page.keyboard.press("Enter");
    await expect(allView(page)).toBeVisible();
  });
});

test.describe("探す", () => {
  test("在庫の中から、名前に合う品を出す", async ({ page }) => {
    await openPantry(page, ["トマト", "にんじん"]);
    await button(page, "在庫を探す").click();
    const search = page.getByRole("dialog", { name: "在庫を探す" });
    await search.getByRole("textbox").fill("トマ");
    await expect(search.getByText("を含む 1品")).toBeVisible();
    await expect(
      search.getByRole("button", { name: /^トマト、/ }),
    ).toBeVisible();
    await shot(page, "sp-7-search");
  });

  test("検索の語を、候補の画面へ引き継ぐ", async ({ page }) => {
    await openPantry(page);
    await button(page, "在庫を探す").click();
    await page.getByRole("textbox", { name: "在庫を探す" }).fill("トマ");
    await button(page, /候補から/).click();
    await expect(addScreen(page).getByLabel("候補から探す")).toHaveValue(
      "トマ",
    );
  });

  test("ブラウザの「戻る」で、重なった画面を1つずつ閉じる", async ({
    page,
  }) => {
    await openPantry(page);
    await button(page, "在庫を探す").click();
    const search = page.getByRole("dialog", { name: "在庫を探す" });
    await search.getByRole("textbox").fill("トマ");
    await button(page, /候補から/).click();
    await expect(addScreen(page)).toBeVisible();
    await page.goBack();
    await expect(addScreen(page)).toBeHidden();
    await expect(search).toBeVisible();
    await page.goBack();
    await expect(search).toBeHidden();
  });
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  const reduce = reducedMotion === "reduce";
  test(`動きを減らす設定が${reduce ? "あれば、分類のタブはすぐに" : "なければ、分類のタブは滑らかに"}動く`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await openPantry(page);
    await button(page, "食材を追加").click();
    await settled(addScreen(page));
    const tabs = page
      .getByRole("navigation", { name: "分類" })
      .getByRole("button");
    const places = await tabs.last().evaluate(async (tab: HTMLElement) => {
      tab.click();
      const seen = new Set<number>();
      for (let n = 0; n < 40; n++) {
        await new Promise(requestAnimationFrame);
        seen.add(tab.getBoundingClientRect().left);
      }
      return seen.size;
    });
    if (reduce) expect(places).toBeLessThanOrEqual(2);
    else expect(places).toBeGreaterThan(2);
  });
}

test("左右のスワイプで、前後の分類へ移る", async ({ page }) => {
  await openPantry(page);
  await button(page, "食材を追加").click();
  const tabs = page.getByRole("navigation", { name: "分類" });
  const first = tabs.getByRole("button").first();
  const second = tabs.getByRole("button").nth(1);
  await settled(addScreen(page));
  await expect(first).toHaveAttribute("aria-current", "true");
  const finger = await touch(page);
  await finger.drag([300, 400], [100, 400]);
  await expect(second).toHaveAttribute("aria-current", "true");
  await finger.drag([100, 400], [300, 400]);
  await expect(first).toHaveAttribute("aria-current", "true");
});

test("候補を長押ししてからなぞると、続けて選べる", async ({ page }) => {
  await openPantry(page);
  await button(page, "食材を追加").click();
  const names = firstFoods(4);
  const from = await settled(candidate(page, names[0]));
  const to = await settled(candidate(page, names[3]));
  const finger = await touch(page);
  await finger.drag(from, to, button(page, "1品を追加"));
  await expect(button(page, "4品を追加")).toBeVisible();
});

test.describe("一覧でまとめて選ぶ", () => {
  const names = firstFoods(4);

  /** 先頭から3品を、長押ししてなぞる */
  const selectThree = async (page: Page) => {
    const from = await settled(tiles(page, names[0]));
    const to = await settled(tiles(page, names[2]));
    const finger = await touch(page);
    await finger.drag(from, to, selecting(page, 1));
    await expect(selecting(page, 3)).toBeVisible();
  };

  test.beforeEach(async ({ page }) => {
    await openPantry(page, names);
  });

  test("選んでいる間は、押すと選択が切り替わる", async ({ page }) => {
    await selectThree(page);
    await tiles(page, names[3]).click();
    await expect(selecting(page, 4)).toBeVisible();
    await tiles(page, names[3]).click();
    await expect(selecting(page, 3)).toBeVisible();
    await shot(page, "sp-8-multi");
  });

  test("選んだ品の状態を、まとめて変える", async ({ page }) => {
    await selectThree(page);
    await button(page, "状態を変える").click();
    await option(page, "ない").click();
    await shot(page, "sp-9-multi-sheet");
    await button(page, "決定").click();
    await expect(page.getByText("3品を「ない」にしました")).toBeVisible();
    await expect(button(page, "買うもの(3)")).toBeVisible();
    await expect(button(page, "選択をやめる")).toBeHidden();
  });

  test("選んだ品をまとめて外し、元に戻す", async ({ page }) => {
    await selectThree(page);
    await button(page, "一覧から外す").click();
    await expect(page.getByText("3品を一覧から外しました")).toBeVisible();
    await expect(allTiles(page)).toHaveCount(1);
    await button(page, "元に戻す").click();
    await expect(allTiles(page)).toHaveCount(4);
  });

  test("長押ししてから下へなぞっても、同期が始まらない", async ({ page }) => {
    const [x, y] = await settled(tiles(page, names[0]));
    const finger = await touch(page);
    await finger.start([x, y]);
    await expect(selecting(page, 1)).toBeVisible();
    await finger.move([x, y], [x, y + 60]);
    await expect(page.getByText("引っ張って同期")).toBeHidden();
    await expect(page.getByText("指を離すと同期します")).toBeHidden();
    await finger.end();
    await expect(selecting(page, 1)).toBeVisible();
  });
});

test.describe("一覧を下へ引っ張る", () => {
  const pull = async (page: Page) => {
    const finger = await touch(page);
    await finger.start([180, 250]);
    await finger.move([180, 250], [180, 430]);
    await expect(page.getByText("指を離すと同期します")).toBeVisible();
    await finger.end();
  };
  const latest = (page: Page) => page.getByText("最新の状態です");

  test("読んでから10秒たっていれば、読み直す", async ({ page }) => {
    await page.clock.install();
    await openPantry(page);
    const count = countReads(page);
    await page.clock.fastForward(11_000);
    await pull(page);
    await expect(page.getByText("同期しています")).toBeVisible();
    await expect(latest(page)).toBeVisible();
    await expect(latest(page)).toBeHidden();
    expect(count.reads).toBe(1);
  });

  test("読んだばかりなら、通信せずに伝える", async ({ page }) => {
    await openPantry(page);
    const count = countReads(page);
    await pull(page);
    await expect(latest(page)).toBeVisible();
    expect(count.reads).toBe(0);
  });
});
