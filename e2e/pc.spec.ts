import type { Page } from "@playwright/test";
import { expect, sent, shot, test } from "./account";
import {
  allView,
  appTitle,
  button,
  candidate,
  countReads,
  drag,
  firstFoods,
  openPantry,
  option,
  selecting,
  settled,
  tiles,
} from "./pantry";

const registerDialog = (page: Page) =>
  page.getByRole("dialog", { name: "候補にない食材を登録" });
/** カーソルを乗せて出る丸で、複数選択を始める */
const mark = async (page: Page, name: string) => {
  await tiles(page, name).hover();
  await button(page, `${name}を選ぶ`).click();
};

test.describe("出す品がない時", () => {
  test("食材が1つもなければ、追加のしかたを伝える", async ({ page }) => {
    await openPantry(page);
    await expect(page.getByText("まだ食材がありません")).toBeVisible();
    await expect(page.getByText("右下の「＋」から")).toBeInViewport();
  });

  test("検索で見つからない時は、一覧が空の時の文を出さない", async ({
    page,
  }) => {
    await openPantry(page);
    await page.getByLabel("在庫を探す").fill("にん");
    await expect(page.getByText("を含む 0品")).toBeVisible();
    await expect(page.getByText("まだ食材がありません")).toBeHidden();
  });
});

test.describe("食材を加える", () => {
  test("候補から探して選び、まとめて加える", async ({ page }) => {
    await openPantry(page);
    await shot(page, "pc-0-empty");
    await button(page, "食材を追加").click();
    for (const name of ["にんじん", "キャベツ", "豆腐", "牛乳"]) {
      await page.getByLabel("候補から探す").fill(name);
      await candidate(page, name).click();
    }
    await button(page, "検索をやめる").click();
    await shot(page, "pc-1-add");
    await button(page, "4品を追加").click();
    await expect(tiles(page)).toHaveCount(4);
    await shot(page, "pc-3-list");
  });

  test("小分類の「＋」から、その分類で登録する", async ({ page }) => {
    await openPantry(page);
    await button(page, "食材を追加").click();
    await button(page, "葉ものに食材を登録").click();
    const register = registerDialog(page);
    await expect(register.getByLabel("分類")).toHaveValue("野菜\n葉もの");
    await shot(page, "pc-10-register");
    await register.getByLabel("名前", { exact: true }).fill("つるむらさき");
    await button(page, "登録して選ぶ").click();
    await expect(register).toBeHidden();
    await shot(page, "pc-11-registered");
    await button(page, "1品を追加").click();
    await expect(button(page, "つるむらさき、ある")).toBeVisible();
  });

  test("候補を開き直すと、前に選んだ食材は残らない", async ({ page }) => {
    await openPantry(page, ["豆腐"]);
    const add = page.getByRole("button", { name: "食材を追加", exact: true });
    await add.click();
    await candidate(page, "にんじん").click();
    await expect(button(page, "1品を追加")).toBeVisible();
    await button(page, "やめる").click();
    // 状態の欄を開いたまま、候補を開く
    await tiles(page, "豆腐").click();
    await add.click();
    await expect(
      page.getByRole("button", { name: "追加", exact: true }),
    ).toBeDisabled();
  });

  test("一覧の小分類の「＋」から、その分類の候補を開く", async ({ page }) => {
    await openPantry(page, ["鶏もも", "牛乳"]);
    await button(page, "鶏の食材を追加").click();
    await expect(candidate(page, "鶏むね")).toBeInViewport();
    // 止まる位置が数ピクセル変わるので、画像を見比べられるよう、位置をそろえる
    await candidate(page, "鶏むね").evaluate((tile) =>
      tile.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await shot(page, "pc-plus");
    await candidate(page, "鶏むね").click();
    await button(page, "1品を追加").click();
    await expect(button(page, "鶏むね、ある")).toBeVisible();
    await shot(page, "pc-plus-list");
  });
});

test.describe("1品を変える", () => {
  test.beforeEach(({ page }) => openPantry(page, ["にんじん", "豆腐"]));

  test("Esc で、保存せずに閉じる", async ({ page }) => {
    await tiles(page, "にんじん").click();
    await option(page, "ない").click();
    await shot(page, "pc-4-item");
    await page.keyboard.press("Escape");
    await expect(button(page, "決定")).toBeHidden();
    await expect(button(page, "にんじん、ある")).toBeVisible();
  });

  test("一覧から外す", async ({ page }) => {
    await tiles(page, "豆腐").click();
    await button(page, "一覧から外す").click();
    await expect(tiles(page, "豆腐")).toBeHidden();
    await expect(tiles(page, "にんじん")).toBeVisible();
  });

  test("検索すると、名前に合う品だけを出す", async ({ page }) => {
    await page.getByLabel("在庫を探す").fill("にん");
    await expect(page.getByText("を含む 1品")).toBeVisible();
    await expect(tiles(page)).toHaveCount(1);
    await shot(page, "pc-7-search");
  });
});

test.describe("まとめて変える", () => {
  test.beforeEach(async ({ page }) => {
    await openPantry(page, ["にんじん", "キャベツ", "豆腐"]);
    await mark(page, "にんじん");
    await tiles(page, "豆腐").click();
    await expect(selecting(page, 2)).toBeVisible();
  });

  test("選んだ品の状態を変え、元に戻す", async ({ page }) => {
    await option(page, "ない").click();
    await shot(page, "pc-5-multi");
    await button(page, "決定").click();
    await expect(page.getByText("2品を「ない」にしました")).toBeVisible();
    await expect(button(page, "買うもの(2)")).toBeVisible();
    await shot(page, "pc-6-saved");
    await button(page, "元に戻す").click();
    await expect(button(page, "買うもの(0)")).toBeVisible();
  });

  test("期限の違う品をまとめて変えても、期限はそのまま残る", async ({
    page,
  }) => {
    await openPantry(page, [
      { name: "にんじん", due: "2030-01-05" },
      { name: "豆腐", due: "2030-02-01", state: "suk" },
      "キャベツ",
    ]);
    await mark(page, "にんじん");
    for (const name of ["豆腐", "キャベツ"]) await tiles(page, name).click();
    await option(page, "ない").click();
    await button(page, "決定").click();
    await sent(page);
    await page.reload();
    await expect(button(page, "にんじん、ない、期限 1/5")).toBeVisible();
    await expect(button(page, "豆腐、ない、期限 2/1")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "キャベツ、ない", exact: true }),
    ).toBeVisible();
  });

  test("期限の違う品をまとめて変えた後、元に戻す", async ({ page }) => {
    await openPantry(page, [
      { name: "にんじん", due: "2030-01-05" },
      { name: "豆腐", due: "2030-02-01", state: "suk" },
    ]);
    await mark(page, "にんじん");
    await tiles(page, "豆腐").click();
    await option(page, "ない").click();
    await button(page, "決定").click();
    await button(page, "元に戻す").click();
    await sent(page);
    await page.reload();
    await expect(button(page, "にんじん、ある、期限 1/5")).toBeVisible();
    await expect(button(page, "豆腐、少ない、期限 2/1")).toBeVisible();
  });

  test("選んだ品を外し、元に戻す", async ({ page }) => {
    await button(page, "一覧から外す").click();
    await expect(page.getByText("2品を一覧から外しました")).toBeVisible();
    await expect(tiles(page)).toHaveCount(1);
    await button(page, "元に戻す").click();
    await expect(tiles(page)).toHaveCount(3);
  });

  test("選択をやめる", async ({ page }) => {
    await button(page, "選択をやめる").click();
    await expect(button(page, "選択をやめる")).toBeHidden();
  });
});

test("通信できない間の変更は、つながった後に送る", async ({ page }) => {
  await openPantry(page);
  await button(page, "食材を追加").click();
  await candidate(page, "にんじん").click();
  await page.route("**/api/items", (r) => r.abort());
  await button(page, "1品を追加").click();
  await expect(button(page, "にんじん、ある")).toBeVisible();
  const alert = button(page, "同期できません");
  await expect(alert).toBeVisible({ timeout: 30_000 });
  await shot(page, "pc-8-failed");
  await page.unroute("**/api/items");
  await alert.click();
  await expect(alert).toBeHidden();
  await sent(page);
  await page.reload();
  await expect(button(page, "にんじん、ある")).toBeVisible();
});

test.describe("買う", () => {
  test.beforeEach(async ({ page }) => {
    await openPantry(page, [{ name: "にんじん", state: "nai" }, "豆腐"]);
    await button(page, "買うもの(1)").click();
  });

  test("品を押して買い、買い物を終える", async ({ page }) => {
    await expect(button(page, "買い物を終える")).toBeHidden();
    await button(page, "にんじん、ない").click();
    await expect(button(page, "にんじん、買った")).toBeVisible();
    await shot(page, "pc-12-bought");
    await button(page, "買い物を終える").click();
    await expect(button(page, "買い物を終える")).toBeHidden();
    await expect(button(page, "にんじん、ある")).toBeVisible();
  });

  test("買うものの表示では、通知を出さない", async ({ page }) => {
    await button(page, "すべて").click();
    await tiles(page, "豆腐").click();
    await option(page, "少ない").click();
    await button(page, "決定").click();
    await expect(button(page, "元に戻す")).toBeVisible();
    await button(page, "買うもの(2)").click();
    await expect(button(page, "元に戻す")).toBeHidden({ timeout: 1_000 });
    await button(page, "にんじん、ない").click();
    await expect(button(page, "にんじん、買った")).toBeVisible();
    await expect(button(page, "元に戻す")).toBeHidden();
  });
});

test("候補を、Shift を押しながらドラッグして選ぶ", async ({ page }) => {
  await openPantry(page);
  await button(page, "食材を追加").click();
  const names = firstFoods(4);
  const from = await settled(candidate(page, names[0]));
  const to = await settled(candidate(page, names[3]));
  await page.keyboard.down("Shift");
  await drag(page, from, to);
  await page.keyboard.up("Shift");
  await expect(button(page, "4品を追加")).toBeVisible();
});

test.describe("一覧を続けて選ぶ", () => {
  const names = firstFoods(4);
  const ends = async (page: Page) =>
    [
      await settled(tiles(page, names[0])),
      await settled(tiles(page, names[2])),
    ] as const;

  test.beforeEach(({ page }) => openPantry(page, names));

  test("Shift を押しながらドラッグし、クリックで足す", async ({ page }) => {
    const [from, to] = await ends(page);
    await page.keyboard.down("Shift");
    await drag(page, from, to);
    await expect(selecting(page, 3)).toBeVisible();
    await tiles(page, names[3]).click();
    await page.keyboard.up("Shift");
    await expect(selecting(page, 4)).toBeVisible();
    await shot(page, "pc-13-drag");
  });

  test("長押ししてから、なぞる", async ({ page }) => {
    const [from, to] = await ends(page);
    await drag(page, from, to, selecting(page, 1));
    await expect(selecting(page, 3)).toBeVisible();
  });

  test("短く押した時は、状態の選択を開く", async ({ page }) => {
    await tiles(page, names[0]).click();
    await expect(button(page, "決定")).toBeVisible();
    await expect(button(page, "選択をやめる")).toBeHidden();
  });
});

test("買うものをなぞると「買った」になり、もう一度なぞると戻る", async ({
  page,
}) => {
  const names = firstFoods(3);
  await openPantry(
    page,
    names.map((name) => ({ name, state: "nai" as const })),
  );
  await button(page, "買うもの(3)").click();
  const from = await settled(tiles(page, names[0]));
  const to = await settled(tiles(page, names[2]));
  await drag(page, from, to, button(page, `${names[0]}、買った`));
  await expect(button(page, "買うもの(0)")).toBeVisible();
  await page.keyboard.down("Shift");
  await drag(page, from, to);
  await page.keyboard.up("Shift");
  await expect(button(page, "買うもの(3)")).toBeVisible();
});

test("まとめて変える操作は、選ぶ品が増えると下がり、下端で止まる", async ({
  page,
}) => {
  const names = firstFoods(12);
  await openPantry(page, names);
  const submit = button(page, "決定");
  const top = async () => (await settled(submit))[1];

  await tiles(page, names[0]).click({ modifiers: ["Shift"] });
  await expect(selecting(page, 1)).toBeVisible();
  const few = await top();
  await shot(page, "pc-14-multi-few");
  for (const name of names.slice(1, 10)) await tiles(page, name).click();
  await expect(selecting(page, 10)).toBeVisible();
  const stuck = await top();
  expect(stuck).toBeGreaterThan(few + 100);
  for (const name of names.slice(10)) await tiles(page, name).click();
  await expect(selecting(page, 12)).toBeVisible();
  expect(await top()).toBeCloseTo(stuck, 0);
  await shot(page, "pc-15-multi-many");
  await expect(submit).toBeInViewport({ ratio: 1 });
  // 最後に選んだ品が見えている
  await expect(
    page
      .getByRole("region", { name: "状態を変える" })
      .getByRole("listitem")
      .last(),
  ).toBeInViewport({ ratio: 0.9 });
});

test("設定から QR コードを開き、閉じると設定に戻る", async ({ page }) => {
  await openPantry(page);
  await button(page, "設定").click();
  await button(page, "QR コードを表示").click();
  const dialog = page.getByRole("dialog", { name: "スマホで開く" });
  await expect(
    dialog.getByRole("img", { name: "スマホで開くための QR コード" }),
  ).toBeVisible();
  await shot(page, "pc-9-qr");
  await dialog.getByRole("button", { name: "閉じる" }).click();
  await expect(page.getByRole("dialog", { name: "設定" })).toBeVisible();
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
    const names = firstFoods(80);
    await openPantry(page, names);
    await tiles(page, names[79]).scrollIntoViewIfNeeded();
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

  test("検索中なら、語を消す", async ({ page }) => {
    await openPantry(page, ["にんじん", "豆腐"]);
    await button(page, "期限(0)").click();
    await page.getByLabel("在庫を探す").fill("にん");
    await expect(tiles(page)).toHaveCount(1);
    await appTitle(page).click();
    await expect(page.getByLabel("在庫を探す")).toHaveValue("");
    await expect(allView(page)).toBeVisible();
    await expect(tiles(page)).toHaveCount(2);
  });

  test("状態を変えている途中なら、保存せずに閉じる", async ({ page }) => {
    await openPantry(page, ["にんじん"]);
    await tiles(page, "にんじん").click();
    await option(page, "ない").click();
    await appTitle(page).click();
    await expect(button(page, "決定")).toBeHidden();
    await expect(button(page, "にんじん、ある")).toBeVisible();
  });

  test("食材を追加している途中なら、加えずに閉じる", async ({ page }) => {
    await openPantry(page, ["豆腐"]);
    await button(page, "買うもの(0)").click();
    await page.getByRole("button", { name: "食材を追加", exact: true }).click();
    await candidate(page, "にんじん").click();
    await expect(button(page, "1品を追加")).toBeVisible();
    await appTitle(page).click();
    await expect(page.getByLabel("在庫を探す")).toBeVisible();
    await expect(allView(page)).toBeVisible();
    await expect(tiles(page)).toHaveCount(1);
    await expect(tiles(page, "豆腐")).toBeVisible();
  });
});

test.describe("一覧の先頭で、さらに上へスクロールする", () => {
  const wheelUp = async (page: Page, times: number) => {
    for (let n = 0; n < times; n++) await page.mouse.wheel(0, -100);
  };
  const syncing = (page: Page) => page.getByText("同期しています");
  const latest = (page: Page) => page.getByText("最新の状態です");

  test.describe("読んでから10秒たった時", () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.install();
      await openPantry(page);
      await page.clock.fastForward(11_000);
      await page.mouse.move(600, 500);
    });

    test("少しだけなら、同期せずに元へ戻る", async ({ page }) => {
      const count = countReads(page);
      const hint = page.getByText("上にスクロールして同期");
      await wheelUp(page, 1);
      await expect(hint).toBeVisible();
      await expect(hint).toBeHidden();
      expect(count.reads).toBe(0);
    });

    test("続けると、読み直す", async ({ page }) => {
      const count = countReads(page);
      await wheelUp(page, 5);
      await expect(syncing(page)).toBeVisible();
      await expect(latest(page)).toBeVisible();
      await expect(latest(page)).toBeHidden();
      expect(count.reads).toBe(1);
    });
  });

  test("最新なら通信せずに伝え、続けている間は出したままにする", async ({
    page,
  }) => {
    await openPantry(page);
    const count = countReads(page);
    await page.mouse.move(600, 500);
    await wheelUp(page, 1);
    await expect(latest(page)).toBeVisible();
    await expect(syncing(page)).toBeHidden();
    // 1度だけの時に消える時間（1.2秒）を過ぎるまで続ける
    const until = Date.now() + 2_000;
    while (Date.now() < until) {
      await wheelUp(page, 1);
      await expect(latest(page)).toBeVisible();
    }
    await expect(latest(page)).toBeHidden();
    expect(count.reads).toBe(0);
  });
});
