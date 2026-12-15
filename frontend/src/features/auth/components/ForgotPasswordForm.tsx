"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Mail, Send } from "lucide-react";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/features/auth/schemas/auth.schema";
import { forgotPassword } from "@/features/auth/api";
import { getApiErrorMessage } from "@/lib/apiError";

export default function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    setSuccess(false);

    try {
      await forgotPassword(values.email);
      setSuccess(true);
    } catch (error: unknown) {
      setServerError(getApiErrorMessage(error, "Terjadi kesalahan. Silakan coba lagi."));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[14px] border border-red-600/20 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      ) : null}
      {success ? (
        <div role="status" className="rounded-[14px] border border-green-600/20 bg-green-50 px-4 py-3 text-sm leading-6 text-green-700">
          Jika email terdaftar, tautan reset password telah dikirim. Periksa kotak masuk atau folder spam.
        </div>
      ) : null}

      {/* Email field */}
      <div className="login-field space-y-2">
        <label htmlFor="email" className="block text-sm font-semibold text-[#071653]">
          Email terdaftar
        </label>
        <div className={`flex items-center gap-3 rounded-[14px] border bg-white px-4 py-3.5 transition-all duration-300 focus-within:ring-2 ${
          errors.email
            ? "border-red-500/40 focus-within:border-red-500/60 focus-within:ring-red-500/10"
            : "border-[#d9d6e2] focus-within:border-[#6264b5]/70 focus-within:ring-[#6264b5]/20"
        }`}>
          <Mail className="h-4 w-4 shrink-0 text-[#6264b5]" />
          <input
            id="email"
            type="email"
            placeholder="nama@email.com"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            className="w-full bg-transparent text-sm text-[#071653] outline-none placeholder:text-[#68708b]"
            {...register("email")}
          />
        </div>
        {errors.email ? <p className="text-xs font-medium text-red-600">{errors.email.message}</p> : null}
        <p className="text-xs leading-5 text-[#5c6482]">
          Tautan untuk membuat password baru akan dikirim ke alamat email ini.
        </p>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#6264b5] via-[#7779c9] to-[#6264b5] px-6 text-sm font-bold text-[#fffdf2] shadow-lg shadow-[#6264b5]/30 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#6264b5]/40 disabled:pointer-events-none disabled:opacity-60 active:scale-[0.98]"
      >
        {isSubmitting ? (
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-25" />
            <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        ) : (
          <Send className="h-4 w-4" />
        )}
        {isSubmitting ? "Mengirim tautan..." : "Kirim tautan pemulihan"}
      </button>

      <p className="text-center text-sm text-[#5c6482]">
        Sudah ingat password?{" "}
        <Link href="/login" className="font-semibold text-[#6264b5] transition hover:text-[#8587d8]">
          Kembali ke login
        </Link>
      </p>
    </form>
  );
}
