import Image from "next/image";
import { cn } from "@/lib/cn";

/** 食材の絵。絵のない品は、名前の頭文字を灰の地に置く */
export function FoodImage({
  icon,
  name,
  size,
  className,
}: {
  icon: string | null;
  name: string;
  /** 基準の画面での大きさ（px） */
  size: number;
  className?: string;
}) {
  const box = { width: `${size / 16}rem`, height: `${size / 16}rem` };
  if (icon) {
    return (
      <Image
        src={`/icons/${icon}.webp`}
        alt=""
        width={size}
        height={size}
        draggable={false}
        loading="eager"
        className={cn("shrink-0 object-contain", className)}
        style={box}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-tile bg-mono font-bold text-mono-ink",
        className,
      )}
      style={{ ...box, fontSize: `${(size * 0.45) / 16}rem` }}
    >
      {[...name.trim()][0] ?? ""}
    </span>
  );
}
