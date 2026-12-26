"use client";

import type { ReactNode } from "react";
import { Button, TextButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { Item, ItemState } from "../schema";
import { usePantry, useUi } from "../state/provider";
import { DueField } from "./due-field";
import { FoodImage } from "./food-image";
import { StateOptions } from "./state-options";

/** 状態の選択の、絵と名前と分類 */
export function ItemHead({
  item,
  imageSize,
  className,
  children,
}: {
  item: Item;
  imageSize: number;
  className?: string;
  /** 名前の見出し */
  children: ReactNode;
}) {
  return (
    <div className={cn("flex items-center", className)}>
      <FoodImage icon={item.icon} name={item.name} size={imageSize} />
      <div className="min-w-0">
        {children}
        <p className="mt-1 text-13 text-ink-2">
          {item.category}
          {item.subcategory && ` / ${item.subcategory}`}
        </p>
      </div>
    </div>
  );
}

/** 状態の選択の中身。SP は下から出る面、PC は右の欄に置く */
export function ItemEditor({
  item,
  head,
  dueLabelClassName,
  saveClassName,
  onSave,
  onRemove,
}: {
  item: Item;
  /** 状態の選択肢の上に置く物 */
  head: ReactNode;
  dueLabelClassName?: string;
  saveClassName?: string;
  onSave: (state: ItemState, due: string | null) => void;
  onRemove: () => void;
}) {
  const { ui } = usePantry();
  const { state, due } = useUi((s) => s.edits[item.id]) ?? item;
  return (
    <div className="short:grid short:grid-cols-2 short:gap-6">
      <div>
        {head}
        <StateOptions
          label="状態"
          value={state}
          onChange={(state) => ui.setEdit(item.id, { state, due })}
          food={item}
        />
      </div>
      <div>
        <DueField
          value={due}
          onChange={(due) => ui.setEdit(item.id, { state, due })}
          className="h-11"
          labelClassName={dueLabelClassName}
        />
        <Button
          className={cn("w-full", saveClassName)}
          onClick={() => onSave(state, due)}
        >
          決定
        </Button>
        <div className="mt-5 text-center">
          <TextButton onClick={onRemove}>一覧から外す</TextButton>
        </div>
      </div>
    </div>
  );
}
