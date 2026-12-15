import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// 自前の文字の大きさ（text-15 など）を、文字の色と取り違えないようにする
const twMerge = extendTailwindMerge({
  extend: { theme: { text: [(v: string) => /^\d+$/.test(v)] } },
});

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
