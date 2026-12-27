import { expect, type Locator, type Page } from "@playwright/test";
import { CATALOG } from "../src/features/pantry/catalog";
import type { Item } from "../src/features/pantry/schema";

type Food = string | { name: string; state?: Item["state"]; due?: string };

/** 候補の、先頭から n 品の名前。候補の画面でも一覧でも、この順に並ぶ */
export const firstFoods = (n: number) => CATALOG.slice(0, n).map((c) => c.name);

function toItem(food: Food) {
  const {
    name,
    state = "aru",
    due = null,
  } = typeof food === "string" ? { name: food } : food;
  const found = CATALOG.find((c) => c.name === name);
  if (!found) throw new Error(`「${name}」は候補にありません`);
  const { id, reading: _, ...rest } = found;
  return { ...rest, id: crypto.randomUUID(), candidateId: id, state, due };
}

const uuids = (list: unknown[]) => list.map(() => crypto.randomUUID());

/** 前のテストの在庫を消し、渡した食材だけがある状態で、一覧を開く */
export async function openPantry(page: Page, foods: Food[] = []) {
  const at = new Date().toISOString();
  const api = page.request;
  const { items: old } = await (await api.get("/api/items")).json();
  if (old.length) {
    const ids = old.map((i: Item) => i.id);
    const data = { ids, changeIds: uuids(ids), at };
    expect((await api.delete("/api/items", { data })).ok()).toBe(true);
  }
  if (foods.length) {
    const items = foods.map(toItem);
    const data = { items, changeIds: uuids(items), at };
    expect((await api.post("/api/items", { data })).ok()).toBe(true);
  }
  await page.goto("/", { waitUntil: "networkidle" });
}

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name });

/** 左上のアプリ名 */
export const appTitle = (page: Page) =>
  page.getByRole("button", { name: "食材管理アプリ", exact: true });

/** 「すべて」の表示を選んでいる時だけ見つかる */
export const allView = (page: Page) =>
  page.getByRole("button", { name: "すべて", pressed: true });

/** 一覧にある品。名前を渡さなければ、すべての品 */
export const tiles = (page: Page, name = "") =>
  button(page, new RegExp(`^${name || ".+"}、(ある|少ない|ない|買った)`));

/** 候補の画面にある品 */
export const candidate = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

export const selecting = (page: Page, count: number) =>
  page.getByRole("heading", { name: new RegExp(`^${count}\\s*品を選択中`) });

export const option = (page: Page, name: "ある" | "少ない" | "ない") =>
  page.getByRole("radio", { name, exact: true });

type Point = [x: number, y: number];

/** 動きが終わって位置が落ち着くのを待ち、真ん中の位置を返す */
export async function settled(target: Locator): Promise<Point> {
  const seen: string[] = [];
  let point: Point = [0, 0];
  await expect(async () => {
    const box = await target.boundingBox();
    if (!box) throw new Error("まだ表示されていません");
    point = [box.x + box.width / 2, box.y + box.height / 2];
    seen.push(JSON.stringify(box));
    expect(new Set(seen.slice(-3)).size, "まだ動いています").toBe(1);
    expect(seen.length).toBeGreaterThanOrEqual(3);
  }).toPass({ intervals: [100] });
  return point;
}

/** 指での操作。held を渡すと、動かす前にその表示を待つ（長押し） */
export async function touch(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: Point) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
    });
  const start = (at: Point) => send("touchStart", at);
  const move = async (from: Point, to: Point) => {
    for (let n = 1; n <= 10; n++) {
      await send("touchMove", [
        from[0] + ((to[0] - from[0]) * n) / 10,
        from[1] + ((to[1] - from[1]) * n) / 10,
      ]);
    }
  };
  const end = () => send("touchEnd");
  return {
    start,
    move,
    end,
    async drag(from: Point, to: Point, held?: Locator) {
      await start(from);
      if (held) await expect(held).toBeVisible();
      await move(from, to);
      await end();
    },
  };
}

/** マウスで、押したまま動かす。held を渡すと、動かす前にその表示を待つ（長押し） */
export async function drag(page: Page, from: Point, to: Point, held?: Locator) {
  await page.mouse.move(...from);
  await page.mouse.down();
  if (held) await expect(held).toBeVisible();
  await page.mouse.move(...to, { steps: 8 });
  await page.mouse.up();
}

/** 在庫を読みに行った回数を数える */
export function countReads(page: Page) {
  const count = { reads: 0 };
  page.on("request", (r) => {
    if (r.method() === "GET" && r.url().endsWith("/api/items")) count.reads++;
  });
  return count;
}
