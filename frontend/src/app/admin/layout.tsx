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
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { Loading } from "@/components/shared/Loading";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/artists", label: "Artis", icon: Mic2 },
  { href: "/admin/events", label: "Event", icon: Music2 },
  { href: "/admin/orders", label: "Pesanan", icon: BarChart3 },
  { href: "/admin/tickets", label: "Tiket", icon: Ticket },
  { href: "/admin/users", label: "Pengguna", icon: Users },
];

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
      <main className="admin-theme flex min-h-screen items-center justify-center bg-[#f4f7ff]">
        <Loading message="Memeriksa akses admin..." />
      </main>
    );
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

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
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#e6e9f5] bg-white shadow-[8px_0_35px_rgba(76,91,160,0.06)] transition-all duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          collapsed ? "lg:w-[68px]" : "lg:w-60"
        } ${mobileOpen ? "w-72 translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Logo */}
        <div
          className={`flex h-20 shrink-0 items-center border-b border-[#eef0f7] px-5 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          {!collapsed && (
            <Link href="/admin" className="flex items-center gap-2">
              <Image src="/tixora1.png" alt="Tixora" width={96} height={48} className="h-7 w-auto" />
              <span className="rounded-full bg-gradient-to-r from-[#4f46e5] to-[#8b5cf6] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-white">
                Admin
              </span>
            </Link>
          )}
          {collapsed && (
            <Link href="/admin">
              <Image src="/tixora1.png" alt="Tixora" width={32} height={32} className="h-6 w-auto" />
            </Link>
          )}
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="hidden rounded-lg p-1.5 text-[#5a5448] transition hover:text-[#c9a85e] lg:block"
            aria-label="Toggle sidebar"
          >
            <ChevronLeft
              className={`h-4 w-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-[#5a5448] transition hover:text-[#c9a85e] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {!collapsed && (
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a1a8c4]">
              Menu utama
            </p>
          )}
          {NAV.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-[#eef2ff] to-[#f5f1ff] text-[#5650d8] shadow-[inset_3px_0_0_#6366f1]"
                    : "text-[#7b829e] hover:bg-[#f7f8fc] hover:text-[#4f46e5]"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-[#6366f1]" : "text-[#a1a8c4] group-hover:text-[#6366f1]"}`} />
                {!collapsed && <span className="truncate">{label}</span>}
                {collapsed && (
                  <span className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg bg-[#252a54] px-2.5 py-1.5 text-xs font-medium text-white shadow-xl group-hover:block">
                    {label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User + Logout */}
        <div className="shrink-0 border-t border-[#eef0f7] p-3">
          <Link
            href="/admin/profile"
            onClick={() => setMobileOpen(false)}
            aria-current={pathname === "/admin/profile" ? "page" : undefined}
            aria-label={`Buka profil admin ${user.name}`}
            className={`mb-2 flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-colors ${
              pathname === "/admin/profile"
                ? "bg-[#f0f1ff] ring-1 ring-inset ring-[#dfe1fb]"
                : "bg-[#f6f7fc] hover:bg-[#f0f1ff]"
            } ${collapsed ? "justify-center" : ""}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4f46e5] to-[#8b5cf6] text-xs font-bold text-white">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#252a54]">{user.name}</p>
                <p className="truncate text-[10px] text-[#969db5]">{user.email}</p>
              </div>
            )}
          </Link>
          <button
            onClick={() => { logout(); router.replace("/"); }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#969db5] transition-all hover:bg-red-50 hover:text-red-500 ${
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
          <span className="ml-auto rounded-full bg-[#f2f1ff] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#6262d8]">Admin</span>
        </header>

        <main className="min-w-0 flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
