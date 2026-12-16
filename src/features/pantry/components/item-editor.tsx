"use client";

import { Button, TextButton } from "@/components/ui/button";
import type { Item, ItemState } from "../schema";
import { useKept } from "../state/use-kept";
import { DueField } from "./due-field";
import { FoodImage } from "./food-image";
import { StateOptions } from "./state-options";

/** 状態の選択の中身。SP は下から出る面、PC は右の欄に置く */
export function ItemEditor({
  item,
  pc,
  title,
  onSave,
  onRemove,
}: {
  item: Item;
  pc?: boolean;
  title: (name: string) => React.ReactNode;
  onSave: (state: ItemState, due: string | null) => void;
  onRemove: () => void;
}) {
  const [{ state, due }, set] = useKept("item", {
    state: item.state,
    due: item.due,
  });
  const body = (
    <>
      <div
        className={
          pc ? "flex items-center gap-3.5" : "mt-1 flex items-center gap-3"
        }
      >
        <FoodImage icon={item.icon} name={item.name} size={pc ? 56 : 40} />
        <div className="min-w-0">
          {title(item.name)}
          <p className="mt-1 text-13 text-ink-2">
            {item.category}
            {item.subcategory && ` / ${item.subcategory}`}
          </p>
        </div>
      </div>
      {pc ? (
        <p className="mt-6.5 mb-2 font-bold text-14">状態</p>
      ) : (
        <div className="h-4" />
      )}
      <StateOptions
        label="状態"
        value={state}
        onChange={(state) => set({ state, due })}
        food={item}
      />
    </>
  );
  const rest = (
    <>
      <DueField
        value={due}
        onChange={(due) => set({ state, due })}
        className="h-11"
        labelClassName={pc ? undefined : "mt-4 short:mt-1"}
      />
      <Button
        className={pc ? "mt-6 w-full" : "mt-5.5 w-full"}
        onClick={() => onSave(state, due)}
      >
        決定
      </Button>
      <div className="mt-5 text-center">
        <TextButton onClick={onRemove}>一覧から外す</TextButton>
      </div>
    </>
  );
  return (
    <div className="short:grid short:grid-cols-2 short:gap-6">
      <div>{body}</div>
      <div>{rest}</div>
    </div>
  );
}
