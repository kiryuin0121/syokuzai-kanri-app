import {
  type APIRequestContext,
  test as base,
  expect,
  type Page,
} from "@playwright/test";

export type Credentials = { email: string; password: string };
type Session = Awaited<ReturnType<APIRequestContext["storageState"]>>;

export const newAccount = (): Credentials => ({
  email: `e2e-${crypto.randomUUID()}@example.com`,
  password: crypto.randomUUID(),
});

/** 登録の画面を通さずに、アカウントを作ってログインする */
export async function createAccount(api: APIRequestContext, baseURL = "") {
  const account = newAccount();
  // 続けて登録すると回数の制限に当たるので、通るまで繰り返す
  await expect(async () => {
    const res = await api.post("/api/auth/sign-up/email", {
      data: { ...account, name: account.email },
      headers: { origin: baseURL },
    });
    expect(res.status()).toBe(200);
  }).toPass({ intervals: [3_000], timeout: 60_000 });
  return account;
}

/** ログインする。アカウントがなければ false */
export async function signIn(
  api: APIRequestContext,
  data: Credentials,
  baseURL = "",
) {
  let status = 0;
  await expect(async () => {
    const res = await api.post("/api/auth/sign-in/email", {
      data,
      headers: { origin: baseURL },
    });
    status = res.status();
    expect([200, 401]).toContain(status);
  }).toPass({ intervals: [3_000], timeout: 60_000 });
  return status === 200;
}

export async function deleteAccount(api: APIRequestContext, baseURL = "") {
  await api.post("/api/auth/delete-user", {
    data: {},
    headers: { origin: baseURL },
  });
}

/**
 * 同時に動く組ごとに、アカウントを1つ作って使い回し、最後に消す。
 * 在庫は、テストの初めに openPantry で入れ直す。
 */
export const test = base.extend<
  object,
  { account: Credentials & { session: Session } }
>({
  account: [
    async ({ playwright }, use, { project }) => {
      const { baseURL } = project.use;
      const api = await playwright.request.newContext({ baseURL });
      const account = await createAccount(api, baseURL);
      await use({ ...account, session: await api.storageState() });
      await deleteAccount(api, baseURL);
      await api.dispose();
    },
    { scope: "worker", timeout: 90_000 },
  ],
  storageState: ({ account }, use) => use(account.session),
  page: async ({ page }, use) => {
    await use(page);
    // 送っている途中の操作が、次のテストの在庫に混ざらないようにする
    if (new URL(page.url()).pathname === "/") await sent(page);
  },
});

export { expect };

/** 操作をすべてサーバーへ送り終えるのを待つ */
export async function sent(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        Object.entries(localStorage)
          .filter(([key]) => key.startsWith("pantry-outbox:"))
          .every(([, value]) => JSON.parse(value).state.ops.length === 0),
      ),
    )
    .toBe(true);
}

/** テストのたびに変わる文字を、決まった文字に置き換える。変更前後の画像を見比べるため */
const steady = (page: Page) =>
  page.evaluate(() => {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.nodeValue ?? "";
      const fixed = text
        .replace(/e2e-[0-9a-f-]+@example\.com/, "test@example.com")
        .replace(/(今日 )\d{1,2}:\d{2}/, "$112:00");
      if (fixed !== text) node.nodeValue = fixed;
    }
  });

/** 見た目を確かめたい時だけ、SHOTS に渡したフォルダへ画面を残す */
export async function shot(page: Page, name: string) {
  if (!process.env.SHOTS) return;
  await steady(page);
  // 動きが終わり、続けて撮った4枚が同じになるまで待つ
  let last = await page.screenshot();
  let still = 0;
  await expect(async () => {
    const next = await page.screenshot();
    still = next.equals(last) ? still + 1 : 0;
    last = next;
    expect(still).toBeGreaterThanOrEqual(3);
  }).toPass({ intervals: [200] });
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
}
