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
  size: number;
  className?: string;
}) {
  const box = { width: size, height: size };
  if (icon) {
    return (
      <Image
        src={`/icons/${icon}.webp`}
        alt=""
        {...box}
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
      style={{ ...box, fontSize: Math.round(size * 0.45) }}
    >
      {[...name.trim()][0] ?? ""}
    </span>
  );
}
