import { type Op, type Snapshot, snapshotSchema } from "../schema";

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API ${status}`);
  }
}

async function request(path: string, init?: RequestInit): Promise<Snapshot> {
  const res = await fetch(path, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    signal: init?.signal ?? AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new ApiError(res.status);
  return snapshotSchema.parse(await res.json());
}

export const fetchSnapshot = (signal?: AbortSignal) =>
  request("/api/items", { signal });

const ROUTE = {
  add: ["POST", "/api/items"],
  update: ["PATCH", "/api/items"],
  remove: ["DELETE", "/api/items"],
  undo: ["DELETE", "/api/changes"],
} as const;

export function sendOp({ type, opId: _, ...body }: Op) {
  const [method, path] = ROUTE[type];
  return request(path, { method, body: JSON.stringify(body) });
}
