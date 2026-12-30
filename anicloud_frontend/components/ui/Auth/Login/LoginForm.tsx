"use client";

import { type SubmitEvent, useState } from "react";
import { ClientLogger } from "../../common/Logger";
import { loginLogger } from "../../common/LoggerInstances";
import { Post } from "../../common/Post.service";
import { LoginResponse, validateField } from "./Login.validation";

interface LoginFormProps {
  onSuccess?: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const emailError = validateField("email", email);
    const passwordError = validateField("password", password, { minLength: 8 });

    if (emailError || passwordError) {
      const message = emailError ?? passwordError;
      loginLogger.warn("validation.failed", {
        email: ClientLogger.maskEmail(email),
        hasPassword: Boolean(password),
        reason: message,
      });
      setError(message);
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) {
      loginLogger.error("config.missing_api_url", {
        envKey: "NEXT_PUBLIC_API_URL",
      });
      setError("Не налаштовано адресу сервера.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await Post<
        LoginResponse,
        { email: string; password: string }
      >({
        url: `${apiUrl}/auth/login`,
        body: { email, password },
        logger: loginLogger,
        logMeta: {
          email: ClientLogger.maskEmail(email),
          hasPassword: Boolean(password),
        },
      });

      if (!res.ok) {
        setError(res.data?.message ?? "Невірний email або пароль");
        return;
      }

      onSuccess?.();
    } catch {
      setError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-amber-50 outline-none focus:border-[#00af5e]"
      />

      <input
        type="password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-amber-50 outline-none focus:border-[#00af5e]"
      />

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="cursor-pointer rounded-xl bg-[#00af5e] mb-10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#009a65] disabled:opacity-60"
      >
        {isSubmitting ? "Signing in..." : "Log in"}
      </button>
    </form>
  );
}