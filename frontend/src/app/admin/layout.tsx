"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic2,
  Music2,
  Ticket,
  Users,
  ScanLine,
  ClipboardCheck,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { Loading } from "@/components/shared/Loading";

const NAV_GROUPS = [
  {
    label: "Ringkasan",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, roles: ["staff", "admin", "super_admin"] },
    ],
  },
  {
    label: "Operasional",
    items: [
      { href: "/admin/artists", label: "Artis", icon: Mic2, exact: false, roles: ["staff", "admin", "super_admin"] },
      { href: "/admin/events", label: "Event", icon: Music2, exact: false, roles: ["staff", "admin", "super_admin"] },
      { href: "/admin/orders", label: "Kelola pesanan", icon: BarChart3, exact: false, roles: ["staff", "admin", "super_admin"] },
      { href: "/admin/tickets", label: "Tiket", icon: Ticket, exact: false, roles: ["admin", "super_admin"] },
      { href: "/admin/scan", label: "Scan tiket", icon: ScanLine, exact: false, roles: ["staff", "admin", "super_admin"] },
    ],
  },
  {
    label: "Manajemen akses",
    items: [
      { href: "/admin/users", label: "Pengguna", icon: Users, exact: false, roles: ["admin", "super_admin"] },
    ],
  },
  {
    label: "Persetujuan",
    items: [
      { href: "/admin/requests", label: "Permintaan staff", icon: ClipboardCheck, exact: false, roles: ["admin", "super_admin"] },
    ],
  },
];

<<<<<<< HEAD
function AdminNavItems({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {NAV.map(({ href, label, icon: Icon, exact }) => {
        const active = isActive(href, exact);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
              active
                ? "bg-[#c9a85e]/15 text-[#c9a85e] shadow-[inset_0_0_0_1px_rgba(201,168,94,0.25)]"
                : "text-[#aaa69b] hover:bg-white/[0.05] hover:text-[#f5f0e5]"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 transition-colors ${
                active ? "text-[#c9a85e]" : "text-[#5a5448] group-hover:text-[#aaa69b]"
              }`}
            />
            {!collapsed && <span className="truncate">{label}</span>}
            {collapsed && (
              <span className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg border border-[rgba(201,168,94,0.2)] bg-[#1a1814] px-2.5 py-1.5 text-xs font-medium text-[#f5f0e5] shadow-xl group-hover:block">
                {label}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hydrated, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (hydrated && (!user || user.role !== "admin")) {
      router.replace("/home");
    }
  }, [hydrated, user, router]);

  if (!hydrated || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0b09]">
        <Loading message="Memeriksa akses admin..." />
      </main>
    );
  }
=======
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hydrated, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (hydrated && (!user || !["staff", "admin", "super_admin"].includes(user.role))) {
      router.replace("/home");
    }
  }, [hydrated, user, router]);

  useEffect(() => {
    const staffPaths = ["/admin/artists", "/admin/events", "/admin/orders", "/admin/scan", "/admin/profile"];
    const canStaffOpenPath = pathname === "/admin" || staffPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
    if (hydrated && user?.role === "staff" && !canStaffOpenPath) {
      router.replace("/admin");
    }
  }, [hydrated, pathname, user, router]);

  if (!hydrated || !user) {
    return (
      <main className="admin-theme flex min-h-screen items-center justify-center bg-[#f4f7ff]">
        <Loading message="Memeriksa akses admin..." />
      </main>
    );
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);
  const roleLabel = user.role === "super_admin" ? "Super admin" : user.role === "staff" ? "Petugas" : "Admin";
  const visibleNavGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(user.role)),
  })).filter((group) => group.items.length > 0);
>>>>>>> b0cd2d11369586293231f9125b9cb182c2c74f09

  return (
    <div className="admin-theme flex min-h-screen bg-[#f4f7ff] text-[#1d2550]">
      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#e7e9f4] bg-white shadow-[12px_0_40px_rgba(55,65,125,0.07)] transition-all duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          collapsed ? "lg:w-[68px]" : "lg:w-60"
        } ${mobileOpen ? "w-72 translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Logo */}
        <div
          className={`flex h-[88px] shrink-0 items-center border-b border-[#eef0f7] px-4 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          {!collapsed && (
            <Link href="/admin" className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7774ea]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2f1ff] ring-1 ring-inset ring-[#e6e5ff]">
                <Image src="/tixora1.png" alt="" width={72} height={36} className="h-6 w-auto" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-extrabold tracking-tight text-[#252a54]">Tixora</span>
                <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.18em] text-[#9299b2]">{roleLabel} workspace</span>
              </span>
            </Link>
          )}
          {collapsed && (
            <Link href="/admin" aria-label="Tixora admin" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4f46e5] to-[#8b5cf6] text-white shadow-[0_6px_14px_rgba(99,102,241,0.22)]">
              <LayoutDashboard className="h-[18px] w-[18px]" />
            </Link>
          )}
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#e9ebf5] bg-white text-[#9299b2] transition hover:border-[#d8d8fa] hover:bg-[#f7f7ff] hover:text-[#6262d8] lg:flex"
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-expanded={!collapsed}
          >
            <ChevronLeft
              className={`h-4 w-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-2 text-[#9299b2] transition hover:bg-[#f5f6fb] hover:text-[#6262d8] lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
<<<<<<< HEAD
        <AdminNavItems
          pathname={pathname}
          collapsed={collapsed}
          onNavigate={() => setMobileOpen(false)}
        />

        {/* User + Logout */}
        <div className="shrink-0 border-t border-[rgba(201,168,94,0.1)] p-3">
          {!collapsed && (
            <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#c9a85e]/20 text-xs font-bold text-[#c9a85e]">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#f5f0e5]">{user.name}</p>
                <p className="truncate text-[10px] text-[#5a5448]">{user.email}</p>
=======
        <nav aria-label={`Navigasi ${roleLabel}`} className="flex-1 space-y-6 overflow-y-auto px-3 py-6">
          {visibleNavGroups.map(({ label: groupLabel, items }) => (
            <div key={groupLabel}>
              {!collapsed && (
                <p className="mb-2 px-3 text-[9px] font-extrabold uppercase tracking-[0.2em] text-[#a1a8c4]">
                  {groupLabel}
                </p>
              )}
              <div className="space-y-1">
                {items.map(({ href, label, icon: Icon, exact }) => {
                  const active = isActive(href, exact);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7774ea] ${
                        active
                          ? "bg-[#f1f1ff] text-[#514bd1] shadow-[inset_3px_0_0_#6965e8]"
                          : "text-[#777f9b] hover:bg-[#f7f8fc] hover:text-[#4f46e5]"
                      } ${collapsed ? "justify-center px-0" : ""}`}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        active
                          ? "bg-white text-[#6262d8] shadow-[0_2px_8px_rgba(73,78,160,0.1)]"
                          : "text-[#9aa1b8] group-hover:bg-white group-hover:text-[#6262d8]"
                      }`}>
                        <Icon className="h-[17px] w-[17px]" />
                      </span>
                      {!collapsed && <span className="truncate">{href === "/admin/users" && user.role === "super_admin" ? "Pengguna & Role" : label}</span>}
                      {collapsed && (
                        <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-[#252a54] px-2.5 py-1.5 text-xs font-medium text-white shadow-xl group-hover:block">
                        {href === "/admin/users" && user.role === "super_admin" ? "Pengguna & Role" : label}
                        </span>
                      )}
                    </Link>
                  );
                })}
>>>>>>> b0cd2d11369586293231f9125b9cb182c2c74f09
              </div>
            </div>
          ))}
        </nav>

        {/* User + Logout */}
        <div className="shrink-0 border-t border-[#eef0f7] p-3">
          <Link
            href="/admin/profile"
            onClick={() => setMobileOpen(false)}
            aria-current={pathname === "/admin/profile" ? "page" : undefined}
            aria-label={`Buka profil admin ${user.name}`}
            title={collapsed ? user.name : undefined}
            className={`mb-2 flex items-center gap-2.5 rounded-xl border px-2.5 py-2.5 transition-colors ${
              pathname === "/admin/profile"
                ? "border-[#dfe1fb] bg-[#f1f1ff]"
                : "border-[#eef0f7] bg-[#fafbff] hover:border-[#dfe1fb] hover:bg-[#f6f6ff]"
            } ${collapsed ? "justify-center" : ""}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4f46e5] to-[#8b5cf6] text-xs font-bold text-white shadow-[0_3px_10px_rgba(99,102,241,0.2)]">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#252a54]">{user.name}</p>
                <p className="mt-0.5 truncate text-[10px] text-[#9299b2]">{user.email}</p>
              </div>
            )}
          </Link>
          <button
            onClick={() => { logout(); router.replace("/"); }}
            title={collapsed ? "Keluar" : undefined}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#9299b2] transition-all hover:bg-rose-50 hover:text-rose-600 ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && "Keluar"}
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-[#e8ebf4] bg-white/95 px-4 backdrop-blur-lg lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-xl border border-[#e7e9f4] p-2.5 text-[#6262d8] transition hover:bg-[#f5f6ff]"
            aria-label="Buka menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Image src="/tixora1.png" alt="Tixora" width={80} height={40} className="h-6 w-auto" />
          <span className="ml-auto rounded-full bg-[#f2f1ff] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#6262d8]">{roleLabel}</span>
        </header>

        <main className="min-w-0 flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
