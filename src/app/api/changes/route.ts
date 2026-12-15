import { undoSchema } from "@/features/pantry/schema";
import { undoChanges } from "@/features/pantry/server";
import { handler } from "@/lib/api";

/** 変更を取り消す（元に戻す） */
export const DELETE = handler(undoSchema, undoChanges);
