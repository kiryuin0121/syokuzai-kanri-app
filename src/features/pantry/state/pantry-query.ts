import { queryOptions } from "@tanstack/react-query";
import type { Snapshot } from "../schema";

/** 読んでからこの間は、画面に戻っても読み直さない */
const STALE_MS = 20_000;

export const PANTRY_KEY = ["pantry"];

/** 在庫の取得。read は、送り終えていない操作を送ってから、在庫を読む */
export const createPantryQuery = (
  read: (signal: AbortSignal) => Promise<Snapshot>,
) =>
  queryOptions({
    queryKey: PANTRY_KEY,
    queryFn: ({ signal }) => read(signal),
    staleTime: STALE_MS,
    // 送り直しは read が行う
    retry: false,
    // 通信できない時は、待たずに失敗を伝える
    networkMode: "always",
    // 通信が戻ったら、たまった操作を送る
    refetchOnReconnect: "always",
  });
