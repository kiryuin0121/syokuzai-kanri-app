import { BIZ_UDPGothic } from "next/font/google";

export const biz = BIZ_UDPGothic({
  weight: ["400", "700"],
  variable: "--font-biz",
  display: "swap",
  // 日本語の字形は細かく分かれていて、使う分だけ読み込まれる
  preload: false,
});
