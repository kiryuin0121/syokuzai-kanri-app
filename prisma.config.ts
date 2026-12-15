import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Vercel 上では環境変数がすでにある。手元では開発用の値を先に読む
config({ path: [".env.development.local", ".env.local"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // マイグレーションは、プールを通さない接続で行う
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
