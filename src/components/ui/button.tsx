"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { type HTMLMotionProps, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/springs";

const button = cva(
  "flex h-12 select-none items-center justify-center whitespace-nowrap rounded-button font-bold text-16 transition-[background-color,opacity] duration-150",
  {
    variants: {
      variant: {
        main: "bg-ink text-white enabled:hover:bg-ink-hover",
        sub: "border-[1.5px] border-control bg-white text-ink enabled:hover:bg-side",
        danger: "bg-red text-white enabled:hover:bg-red-hover",
      },
    },
    defaultVariants: { variant: "main" },
  },
);

type Props = HTMLMotionProps<"button"> &
  VariantProps<typeof button> & { busy?: boolean };

export function Button({
  variant,
  busy,
  className,
  children,
  disabled,
  ...props
}: Props) {
  return (
    <motion.button
      type="button"
      whileTap={disabled || busy ? undefined : { scale: 0.975 }}
      transition={SPRING.press}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        button({ variant }),
        disabled && !busy && "opacity-28",
        className,
      )}
      {...props}
    >
      {busy ? <Spinner label="処理中" /> : children}
    </motion.button>
  );
}

/** 下線の文字の操作 */
export function TextButton({ className, ...props }: HTMLMotionProps<"button">) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={SPRING.press}
      className={cn(
        "relative select-none text-15 underline underline-offset-2 after:absolute after:-inset-x-2 after:-inset-y-3.5 hover:decoration-2",
        className,
      )}
      {...props}
    />
  );
}

/** 絵だけのボタン */
export function IconButton({ className, ...props }: HTMLMotionProps<"button">) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      transition={SPRING.press}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-lg pc:size-10 pc:hover:bg-hover",
        className,
      )}
      {...props}
    />
  );
}

/** 回る印。横に文がなければ、label で何をしているかを伝える */
export function Spinner({
  label,
  spinning = true,
  className,
  ...props
}: HTMLMotionProps<"span"> & { label?: string; spinning?: boolean }) {
  return (
    <motion.span
      role={label && "status"}
      aria-label={label}
      aria-hidden={!label || undefined}
      className={cn(
        "inline-block size-5 rounded-full border-[2.5px] border-current border-r-transparent",
        spinning && "animate-spin",
        className,
      )}
      {...props}
    />
  );
}
