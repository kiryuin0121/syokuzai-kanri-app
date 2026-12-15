import { test as base, expect } from "@playwright/test";
import { newAccount, shot, signUp } from "./account";

base("登録・ログアウト・ログイン・アカウントの削除", async ({ page }, info) => {
  const account = newAccount();
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page.getByText(/メールアドレスの形/)).toBeVisible();
  await shot(page, `${info.project.name}-login-error`);
  await signUp(page, account);

  await page.getByRole("button", { name: "設定" }).click();
  const settings = page.getByRole("dialog", { name: "設定" });
  await expect(settings.getByText(account.email)).toBeVisible();
  await shot(page, `${info.project.name}-settings`);
  await settings.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.waitForLoadState("networkidle");

  await page.getByLabel("メールアドレス").fill(account.email);
  await page.getByLabel("パスワード", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(
    page.getByText("メールアドレスかパスワードが違います"),
  ).toBeVisible();
  await page.getByLabel("パスワード", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page).toHaveURL("/");

  await page.getByRole("button", { name: "設定" }).click();
  await page.getByRole("button", { name: "アカウントを削除" }).click();
  await expect(page.getByText("アカウントを削除しますか？")).toBeVisible();
  await shot(page, `${info.project.name}-delete`);
  await page.getByRole("button", { name: "削除する" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.waitForLoadState("networkidle");

  await page.getByLabel("メールアドレス").fill(account.email);
  await page.getByLabel("パスワード", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(
    page.getByText("メールアドレスかパスワードが違います"),
  ).toBeVisible();
});
