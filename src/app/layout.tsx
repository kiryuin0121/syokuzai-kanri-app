import type { Metadata, Viewport } from "next";
import { BIZ_UDPGothic } from "next/font/google";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/app";
import "./globals.css";

const biz = BIZ_UDPGothic({
  weight: ["400", "700"],
  variable: "--font-biz",
  display: "swap",
  // 日本語の字形は細かく分かれていて、使う分だけ読み込まれる
  preload: false,
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false, date: false, address: false },
  robots: { index: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={biz.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
