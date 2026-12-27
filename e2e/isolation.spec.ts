import type { APIRequestContext } from "@playwright/test";
import { createAccount, deleteAccount, expect, test } from "./account";

/** 確かめる API。増やしたら、ここにも足す（code-rules.test.ts が漏れを見つける） */
const ENDPOINTS = [
  ["GET", "/api/items"],
  ["POST", "/api/items"],
  ["PATCH", "/api/items"],
  ["DELETE", "/api/items"],
  ["DELETE", "/api/changes"],
] as const;

const uuid = () => crypto.randomUUID();
const at = new Date().toISOString();
const snapshot = async (api: APIRequestContext) =>
  (await api.get("/api/items")).json();

let owner: APIRequestContext;
let other: APIRequestContext;
let itemId: string;
let changeId: string;

test.beforeAll(async ({ playwright, baseURL }) => {
  owner = await playwright.request.newContext({ baseURL });
  other = await playwright.request.newContext({ baseURL });
  await createAccount(owner, baseURL);
  await createAccount(other, baseURL);
  itemId = uuid();
  changeId = uuid();
  const item = {
    id: itemId,
    candidateId: null,
    name: "ほかの人の品",
    icon: null,
    category: "野菜",
    subcategory: "根もの・いも",
    state: "aru",
    due: null,
  };
  const res = await owner.post("/api/items", {
    data: { items: [item], changeIds: [changeId], at },
  });
  expect(res.status(), await res.text()).toBe(200);
});

test.afterAll(async ({ baseURL }) => {
  await deleteAccount(owner, baseURL);
  await deleteAccount(other, baseURL);
});

for (const [method, path] of ENDPOINTS) {
  test(`ログインしていなければ、${method} ${path} は使えない`, async ({
    playwright,
    baseURL,
  }) => {
    const guest = await playwright.request.newContext({
      baseURL,
      storageState: { cookies: [], origins: [] },
    });
    const res = await guest.fetch(path, {
      method,
      data: method === "GET" ? undefined : {},
    });
    expect(res.status()).toBe(401);
    await guest.dispose();
  });
}

test("ほかの人の在庫と記録は、読めない", async () => {
  expect(await snapshot(other)).toEqual({ items: [], changes: [] });
  const mine = await snapshot(owner);
  expect(mine.items.map((i: { id: string }) => i.id)).toEqual([itemId]);
});

test("ほかの人の在庫は、id が分かっても変えられない", async () => {
  const before = await snapshot(owner);
  const updates = [{ id: itemId, state: "nai", due: null }];
  await other.patch("/api/items", {
    data: { updates, bought: false, changeIds: [uuid()], at },
  });
  await other.delete("/api/items", {
    data: { ids: [itemId], changeIds: [uuid()], at },
  });
  await other.delete("/api/changes", { data: { changeIds: [changeId] } });
  expect(await snapshot(owner)).toEqual(before);
});
