import type { MetadataRoute } from "next";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/app";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: "食材管理",
    description: APP_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    // 基準の例外 5-1: 端末に渡す色なので、globals.css の変数を使えない。--color-white と同じ値
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
