import type { SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;

const svg = (width: number, height: number, props: Props) => ({
  // 文字と一緒に、画面の大きさに合わせて伸び縮みさせる
  width: `${width / 16}rem`,
  height: `${height / 16}rem`,
  viewBox: `0 0 ${width} ${height}`,
  fill: "none",
  "aria-hidden": true as const,
  ...props,
});
const line = {
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export const PlusIcon = (p: Props) => (
  <svg {...svg(16, 16, p)}>
    <path d="M8 1.5v13M1.5 8h13" {...line} strokeWidth="2.4" />
  </svg>
);
export const SearchIcon = (p: Props) => (
  <svg {...svg(20, 20, p)}>
    <circle cx="8.5" cy="8.5" r="6" {...line} strokeWidth="2.1" />
    <path d="M13 13l5.5 5.5" {...line} strokeWidth="2.3" />
  </svg>
);
export const GearIcon = (p: Props) => (
  <svg {...svg(22, 22, p)} viewBox="0 0 24 24">
    <path
      d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z"
      {...line}
      strokeWidth="2"
    />
    <path
      d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L2 13.7v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8z"
      {...line}
      strokeWidth="1.8"
    />
  </svg>
);
export const CheckIcon = (p: Props) => (
  <svg {...svg(22, 22, p)}>
    <circle cx="11" cy="11" r="11" fill="currentColor" />
    <path
      d="M6.5 11.3l3 3 6-6.3"
      {...line}
      strokeWidth="2.2"
      className="stroke-white"
    />
  </svg>
);
export const RingIcon = (p: Props) => (
  <svg {...svg(22, 22, p)}>
    <circle
      cx="11"
      cy="11"
      r="10"
      strokeWidth="2"
      className="fill-white stroke-control"
    />
  </svg>
);
export const TickIcon = (p: Props) => (
  <svg {...svg(12, 10, p)}>
    <path d="M1.5 5.2l3 3 6-6.5" {...line} strokeWidth="2" />
  </svg>
);
export const DownIcon = (p: Props) => (
  <svg {...svg(12, 8, p)}>
    <path d="M1.5 1.5l4.5 4.5 4.5-4.5" {...line} strokeWidth="1.8" />
  </svg>
);
export const NextIcon = (p: Props) => (
  <svg {...svg(10, 16, p)}>
    <path d="M2 2l6 6-6 6" {...line} strokeWidth="2" />
  </svg>
);
export const BackIcon = (p: Props) => (
  <svg {...svg(10, 16, p)}>
    <path d="M8 2L2 8l6 6" {...line} strokeWidth="2" />
  </svg>
);
export const CloseIcon = (p: Props) => (
  <svg {...svg(14, 14, p)}>
    <path d="M2 2l10 10M12 2L2 12" {...line} strokeWidth="2" />
  </svg>
);
/** 「ない」の絵に重ねる ✕ */
export const CrossMark = (p: Props) => (
  <svg viewBox="0 0 40 40" fill="none" aria-hidden {...p}>
    <path
      d="M10 10L30 30M30 10L10 30"
      {...line}
      strokeWidth="7"
      className="stroke-white"
    />
    <path
      d="M10 10L30 30M30 10L10 30"
      {...line}
      strokeWidth="3.5"
      className="stroke-red"
    />
  </svg>
);
