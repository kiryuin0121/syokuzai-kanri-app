import "server-only";
import { z } from "zod";
import { getUser } from "./session";

const error = (status: number, message: string) =>
  Response.json({ message }, { status });

const noStore = { "Cache-Control": "private, no-store" };

/** ログインを確かめ、本文を zod で検証してから処理を呼ぶ */
export function handler<S extends z.ZodType>(
  schema: S,
  run: (userId: string, body: z.output<S>) => Promise<unknown>,
) {
  return async (request: Request) => {
    const user = await getUser();
    if (!user) return error(401, "ログインしてください");
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return error(415, "JSON で送ってください");
    }
    const body = schema.safeParse(await request.json().catch(() => null));
    if (!body.success) {
      return Response.json(
        {
          message: "送った内容が正しくありません",
          issues: z.flattenError(body.error),
        },
        { status: 400 },
      );
    }
    return Response.json(await run(user.id, body.data), { headers: noStore });
  };
}

export function getHandler(run: (userId: string) => Promise<unknown>) {
  return async () => {
    const user = await getUser();
    if (!user) return error(401, "ログインしてください");
    return Response.json(await run(user.id), { headers: noStore });
  };
}
