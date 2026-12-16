import { expect, shot, test } from "./account";

test("加える・選ぶ・まとめて変える・検索・元に戻す", async ({ page }) => {
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  await shot(page, "pc-0-empty");

  await button("食材を追加").click();
  for (const name of ["にんじん", "キャベツ", "豆腐", "牛乳"]) {
    await page.getByLabel("候補から探す").fill(name);
    await page.getByRole("button", { name, exact: true }).click();
  }
  await button("検索をやめる").click();
  await shot(page, "pc-1-add");
  await button("候補にない食材を登録").click();
  const register = page.getByRole("dialog", { name: "候補にない食材を登録" });
  await register.getByLabel("名前", { exact: true }).fill("ビーツ");
  await register.getByLabel("分類").selectOption({ index: 1 });
  await shot(page, "pc-2-register");
  await register.getByRole("button", { name: "登録して選ぶ" }).click();
  await button("5品を追加").click();
  await expect(button("ビーツ、ある")).toBeVisible();
  await shot(page, "pc-3-list");

  // 状態の選択は、Esc で保存せずに閉じる
  await button("にんじん、ある").click();
  await page.getByRole("radio", { name: "ない", exact: true }).click();
  await shot(page, "pc-4-item");
  await page.keyboard.press("Escape");
  await expect(button("決定")).toBeHidden();
  await expect(button("にんじん、ある")).toBeVisible();

  // 複数選択
  await button("にんじん、ある").hover();
  await button("にんじんを選ぶ").click();
  await button("豆腐、ある").click();
  await expect(
    page.getByRole("heading", { name: /2\s*品を選択中/ }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "ない", exact: true }).click();
  await shot(page, "pc-5-multi");
  await button("決定").click();
  await expect(button("買うもの(2)")).toBeVisible();
  await expect(page.getByText("2品を「ない」にしました")).toBeVisible();
  await shot(page, "pc-6-saved");
  await button("元に戻す").click();
  await expect(button("買うもの(0)")).toBeVisible();

  // 選択をやめる
  await button("にんじん、ある").hover();
  await button("にんじんを選ぶ").click();
  await button("選択をやめる").click();
  await expect(button("選択をやめる")).toBeHidden();

  // 複数選択した品を、まとめて外す
  await button("にんじん、ある").hover();
  await button("にんじんを選ぶ").click();
  await button("豆腐、ある").click();
  await button("一覧から外す").click();
  await expect(page.getByText("2品を一覧から外しました")).toBeVisible();
  await expect(button("にんじん、ある")).toBeHidden();
  await expect(button("豆腐、ある")).toBeHidden();
  await expect(button("キャベツ、ある")).toBeVisible();
  await button("元に戻す").click();
  await expect(button("にんじん、ある")).toBeVisible();
  await expect(button("豆腐、ある")).toBeVisible();

  // 検索
  await page.getByLabel("在庫を探す").fill("にん");
  await expect(page.getByText("を含む 1品")).toBeVisible();
  await shot(page, "pc-7-search");
  await button("検索をやめる").click();

  // 一覧から外す
  await button("ビーツ、ある").click();
  await button("一覧から外す").click();
  await expect(button("ビーツ、ある")).toBeHidden();
});

test("通信できない間の変更は、つながった後に送る", async ({ page }) => {
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  await button("食材を追加").click();
  await page.getByRole("button", { name: "にんじん", exact: true }).click();
  await page.route("**/api/items", (r) => r.abort());
  await button("1品を追加").click();
  await expect(button("にんじん、ある")).toBeVisible();
  await expect(button("同期できません")).toBeVisible({ timeout: 30_000 });
  await shot(page, "pc-8-failed");
  await page.unroute("**/api/items");
  await button("同期できません").click();
  await expect(button("同期できません")).toBeHidden();
  await page.reload();
  await expect(button("にんじん、ある")).toBeVisible();
});

test("買うものを押して買い、買い物を終える", async ({ page }) => {
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  await button("食材を追加").click();
  await page.getByRole("button", { name: "にんじん", exact: true }).click();
  await button("1品を追加").click();
  await button("にんじん、ある").click();
  await page.getByRole("radio", { name: "ない", exact: true }).click();
  await button("決定").click();
  await expect(button("元に戻す")).toBeVisible();

  // 買うものの表示では、通知を出さない
  await button("買うもの(1)").click();
  await expect(button("元に戻す")).toBeHidden({ timeout: 1_000 });
  await expect(button("買い物を終える")).toBeHidden();
  await button("にんじん、ない").click();
  await expect(button("にんじん、買った")).toBeVisible();
  await expect(button("元に戻す")).toBeHidden();
  await shot(page, "pc-12-bought");
  await button("買い物を終える").click();
  await expect(button("買い物を終える")).toBeHidden();
  await expect(button("にんじん、ある")).toBeVisible();
});

test("Shift を押しながらドラッグして、続けて選ぶ", async ({ page }) => {
  await page.getByRole("button", { name: "食材を追加" }).click();
  await page.waitForTimeout(800);
  const tiles = page.locator("main [data-key]");
  const from = await tiles.nth(0).boundingBox();
  const to = await tiles.nth(3).boundingBox();
  if (!from || !to) throw new Error("品が見つかりません");
  await page.keyboard.down("Shift");
  await page.mouse.move(from.x + 50, from.y + 60);
  await page.mouse.down();
  await page.mouse.move(to.x + 50, to.y + 60, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await page.getByRole("button", { name: "4品を追加" }).click();

  // 一覧でも、ドラッグと、Shift を押しながらのクリックで選ぶ
  await page.waitForTimeout(1_000);
  const list = page.locator("main [data-key]");
  await expect(list).toHaveCount(4);
  const first = await list.nth(0).boundingBox();
  const third = await list.nth(2).boundingBox();
  const fourth = await list.nth(3).boundingBox();
  if (!first || !third || !fourth) throw new Error("品が見つかりません");
  const count = (n: number) =>
    page.getByRole("heading", { name: new RegExp(`${n}\\s*品を選択中`) });
  await page.keyboard.down("Shift");
  await page.mouse.move(first.x + 50, first.y + 60);
  await page.mouse.down();
  await page.mouse.move(third.x + 50, third.y + 60, { steps: 8 });
  await page.mouse.up();
  await expect(count(3)).toBeVisible();
  await page.mouse.click(fourth.x + 50, fourth.y + 60);
  await page.keyboard.up("Shift");
  await expect(count(4)).toBeVisible();
  await shot(page, "pc-13-drag");

  // Shift がなくても、長押ししてからなぞると選べる
  await page.getByRole("button", { name: "選択をやめる" }).click();
  await page.mouse.move(first.x + 50, first.y + 60);
  await page.mouse.down();
  await page.waitForTimeout(500);
  await page.mouse.move(third.x + 50, third.y + 60, { steps: 8 });
  await page.mouse.up();
  await expect(count(3)).toBeVisible();

  // 買うものの表示では、なぞった品が「買った」になり、もう一度なぞると戻る
  await page.getByRole("radio", { name: "ない", exact: true }).click();
  await page.getByRole("button", { name: "決定" }).click();
  await page.getByRole("button", { name: "買うもの(3)" }).click();
  await expect(list).toHaveCount(3);
  await page.waitForTimeout(1_000);
  const sweep = async (hold: number) => {
    const a = await list.nth(0).boundingBox();
    const b = await list.nth(2).boundingBox();
    if (!a || !b) throw new Error("品が見つかりません");
    await page.mouse.move(a.x + 50, a.y + 60);
    await page.mouse.down();
    await page.waitForTimeout(hold);
    await page.mouse.move(b.x + 50, b.y + 60, { steps: 8 });
    await page.mouse.up();
  };
  await sweep(500);
  await expect(page.getByRole("button", { name: "買うもの(0)" })).toBeVisible();
  await page.keyboard.down("Shift");
  await sweep(0);
  await page.keyboard.up("Shift");
  await expect(page.getByRole("button", { name: "買うもの(3)" })).toBeVisible();
  await page.getByRole("button", { name: "すべて" }).click();
  await expect(list).toHaveCount(4);
  await page.waitForTimeout(1_000);

  // 短く押した時は、これまでどおり状態の選択を開く
  await page.mouse.click(first.x + 50, first.y + 60);
  await expect(page.getByRole("button", { name: "選択をやめる" })).toBeHidden();
  await expect(page.getByRole("button", { name: "決定" })).toBeVisible();
});

test("まとめて変える操作は、選ぶ品が増えると下がり、下端で止まる", async ({
  page,
}) => {
  await page.getByRole("button", { name: "食材を追加" }).click();
  await page.waitForTimeout(800);
  const tiles = page.locator("main [data-key]");
  for (let n = 0; n < 12; n++) await tiles.nth(n).click();
  await page.getByRole("button", { name: "12品を追加" }).click();
  await expect(tiles).toHaveCount(12);
  await page.waitForTimeout(1_000);

  const submit = page.getByRole("button", { name: "決定" });
  await page.keyboard.down("Shift");
  await tiles.nth(0).click();
  await page.keyboard.up("Shift");
  await page.waitForTimeout(800);
  const top = async () => (await submit.boundingBox())?.y ?? 0;
  const few = await top();
  await shot(page, "pc-14-multi-few");
  for (let n = 1; n < 10; n++) await tiles.nth(n).click();
  await page.waitForTimeout(800);
  const stuck = await top();
  expect(stuck).toBeGreaterThan(few + 100);
  for (let n = 10; n < 12; n++) await tiles.nth(n).click();
  await expect(
    page.getByRole("heading", { name: /12\s*品を選択中/ }),
  ).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, "pc-15-multi-many");
  expect(await top()).toBeCloseTo(stuck, 0);
  await expect(submit).toBeInViewport({ ratio: 1 });
  // 最後に選んだ品が見えている
  await expect(
    page.getByRole("region", { name: "状態を変える" }).locator("li").last(),
  ).toBeInViewport({ ratio: 0.9 });
});

test("設定から QR コードを開き、閉じると設定に戻る", async ({ page }) => {
  await page.getByRole("button", { name: "設定" }).click();
  await page.getByRole("button", { name: "QR コードを表示" }).click();
  const dialog = page.getByRole("dialog", { name: "スマホで開く" });
  await expect(dialog.locator("svg title")).toBeAttached();
  await shot(page, "pc-9-qr");
  await dialog.getByRole("button", { name: "閉じる" }).click();
  await expect(page.getByRole("dialog", { name: "設定" })).toBeVisible();
});

test("小分類の「＋」から、その分類で登録する", async ({ page }) => {
  await page.getByRole("button", { name: "食材を追加" }).click();
  await page.getByRole("button", { name: "葉ものに食材を登録" }).click();
  const register = page.getByRole("dialog", { name: "候補にない食材を登録" });
  await expect(register.getByLabel("分類")).toHaveValue("野菜\n葉もの");
  await shot(page, "pc-10-register");
  await register.getByLabel("名前", { exact: true }).fill("つるむらさき");
  await register.getByRole("button", { name: "登録して選ぶ" }).click();
  await expect(register).toBeHidden();
  await shot(page, "pc-11-registered");
  await page.getByRole("button", { name: "1品を追加" }).click();
  await expect(
    page.getByRole("button", { name: "つるむらさき、ある" }),
  ).toBeVisible();

  // 状態の欄を開いたまま候補を開いても、前に選んだ食材は残らない
  await page.getByRole("button", { name: "つるむらさき、ある" }).click();
  await page.getByRole("button", { name: "食材を追加", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "追加", exact: true }),
  ).toBeDisabled();
});

test("一覧の小分類の「＋」から、その分類の候補を開く", async ({ page }) => {
  await page.getByRole("button", { name: "食材を追加" }).click();
  for (const name of ["鶏もも", "牛乳"]) {
    await page.getByLabel("候補から探す").fill(name);
    await page.getByRole("button", { name, exact: true }).click();
  }
  await page.getByRole("button", { name: "2品を追加" }).click();
  await page.getByRole("button", { name: "鶏の食材を追加" }).click();
  await expect(
    page.getByRole("button", { name: "鶏むね", exact: true }),
  ).toBeInViewport();
  await shot(page, "pc-plus");
  await page.getByRole("button", { name: "鶏むね", exact: true }).click();
  await page.getByRole("button", { name: "1品を追加" }).click();
  await expect(
    page.getByRole("button", { name: "鶏むね、ある" }),
  ).toBeVisible();
  await shot(page, "pc-plus-list");
});

test("先頭でさらに上へスクロールすると同期し、最新なら通信せずに伝える", async ({
  page,
}) => {
  let reads = 0;
  page.on("request", (r) => {
    if (r.method() === "GET" && r.url().endsWith("/api/items")) reads++;
  });
  const wheelUp = async (times: number) => {
    for (let n = 0; n < times; n++) {
      await page.mouse.wheel(0, -100);
      await page.waitForTimeout(40);
    }
  };
  const hint = page.getByText("上にスクロールして同期");
  const syncing = page.getByText("同期しています");
  const latest = page.getByText("最新の状態です");
  await page.mouse.move(600, 500);

  // 読んでから10秒たつのを待つ
  await expect(page.getByRole("button", { name: "設定" })).toBeVisible();
  await page.waitForTimeout(10_500);

  // 少しだけなら、同期せずに元へ戻る
  await wheelUp(1);
  await expect(hint).toBeVisible();
  await expect(hint).toBeHidden();
  expect(reads).toBe(0);

  await wheelUp(4);
  await expect(syncing).toBeVisible();
  await expect(latest).toBeVisible();
  await expect(latest).toBeHidden();
  expect(reads).toBe(1);

  // 最新なら、少しのスクロールでもすぐに伝える。続けている間は出したままにする
  await wheelUp(1);
  await expect(latest).toBeVisible();
  await expect(syncing).toBeHidden();
  await wheelUp(40);
  await expect(latest).toBeVisible();
  await expect(latest).toBeHidden();
  expect(reads).toBe(1);
});
