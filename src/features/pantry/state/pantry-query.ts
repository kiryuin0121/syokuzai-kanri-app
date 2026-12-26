import { queryOptions } from "@tanstack/react-query";
import { fetchSnapshot } from "./api";

/** 読んでからこの間は、画面に戻っても読み直さない */
export const STALE_MS = 20_000;

/** 在庫の取得 */
export const pantryQuery = queryOptions({
  queryKey: ["pantry"],
  queryFn: ({ signal }) => fetchSnapshot(signal),
  staleTime: STALE_MS,
});
