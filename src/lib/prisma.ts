import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { env } from "@/env";
import { PrismaClient } from "@/generated/prisma/client";

const create = () =>
  new PrismaClient({
    adapter: new PrismaNeon({ connectionString: env.DATABASE_URL }),
  });

const store = globalThis as typeof globalThis & {
  prisma?: ReturnType<typeof create>;
};

export const prisma = store.prisma ?? create();

// 開発中の再読み込みで、接続が増え続けるのを防ぐ
if (process.env.NODE_ENV !== "production") store.prisma = prisma;
