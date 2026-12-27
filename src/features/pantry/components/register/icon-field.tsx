"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { TextButton } from "@/components/ui/button";
import { frame, frameSelected } from "@/components/ui/frame";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";
import { CATALOG_BY_ID, ICONS } from "../../catalog";
import { FoodImage } from "../food-image";

/** 絵を選ぶ欄。選ばなければ、名前の頭文字を絵の代わりにする */
export function IconField({
  name,
  value,
  onChange,
}: {
  /** 食材の名前 */
  name: string;
  value: string | null;
  onChange: (icon: string | null) => void;
}) {
  const [picking, setPicking] = useState(false);
  return (
    <>
      <p className="mt-4.5 mb-2 font-bold text-14">絵</p>
      <div className="flex items-center gap-3.5">
        <motion.span
          key={value ?? [...name.trim()][0] ?? ""}
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={SPRING.pop}
        >
          <FoodImage icon={value} name={name} size={52} />
        </motion.span>
        <TextButton
          aria-expanded={picking}
          onClick={() => setPicking((v) => !v)}
        >
          {picking ? "閉じる" : "変える"}
        </TextButton>
      </div>
      <AnimatePresence initial={false}>
        {picking && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING.move}
            className="overflow-hidden"
          >
            <ul className="mt-2.5 grid max-h-46 grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5 overflow-y-auto overscroll-contain rounded-input border border-line p-2">
              {[null, ...ICONS].map((v) => (
                <li key={v ?? "initial"}>
                  <button
                    type="button"
                    aria-pressed={value === v}
                    aria-label={
                      v ? `${CATALOG_BY_ID.get(v)?.name}の絵` : "名前の頭文字"
                    }
                    onClick={() => {
                      onChange(v);
                      setPicking(false);
                    }}
                    className={cn(
                      "flex aspect-square w-full items-center justify-center rounded-tile",
                      frame,
                      value === v
                        ? frameSelected
                        : "outline-transparent hover:outline-control",
                    )}
                  >
                    <FoodImage icon={v} name={name} size={36} />
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
