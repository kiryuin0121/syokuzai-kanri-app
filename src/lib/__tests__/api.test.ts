import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { getHandler, handler } from "../api";
import { getUser } from "../session";

// server-only は、Next.js の外で読み込むと必ず例外になる
vi.mock("server-only", () => ({}));
// ログインの確認は DB と Cookie が要るので、ここでは結果だけを差し替える
vi.mock("../session", () => ({ getUser: vi.fn() }));

const run = vi.fn(async (userId: string, body: { name: string }) => ({
  userId,
  ...body,
}));
const post = handler(z.object({ name: z.string().min(1) }), run);
const request = (body: string, type = "application/json") =>
  new Request("http://localhost/api/items", {
    method: "POST",
    headers: { "Content-Type": type },
    body,
  });

beforeEach(() => {
  run.mockClear();
  vi.mocked(getUser).mockResolvedValue({ id: "me", email: "me@example.com" });
});

describe("書き込みの API", () => {
  it("ログインしている本人の id で、処理を呼ぶ", async () => {
    const res = await post(request('{"name":"にんじん","userId":"other"}'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: "me", name: "にんじん" });
  });

  it("結果を、途中のサーバーやブラウザに残さない", async () => {
    const res = await post(request('{"name":"にんじん"}'));
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("ログインしていなければ 401 を返し、処理を呼ばない", async () => {
    vi.mocked(getUser).mockResolvedValue(null);
    const res = await post(request('{"name":"にんじん"}'));
    expect(res.status).toBe(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("JSON でなければ 415 を返し、処理を呼ばない", async () => {
    const res = await post(request("name=1", "text/plain"));
    expect(res.status).toBe(415);
    expect(run).not.toHaveBeenCalled();
  });

  it.each([
    '{"name":""}',
    "{}",
    "{こわれた",
  ])("%s は 400 を返し、処理を呼ばない", async (body) => {
    const res = await post(request(body));
    expect(res.status).toBe(400);
    expect(run).not.toHaveBeenCalled();
  });
});

describe("読み取りの API", () => {
  it("ログインしている本人の在庫を返す", async () => {
    const res = await getHandler(async (id) => ({ id }))();
    expect(await res.json()).toEqual({ id: "me" });
  });

  it("ログインしていなければ 401 を返す", async () => {
    vi.mocked(getUser).mockResolvedValue(null);
    const res = await getHandler(async (id) => ({ id }))();
    expect(res.status).toBe(401);
  });
});
