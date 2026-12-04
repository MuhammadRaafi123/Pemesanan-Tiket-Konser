"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, LogOut, Mail, Phone, Save, Sparkles, Ticket, User, WalletCards } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { Reveal } from "@/components/shared/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CountUp } from "@/components/shared/CountUp";
import { useAuthStore } from "@/stores/authStore";
import { useToast } from "@/components/shared/ToastProvider";
import { fetchProfile, updateProfile } from "@/features/profile/api";
import type { UserProfile } from "@/features/profile/types";
import { Loading } from "@/components/shared/Loading";
import { formatEventDate } from "@/lib/format";

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser, logout } = useAuthStore();
  const { success, error } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [favoriteGenre, setFavoriteGenre] = useState("");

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
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      const updated = await updateProfile({
        name,
        email,
        phone,
        favorite_genre: favoriteGenre,
      });

      setProfile(updated);
      if (user) setUser({ ...user, name, email });
      success("Profil akun berhasil diperbarui!");
    } catch {
      error("Gagal memperbarui profil.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white text-ink">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-4 pt-28">
          <Loading message="Memuat profil akun..." />
        </main>
        <Footer />
        <MobileNav />
      </div>
    );
  }

  const stats = [
    { label: "Tiket dimiliki", value: profile?.tickets_count ?? 0, icon: Ticket },
    { label: "Total pesanan", value: profile?.orders_count ?? 0, icon: WalletCards },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-28 sm:px-7 sm:pt-32 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 border-b border-[#e8e2ef] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#71628a]">Akun saya</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#211634] sm:text-3xl">Profil & preferensi</h1>
            <p className="mt-1.5 text-xs text-[#777087]">Kelola informasi akun dan ringkasan aktivitasmu.</p>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              logout();
              router.replace("/");
            }}
            className="w-full gap-2 border-[#e8dfe9] text-[#71518f] hover:bg-[#f5f1f8] sm:w-auto"
          >
            <LogOut className="h-4 w-4" /> Keluar dari akun
          </Button>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[.78fr_1.55fr] lg:gap-6">
          <Reveal>
            <aside className="rounded-2xl border border-[#e8e2ef] bg-[#fbf9fd] p-5 sm:p-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f0eaf8] text-lg font-extrabold uppercase text-[#6264b5]">
                  {(name.trim() || user?.name || "T").split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}
                </div>
                <div className="min-w-0"><p className="truncate text-sm font-bold text-[#211634]">{name || "Profil kamu"}</p><p className="mt-1 truncate text-[11px] text-[#777087]">{email}</p></div>
              </div>
              {profile?.joined_date ? <p className="mt-5 border-t border-[#eee9f3] pt-4 text-[10px] text-[#898396]">Bergabung sejak <span className="font-semibold text-[#625d73]">{formatEventDate(profile.joined_date)}</span></p> : null}

              <div className="mt-5 border-t border-[#eee9f3] pt-2">
                {stats.map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-[#f1edf4] py-3 last:border-0">
                    <span className="flex items-center gap-2.5 text-[11px] font-medium text-[#625d73]"><Icon className="h-4 w-4 text-[#796598]" />{label}</span>
                    <span className="text-sm font-bold text-[#211634]"><CountUp value={value} /></span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-2.5 text-[11px] font-medium text-[#625d73]"><Heart className="h-4 w-4 text-[#796598]" />Genre favorit</span>
                  <span className="max-w-[55%] truncate text-right text-[11px] font-semibold text-[#211634]">{favoriteGenre || "Belum diatur"}</span>
                </div>
              </div>
            </aside>
          </Reveal>

          <Reveal delay={80}>
            <section className="rounded-2xl border border-[#e8e2ef] bg-white p-5 sm:p-7">
              <div className="border-b border-[#eee9f3] pb-4">
                <h2 className="text-base font-bold text-[#211634]">Informasi pribadi</h2>
                <p className="mt-1 text-[11px] leading-5 text-[#777087]">Detail ini digunakan untuk mengelola pesanan dan menghubungimu.</p>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="profile-name">Nama lengkap</Label>
                    <Input
                      id="profile-name"
                      icon={<User className="h-4 w-4" />}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Nama lengkap"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="profile-email">Alamat email</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      icon={<Mail className="h-4 w-4" />}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="nama@email.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="profile-phone">Nomor telepon</Label>
                    <Input
                      id="profile-phone"
                      type="tel"
                      icon={<Phone className="h-4 w-4" />}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="081234567890"
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="profile-genre">Genre musik favorit</Label>
                    <Input
                      id="profile-genre"
                      icon={<Sparkles className="h-4 w-4" />}
                      value={favoriteGenre}
                      onChange={(event) => setFavoriteGenre(event.target.value)}
                      placeholder="Contoh: Alternative rock, EDM, jazz"
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-[#eee9f3] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[10px] leading-4 text-[#898396]">Perubahan akan tersimpan ke akun Tixora kamu.</p>
                  <Button type="submit" isLoading={isSaving} className="w-full gap-2 sm:w-auto">
                    <Save className="h-4 w-4" />
                    Simpan perubahan
                  </Button>
                </div>
              </form>
            </section>
          </Reveal>
        </div>
      </main>

      <Footer />
      <MobileNav />
    </div>
  );
}
