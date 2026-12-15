"use client";

import { motion } from "motion/react";
import { Dialog as Radix } from "radix-ui";
import type { ReactNode } from "react";
import { IconButton } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";

/** PC のダイアログ。AnimatePresence の中に置く */
export function Dialog({
  title,
  hideTitle,
  plain,
  onClose,
  className,
  children,
}: {
  title: string;
  /** 題を画面に出さず、読み上げだけに使う */
  hideTitle?: boolean;
  /** 確認のダイアログ。題を中央に置き、閉じるボタンを出さない */
  plain?: boolean;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Radix.Root open onOpenChange={(open) => !open && onClose()}>
      <Radix.Portal forceMount>
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-6">
          <Radix.Content asChild forceMount aria-describedby={undefined}>
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                transition: SPRING.dialog,
              }}
              exit={{
                opacity: 0,
                scale: 0.965,
                transition: { duration: 0.16, ease: "easeIn" },
              }}
              className={cn(
                "pointer-events-auto max-h-full overflow-y-auto overscroll-contain rounded-dialog bg-white outline-none",
                className,
              )}
            >
              {plain ? (
                <Radix.Title className="font-bold text-20 leading-[1.4]">
                  {title}
                </Radix.Title>
              ) : (
                <div className="flex items-center justify-between px-7 pt-5.5">
                  <Radix.Title
                    className={hideTitle ? "sr-only" : "font-bold text-20"}
                  >
                    {title}
                  </Radix.Title>
                  <IconButton
                    aria-label="閉じる"
                    onClick={onClose}
                    className="ml-auto"
                  >
                    <CloseIcon />
                  </IconButton>
                </div>
              )}
              {children}
            </motion.div>
          </Radix.Content>
        </div>
      </Radix.Portal>
    </Radix.Root>
  );
}
