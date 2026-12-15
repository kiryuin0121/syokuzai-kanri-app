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
  await tile("元に戻す").click();
  await expect(tile("買うもの(2)")).toBeVisible();

  // 読み込み直しても残っている
  await page.waitForResponse((r) => r.url().includes("/api/") && r.ok());
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(tile(/^にんじん、ない、期限/)).toBeVisible();
  await expect(tile("ビーツ、少ない")).toBeVisible();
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
