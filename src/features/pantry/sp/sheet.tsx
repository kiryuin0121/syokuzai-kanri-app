"use client";

import { motion, useDragControls } from "motion/react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { SPRING } from "@/lib/springs";

/** 下から出る面。外を押すか、下へ払うと閉じる。AnimatePresence の中に置く */
export function Sheet({
  onClose,
  children,
}: {
  onClose: () => void;
  children: ReactNode;
}) {
  const drag = useDragControls();
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal forceMount>
        <Dialog.Overlay asChild forceMount>
          <motion.div
            className="fixed inset-0 z-40 bg-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.32 } }}
            exit={{ opacity: 0, transition: { duration: 0.26 } }}
          />
        </Dialog.Overlay>
        <Dialog.Content
          asChild
          forceMount
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // 開いた時に特定のボタンを選ばず、面そのものへ移す
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
        >
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92dvh] max-w-[560px] rounded-t-sheet bg-white outline-none after:absolute after:inset-x-0 after:top-full after:h-52 after:bg-white"
            initial={{ y: "100%" }}
            animate={{ y: 0, transition: SPRING.sheet }}
            exit={{ y: "102%", transition: SPRING.sheetOut }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 1 }}
            onDragEnd={(_, { offset, velocity }) => {
              if (offset.y > 120 || velocity.y > 500) onClose();
            }}
          >
            <div
              aria-hidden
              onPointerDown={(e) => drag.start(e)}
              className="absolute inset-x-0 top-0 z-10 h-7 touch-none"
            >
              <span className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-sm bg-option" />
            </div>
            <div className="max-h-[92dvh] overflow-y-auto overscroll-contain px-4 pt-[22px] pb-safe-40">
              {children}
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
