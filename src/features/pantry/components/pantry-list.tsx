"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import type { ReactNode } from "react";
import { frame } from "@/components/ui/frame";
import { PlusIcon } from "@/components/ui/icons";
import { inParens, Roll } from "@/components/ui/roll";
import { cn } from "@/lib/cn";
import { EXIT, SPRING } from "@/lib/springs";
import { placeKey } from "../catalog";
import { toSections } from "../model";

type Entry = { key: string; category: string; subcategory: string | null };

/**
 * 大分類 → 中分類 → 品のタイルの一覧。
 * 品が増減すると、残る品は新しい位置へ滑り、外れる品は縮んで消え、加わる品は膨らんで現れる。
 */
export function PantryList<T extends Entry>({
  items,
  counts,
  notes,
  lead,
  plus,
  children,
}: {
  items: T[];
  /** 見出しの横の、買うものの数 */
  counts?: Map<string, number>;
  notes?: Map<string, string>;
  /** 最初の分類の上にも区切りの線を引く */
  lead?: boolean;
  /** 渡すと、小分類ごとの最後に「＋」を置く。label は、分類の名前に続く読み上げの文 */
  plus?: { label: string; onPress: (place: string) => void };
  children: (item: T) => ReactNode;
}) {
  return (
    <LayoutGroup>
      <div className="relative">
        <AnimatePresence initial={false} mode="popLayout">
          {toSections(items).map((section, n) => {
            const count = counts?.get(section.category) ?? 0;
            const note = notes?.get(section.category);
            return (
              <motion.section
                key={section.category}
                data-category={section.category}
                aria-label={section.category}
                layout="position"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: EXIT }}
                transition={SPRING.move}
                className={cn(
                  "relative w-full border-t pb-4",
                  n > 0 || lead
                    ? "border-line-strong pt-3.5"
                    : "border-transparent pt-px",
                )}
              >
                <h2 className="flex flex-wrap items-baseline gap-2.5 font-bold text-17">
                  {section.category}
                  {count > 0 && (
                    <Roll
                      value={count}
                      format={inParens}
                      className="-ml-1 text-15 text-red"
                    />
                  )}
                  {note && (
                    <span className="ml-auto font-normal text-13 text-ink-2">
                      {note}
                    </span>
                  )}
                </h2>
                <AnimatePresence initial={false} mode="popLayout">
                  {section.groups.map((group) => (
                    <motion.div
                      key={group.subcategory ?? ""}
                      data-place={placeKey({
                        category: section.category,
                        subcategory: group.subcategory,
                      })}
                      layout="position"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: EXIT }}
                      transition={SPRING.move}
                      className="relative w-full"
                    >
                      {group.subcategory ? (
                        <h3 className="mt-2.5 mb-1.5 text-12 text-ink-2">
                          {group.subcategory}
                        </h3>
                      ) : (
                        <div className="h-2.5" />
                      )}
                      <ul className="relative grid grid-cols-4 gap-2 min-[520px]:grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] pc:grid-cols-[repeat(auto-fill,6.25rem)] pc:gap-2.5">
                        <AnimatePresence initial={false} mode="popLayout">
                          {group.items.map((item) => (
                            <motion.li
                              key={item.key}
                              data-key={item.key}
                              layout="position"
                              initial={{ opacity: 0, scale: 0.7 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{
                                opacity: 0,
                                scale: 0.8,
                                transition: EXIT,
                              }}
                              transition={{
                                ...SPRING.enter,
                                layout: SPRING.move,
                              }}
                              className="min-w-0"
                            >
                              {children(item)}
                            </motion.li>
                          ))}
                          {plus && (
                            <motion.li
                              key="plus"
                              layout="position"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0, transition: EXIT }}
                              transition={SPRING.move}
                              className="min-w-0"
                            >
                              <motion.button
                                type="button"
                                aria-label={`${group.subcategory ?? section.category}${plus.label}`}
                                onClick={() =>
                                  plus.onPress(
                                    placeKey({
                                      category: section.category,
                                      subcategory: group.subcategory,
                                    }),
                                  )
                                }
                                whileTap={{ scale: 0.93 }}
                                transition={SPRING.press}
                                className={cn(
                                  "flex h-full min-h-27 w-full items-center justify-center rounded-tile bg-side text-ink-2 outline-tile-aru pc:min-h-31.5 pc:hover:outline-control",
                                  frame,
                                )}
                              >
                                <PlusIcon className="size-5" />
                              </motion.button>
                            </motion.li>
                          )}
                        </AnimatePresence>
                      </ul>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.section>
            );
          })}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
