"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/features/auth/schemas/auth.schema";
import { registerUser } from "@/features/auth/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { getApiErrorMessage } from "@/lib/apiError";

/* ─────────────────────────────────────────────
   Password Strength Indicator
   ───────────────────────────────────────────── */
function PasswordStrength({ password }: { password: string }) {
  const getStrength = useCallback((pw: string) => {
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  }, []);

  const strength = getStrength(password);
  const labels = ["", "Lemah", "Cukup", "Kuat", "Sangat Kuat"];
  const colors = [
    "bg-[#e8e5ef]",
    "bg-red-600",
    "bg-amber-600",
    "bg-emerald-600",
    "bg-[#6264b5]",
  ];

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-500 ${
              i <= strength ? colors[strength] : "bg-[#e8e5ef]"
            }`}
          />
        ))}
      </div>
      <p
        className={`text-[0.65rem] font-medium transition-colors duration-300 ${
          strength <= 1
          ? "text-red-600"
            : strength === 2
              ? "text-amber-700"
              : strength === 3
                ? "text-emerald-700"
                : "text-[#6264b5]"
        }`}
      >
        {labels[strength]}
      </p>
    </div>
  );
}

/* ═════════════════════════════════════════════
   MAIN REGISTER FORM COMPONENT
   ═════════════════════════════════════════════ */
export default function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: undefined, password: "" },
  });

  const watchPassword = watch("password");

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);

    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
      });

      router.replace("/login");
    } catch (error: unknown) {
      setServerError(
        getApiErrorMessage(error, "Registrasi gagal. Silakan coba lagi.")
      );
    }
  };

  /* Reusable futuristic input wrapper */
  const inputWrap = (fieldName: string, hasError: boolean) =>
    `group/input relative flex items-center gap-3 rounded-[14px] border px-4 py-3.5 transition-all duration-300 ${
      hasError
        ? "border-red-500/30 bg-red-500/[0.04] shadow-[0_0_20px_rgba(239,68,68,0.06)]"
        : focusedField === fieldName
          ? "border-[#6264b5] bg-[#f7f4fa] shadow-[0_0_0_3px_rgba(98,100,181,0.10)]"
          : "border-[#e8e5ef] bg-white hover:border-[#c8b7db] hover:bg-[#faf9fc]"
    }`;

  const iconCls = (fieldName: string, hasError: boolean) =>
    `h-[18px] w-[18px] shrink-0 transition-all duration-300 ${
      hasError
        ? "text-red-600"
        : focusedField === fieldName
          ? "text-[#6264b5]"
          : "text-[#8b90a7]"
    }`;

  return (
    <AuthShell eyebrow="Buat akunmu" title="Mulai dari satu momen." description="Buat akun gratis dan temukan konser terbaik untukmu." invitationTitle="Bersiaplah membuat cerita yang akan terus kamu ingat." invitationDescription="Buat akun Tixora dan buka pintu menuju konser pilihan, suasana panggung yang memukau, serta momen istimewa yang bisa kamu bagikan bersama teman-teman.">
      <div><form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  {/* Server error */}
                  {serverError && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-2xl border border-red-600/20 bg-red-50 px-4 py-3.5 text-sm leading-6 text-red-700"
                    >
                      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/15">
                        <AlertCircle className="h-3 w-3" />
                      </div>
                      <span>{serverError}</span>
                    </div>
                  )}

                  {/* ── Form Fields ──────────────────────── */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {/* Name */}
                    <div className="space-y-2 sm:col-span-2">
                      <label htmlFor="name" className="block text-[0.8rem] font-semibold text-[#071653]">
                        Nama Lengkap
                      </label>
                      <div className={inputWrap("name", Boolean(errors.name))}>
                        <UserRound
                          className={iconCls("name", Boolean(errors.name))}
                        />
                        <input
                          id="name"
                          placeholder="Masukkan nama lengkap"
                          autoComplete="name"
                          aria-invalid={Boolean(errors.name)}
                           className="w-full bg-transparent text-sm text-[#071653] outline-none placeholder:text-[#68708b]"
                          {...register("name")}
                          onFocus={() => setFocusedField("name")}
                          onBlur={() => setFocusedField(null)}
                        />
                      </div>
                      {errors.name && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
                          <AlertCircle className="h-3 w-3" />
                          {errors.name.message}
                        </p>
                      )}
                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                      <label
                        htmlFor="email"
                        className="block text-[0.8rem] font-semibold text-[#071653]"
                      >
                        Email
                      </label>
                      <div
                        className={inputWrap("email", Boolean(errors.email))}
                      >
                        <Mail
                          className={iconCls("email", Boolean(errors.email))}
                        />
                        <input
                          id="email"
                          type="email"
                          placeholder="you@example.com"
                          autoComplete="email"
                          aria-invalid={Boolean(errors.email)}
                           className="w-full bg-transparent text-sm text-[#071653] outline-none placeholder:text-[#68708b]"
                          {...register("email")}
                          onFocus={() => setFocusedField("email")}
                          onBlur={() => setFocusedField(null)}
                        />
                      </div>
                      {errors.email && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
                          <AlertCircle className="h-3 w-3" />
                          {errors.email.message}
                        </p>
                      )}
                    </div>

                    {/* Phone */}
                    <div className="space-y-2">
                      <label
                        htmlFor="phone"
                        className="block text-[0.8rem] font-semibold text-[#071653]"
                      >
                        No. Telepon{" "}
                        <span className="font-normal text-[#8b90a7]">
                          (opsional)
                        </span>
                      </label>
                      <div
                        className={inputWrap("phone", Boolean(errors.phone))}
                      >
                        <Phone
                          className={iconCls("phone", Boolean(errors.phone))}
                        />
                        <input
                          id="phone"
                          type="tel"
                          placeholder="0812 3456 7890"
                          autoComplete="tel"
                          aria-invalid={Boolean(errors.phone)}
                           className="w-full bg-transparent text-sm text-[#071653] outline-none placeholder:text-[#68708b]"
                          {...register("phone")}
                          onFocus={() => setFocusedField("phone")}
                          onBlur={() => setFocusedField(null)}
                        />
                      </div>
                      {errors.phone && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
                          <AlertCircle className="h-3 w-3" />
                          {errors.phone.message}
                        </p>
                      )}
                    </div>

                    {/* Password */}
                    <div className="space-y-2 sm:col-span-2">
                      <label
                        htmlFor="password"
                        className="block text-[0.8rem] font-semibold text-[#071653]"
                      >
                        Password
                      </label>
                      <div
                        className={inputWrap(
                          "password",
                          Boolean(errors.password)
                        )}
                      >
                        <LockKeyhole
                          className={iconCls(
                            "password",
                            Boolean(errors.password)
                          )}
                        />
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Minimal 8 karakter"
                          autoComplete="new-password"
                          aria-invalid={Boolean(errors.password)}
                           className="w-full bg-transparent text-sm text-[#071653] outline-none placeholder:text-[#68708b]"
                          {...register("password")}
                          onFocus={() => setFocusedField("password")}
                          onBlur={() => setFocusedField(null)}
                        />
                        <button
                          type="button"
                          aria-label={
                            showPassword
                              ? "Sembunyikan password"
                              : "Tampilkan password"
                          }
                          onClick={() => setShowPassword((c) => !c)}
                          className="rounded-full p-1 text-[#8b90a7] transition-all duration-300 hover:text-[#6264b5]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
                          <AlertCircle className="h-3 w-3" />
                          {errors.password.message}
                        </p>
                      )}
                      <PasswordStrength password={watchPassword || ""} />
                    </div>
                  </div>

                  {/* ── Submit Button ────────────────────── */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="group relative inline-flex h-[52px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#6264b5] via-[#7779c9] to-[#6264b5] px-6 text-sm font-bold text-[#fffdf2] shadow-lg shadow-[#6264b5]/30 transition-all duration-500 hover:shadow-xl hover:shadow-[#6264b5]/45 hover:-translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]"
                  >
                    {/* Sheen effect on hover */}
                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />

                    <span className="relative flex items-center gap-2.5">
                      {isSubmitting ? (
                        <svg
                          className="h-4 w-4 animate-spin"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            className="opacity-25"
                          />
                          <path
                            d="M4 12a8 8 0 018-8"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      {isSubmitting ? "Membuat akun..." : "Buat Akun Saya"}
                    </span>
                  </button>

                  {/* ── Divider ──────────────────────────── */}
                  <div className="flex items-center gap-4">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#e8e5ef] to-transparent" />
                    <span className="text-[0.65rem] font-medium uppercase tracking-widest text-[#68708b]">
                      atau
                    </span>
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#e8e5ef] to-transparent" />
                  </div>

                  {/* ── Login Link ───────────────────────── */}
                  <p className="text-center text-sm text-[#5c6482]">
                    Sudah punya akun?{" "}
                    <Link
                      href="/login"
                      className="font-semibold text-[#6264b5] transition-all duration-300 hover:text-[#c8b7db] hover:underline hover:underline-offset-4"
                    >
                      Masuk di sini
                    </Link>
                  </p>
                </form>      </div>
    </AuthShell>
  );
}
