"use client";

import { useState } from "react";
import { Button, TextButton } from "@/components/ui/button";
import type { Item, ItemState } from "../schema";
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
  const [state, setState] = useState(item.state);
  const [due, setDue] = useState(item.due);
  return (
    <>
      <div
        className={
          pc ? "flex items-center gap-3.5" : "mt-1 flex items-center gap-3"
        }
      >
        <FoodImage icon={item.icon} name={item.name} size={pc ? 56 : 40} />
        <div className="min-w-0">
          {title(item.name)}
          <p className="mt-1 text-[13px] text-ink-2">
            {item.category}
            {item.subcategory && ` / ${item.subcategory}`}
          </p>
        </div>
      </div>
      {pc ? (
        <p className="mt-[26px] mb-2 font-bold text-[14px]">状態</p>
      ) : (
        <div className="h-4" />
      )}
      <StateOptions
        label="状態"
        value={state}
        onChange={setState}
        food={item}
      />
      <DueField
        value={due}
        onChange={setDue}
        className="h-11"
        labelClassName={pc ? undefined : "mt-4"}
      />
      <Button
        className={pc ? "mt-6 w-full" : "mt-[22px] w-full"}
        onClick={() => onSave(state, due)}
      >
        決定
      </Button>
      <div className="mt-5 text-center">
        <TextButton onClick={onRemove}>一覧から外す</TextButton>
      </div>
    </>
  );
}
