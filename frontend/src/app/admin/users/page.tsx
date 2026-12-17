"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CalendarDays, Eye, LoaderCircle, Mail, Music2, Phone, Plus, RefreshCw, Search, ShieldCheck, Users, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/components/shared/ToastProvider";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatEventDate } from "@/lib/format";
import api from "@/lib/axios";
import { useAuthStore } from "@/stores/authStore";
import type { User, UserRole } from "@/features/auth/types";
import type { ApiResponse } from "@/types/api";
import { adminQueryDefaults, adminQueryKeys, fetchAdminUserList } from "@/features/admin/queries";

const field =
  "h-11 w-full rounded-xl border border-white/10 bg-[#11110f] pl-9 pr-3 text-sm text-[#f5f0e5] outline-none transition placeholder:text-white/30 focus:border-[#c9a85e]";

export default function AdminUsersPage() {
  const { error, success } = useToast();
  const currentUser = useAuthStore((state) => state.user);
  const usersQuery = useQuery({
    ...adminQueryDefaults,
    queryKey: adminQueryKeys.users,
    queryFn: fetchAdminUserList,
  });
  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const loading = false;
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [newAccount, setNewAccount] = useState({ name: "", email: "", phone: "", password: "", role: "staff" as "staff" | "admin" });

  useEffect(() => {
    if (usersQuery.error) {
      error(getApiErrorMessage(usersQuery.error, "Data pengguna tidak dapat dimuat."));
    }
  }, [error, usersQuery.error]);

  useEffect(() => {
    if (!createOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !creating) setCreateOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [createOpen, creating]);

  useEffect(() => {
    if (!selectedUser) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !roleSaving) setSelectedUser(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedUser, roleSaving]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id");
    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesSearch = !query || [user.name, user.email, user.phone, user.role]
        .filter(Boolean)
        .some((value) => value!.toLocaleLowerCase("id").includes(query));
      return matchesRole && matchesSearch;
    });
  }, [roleFilter, search, users]);

  const customerCount = users.filter((user) => user.role === "customer").length;
  const staffCount = users.filter((user) => user.role === "staff").length;
  const adminCount = users.filter((user) => user.role === "admin" || user.role === "super_admin").length;

  const changeRole = async (id: number, role: UserRole) => {
    if (currentUser?.role !== "super_admin" || id === currentUser.id) return;
    setRoleSaving(true);
    try {
      const response = await api.patch<ApiResponse<User>>(`/users/${id}/role`, { role });
      const savedUser = response.data.data;
      setSelectedUser((current) => current?.id === id ? { ...current, ...savedUser } : current);
      await usersQuery.refetch();
      success("Role pengguna berhasil diperbarui.");
    } catch (changeError) {
      error(getApiErrorMessage(changeError, "Role pengguna tidak dapat diperbarui."));
    } finally {
      setRoleSaving(false);
    }
  };

  const roleLabel = (role: UserRole) => ({
    customer: "Pelanggan",
    staff: "Staff",
    admin: "Admin",
    super_admin: "Super admin",
  })[role];

  const handleCreateAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreating(true);
    try {
      await api.post("/users", newAccount);
      setNewAccount({ name: "", email: "", phone: "", password: "", role: "staff" });
      setCreateOpen(false);
      await usersQuery.refetch();
      success("Akun berhasil ditambahkan.");
    } catch (createError) {
      error(getApiErrorMessage(createError, "Akun tidak dapat ditambahkan."));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-full px-5 py-8 text-[#f5f0e5] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-[rgba(201,168,94,0.12)] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-400">
              Admin · Pengguna
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Data Pengguna
            </h1>
            <p className="mt-1 text-sm text-[#817a6a]">
              Lihat akun pelanggan, petugas, admin, dan super admin.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            {currentUser?.role === "super_admin" && <button type="button" onClick={() => setCreateOpen((open) => !open)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#c9a85e] px-3.5 text-xs font-bold text-[#17150f] transition hover:bg-[#ddbd75]">
              {createOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {createOpen ? "Tutup" : "Tambah staff/admin"}
            </button>}
            <button
              type="button"
              onClick={() => void usersQuery.refetch()}
              disabled={usersQuery.isFetching}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[rgba(201,168,94,0.2)] bg-white/[0.03] px-3.5 text-xs font-semibold text-[#c9a85e] transition hover:bg-[#c9a85e]/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${usersQuery.isFetching ? "animate-spin" : ""}`} />
              Muat ulang
            </button>
          </div>
        </header>

        {createOpen && currentUser?.role === "super_admin" && <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="create-account-title">
          <button type="button" aria-label="Tutup dialog" disabled={creating} onClick={() => setCreateOpen(false)} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <form onSubmit={handleCreateAccount} className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[rgba(201,168,94,0.25)] bg-[#141410] p-5 text-[#f5f0e5] shadow-2xl sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c9a85e]">Manajemen akses</p>
                <h2 id="create-account-title" className="mt-1 text-lg font-bold">Tambah akun staff atau admin</h2>
                <p className="mt-1 text-xs text-[#817a6a]">Isi data akun dan kata sandi awal untuk pengguna.</p>
              </div>
              <button type="button" disabled={creating} onClick={() => setCreateOpen(false)} aria-label="Tutup" className="rounded-lg p-2 text-[#aaa69b] transition hover:bg-white/10 hover:text-white disabled:opacity-50"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#aaa69b]">Nama
                <input required minLength={3} maxLength={150} value={newAccount.name} onChange={(event) => setNewAccount({ ...newAccount, name: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 text-sm text-[#f5f0e5] outline-none focus:border-[#c9a85e]" />
              </label>
              <label className="text-xs font-semibold text-[#aaa69b]">Email
                <input required type="email" maxLength={255} value={newAccount.email} onChange={(event) => setNewAccount({ ...newAccount, email: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 text-sm text-[#f5f0e5] outline-none focus:border-[#c9a85e]" />
              </label>
              <label className="text-xs font-semibold text-[#aaa69b]">Nomor telepon <span className="font-normal text-[#817a6a]">(opsional)</span>
                <input type="tel" maxLength={30} value={newAccount.phone} onChange={(event) => setNewAccount({ ...newAccount, phone: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 text-sm text-[#f5f0e5] outline-none focus:border-[#c9a85e]" />
              </label>
              <label className="text-xs font-semibold text-[#aaa69b]">Kata sandi awal
                <input required type="password" minLength={8} maxLength={100} autoComplete="new-password" value={newAccount.password} onChange={(event) => setNewAccount({ ...newAccount, password: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 text-sm text-[#f5f0e5] outline-none focus:border-[#c9a85e]" />
              </label>
              <label className="text-xs font-semibold text-[#aaa69b]">Role
                <select value={newAccount.role} onChange={(event) => setNewAccount({ ...newAccount, role: event.target.value as "staff" | "admin" })} className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 text-sm text-[#f5f0e5] outline-none focus:border-[#c9a85e]">
                  <option value="staff">Staff</option><option value="admin">Admin</option>
                </select>
              </label>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-white/[0.08] pt-4 sm:flex-row sm:justify-end">
              <button type="button" disabled={creating} onClick={() => setCreateOpen(false)} className="h-10 rounded-xl border border-white/10 px-4 text-xs font-semibold text-[#aaa69b] transition hover:bg-white/[0.05] disabled:opacity-50">Batal</button>
              <button type="submit" disabled={creating} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#c9a85e] px-4 text-xs font-bold text-[#17150f] disabled:opacity-50">
                {creating && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}{creating ? "Menyimpan..." : "Buat akun"}
              </button>
            </div>
          </form>
        </div>}

        {selectedUser && <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="user-detail-title">
          <button type="button" aria-label="Tutup detail pengguna" disabled={roleSaving} onClick={() => setSelectedUser(null)} className="absolute inset-0 bg-[#11183a]/55 backdrop-blur-sm" />
          <section className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[26px] border border-[#dfe5fb] bg-white text-[#202b5c] shadow-[0_32px_100px_rgba(20,32,80,0.3)]">
            <header className="flex items-start justify-between gap-4 border-b border-[#e8ebf7] bg-gradient-to-r from-[#eef3ff] via-white to-[#f5f0ff] p-5 sm:p-7">
              <div className="flex min-w-0 items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#586fe2] to-[#8b5dd7] text-lg font-extrabold uppercase text-white shadow-[0_8px_22px_rgba(99,102,241,0.22)]">{selectedUser.name.trim().charAt(0)}</span>
                <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6766c9]">Detail pengguna</p><h2 id="user-detail-title" className="mt-1 truncate text-lg font-extrabold sm:text-xl">{selectedUser.name}</h2><p className="mt-1 truncate text-xs text-[#657093]">ID akun #{selectedUser.id}</p></div>
              </div>
              <button type="button" disabled={roleSaving} onClick={() => setSelectedUser(null)} aria-label="Tutup" className="rounded-xl border border-[#dfe4f3] bg-white p-2 text-[#69749a] transition hover:bg-[#f5f6ff] hover:text-[#554dc6] disabled:opacity-50"><X className="h-4 w-4" /></button>
            </header>

            <div className="space-y-6 p-5 sm:p-7">
              <section>
                <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#56618a]">Informasi akun</h3><span className="rounded-full border border-[#c7d2fe] bg-[#eef2ff] px-2.5 py-1 text-[10px] font-bold text-[#514dc2]">{roleLabel(selectedUser.role)}</span></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#e7ebf7] bg-[#fafbff] p-3.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf0ff] text-[#5369d4]"><Mail className="h-4 w-4" /></span><div className="min-w-0"><p className="text-[10px] font-semibold text-[#7580a2]">Email</p><p className="mt-1 break-all text-xs font-bold text-[#29345e]">{selectedUser.email}</p></div></div>
                  <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#e7ebf7] bg-[#fafbff] p-3.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f1edff] text-[#7655ce]"><Phone className="h-4 w-4" /></span><div className="min-w-0"><p className="text-[10px] font-semibold text-[#7580a2]">Nomor telepon</p><p className="mt-1 break-all text-xs font-bold text-[#29345e]">{selectedUser.phone || "Belum ditambahkan"}</p></div></div>
                  <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#e7ebf7] bg-[#fafbff] p-3.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f1edff] text-[#7655ce]"><Music2 className="h-4 w-4" /></span><div className="min-w-0"><p className="text-[10px] font-semibold text-[#7580a2]">Genre favorit</p><p className="mt-1 text-xs font-bold text-[#29345e]">{selectedUser.favorite_genre || "Belum dipilih"}</p></div></div>
                  <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#e7ebf7] bg-[#fafbff] p-3.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf0ff] text-[#5369d4]"><CalendarDays className="h-4 w-4" /></span><div className="min-w-0"><p className="text-[10px] font-semibold text-[#7580a2]">Tanggal bergabung</p><p className="mt-1 text-xs font-bold text-[#29345e]">{selectedUser.created_at ? formatEventDate(selectedUser.created_at, { day: "numeric", month: "long", year: "numeric" }) : "Tidak tersedia"}</p></div></div>
                </div>
              </section>

              <section className="border-t border-[#e8ebf7] pt-5">
                <div className="mb-3 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#615bd0]" /><h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#56618a]">Akses dan role</h3></div>
                {currentUser?.role === "super_admin" ? <>
                  <p className="mb-3 text-xs leading-5 text-[#7580a2]">Pilih role yang sesuai dengan tugas pengguna.</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {([
                      { role: "customer", title: "Pelanggan", description: "Pesan tiket dan lihat tiket miliknya." },
                      { role: "staff", title: "Staff", description: "Penjualan loket dan check-in tiket." },
                      { role: "admin", title: "Admin", description: "Kelola event, tiket, pesanan, dan pembayaran." },
                      { role: "super_admin", title: "Super admin", description: "Kelola operasional dan hak akses pengguna." },
                    ] as { role: UserRole; title: string; description: string }[]).map((option) => {
                      const active = selectedUser.role === option.role;
                      const isSelf = selectedUser.id === currentUser.id;
                      return <button key={option.role} type="button" disabled={active || isSelf || roleSaving} onClick={() => void changeRole(selectedUser.id, option.role)} className={`rounded-2xl border p-3.5 text-left transition disabled:cursor-not-allowed ${active ? "border-[#8b80e6] bg-gradient-to-br from-[#eef2ff] to-[#f5f0ff] ring-2 ring-[#8b80e6]/15" : "border-[#e5e9f4] bg-white hover:border-[#b8b5ee] hover:bg-[#faf9ff]"} ${isSelf ? "opacity-60" : ""}`}>
                        <span className="flex items-center justify-between gap-2"><span className="text-xs font-extrabold text-[#29345e]">{option.title}</span>{active && <span className="rounded-full bg-[#665bd1] px-2 py-0.5 text-[9px] font-bold text-white">Aktif</span>}{roleSaving && !active && <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#665bd1]" />}</span>
                        <span className="mt-1.5 block text-[10px] leading-4 text-[#7580a2]">{option.description}</span>
                      </button>;
                    })}
                  </div>
                  {selectedUser.id === currentUser.id && <p className="mt-3 text-[10px] font-medium text-[#7d6a39]">Role akun yang sedang digunakan tidak dapat diubah.</p>}
                </> : <p className="rounded-xl border border-[#e5e9f4] bg-[#fafbff] p-3.5 text-xs leading-5 text-[#657093]">Role ini menentukan akses pengguna. Hanya super admin yang dapat mengubahnya.</p>}
              </section>
            </div>
          </section>
        </div>}

        <section className="mt-6 grid gap-3 sm:grid-cols-4">
          {[
            { label: "Total pengguna", value: users.length },
            { label: "Pelanggan", value: customerCount },
            { label: "Petugas", value: staffCount },
            { label: "Admin dan super admin", value: adminCount },
          ].map(({ label, value }) => (
            <div
              key={label}
              className="rounded-2xl border border-[rgba(201,168,94,0.13)] bg-[#141410] p-4"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#817a6a]">
                {label}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
            </div>
          ))}
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[rgba(201,168,94,0.13)] bg-[#141410]">
          <div className="border-b border-white/[0.07] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-md sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#817a6a]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama, email, atau nomor telepon..."
                aria-label="Cari pengguna"
                className={field}
              />
            </div>
              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value as UserRole | "all")}
                aria-label="Filter berdasarkan role"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 text-sm text-[#f5f0e5] outline-none transition focus:border-[#c9a85e] sm:w-52"
              >
                <option value="all">Semua role</option>
                <option value="customer">Pelanggan</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super admin</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#817a6a]">
              <LoaderCircle className="h-5 w-5 animate-spin text-[#c9a85e]" />
              Memuat data pengguna...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c9a85e]/20 bg-[#c9a85e]/10 text-[#c9a85e]">
                <Users className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-semibold">
                {users.length === 0 ? "Belum ada pengguna" : "Pengguna tidak ditemukan"}
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#817a6a]">
                Ubah kata kunci pencarian untuk melihat pengguna.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[680px] text-left">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#817a6a]">
                      <th className="px-5 py-3">Pengguna</th>
                      <th className="px-4 py-3">Kontak</th>
                      <th className="px-4 py-3">Peran</th>
                      <th className="px-5 py-3">Bergabung</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#c9a85e]/15 text-xs font-bold uppercase text-[#dfc786]">
                              {user.name.slice(0, 1)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold">{user.name}</p>
                              <p className="mt-1 truncate text-[11px] text-[#817a6a]">
                                ID #{user.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-xs text-[#d8d1c1]">{user.email}</p>
                          <p className="mt-1 text-[11px] text-[#817a6a]">
                            {user.phone || "Nomor telepon belum diisi"}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <button type="button" onClick={() => setSelectedUser(user)} title="Lihat detail pengguna dan akses role" className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#4f66d8] to-[#7959d9] px-3 py-1.5 text-[10px] font-bold text-white shadow-[0_4px_12px_rgba(99,102,241,0.24)] transition hover:-translate-y-0.5 hover:from-[#435bd0] hover:to-[#6d4ecf] hover:shadow-[0_6px_16px_rgba(99,102,241,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a5b4fc] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141410]">
                            {roleLabel(user.role)}<Eye className="h-3 w-3" />
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-[#d8d1c1]">
                          {user.created_at
                            ? formatEventDate(user.created_at, {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-white/[0.06] md:hidden">
                {filteredUsers.map((user) => (
                  <article key={user.id} className="flex items-start gap-3 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#c9a85e]/15 text-xs font-bold uppercase text-[#dfc786]">
                      {user.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{user.name}</p>
                          <p className="mt-1 truncate text-xs text-[#817a6a]">{user.email}</p>
                        </div>
                        <button type="button" onClick={() => setSelectedUser(user)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#4f66d8] to-[#7959d9] px-3 py-1.5 text-[9px] font-bold text-white shadow-[0_4px_12px_rgba(99,102,241,0.24)] transition hover:-translate-y-0.5 hover:from-[#435bd0] hover:to-[#6d4ecf] hover:shadow-[0_6px_16px_rgba(99,102,241,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a5b4fc] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141410]" aria-label={`Lihat detail ${user.name}`}>
                          {roleLabel(user.role)}<Eye className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="mt-2 text-[11px] text-[#817a6a]">
                        {user.phone || "Nomor telepon belum diisi"}
                      </p>
                      <p className="mt-1 text-[11px] text-[#817a6a]">
                        {user.created_at
                          ? `Bergabung ${formatEventDate(user.created_at, {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}`
                          : `ID #${user.id}`}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
              <p className="border-t border-white/[0.06] px-5 py-3 text-[11px] text-[#817a6a]">
                Menampilkan {filteredUsers.length} dari {users.length} pengguna
              </p>
            </>
          )}
        </section>

        <p className="mt-4 text-[11px] leading-5 text-[#817a6a]">
          Halaman ini menyediakan akses lihat data pengguna. Perubahan data akun dikelola oleh
          pengguna melalui profil masing-masing.
        </p>
      </div>
    </div>
  );
}
