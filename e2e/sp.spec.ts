import { expect, shot, test } from "./account";

test("食材を加え、状態を変え、買って、元に戻す", async ({ page }) => {
  const tile = (name: string | RegExp) => page.getByRole("button", { name });
  await shot(page, "sp-0-empty");

  // 加える
  await tile("食材を追加").click();
  const add = page.getByRole("dialog", { name: "食材を追加" });
  for (const name of ["にんじん", "キャベツ", "豆腐"]) {
    await add.getByLabel("候補から探す").fill(name);
    await add.getByRole("button", { name, exact: true }).click();
  }
  await add.getByLabel("候補から探す").fill("");
  await shot(page, "sp-1-add");

  // 候補にない食材を登録して、一緒に加える
  await add.getByRole("button", { name: "候補にない食材を登録" }).click();
  const register = page.getByRole("dialog", { name: "候補にない食材を登録" });
  await register.getByRole("button", { name: "登録して選ぶ" }).click();
  await expect(register.getByText("分類を選んでください")).toBeVisible();
  await register.getByLabel("名前", { exact: true }).fill("ビーツ");
  await register.getByLabel("分類").selectOption({ index: 1 });
  await register.getByRole("radio", { name: "少ない" }).click();
  await shot(page, "sp-2-register");
  await register.getByRole("button", { name: "登録して選ぶ" }).click();
  await expect(register).toBeHidden();
  await add.getByRole("button", { name: "4品を追加" }).click();
  await expect(add).toBeHidden();
  await expect(tile("ビーツ、少ない")).toBeVisible();
  await expect(tile("買うもの(1)")).toBeVisible();
  await shot(page, "sp-3-list");

  // 状態と期限を変える
  await tile("にんじん、ある").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio", { name: "ない", exact: true }).click();
  await sheet.getByLabel("期限", { exact: false }).first().fill("2030-01-05");
  await shot(page, "sp-4-sheet");
  await sheet.getByRole("button", { name: "決定" }).click();
  await expect(page.getByText("にんじんを「ない」にしました")).toBeVisible();
  await expect(tile(/^にんじん、ない、期限/)).toBeVisible();
  await shot(page, "sp-5-toast");

  // 通知は、上へ払うと消える
  const toast = page.getByText("にんじんを「ない」にしました");
  const box = await toast.boundingBox();
  if (!box) throw new Error("通知が見つかりません");
  const [x, y] = [box.x + 40, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 60, { steps: 6 });
  await page.mouse.up();
  await expect(toast).toBeHidden({ timeout: 1_000 });

  // 買う
  await tile("買うもの(2)").click();
  await expect(tile("キャベツ、ある")).toBeHidden();
  await tile(/^にんじん、ない/).click();
  await expect(tile("にんじん、買った")).toBeVisible();
  await expect(tile("買うもの(1)")).toBeVisible();
  await shot(page, "sp-6-bought");
  // 買うものの表示では通知を出さず、もう一度押すと元に戻る
  await expect(tile("元に戻す")).toBeHidden();
  await tile("にんじん、買った").click();
  await expect(tile("買うもの(2)")).toBeVisible();
  await expect(tile("買い物を終える")).toBeHidden();
  await tile("ビーツ、少ない").click();
  await tile("買い物を終える").click();
  await expect(tile("ビーツ、ある")).toBeVisible();

  // 読み込み直しても残っている
  await expect
    .poll(() =>
      page.evaluate(() =>
        Object.entries(localStorage)
          .filter(([key]) => key.startsWith("pantry-outbox:"))
          .every(([, value]) => JSON.parse(value).state.ops.length === 0),
      ),
    )
    .toBe(true);
  await page.reload();
  await expect(tile(/^にんじん、ない、期限/)).toBeVisible();
  await expect(tile("ビーツ、ある")).toBeVisible();
});

test("検索し、ブラウザの「戻る」で1つずつ閉じる", async ({ page }) => {
  await page.getByRole("button", { name: "食材を追加" }).click();
  await page.getByLabel("候補から探す").fill("とまと");
  await page.getByRole("button", { name: "トマト", exact: true }).click();
  await page.getByRole("button", { name: "1品を追加" }).click();
  await page.getByRole("button", { name: "在庫を探す" }).click();
  const search = page.getByRole("dialog", { name: "在庫を探す" });
  await search.getByLabel("在庫を探す").fill("トマ");
  await expect(search.getByText("を含む 1品")).toBeVisible();
  await shot(page, "sp-7-search");
  await search.getByRole("button", { name: /候補から/ }).click();
  const add = page.getByRole("dialog", { name: "食材を追加" });
  await expect(add.getByLabel("候補から探す")).toHaveValue("トマ");
  await page.goBack();
  await expect(add).toBeHidden();
  await expect(search).toBeVisible();
  await page.goBack();
  await expect(search).toBeHidden();
});

test("スワイプで分類を移り、長押ししてなぞって選ぶ", async ({ page }) => {
  await page.getByRole("button", { name: "食材を追加" }).click();
  const add = page.getByRole("dialog", { name: "食材を追加" });
  const tabs = add.getByRole("navigation", { name: "分類" });
  const current = tabs.locator("[aria-current]");
  const second = await tabs.getByRole("button").nth(1).innerText();
  await page.waitForTimeout(800);

  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: number[]) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
    });
  const drag = async (from: number[], to: number[], hold = 0) => {
    await send("touchStart", from);
    await page.waitForTimeout(hold);
    for (let n = 1; n <= 10; n++) {
      await send(
        "touchMove",
        from.map((v, i) => v + ((to[i] - v) * n) / 10),
      );
      await page.waitForTimeout(16);
    }
    await send("touchEnd");
  };

  await drag([300, 400], [100, 400]);
  await expect(current).toHaveText(second);
  await drag([100, 400], [300, 400]);
  await expect(current).not.toHaveText(second);
  await page.waitForTimeout(600);

  const center = async (n: number) => {
    const box = await add.locator("[data-key]").nth(n).boundingBox();
    if (!box) throw new Error("品が見つかりません");
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  await add.getByRole("button", { name: "に食材を登録" }).first().click();
  const register = page.getByRole("dialog", { name: "候補にない食材を登録" });
  await expect(register.getByLabel("分類")).not.toHaveValue("");
  await page.goBack();
  await expect(register).toBeHidden();

  await drag(await center(0), await center(3), 500);
  await add.getByRole("button", { name: "4品を追加" }).click();
  await expect(add).toBeHidden();

  // 一覧でも、長押ししてなぞって選ぶ
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  const list = page.locator("main [data-key]");
  await expect(list).toHaveCount(4);
  await page.waitForTimeout(800);
  const at = async (n: number) => {
    const box = await list.nth(n).boundingBox();
    if (!box) throw new Error("品が見つかりません");
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const count = (n: number) =>
    page.getByRole("heading", { name: new RegExp(`${n}\\s*品を選択中`) });
  await drag(await at(0), await at(2), 500);
  await expect(count(3)).toBeVisible();
  // 選んでいる間は、押すと選択が切り替わる
  await list.nth(3).getByRole("button").click();
  await expect(count(4)).toBeVisible();
  await list.nth(3).getByRole("button").click();
  await expect(count(3)).toBeVisible();
  await shot(page, "sp-8-multi");

  await button("状態を変える").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio", { name: "ない", exact: true }).click();
  await shot(page, "sp-9-multi-sheet");
  await sheet.getByRole("button", { name: "決定" }).click();
  await expect(page.getByText("3品を「ない」にしました")).toBeVisible();
  await expect(button("買うもの(3)")).toBeVisible();
  await expect(button("選択をやめる")).toBeHidden();

  // 買うものの表示では、なぞった品が「買った」になり、もう一度なぞると戻る
  await button("買うもの(3)").click();
  await expect(list).toHaveCount(3);
  await page.waitForTimeout(800);
  await drag(await at(0), await at(2), 500);
  await expect(button("買うもの(0)")).toBeVisible();
  await expect(button(/、買った$/)).toHaveCount(3);
  await shot(page, "sp-10-buy-drag");
  await drag(await at(0), await at(2), 500);
  await expect(button("買うもの(3)")).toBeVisible();
  await button("すべて").click();
  await expect(list).toHaveCount(4);
  await page.waitForTimeout(800);

  // 下へなぞっても、引っ張って同期する動きにならない
  const [x, y] = await at(0);
  await drag([x, y], [x, y + 60], 500);
  await expect(count(1)).toBeVisible();
  await drag(await at(1), await at(2), 500);
  await expect(count(3)).toBeVisible();
  await button("一覧から外す").click();
  await expect(page.getByText("3品を一覧から外しました")).toBeVisible();
  await expect(list).toHaveCount(1);
  await button("元に戻す").click();
  await expect(list).toHaveCount(4);
});

test("一覧を下へ引っ張ると同期し、続けて引いても通信しない", async ({
  page,
}) => {
  let reads = 0;
  page.on("request", (r) => {
    if (r.method() === "GET" && r.url().endsWith("/api/items")) reads++;
  });
  const cdp = await page.context().newCDPSession(page);
  const pull = async () => {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 180, y: 250 }],
    });
    for (let n = 1; n <= 12; n++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 180, y: 250 + n * 15 }],
      });
      await page.waitForTimeout(16);
    }
    await expect(page.getByText("指を離すと同期します")).toBeVisible();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.getByText("同期しています")).toBeVisible();
    await expect(page.getByText("最新の状態です")).toBeVisible();
    await expect(page.getByText("最新の状態です")).toBeHidden();
  };

  // 読んでから10秒たつのを待つ
  await page.waitForTimeout(10_500);
  await pull();
  expect(reads).toBe(1);
  await pull();
  expect(reads).toBe(1);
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
  await shot(page, "sp-plus");
  await page.getByRole("button", { name: "鶏むね", exact: true }).click();
  await page.getByRole("button", { name: "1品を追加" }).click();
  await expect(
    page.getByRole("button", { name: "鶏むね、ある" }),
  ).toBeVisible();
  await shot(page, "sp-plus-list");
});
