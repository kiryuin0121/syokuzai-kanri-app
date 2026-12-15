import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { env } from "@/env";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/features/auth/schema";
import { prisma } from "./prisma";

const https = (host?: string) => (host ? `https://${host}` : undefined);

const baseURL =
  env.VERCEL_ENV === "production"
    ? https(env.VERCEL_PROJECT_PRODUCTION_URL)
    : env.VERCEL_ENV === "preview"
      ? https(env.VERCEL_BRANCH_URL ?? env.VERCEL_URL)
      : `http://localhost:${process.env.PORT ?? 3000}`;

export const auth = betterAuth({
  baseURL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [https(env.VERCEL_URL), https(env.VERCEL_BRANCH_URL)].filter(
    (v) => v !== undefined,
  ),
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
  },
  // 在庫と記録は、外部キーの cascade で一緒に消える
  user: { deleteUser: { enabled: true } },
  session: {
    expiresIn: 60 * 60 * 24 * 60,
    updateAge: 60 * 60 * 24,
    // ログインから日がたっていても、設定からアカウントを削除できるようにする
    freshAge: 0,
    cookieCache: { enabled: true, maxAge: 60 },
  },
  // サーバーレスではメモリが共有されないので、回数の制限は DB で数える
  rateLimit: { storage: "database" },
  plugins: [nextCookies()],
});
