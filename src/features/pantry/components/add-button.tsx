import { Button } from "@/components/ui/button";
import { Roll } from "@/components/ui/roll";

/** 「n品を加える」。1品も選んでいない間は押せない */
export function AddButton({
  count,
  className,
  onClick,
}: {
  count: number;
  className?: string;
  onClick: () => void;
}) {
  return (
    <Button
      disabled={count === 0}
      aria-label={count ? `${count}品を加える` : undefined}
      className={className}
      onClick={onClick}
    >
      {count ? (
        <>
          <Roll value={count} />
          品を加える
        </>
      ) : (
        "加える"
      )}
    </Button>
  );
}
