"use client";

import { AnimatePresence, motion } from "motion/react";
import { SPRING } from "@/lib/springs";
import { AppTitle } from "../components/app-title";
import { SyncAlert } from "../components/sync-alert";
import type { CategoryScroll } from "../scroll/use-category-scroll";
import type { Candidates, Inventory } from "../use-lists";
import { CategoryRows } from "./category-rows";

/** 左の欄。分類を並べ、押すとその分類へ移る。候補を開いている間は、候補の分類に変わる */
export function Sidebar({
  adding,
  inventory,
  scroll,
  candidates,
  addScroll,
  onHome,
}: {
  adding: boolean;
  inventory: Inventory;
  scroll: CategoryScroll;
  candidates: Candidates;
  addScroll: CategoryScroll;
  /** アプリ名を押した時 */
  onHome: () => void;
}) {
  return (
    <aside className="row-span-2 flex flex-col overflow-hidden border-line border-r bg-side px-4 pt-6 duo:px-2 duo:pt-5">
      <AppTitle
        className="h-8.5 shrink-0 whitespace-nowrap pl-2 font-bold text-20 duo:text-18"
        onPress={onHome}
      />
      <div className="h-9 shrink-0 pl-2">
        <SyncAlert />
      </div>
      <div className="relative min-h-0 flex-1">
        <AnimatePresence initial={false}>
          <motion.nav
            key={adding ? "add" : "inventory"}
            aria-label="分類"
            className="absolute inset-0 overflow-y-auto pb-6"
            initial={{ opacity: 0, x: 14 }}
            animate={{
              opacity: 1,
              x: 0,
              transition: { ...SPRING.move, delay: 0.06 },
            }}
            exit={{ opacity: 0, x: -10, transition: { duration: 0.16 } }}
          >
            {adding ? (
              <CategoryRows
                id="add"
                heads={["分類", "候補"]}
                rows={candidates.allCategories.map((c) => ({
                  category: c,
                  count: candidates.remaining.get(c) ?? 0,
                  faded: !candidates.categories.includes(c),
                }))}
                current={addScroll.current}
                onSelect={addScroll.jump}
              />
            ) : (
              <CategoryRows
                id="inventory"
                red
                heads={["分類", "買うもの"]}
                rows={inventory.allCategories.map((c) => ({
                  category: c,
                  count: inventory.counts.get(c) ?? 0,
                  faded: !inventory.shownCategories.includes(c),
                }))}
                current={scroll.current}
                onSelect={scroll.jump}
              />
            )}
          </motion.nav>
        </AnimatePresence>
      </div>
    </aside>
  );
}
