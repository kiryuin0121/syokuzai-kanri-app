import { z } from "zod";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const email = z.email("メールアドレスの形で入れてください");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "パスワードを入れてください"),
});

export const signUpSchema = z.object({
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, `${PASSWORD_MIN}文字以上で入れてください`)
    .max(PASSWORD_MAX, `${PASSWORD_MAX}文字までで入れてください`),
});

export type Credentials = z.infer<typeof loginSchema>;
