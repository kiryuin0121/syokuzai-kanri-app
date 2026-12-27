"use client";

import { motion } from "motion/react";
import { TextButton } from "@/components/ui/button";
import { SearchBox } from "@/components/ui/search-box";
import { AddButton } from "../components/add-button";
import { PantryList } from "../components/pantry-list";
import { useOpenRegister } from "../components/register/register-draft";
import { Tile } from "../components/tile";
import {
  useCategoryScroll,
  useStartPosition,
} from "../scroll/use-category-scroll";
import { usePantry, useUi } from "../state/provider";
import { useDragSelect } from "../use-drag-select";
import { useCandidates } from "../use-lists";
import { CategoryPager } from "./category-pager";
import { CategoryTabs } from "./category-tabs";
import { ScreenHeader } from "./screen";

const AFTER_COVER = 300;

/** 候補から食材を選んで加える画面。place は、はじめに見せる分類（placeKey の値） */
export function AddScreen({ place }: { place?: string }) {
  const { ui, actions, today } = usePantry();
  const layers = useUi((s) => s.layers);
  const query = useUi((s) => s.candidateQuery);
  const openRegister = useOpenRegister();
  const c = useCandidates(query);
  const scroll = useCategoryScroll("add", c.categories, { tail: true });
  useStartPosition(scroll, { word: query, place });
  const keys = c.picked.map((p) => p.key);
  useDragSelect(scroll.ref, keys, ui.togglePick);

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 short:flex short:items-center">
        <ScreenHeader
          title="食材を追加"
          back="閉じる"
          close
          onBack={() => ui.close()}
          className="short:flex-1 short:border-b-0"
        />
        <div className="px-4 pt-2.5 short:w-70 short:pt-1">
          <SearchBox
            className="h-10.5"
            inputClassName="placeholder:text-15"
            type="search"
            enterKeyHint="search"
            label="候補から探す"
            placeholder="候補から探す"
            value={query}
            onChange={ui.setCandidateQuery}
          />
        </div>
      </div>
      <CategoryTabs
        id="add"
        categories={c.categories}
        current={scroll.current}
        onSelect={scroll.jump}
      />
      <CategoryPager scroll={scroll}>
        <motion.div
          layoutScroll
          {...scroll.scroller}
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(1.5rem,var(--tail,0px))]"
        >
          <PantryList
            items={c.items}
            notes={c.notes}
            plus={
              query.trim()
                ? undefined
                : {
                    label: "に食材を登録",
                    onPress: openRegister,
                  }
            }
          >
            {(item) => {
              const on = keys.includes(item.key);
              return (
                <Tile
                  name={item.name}
                  icon={item.icon}
                  today={today}
                  highlight={query}
                  selected={on}
                  mark={on ? "check" : "ring"}
                  toggle
                  onPress={() => ui.togglePick(item.key)}
                />
              );
            }}
          </PantryList>
          {c.items.length === 0 && (
            <p role="status" className="pt-2 text-14 text-ink-2">
              「{query.trim()}」に合う候補はありません
            </p>
          )}
        </motion.div>
      </CategoryPager>
      <div className="shrink-0 border-line-bar border-t bg-white px-4 pt-1 short:flex short:items-center short:gap-6 short:pt-2 short:pb-safe-8 pb-safe-16">
        <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
          <p aria-live="polite" className="min-w-0 truncate font-bold text-14">
            {c.picked
              .slice(0, 2)
              .map((p) => p.name)
              .join("、")}
            {c.picked.length > 2 && ` ほか${c.picked.length - 2}品`}
          </p>
          <TextButton
            className="tap-h-12 -mr-4 shrink-0 px-4 text-14 after:hidden"
            onClick={() => openRegister()}
          >
            候補にない食材を登録
          </TextButton>
        </div>
        <AddButton
          count={c.picked.length}
          className="mt-0.5 short:mt-0 w-full short:w-50"
          onClick={() => {
            ui.close(layers.length);
            actions.addPicked(AFTER_COVER);
          }}
        />
      </div>
    </div>
  );
}
