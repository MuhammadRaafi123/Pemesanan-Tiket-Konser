"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { changePassword, getProfile, updateProfile } from "@/features/auth/api";
import type { User } from "@/features/auth/types";
import { useAuthStore } from "@/stores/authStore";
import { useToast } from "@/components/shared/ToastProvider";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatEventDate } from "@/lib/format";
import { adminQueryKeys } from "@/features/admin/queries";

export default function AdminProfilePage() {
  const { user, setUser } = useAuthStore();
  const { success, error } = useToast();
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState<User | null>(user);
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordFormOpen, setPasswordFormOpen] = useState(false);

  useEffect(() => {
    let active = true;
    getProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setName(data.name);
        setPhone(data.phone ?? "");
        setUser(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(getApiErrorMessage(err, "Profil admin tidak dapat dimuat."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setUser]);

  const hasChanges =
    name.trim() !== (profile?.name ?? "") || phone.trim() !== (profile?.phone ?? "");

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 3) {
      error("Nama minimal 3 karakter.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile({ name: trimmedName, phone: phone.trim() });
      setProfile(updated);
      setName(updated.name);
      setPhone(updated.phone ?? "");
      setUser(updated);
      setLoadError("");
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.users });
      success("Profil admin berhasil diperbarui.");
    } catch (err) {
      error(getApiErrorMessage(err, "Profil admin gagal diperbarui."));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (newPassword.length < 8 || newPassword.length > 100) {
      error("Kata sandi baru harus berisi 8 sampai 100 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      error("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswords(false);
      setPasswordFormOpen(false);
      success("Kata sandi berhasil diubah.");
    } catch (err) {
      error(getApiErrorMessage(err, "Kata sandi gagal diubah."));
    } finally {
      setPasswordSaving(false);
    }
  };

  const closePasswordForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswords(false);
    setPasswordFormOpen(false);
  };

  const initials = (profile?.name ?? user?.name ?? "AD")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
  const role = profile?.role ?? user?.role ?? "admin";
  const roleLabel = {
    customer: "Pelanggan",
    staff: "Petugas",
    admin: "Admin",
    super_admin: "Super admin",
  }[role];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle className="h-8 w-8 animate-spin text-[#6262d8]" />
          <p className="text-xs font-semibold text-[#9299b2]">Memuat profil admin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-7 sm:py-8 xl:px-9">
      <header className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6262d8]">
          Pengaturan akun
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#252a54] sm:text-[30px]">
          Profil akun
        </h1>
        <p className="mt-1 text-sm text-[#9299b2]">
          Kelola informasi akun dan pengaturan keamanan.
        </p>
      </header>

      {loadError && (
        <div role="alert" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          {loadError} Data lokal akun tetap ditampilkan.
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(260px,0.72fr)_minmax(0,1.8fr)]">
        <aside className="rounded-[24px] border border-[#e7e9f4] bg-white p-5 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-6">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#2563eb] to-[#8b5cf6] p-[3px] shadow-[0_12px_30px_rgba(99,102,241,0.18)]">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-3xl font-extrabold tracking-wide text-[#4f46e5]">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full border-4 border-white bg-emerald-600 text-white">
                <ShieldCheck className="h-4 w-4" />
              </span>
            </div>
            <h2 className="mt-4 max-w-full truncate text-lg font-extrabold text-[#252a54]">
              {profile?.name || "Pengguna"}
            </h2>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f2f1ff] px-3 py-1 text-[10px] font-bold text-[#5b54cc]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {roleLabel}
            </span>
          </div>

          <div className="mt-6 space-y-3 border-t border-[#edf0f7] pt-5">
            <div className="flex min-w-0 items-center gap-3 text-left">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Mail className="h-4 w-4" />
              </span>
              <p className="truncate text-xs font-medium text-[#555d82]">{profile?.email ?? user?.email}</p>
            </div>
            {profile?.created_at && (
              <div className="flex items-center gap-3 text-left">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] text-[#9299b2]">Terdaftar sejak</p>
                  <p className="text-xs font-semibold text-[#555d82]">
                    {formatEventDate(profile.created_at, { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/80 p-4">
            <div className="flex items-center gap-2 text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <p className="text-xs font-bold">Role akun: {roleLabel}</p>
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-emerald-700">
              Akses dashboard admin diberikan sesuai peran akun yang terdaftar.
            </p>
          </div>
        </aside>

        <div className="space-y-5">
          <section className="rounded-[24px] border border-[#e7e9f4] bg-white p-5 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-7">
            <div className="border-b border-[#edf0f7] pb-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6262d8]">
                Informasi akun
              </p>
              <h2 className="mt-1 text-lg font-extrabold text-[#252a54]">Data administrator</h2>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="admin-profile-name" className="mb-2 block text-xs font-bold text-[#343960]">
                    Nama administrator
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9299b2]" />
                    <input
                      id="admin-profile-name"
                      autoComplete="name"
                      required
                      minLength={3}
                      maxLength={150}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="h-12 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] pl-10 pr-3 text-sm text-[#252a54] outline-none transition focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-profile-email" className="mb-2 block text-xs font-bold text-[#343960]">
                    Alamat email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9299b2]" />
                    <input
                      id="admin-profile-email"
                      type="email"
                      value={profile?.email ?? user?.email ?? ""}
                      readOnly
                      aria-describedby="admin-email-note"
                      className="h-12 w-full cursor-not-allowed rounded-xl border border-[#e5e8f1] bg-[#f1f4f9] pl-10 pr-3 text-sm text-[#555d82] outline-none"
                    />
                  </div>
                  <p id="admin-email-note" className="mt-1.5 text-[10px] text-[#9299b2]">
                    Email login hanya dapat diubah melalui dukungan administrator.
                  </p>
                </div>

                <div>
                  <label htmlFor="admin-profile-phone" className="mb-2 block text-xs font-bold text-[#343960]">
                    Nomor telepon <span className="font-normal text-[#9299b2]">(opsional)</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9299b2]" />
                    <input
                      id="admin-profile-phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={30}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="Tambahkan nomor telepon"
                      className="h-12 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] pl-10 pr-3 text-sm text-[#252a54] outline-none transition placeholder:text-[#aeb4c7] focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-profile-role" className="mb-2 flex items-center justify-between text-xs font-bold text-[#343960]">
                    Jabatan
                    <span className="text-[10px] font-medium text-[#9299b2]">Tidak dapat diubah</span>
                  </label>
                  <div className="relative">
                    <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7374d9]" />
                    <input
                      id="admin-profile-role"
                    value={roleLabel}
                      readOnly
                      className="h-12 w-full cursor-not-allowed rounded-xl border border-[#e5e8f1] bg-[#f1f4f9] pl-10 pr-3 text-sm font-semibold text-[#555d82] outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] text-[#9299b2]">
                    Hak akses dikelola oleh sistem.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#edf0f7] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] leading-4 text-[#9299b2]">
                  Perubahan nama dan nomor telepon disimpan pada akun Anda.
                </p>
                <button
                  type="submit"
                  disabled={saving || !hasChanges}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#075985] to-[#4f46e5] px-5 text-xs font-bold text-white shadow-[0_10px_24px_rgba(79,70,229,0.16)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {saving ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-[24px] border border-[#e7e9f4] bg-white p-5 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-7">
            <div className="flex items-center gap-3 border-b border-[#edf0f7] pb-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6262d8]">
                  Keamanan
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-[#252a54]">Akses & keamanan</h2>
              </div>
            </div>

            <div className="divide-y divide-[#edf0f7]">
              <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f5f6fb] text-[#8590ad]">
                  <LockKeyhole className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#343960]">Kata sandi</p>
                  <p className="mt-1 text-[11px] text-[#9299b2]">
                    Ubah kata sandi akun untuk menjaga keamanan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (passwordFormOpen) {
                      closePasswordForm();
                    } else {
                      setPasswordFormOpen(true);
                    }
                  }}
                  disabled={passwordSaving}
                  aria-expanded={passwordFormOpen}
                  aria-controls="admin-password-change-form"
                  className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-xl border border-[#e4e7f2] px-3 text-xs font-bold text-[#4f46e5] transition hover:bg-[#f5f6ff] disabled:opacity-50 sm:self-auto"
                >
                  {passwordFormOpen ? "Tutup" : "Ubah kata sandi"}
                  {passwordFormOpen ? <X className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />}
                </button>
              </div>

              {passwordFormOpen && (
              <form
                id="admin-password-change-form"
                onSubmit={handlePasswordChange}
                className="space-y-4 py-4"
              >
                <label className="block">
                  <span className="mb-2 block text-xs font-bold text-[#343960]">
                    Kata sandi saat ini
                  </span>
                  <input
                    type={showPasswords ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    maxLength={100}
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    className="h-11 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-[#343960]">
                      Kata sandi baru
                    </span>
                    <input
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={100}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      className="h-11 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-[#343960]">
                      Ulangi kata sandi baru
                    </span>
                    <input
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={100}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className="h-11 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#edf0f7] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={closePasswordForm}
                      disabled={passwordSaving}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-[#e4e7f2] px-4 text-xs font-bold text-[#9299b2] transition hover:bg-[#f5f6ff] disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPasswords((visible) => !visible)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6262d8] hover:text-[#4f46e5]"
                    >
                      {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {showPasswords ? "Sembunyikan" : "Tampilkan"}
                    </button>
                    <Link
                      href="/forgot-password"
                      className="text-[11px] font-semibold text-[#9299b2] hover:text-[#6262d8]"
                    >
                      Lupa kata sandi?
                    </Link>
                  </div>
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#075985] to-[#4f46e5] px-4 text-xs font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {passwordSaving ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <KeyRound className="h-3.5 w-3.5" />
                    )}
                    {passwordSaving ? "Menyimpan..." : "Simpan kata sandi"}
                  </button>
                </div>
              </form>
              )}

              <div className="flex items-start gap-3 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f5f6fb] text-[#8590ad]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#343960]">Verifikasi dua langkah</p>
                  <p className="mt-1 text-[11px] leading-5 text-[#9299b2]">
                    Fitur verifikasi dua langkah belum tersedia untuk akun ini.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold text-slate-500">
                  Belum tersedia
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
