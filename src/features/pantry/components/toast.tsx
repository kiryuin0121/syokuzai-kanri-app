"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";
import { usePantry, useUi } from "../state/provider";

/** 通知と「元に戻す」 */
export function Toast({ className }: { className?: string }) {
  const { actions } = usePantry();
  const toast = useUi((s) => s.toast);
  return (
    <div
      role="status"
      className={cn("pointer-events-none absolute", className)}
    >
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ y: 90, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1, transition: SPRING.toast }}
            exit={{
              y: 24,
              opacity: 0,
              scale: 0.96,
              transition: { duration: 0.22, ease: "easeIn" },
            }}
            className="pointer-events-auto flex h-12 w-full items-center gap-3 rounded-toast bg-ink pl-4 text-[15px] text-white shadow-toast"
          >
            <span className="min-w-0 flex-1 truncate">{toast.text}</span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={SPRING.press}
              onClick={actions.undoToast}
              className="h-full shrink-0 px-4 font-bold underline underline-offset-2 focus-visible:-outline-offset-8 focus-visible:outline-white"
            >
              元に戻す
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
