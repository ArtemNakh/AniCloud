import { z } from "zod";

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username має містити мінімум 3 символи")
    .max(32, "Username має містити максимум 32 символи")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Дозволені лише латинські літери, цифри та підкреслення",
    ),
  email: z
    .string()
    .trim()
    .min(1, "Email обов'язковий")
    .email("Некоректний формат email"),
  password: z
    .string()
    .min(8, "Пароль має містити мінімум 8 символів")
    .max(128, "Пароль занадто довгий")
    .regex(/[A-Za-z]/, "Пароль має містити хоча б одну літеру")
    .regex(/\d/, "Пароль має містити хоча б одну цифру"),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export interface RegisterApiResponse {
  message?: string;
  user?: {
    id: string;
    email: string;
    username: string;
  };
}