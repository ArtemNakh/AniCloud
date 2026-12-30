"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ClientLogger } from "../../common/Logger";
import { registerLogger } from "../../common/LoggerInstances";
import { HttpRequestError, Post } from "../../common/Post.service";
import {
  type RegisterApiResponse,
  type RegisterFormValues,
  registerSchema,
} from "./Registration.schema";

interface RegistrationFormProps {
  endpoint?: string;
  onSuccess?: (data: RegisterApiResponse) => void;
}

export function RegistrationForm({
  endpoint = "/auth/register",
  onSuccess,
}: RegistrationFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: {
      username: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);

    const payload = {
      email: values.email.trim(),
      password: values.password,
      username: values.username.trim(),
    };

    try {
      const res = await Post<RegisterApiResponse, typeof payload>({
        url: endpoint,
        body: payload,
        logger: registerLogger,
        logMeta: {
          email: ClientLogger.maskEmail(payload.email),
          username: payload.username,
          hasPassword: Boolean(payload.password),
        },
      });

      if (!res.ok) {
        setServerError(res.data?.message ?? "Не вдалося завершити реєстрацію");
        return;
      }

      reset();
      onSuccess?.(res.data ?? {});
    } catch (err) {
      if (err instanceof HttpRequestError && err.code === "TIMEOUT") {
        setServerError("Сервер відповідає надто довго. Спробуйте ще раз.");
        return;
      }
      setServerError("Помилка мережі. Спробуйте ще раз.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex w-full flex-col gap-4 px-6 pb-8"
    >
      <div className="flex flex-col gap-1.5">
        <input
          type="text"
          autoComplete="username"
          placeholder="Username"
          aria-invalid={Boolean(errors.username)}
          {...register("username")}
          className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-amber-50 outline-none focus:border-[#00af5e]"
        />
        {errors.username && (
          <p className="text-xs text-rose-400">{errors.username.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <input
          type="email"
          autoComplete="email"
          placeholder="Email"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
          className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-amber-50 outline-none focus:border-[#00af5e]"
        />
        {errors.email && (
          <p className="text-xs text-rose-400">{errors.email.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <input
          type="password"
          autoComplete="new-password"
          placeholder="Password"
          aria-invalid={Boolean(errors.password)}
          {...register("password")}
          className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-amber-50 outline-none focus:border-[#00af5e]"
        />
        {errors.password && (
          <p className="text-xs text-rose-400">{errors.password.message}</p>
        )}
      </div>

      {serverError && <p className="text-sm text-rose-400">{serverError}</p>}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 cursor-pointer rounded-xl bg-[#00af5e] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#009a65] disabled:opacity-60"
      >
        {isSubmitting ? "Creating account..." : "Sign up"}
      </button>
    </form>
  );
}