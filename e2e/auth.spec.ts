import type { Locator, Page } from "@playwright/test";
import {
  type Credentials,
  createAccount,
  deleteAccount,
  expect,
  newAccount,
  shot,
  signIn,
  test,
} from "./account";
import { button, openPantry } from "./pantry";

// ログインしていない状態から始める
test.use({ storageState: { cookies: [], origins: [] } });

const fill = async (page: Page, { email, password }: Credentials) => {
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード", { exact: true }).fill(password);
};
const openLogin = (page: Page) =>
  page.goto("/login", { waitUntil: "networkidle" });
const login = (page: Page) =>
  page.getByRole("button", { name: "ログイン", exact: true });
/** 送って、結果を確かめる。回数の制限に当たった時は、押し直す */
const submit = async (
  page: Page,
  target: Locator,
  check: (timeout: number) => Promise<void>,
) => {
  await target.click();
  await expect(async () => {
    if (await page.getByText("試した回数が多すぎます").isVisible()) {
      await target.click();
    }
    await check(3_000);
  }).toPass({ intervals: [3_000], timeout: 40_000 });
};
const refused = "メールアドレスかパスワードが違います";

test("ログインしていなければ、ログイン画面へ移る", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});

test("メールアドレスの形でなければ、送らずに伝える", async ({ page }, info) => {
  await openLogin(page);
  await login(page).click();
  await expect(page.getByText(/メールアドレスの形/)).toBeVisible();
  await shot(page, `${info.project.name}-login-error`);
});

test("新しく登録すると、在庫の一覧へ移る", async ({ page, baseURL }) => {
  await openLogin(page);
  await page.getByRole("tab", { name: "新規登録" }).click();
  await fill(page, newAccount());
  await submit(page, button(page, "登録する"), (timeout) =>
    expect(page).toHaveURL("/", { timeout }),
  );
  await deleteAccount(page.request, baseURL);
});

test("パスワードが違うと、入れない", async ({ page, account }) => {
  await openLogin(page);
  await fill(page, { ...account, password: "wrong-password" });
  await submit(page, login(page), (timeout) =>
    expect(page.getByText(refused)).toBeVisible({ timeout }),
  );
});

test("正しいパスワードで入れる", async ({ page, account }) => {
  await openLogin(page);
  await fill(page, account);
  await submit(page, login(page), (timeout) =>
    expect(page).toHaveURL("/", { timeout }),
  );
});

test.describe("ログインした後", () => {
  let own: Credentials;

  test.beforeEach(async ({ page, baseURL }) => {
    own = await createAccount(page.request, baseURL);
    await openPantry(page);
    await button(page, "設定").click();
  });

  test.afterEach(async ({ page, baseURL }) => {
    if (await signIn(page.request, own, baseURL)) {
      await deleteAccount(page.request, baseURL);
    }
  });

  test("ログアウトすると、一覧を開けなくなる", async ({ page }, info) => {
    const settings = page.getByRole("dialog", { name: "設定" });
    await expect(settings.getByText(own.email)).toBeVisible();
    await shot(page, `${info.project.name}-settings`);
    await settings.getByRole("button", { name: "ログアウト" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("アカウントを削除すると、もう入れない", async ({ page }, info) => {
    await button(page, "アカウントを削除").click();
    await expect(page.getByText("アカウントを削除しますか？")).toBeVisible();
    await shot(page, `${info.project.name}-delete`);
    await button(page, "削除する").click();
    await expect(page).toHaveURL(/\/login$/);
    await openLogin(page);
    await fill(page, own);
    await submit(page, login(page), (timeout) =>
      expect(page.getByText(refused)).toBeVisible({ timeout }),
    );
  });
});
