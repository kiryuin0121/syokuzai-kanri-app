import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** 入力欄の枠。入力中は枠を黒くする */
export const fieldBox =
  "relative flex h-11.5 items-center gap-2.5 rounded-input border-[1.5px] border-control bg-white px-3.5 text-16 transition-colors duration-200 focus-within:border-ink";

export const bareInput =
  "h-full w-full min-w-0 flex-1 appearance-none bg-transparent text-16 outline-none";

export function Label({
  optional,
  children,
  className,
  ...props
}: ComponentProps<"label"> & { optional?: boolean }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: htmlFor は使う側で渡す
    <label
      className={cn("mt-4.5 mb-2 block font-bold text-14", className)}
      {...props}
    >
      {children}
      {optional && (
        <span className="ml-2 font-normal text-13 text-ink-2">
          なくてもよい
        </span>
      )}
    </label>
  );
}

export function FieldError({
  id,
  children,
}: {
  id?: string;
  children?: ReactNode;
}) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-13 text-red">
      {children}
    </p>
  );
}
