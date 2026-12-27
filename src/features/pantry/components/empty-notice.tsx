"use client";

import { AnimatePresence, motion } from "motion/react";
import { EXIT } from "@/lib/springs";
import type { View } from "../state/ui";

const TEXT: Record<View, { title: string; next: string }> = {
  all: {
    title: "まだ食材がありません",
    next: "右下の「＋」から、家にある食材を追加しましょう",
  },
  buy: {
    title: "今、買うものはありません",
    next: "「少ない」「ない」にした食材が、ここに表示されます",
  },
  due: {
    title: "期限が近い食材はありません",
    next: "期限が3日以内の食材が、ここに表示されます",
  },
};

/** 一覧に出す品がない時に、次にすることを伝える文。最後の品が消える動きと重ならないよう、少し遅れて現れる */
export function EmptyNotice({ show, view }: { show: boolean; view: View }) {
  return (
    <div className="relative">
      <AnimatePresence initial={false} mode="popLayout">
        {show && (
          <motion.div
            key={view}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { ...EXIT, delay: 0.15 } }}
            exit={{ opacity: 0, transition: EXIT }}
            className="w-full text-balance pt-24 short:pt-6 text-center"
          >
            <p className="font-bold text-17">{TEXT[view].title}</p>
            <p className="mt-2.5 text-14 text-ink-2">{TEXT[view].next}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
