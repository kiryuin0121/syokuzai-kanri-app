import { test as base, expect, type Page } from "@playwright/test";

export const newAccount = () => ({
  email: `e2e-${crypto.randomUUID()}@example.com`,
  password: crypto.randomUUID(),
});

export async function signUp(
  page: Page,
  { email, password }: ReturnType<typeof newAccount>,
) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "新規登録" }).click();
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード", { exact: true }).fill(password);
  const submit = page.getByRole("button", { name: "登録する" });
  const limited = page.getByText("試した回数が多すぎます");
  await submit.click();
  // 続けて登録すると回数の制限に当たるので、待ってから押し直す
  await expect(async () => {
    if (await limited.isVisible()) await submit.click();
    await expect(page).toHaveURL("/", { timeout: 5_000 });
  }).toPass({ intervals: [6_000], timeout: 40_000 });
}

/** 新しいアカウントで始め、終わったらアカウントごと消す */
export const test = base.extend<{ account: ReturnType<typeof newAccount> }>({
  account: [
    async ({ page, baseURL }, use) => {
      const account = newAccount();
      await signUp(page, account);
      await use(account);
      await page.request.post("/api/auth/delete-user", {
        data: {},
        headers: { origin: baseURL ?? "" },
      });
    },
    { auto: true },
  ],
});

export { expect };

/** 見た目を確かめたい時だけ、SHOTS に渡したフォルダへ画面を残す */
export async function shot(page: Page, name: string) {
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
}
