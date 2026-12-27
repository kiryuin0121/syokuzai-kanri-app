import { z } from "zod";
import { CATALOG_BY_ID, ICONS, isPlace } from "./catalog";

export const STATES = ["aru", "suk", "nai"] as const;
export const STATE_LABEL = { aru: "ある", suk: "少ない", nai: "ない" } as const;

/** 1つの操作で送れる品の数。これより多い時は、操作を分けて送る（state/actions.ts） */
export const OP_LIMIT = 200;

const stateSchema = z.enum(STATES);
const dueSchema = z.iso.date().nullable();
const idsSchema = z.array(z.uuid()).min(1).max(OP_LIMIT);

export const nameSchema = z
  .string()
  .trim()
  .min(1, "名前を入れてください")
  .max(20, "20文字までで入れてください");

export const itemSchema = z.object({
  id: z.uuid(),
  candidateId: z.string().nullable(),
  name: nameSchema,
  icon: z.string().nullable(),
  category: z.string(),
  subcategory: z.string().nullable(),
  state: stateSchema,
  due: dueSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const changeSchema = z.object({
  id: z.uuid(),
  itemId: z.uuid(),
  before: itemSchema.nullable(),
  after: itemSchema.nullable(),
  bought: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const snapshotSchema = z.object({
  items: z.array(itemSchema),
  changes: z.array(changeSchema),
});

/**
 * 一覧に加える品。自分で登録した品は分類と絵を確かめる。
 * 候補の品は目録にあることだけを確かめ、名前・絵・分類は目録の値で保存する
 * （目録を変える前に端末に残った操作も、今の目録に合わせて受け取る）
 */
const newItemSchema = itemSchema
  .omit({ createdAt: true, updatedAt: true })
  .refine(
    (v) => {
      if (v.candidateId === null) {
        return isPlace(v) && (v.icon === null || ICONS.includes(v.icon));
      }
      return CATALOG_BY_ID.has(v.candidateId);
    },
    { error: "候補にない内容です" },
  )
  .transform((v) => {
    const c = CATALOG_BY_ID.get(v.candidateId ?? "");
    return c
      ? {
          ...v,
          name: c.name,
          icon: c.icon,
          category: c.category,
          subcategory: c.subcategory,
        }
      : v;
  });

const at = z.iso.datetime();
const sameLength = { error: "記録の数が合いません" };

export const addSchema = z
  .object({
    items: z.array(newItemSchema).min(1).max(OP_LIMIT),
    changeIds: idsSchema,
    at,
  })
  .refine((v) => v.items.length === v.changeIds.length, sameLength);

export const updateSchema = z
  .object({
    updates: z
      .array(z.object({ id: z.uuid(), state: stateSchema, due: dueSchema }))
      .min(1)
      .max(OP_LIMIT),
    bought: z.boolean(),
    changeIds: idsSchema,
    at,
  })
  .refine((v) => v.updates.length === v.changeIds.length, sameLength);

export const removeSchema = z
  .object({ ids: idsSchema, changeIds: idsSchema, at })
  .refine((v) => v.ids.length === v.changeIds.length, sameLength);

export const undoSchema = z.object({ changeIds: idsSchema });

export type ItemState = z.infer<typeof stateSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Change = z.infer<typeof changeSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;

/** 画面での1つの操作。サーバーへ送り終えるまで手元にためる */
export type Op = { opId: string } & (
  | ({ type: "add" } & z.infer<typeof addSchema>)
  | ({ type: "update" } & z.infer<typeof updateSchema>)
  | ({ type: "remove" } & z.infer<typeof removeSchema>)
  | ({ type: "undo" } & z.infer<typeof undoSchema>)
);
