import {
  addSchema,
  removeSchema,
  updateSchema,
} from "@/features/pantry/schema";
import {
  addItems,
  getSnapshot,
  removeItems,
  updateItems,
} from "@/features/pantry/server";
import { getHandler, handler } from "@/lib/api";

/** 在庫と、最近変えた品を返す。どの操作も、終わった後の在庫を返す */
export const GET = getHandler(getSnapshot);
/** 一覧に加える */
export const POST = handler(addSchema, addItems);
/** 状態と期限を変える */
export const PATCH = handler(updateSchema, updateItems);
/** 一覧から外す */
export const DELETE = handler(removeSchema, removeItems);
