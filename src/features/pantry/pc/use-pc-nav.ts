"use client";

import { usePantry, useUi } from "../state/provider";
import type { Opening } from "../state/ui";

/** PC の配置での、画面の開き方。右の欄で状態を選んでいる間は、それと入れ替える */
export function usePcNav() {
  const { ui } = usePantry();
  const editing = useUi((s) => s.layers.some((l) => l.name === "item"));
  const go = (layer: Opening) => (editing ? ui.replace(layer) : ui.open(layer));
  const closeItem = () => {
    if (editing) ui.close();
  };
  return {
    go,
    closeItem,
    openAdd(place?: string) {
      ui.clearMulti();
      go({ name: "add", place });
    },
    toggleMulti(id: string) {
      closeItem();
      ui.toggleMulti(id);
    },
  };
}
