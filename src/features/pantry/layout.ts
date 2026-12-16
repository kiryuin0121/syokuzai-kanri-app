export const LAYOUTS = ["sp", "duo", "pc"] as const;
export type Layout = (typeof LAYOUTS)[number];

export const LAYOUT_COOKIE = "layout";
