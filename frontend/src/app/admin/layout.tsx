"use client";

import { useEffect, useRef, useState } from "react";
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

const ADMIN_ROLES = ["staff", "admin", "super_admin"] as const;
const STAFF_ALLOWED_PATHS = [
  "/admin/artists",
  "/admin/catalog",
  "/admin/events",
  "/admin/orders",
  "/admin/scan",
  "/admin/profile",
];

function canAccessAdminPath(role: string, pathname: string): boolean {
  if (!ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number])) return false;
  if (role !== "staff") return true;
  return (
    pathname === "/admin" ||
    STAFF_ALLOWED_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hydrated, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

  const hasAdminRole = Boolean(user && ADMIN_ROLES.includes(user.role as (typeof ADMIN_ROLES)[number]));
  const canOpenCurrentPath = Boolean(user && canAccessAdminPath(user.role, pathname));

  useEffect(() => {
    if (!hydrated) return;
    if (!hasAdminRole) {
      router.replace("/home");
      return;
    }
    if (!canOpenCurrentPath) {
      router.replace("/admin");
    }
  }, [hydrated, hasAdminRole, canOpenCurrentPath, router]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const closeMobileMenu = () => {
    setMobileOpen(false);
    mobileMenuButtonRef.current?.focus();
  };

  if (!hydrated || !user || !hasAdminRole || !canOpenCurrentPath) {
    return (
      <main className="admin-theme flex min-h-screen items-center justify-center bg-[#f4f7ff] px-4">
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#4f46e5] border-t-transparent" aria-hidden="true" />
          <p className="text-xs font-semibold text-[#535b7a]">Memeriksa akses admin...</p>
        </div>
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

  return (
    <div className="admin-theme flex min-h-screen bg-[#f4f7ff] text-[#1d2550]">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-[#0a1b33]/45 lg:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar: lg:shrink-0 prevents flex compression by main content */}
      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#e3e7f3] bg-white shadow-[8px_0_24px_rgba(37,42,84,0.05)] transition-[width,transform] duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } ${mobileOpen ? "w-72 translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Header: stack brand + toggle vertically when collapsed so neither gets squished */}
        <div
          className={`flex shrink-0 border-b border-[#eef0f7] ${
            collapsed
              ? "flex-col items-center justify-center gap-2 px-2 py-3.5"
              : "h-[88px] flex-row items-center justify-between gap-2 px-4"
          }`}
        >
          <Link
            href="/admin"
            aria-label="Tixora admin"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center rounded-xl transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5] focus-visible:ring-offset-2 ${
              collapsed ? "justify-center" : "min-w-0 gap-2.5"
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2f1ff] ring-1 ring-inset ring-[#e2e0fc]">
              <Image src="/tixora1.png" alt="" width={72} height={36} className="h-6 w-auto object-contain" />
            </span>
            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-extrabold tracking-tight text-[#252a54]">Tixora</span>
                <span className="mt-0.5 block truncate text-[10px] font-bold uppercase tracking-[0.16em] text-[#535b7a]">{roleLabel} workspace</span>
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#e3e7f3] bg-white text-[#4b5373] transition hover:border-[#cfd3f2] hover:bg-[#f5f6ff] hover:text-[#4338ca] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5] focus-visible:ring-offset-2 lg:flex"
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-expanded={!collapsed}
            aria-controls="admin-sidebar"
            title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          >
            <ChevronLeft
              aria-hidden="true"
              className={`h-4 w-4 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={closeMobileMenu}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#4b5373] transition hover:bg-[#f5f6fb] hover:text-[#4338ca] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5] focus-visible:ring-offset-2 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label={`Navigasi ${roleLabel}`} className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {visibleNavGroups.map(({ label: groupLabel, items }) => (
            <div key={groupLabel}>
              {!collapsed && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#535b7a]">
                  {groupLabel}
                </p>
              )}
              <div className="space-y-1">
                {items.map(({ href, label, icon: Icon, exact }) => {
                  const active = isActive(href, exact);
                  const displayLabel =
                    href === "/admin/users" && user.role === "super_admin" ? "Pengguna & Role" : label;
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? displayLabel : undefined}
                      aria-label={collapsed ? displayLabel : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`group flex min-h-[44px] items-center rounded-xl text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5] focus-visible:ring-offset-2 ${
                        active
                          ? "bg-[#eef0ff] font-bold text-[#4338ca] shadow-[inset_3px_0_0_#4f46e5]"
                          : "font-medium text-[#4b5373] hover:bg-[#f5f6fb] hover:text-[#252a54]"
                      } ${collapsed ? "justify-center px-0" : "gap-3 px-2.5 py-2"}`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          active
                            ? "bg-white text-[#4338ca] shadow-[0_1px_4px_rgba(67,56,202,0.12)]"
                            : "text-[#535b7a] group-hover:bg-white group-hover:text-[#4338ca]"
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      {!collapsed && <span className="truncate">{displayLabel}</span>}
                    </Link>
                  );
                })}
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
            title={collapsed ? `${user.name} (Profil)` : undefined}
            className={`mb-2 flex min-h-[44px] items-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5] focus-visible:ring-offset-2 ${
              pathname === "/admin/profile"
                ? "border-[#c7caf7] bg-[#eef0ff] shadow-[inset_3px_0_0_#4f46e5]"
                : "border-[#e3e7f3] bg-[#fafbff] hover:border-[#cfd3f2] hover:bg-[#f5f6ff]"
            } ${collapsed ? "justify-center px-0 py-1.5" : "gap-2.5 px-2.5 py-2"}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4f46e5] text-xs font-bold text-white">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#252a54]">{user.name}</p>
                <p className="mt-0.5 truncate text-[11px] text-[#535b7a]">{user.email}</p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => { logout(); router.replace("/"); }}
            title={collapsed ? "Keluar" : undefined}
            aria-label={collapsed ? "Keluar dari dashboard admin" : undefined}
            className={`flex min-h-[44px] w-full cursor-pointer items-center rounded-xl text-xs font-semibold text-[#4b5373] transition-colors hover:bg-rose-50 hover:text-rose-700 active:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 ${
              collapsed ? "justify-center px-0" : "gap-2.5 px-3"
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && "Keluar"}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 !items-center gap-3 border-b border-[#e3e7f3] bg-white px-4 lg:hidden">
          <button
            ref={mobileMenuButtonRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-[#e3e7f3] px-3 text-xs font-bold text-[#4338ca] transition hover:bg-[#f5f6ff] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5] focus-visible:ring-offset-2"
            aria-label="Buka menu navigasi"
            aria-expanded={mobileOpen}
            aria-controls="admin-sidebar"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>Menu</span>
          </button>
          <Image src="/tixora1.png" alt="Tixora" width={80} height={40} className="h-6 w-auto" />
          <span className="ml-auto rounded-full bg-[#eef0ff] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4338ca]">{roleLabel}</span>
        </header>

        <main className="min-w-0 flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
