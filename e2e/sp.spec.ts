import { expect, shot, test } from "./account";

test("食材を加え、状態を変え、買って、元に戻す", async ({ page }) => {
  const tile = (name: string | RegExp) => page.getByRole("button", { name });
  await shot(page, "sp-0-empty");

  // 加える
  await tile("食材を加える").click();
  const add = page.getByRole("dialog", { name: "食材を加える" });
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
  await add.getByRole("button", { name: "4品を加える" }).click();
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

  // 買う
  await tile("買うもの(2)").click();
  await expect(tile("キャベツ、ある")).toBeHidden();
  await tile(/^にんじん、ない/).click();
  await expect(tile("にんじん、買った")).toBeVisible();
  await expect(tile("買うもの(1)")).toBeVisible();
  await shot(page, "sp-6-bought");
  // 前の通知が消え終わるのを待つ
  await expect(tile("元に戻す")).toHaveCount(1);
  await tile("元に戻す").click();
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
  await page.getByRole("button", { name: "食材を加える" }).click();
  await page.getByLabel("候補から探す").fill("とまと");
  await page.getByRole("button", { name: "トマト", exact: true }).click();
  await page.getByRole("button", { name: "1品を加える" }).click();
  await page.getByRole("button", { name: "在庫を探す" }).click();
  const search = page.getByRole("dialog", { name: "在庫を探す" });
  await search.getByLabel("在庫を探す").fill("トマ");
  await expect(search.getByText("を含む 1品")).toBeVisible();
  await shot(page, "sp-7-search");
  await search.getByRole("button", { name: /候補から/ }).click();
  const add = page.getByRole("dialog", { name: "食材を加える" });
  await expect(add.getByLabel("候補から探す")).toHaveValue("トマ");
  await page.goBack();
  await expect(add).toBeHidden();
  await expect(search).toBeVisible();
  await page.goBack();
  await expect(search).toBeHidden();
});

test("スワイプで分類を移り、長押ししてなぞって選ぶ", async ({ page }) => {
  await page.getByRole("button", { name: "食材を加える" }).click();
  const add = page.getByRole("dialog", { name: "食材を加える" });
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
  await expect(add.getByRole("button", { name: "4品を加える" })).toBeVisible();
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
  await page.getByRole("button", { name: "食材を加える" }).click();
  for (const name of ["鶏もも", "牛乳"]) {
    await page.getByLabel("候補から探す").fill(name);
    await page.getByRole("button", { name, exact: true }).click();
  }
  await page.getByRole("button", { name: "2品を加える" }).click();
  await page.getByRole("button", { name: "鶏の食材を追加" }).click();
  await expect(
    page.getByRole("button", { name: "鶏むね", exact: true }),
  ).toBeInViewport();
  await shot(page, "sp-plus");
  await page.getByRole("button", { name: "鶏むね", exact: true }).click();
  await page.getByRole("button", { name: "1品を加える" }).click();
  await expect(
    page.getByRole("button", { name: "鶏むね、ある" }),
  ).toBeVisible();
  await shot(page, "sp-plus-list");
});
