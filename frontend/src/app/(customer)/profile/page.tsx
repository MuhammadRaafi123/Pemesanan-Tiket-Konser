"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserRound,
  WalletCards,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { Reveal } from "@/components/shared/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CountUp } from "@/components/shared/CountUp";
import { Loading } from "@/components/shared/Loading";
import { useAuthStore } from "@/stores/authStore";
import { useToast } from "@/components/shared/ToastProvider";
import { changePassword } from "@/features/auth/api";
import { fetchProfile, updateProfile } from "@/features/profile/api";
import type { UserProfile } from "@/features/profile/types";
import { formatEventDate } from "@/lib/format";

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser, logout } = useAuthStore();
  const { success, error } = useToast();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [favoriteGenre, setFavoriteGenre] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    fetchProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setName(data.name);
        setEmail(data.email);
        setPhone(data.phone || "");
        setFavoriteGenre(data.favorite_genre || "");
      })
      .catch(() => undefined)
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const updated = await updateProfile({ name: name.trim(), email: email.trim(), phone: phone.trim(), favorite_genre: favoriteGenre.trim() });
      setProfile(updated);
      setName(updated.name);
      setEmail(updated.email);
      setPhone(updated.phone || "");
      setFavoriteGenre(updated.favorite_genre || "");
      if (user) setUser({ ...user, name: updated.name, email: updated.email, phone: updated.phone || undefined, favorite_genre: updated.favorite_genre || "" });
      success("Profil akun berhasil diperbarui.");
    } catch {
      error("Gagal memperbarui profil.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 8 || newPassword.length > 100) {
      error("Kata sandi baru harus berisi 8 sampai 100 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      error("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setIsChangingPassword(true);
    try {
      await changePassword({ current_password: currentPassword, new_password: newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswords(false);
      setPasswordOpen(false);
      success("Kata sandi berhasil diubah.");
    } catch {
      error("Kata sandi gagal diubah. Periksa kata sandi saat ini lalu coba lagi.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const initials = (name || user?.name || "Pelanggan")
    .trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f7f8fc] text-[#252a54]">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 pt-28"><Loading message="Memuat profil akun..." /></main>
        <Footer /><MobileNav />
      </div>
    );
  }

  const stats = [
    { label: "Tiket dimiliki", value: profile?.tickets_count ?? 0, icon: Ticket },
    { label: "Total pesanan", value: profile?.orders_count ?? 0, icon: WalletCards },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f8fc] text-[#252a54]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-24 sm:px-7 sm:pt-28 lg:px-9">
        <header className="mb-6 flex flex-col gap-4 border-b border-[#e7e9f4] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6262d8]">Pengaturan akun</p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#252a54] sm:text-[30px]">Profil customer</h1>
            <p className="mt-1 text-sm text-[#9299b2]">Kelola informasi akun dan preferensi konsermu.</p>
          </div>
          <Button
            variant="secondary"
            onClick={() => { logout(); router.replace("/"); }}
            className="w-full gap-2 border-[#e7e9f4] bg-white text-[#555d82] hover:bg-[#f2f3fa] sm:w-auto"
          >
            <LogOut className="h-4 w-4" /> Keluar dari akun
          </Button>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(260px,0.72fr)_minmax(0,1.8fr)]">
          <Reveal>
            <aside className="rounded-[24px] border border-[#e7e9f4] bg-white p-5 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#2563eb] to-[#8b5cf6] p-[3px] shadow-[0_12px_30px_rgba(99,102,241,0.18)]">
                  <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-3xl font-extrabold tracking-wide text-[#4f46e5]">{initials}</div>
                  <span className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full border-4 border-white bg-emerald-600 text-white"><ShieldCheck className="h-4 w-4" /></span>
                </div>
                <h2 className="mt-4 max-w-full truncate text-lg font-extrabold text-[#252a54]">{profile?.name || "Customer"}</h2>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f2f1ff] px-3 py-1 text-[10px] font-bold text-[#5b54cc]"><UserRound className="h-3.5 w-3.5" />Customer</span>
              </div>

              <div className="mt-6 space-y-3 border-t border-[#edf0f7] pt-5">
                <div className="flex min-w-0 items-center gap-3 text-left">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Mail className="h-4 w-4" /></span>
                  <p className="truncate text-xs font-medium text-[#555d82]">{profile?.email || email}</p>
                </div>
                {profile?.joined_date && <div className="flex items-center gap-3 text-left">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><CalendarDays className="h-4 w-4" /></span>
                  <div><p className="text-[10px] text-[#9299b2]">Terdaftar sejak</p><p className="text-xs font-semibold text-[#555d82]">{formatEventDate(profile.joined_date, { day: "numeric", month: "long", year: "numeric" })}</p></div>
                </div>}
              </div>

              <div className="mt-5 space-y-1 rounded-2xl border border-[#edf0f7] bg-[#fafbff] p-3">
                {stats.map(({ label, value, icon: Icon }) => <div key={label} className="flex items-center justify-between gap-3 px-1 py-2">
                  <span className="flex items-center gap-2.5 text-[11px] font-medium text-[#626987]"><Icon className="h-4 w-4 text-[#6262d8]" />{label}</span>
                  <span className="text-sm font-bold text-[#252a54]"><CountUp value={value} /></span>
                </div>)}
                <div className="flex items-center justify-between gap-3 border-t border-[#edf0f7] px-1 pt-3">
                  <span className="flex items-center gap-2.5 text-[11px] font-medium text-[#626987]"><Heart className="h-4 w-4 text-[#6262d8]" />Genre favorit</span>
                  <span className="max-w-[55%] truncate text-right text-[11px] font-semibold text-[#252a54]">{favoriteGenre || "Belum diatur"}</span>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6262d8]">Keamanan akun</p>
                <p className="mt-1 text-[11px] leading-5 text-[#9299b2]">Perbarui kata sandi untuk menjaga akunmu tetap aman.</p>
                <Button type="button" variant="secondary" onClick={() => setPasswordOpen(true)} className="mt-3 w-full gap-2 border-[#e7e9f4] bg-white text-[#555d82] hover:bg-[#f2f3fa]">
                  <KeyRound className="h-4 w-4" />Ubah kata sandi
                </Button>
              </div>

            </aside>
          </Reveal>

          <Reveal delay={80}>
            <section className="rounded-[24px] border border-[#e7e9f4] bg-white p-5 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-7">
              <div className="border-b border-[#edf0f7] pb-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6262d8]">Informasi akun</p>
                <h2 className="mt-1 text-lg font-extrabold text-[#252a54]">Data pribadi</h2>
                <p className="mt-1 text-[11px] leading-5 text-[#9299b2]">Detail ini digunakan untuk mengelola pesanan dan menghubungimu.</p>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="profile-name">Nama lengkap</Label><Input id="profile-name" icon={<UserRound className="h-4 w-4" />} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nama lengkap" required minLength={3} maxLength={150} autoComplete="name" /></div>
                  <div className="space-y-2"><Label htmlFor="profile-email">Alamat email</Label><Input id="profile-email" type="email" icon={<Mail className="h-4 w-4" />} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" required autoComplete="email" /></div>
                  <div className="space-y-2"><Label htmlFor="profile-phone">Nomor telepon</Label><Input id="profile-phone" type="tel" icon={<Phone className="h-4 w-4" />} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="081234567890" autoComplete="tel" /></div>
                  <div className="space-y-2 sm:col-span-2"><Label htmlFor="profile-genre">Genre musik favorit</Label><Input id="profile-genre" icon={<Sparkles className="h-4 w-4" />} value={favoriteGenre} onChange={(event) => setFavoriteGenre(event.target.value)} placeholder="Contoh: Alternative rock, EDM, jazz" maxLength={100} /></div>
                </div>
                <div className="flex flex-col-reverse gap-3 border-t border-[#edf0f7] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[10px] leading-4 text-[#9299b2]">Perubahan akan tersimpan ke akun Tixora kamu.</p>
                  <Button type="submit" isLoading={isSaving} className="w-full gap-2 sm:w-auto"><Save className="h-4 w-4" />Simpan perubahan</Button>
                </div>
              </form>
            </section>
          </Reveal>

        </div>
      </main>
      {passwordOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget && !isChangingPassword) setPasswordOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="customer-password-dialog-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#e7e9f4] bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-[#edf0f7] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6262d8]">Keamanan akun</p>
                <h2 id="customer-password-dialog-title" className="mt-1 text-lg font-extrabold text-[#252a54]">Ubah kata sandi</h2>
                <p className="mt-1 text-[11px] leading-5 text-[#9299b2]">Masukkan kata sandi saat ini dan kata sandi baru.</p>
              </div>
              <button type="button" aria-label="Tutup" disabled={isChangingPassword} onClick={() => setPasswordOpen(false)} className="rounded-xl p-2 text-[#9299b2] transition hover:bg-[#f5f6fb] hover:text-[#252a54] disabled:opacity-50"><X className="h-5 w-5" /></button>
            </div>
            <form id="customer-password-change-form" onSubmit={handleChangePassword} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-[#343960]">Kata sandi saat ini</span>
                <input type={showPasswords ? "text" : "password"} autoComplete="current-password" required maxLength={100} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="h-11 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10" />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-[#343960]">Kata sandi baru</span>
                <input type={showPasswords ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={100} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="h-11 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10" />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-[#343960]">Ulangi kata sandi baru</span>
                <input type={showPasswords ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={100} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="h-11 w-full rounded-xl border border-[#dfe4f0] bg-[#f8faff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1] focus:ring-4 focus:ring-[#6366f1]/10" />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0f7] pt-4">
                <div className="flex flex-wrap items-center gap-4">
                  <button type="button" onClick={() => setShowPasswords((visible) => !visible)} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6262d8] hover:text-[#4f46e5]">{showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{showPasswords ? "Sembunyikan" : "Tampilkan"}</button>
                  <button type="button" onClick={() => router.push("/forgot-password")} className="text-[11px] font-semibold text-[#9299b2] hover:text-[#6262d8]">Lupa kata sandi?</button>
                </div>
                <Button type="submit" isLoading={isChangingPassword} className="w-full gap-2 sm:w-auto"><KeyRound className="h-4 w-4" />{isChangingPassword ? "Menyimpan..." : "Simpan kata sandi"}</Button>
              </div>
            </form>
          </section>
        </div>
      )}
      <Footer />
      <MobileNav />
    </div>
  );
}
