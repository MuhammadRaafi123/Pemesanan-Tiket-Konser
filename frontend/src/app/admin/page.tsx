"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Mic2,
  RefreshCw,
  ShoppingBag,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { adminQueryDefaults, adminQueryKeys, fetchAdminDashboardData, type AdminDashboardData } from "@/features/admin/queries";
import { formatCurrency } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/apiError";

type ChartPoint = { x: number; y: number };

function smoothLine(points: ChartPoint[]) {
  if (points.length < 2) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const midpointX = (points[index].x + points[index + 1].x) / 2;
    const midpointY = (points[index].y + points[index + 1].y) / 2;
    path += ` Q ${points[index].x} ${points[index].y} ${midpointX} ${midpointY}`;
  }
  const last = points[points.length - 1];
  path += ` Q ${last.x} ${last.y} ${last.x} ${last.y}`;
  return path;
}

export default function AdminPage() {
  const user = useAuthStore((state) => state.user);
  const dashboardQuery = useQuery({
    ...adminQueryDefaults,
    queryKey: adminQueryKeys.dashboard,
    queryFn: fetchAdminDashboardData,
  });
  const dashboard: AdminDashboardData | null = dashboardQuery.data ?? null;
  const loading = dashboardQuery.isPending;
  const [chartMode, setChartMode] = useState<"new" | "accumulated">("new");
  const loadError = dashboardQuery.error
    ? getApiErrorMessage(
        dashboardQuery.error,
        "Data dashboard tidak dapat dimuat. Periksa koneksi lalu coba lagi.",
      )
    : "";

  const statCards = [
    {
      label: "Pendapatan",
      value: formatCurrency(dashboard?.totalRevenue ?? 0),
      note: "Dari pembayaran lunas",
      icon: CircleDollarSign,
      tone: "blue",
    },
    {
      label: "Pesanan",
      value: dashboard?.totalOrders ?? 0,
      note: "Seluruh transaksi",
      icon: ShoppingBag,
      tone: "purple",
    },
    {
      label: "Tiket terjual",
      value: dashboard?.ticketsSold ?? 0,
      note: `${dashboard?.ticketsRemaining ?? 0} tiket tersisa`,
      icon: Ticket,
      tone: "violet",
    },
    {
      label: "Total event",
      value: dashboard?.totalEvents ?? 0,
      note: `${dashboard?.totalArtists ?? 0} artis terdaftar`,
      icon: CalendarDays,
      tone: "indigo",
    },
  ] as const;

  const monthlyTrend = dashboard?.monthlyTrend ?? [];
  const chartValues = monthlyTrend.reduce<
    { label: string; primary: number; secondary: number }[]
  >((points, month) => {
    const previous = points.at(-1);
    return [
      ...points,
      {
        label: month.label,
        primary:
          chartMode === "new" ? month.orders : (previous?.primary ?? 0) + month.orders,
        secondary:
          chartMode === "new" ? month.tickets : (previous?.secondary ?? 0) + month.tickets,
      },
    ];
  }, []);
  const chartMax = Math.max(...chartValues.flatMap((item) => [item.primary, item.secondary]), 1);
  const chartPoints = (key: "primary" | "secondary") =>
    chartValues.map((item, index) => ({
      x: 42 + (index * 676) / Math.max(chartValues.length - 1, 1),
      y: 198 - (item[key] / chartMax) * 156,
    }));
  const orderPoints = chartPoints("primary");
  const ticketPoints = chartPoints("secondary");
  const totalEvents = (dashboard?.openEvents ?? 0) + (dashboard?.closedEvents ?? 0);
  const openEvents = dashboard?.openEvents ?? 0;
  const closedEvents = dashboard?.closedEvents ?? 0;
  const openEventPercent = totalEvents ? (openEvents / totalEvents) * 100 : 0;
  const newOrdersThisMonth = monthlyTrend.at(-1)?.orders ?? 0;

  const statusStyle: Record<string, string> = {
    paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    rejected: "border-rose-200 bg-rose-50 text-rose-700",
    cancelled: "border-slate-200 bg-slate-50 text-slate-600",
  };

  const statusLabel: Record<string, string> = {
    paid: "Dibayar",
    pending: "Menunggu",
    rejected: "Ditolak",
    cancelled: "Batal",
  };

  const toneClass = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    violet: "bg-violet-50 text-violet-600",
    indigo: "bg-indigo-50 text-indigo-600",
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#6366f1] border-t-transparent" />
          <p className="text-xs font-semibold text-[#9299b2]">Memuat dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-7 sm:py-8 xl:px-9">
      <header className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#858baa]">
            Overview
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#252a54] sm:text-[30px]">
            Ringkasan bisnis
          </h1>
          <p className="mt-1 text-sm text-[#9299b2]">
            Selamat datang kembali, {user?.name?.split(" ")[0] ?? "Admin"}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void dashboardQuery.refetch()}
            disabled={dashboardQuery.isFetching}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e4e7f2] bg-white px-3.5 text-xs font-bold text-[#6262d8] shadow-sm transition hover:border-[#cfd3f2]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${dashboardQuery.isFetching ? "animate-spin" : ""}`} />
            Muat ulang
          </button>
          <Link
            href="/admin/orders"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] px-4 text-xs font-bold text-white shadow-[0_10px_24px_rgba(99,102,241,0.18)]"
          >
            Lihat pesanan
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {loadError && (
        <div role="alert" className="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold text-rose-700">{loadError}</p>
          <button
            type="button"
            onClick={() => void dashboardQuery.refetch()}
            className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-xl bg-white px-3 text-xs font-bold text-rose-700 shadow-sm sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba lagi
          </button>
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map(({ label, value, note, icon: Icon, tone }) => (
          <article
            key={label}
            className="min-w-0 rounded-2xl border border-[#e7e9f4] bg-white p-4 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9299b2]">
                  {label}
                </p>
                <p className="mt-2 truncate text-xl font-extrabold tracking-tight text-[#252a54] sm:text-2xl">
                  {value}
                </p>
              </div>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClass[tone]}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 border-t border-[#f0f1f7] pt-3 text-[10px] font-semibold text-[#9299b2]">
              <TrendingUp className="h-3 w-3 text-emerald-500" />
              <span className="truncate">{note}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="mt-5 grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.8fr)]">
        <article className="min-w-0 rounded-[24px] border border-[#e7e9f4] bg-white p-4 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6262d8]">
                Aktivitas pemesanan
              </p>
              <h2 className="mt-1 text-lg font-extrabold text-[#252a54] sm:text-xl">
                Tren pesanan & tiket
              </h2>
              <p className="mt-1 text-xs text-[#9299b2]">Performa enam bulan terakhir</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-xl bg-[#f3f5fb] p-1" aria-label="Mode grafik">
                {([
                  ["new", "Bulanan"],
                  ["accumulated", "Akumulasi"],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setChartMode(mode)}
                    aria-pressed={chartMode === mode}
                    className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${
                      chartMode === mode
                        ? "bg-white text-[#4f46e5] shadow-sm"
                        : "text-[#858baa] hover:text-[#4f46e5]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700 sm:inline-flex">
                <TrendingUp className="h-3 w-3" />
                +{newOrdersThisMonth} bulan ini
              </span>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-[#edf0f7] bg-gradient-to-b from-[#fafbff] to-white px-2 pt-3 sm:px-4">
            <svg
              viewBox="0 0 760 246"
              className="h-[210px] w-full overflow-visible sm:h-[250px]"
              role="img"
              aria-label={`Grafik ${chartMode === "new" ? "bulanan" : "akumulasi"} pesanan dan tiket selama enam bulan terakhir`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="orders-area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="tickets-area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[42, 94, 146, 198].map((y) => (
                <line key={y} x1="34" x2="730" y1={y} y2={y} stroke="#edf0f7" strokeDasharray="3 6" />
              ))}
              {orderPoints.length > 1 && (
                <>
                  <path
                    d={`${smoothLine(orderPoints)} L ${orderPoints.at(-1)?.x} 208 L ${orderPoints[0].x} 208 Z`}
                    fill="url(#orders-area)"
                  />
                  <path
                    d={`${smoothLine(ticketPoints)} L ${ticketPoints.at(-1)?.x} 208 L ${ticketPoints[0].x} 208 Z`}
                    fill="url(#tickets-area)"
                  />
                  <path d={smoothLine(orderPoints)} fill="none" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" />
                  <path d={smoothLine(ticketPoints)} fill="none" stroke="#7c3aed" strokeWidth="4" strokeLinecap="round" />
                </>
              )}
              {chartValues.map((item, index) => (
                <g key={item.label}>
                  <circle cx={orderPoints[index].x} cy={orderPoints[index].y} r="6" fill="#2563eb" stroke="white" strokeWidth="3">
                    <title>{item.label}: {item.primary} pesanan</title>
                  </circle>
                  <circle cx={ticketPoints[index].x} cy={ticketPoints[index].y} r="6" fill="#7c3aed" stroke="white" strokeWidth="3">
                    <title>{item.label}: {item.secondary} tiket</title>
                  </circle>
                  <text x={orderPoints[index].x} y="234" textAnchor="middle" fill="#858baa" fontSize="12" fontWeight="600">
                    {item.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#343960]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />
                Pesanan <span className="font-normal text-[#9299b2]">{dashboard?.totalOrders ?? 0} total</span>
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#343960]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#7c3aed]" />
                Tiket terjual <span className="font-normal text-[#9299b2]">{dashboard?.ticketsSold ?? 0} total</span>
              </span>
            </div>
            <p className="text-[10px] font-semibold text-[#9299b2]">
              {chartMode === "new" ? "Jumlah per bulan" : "Total berjalan selama periode"}
            </p>
          </div>
        </article>

        <article className="rounded-[24px] border border-[#e7e9f4] bg-white p-4 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6262d8]">
                Ringkasan event
              </p>
              <h2 className="mt-1 text-lg font-extrabold text-[#252a54] sm:text-xl">
                Status penjualan
              </h2>
            </div>
            <span className="text-right">
              <strong className="block text-lg font-extrabold text-[#252a54]">{totalEvents}</strong>
              <small className="text-[10px] text-[#9299b2]">total event</small>
            </span>
          </div>

          <div className="my-5 flex justify-center border-b border-[#edf0f7] pb-5">
            <div
              className="relative flex h-44 w-44 items-center justify-center rounded-full shadow-[0_8px_22px_rgba(79,70,229,0.12)]"
              style={{
                background:
                  totalEvents === 0
                    ? "#edf0f7"
                    : `conic-gradient(#2563eb 0 ${openEventPercent}%, #7c3aed ${openEventPercent}% 100%)`,
              }}
              role="img"
              aria-label={`${openEvents} event buka, ${closedEvents} event tutup`}
            >
              <div className="flex h-[124px] w-[124px] flex-col items-center justify-center rounded-full bg-white">
                <strong className="text-3xl font-extrabold tracking-tight text-[#252a54]">{totalEvents}</strong>
                <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.24em] text-[#9299b2]">Event</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-3 rounded-xl border border-[#edf0f7] bg-[#fbfcff] px-3 py-3">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2563eb]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#343960]">Penjualan dibuka</p>
                <p className="text-[10px] text-[#9299b2]">Event menerima pesanan</p>
              </div>
              <strong className="text-sm font-extrabold text-[#252a54]">{openEvents}</strong>
              <span className="rounded-lg bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-700">
                {totalEvents ? Math.round(openEventPercent) : 0}%
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-[#edf0f7] bg-[#fbfcff] px-3 py-3">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#7c3aed]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#343960]">Penjualan ditutup</p>
                <p className="text-[10px] text-[#9299b2]">Event tidak menerima pesanan</p>
              </div>
              <strong className="text-sm font-extrabold text-[#252a54]">{closedEvents}</strong>
              <span className="rounded-lg bg-violet-50 px-2 py-1 text-[9px] font-bold text-violet-700">
                {totalEvents ? Math.round(100 - openEventPercent) : 0}%
              </span>
            </div>
          </div>
        </article>
      </section>

      <section className="mt-5 rounded-[24px] border border-[#e7e9f4] bg-white p-4 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9299b2]">
              Aktivitas terbaru
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-[#252a54]">Pesanan terbaru</h2>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-[#6262d8] transition hover:bg-[#f2f1ff]"
          >
            Semua pesanan <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {dashboard?.recentOrders.length ? (
          <div className="mt-3 divide-y divide-[#edf0f7]">
            {dashboard.recentOrders.map((order) => (
              <div key={order.id} className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f1ff] text-[#6262d8]">
                  <Users className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#343960]">{order.name}</p>
                  <p className="mt-0.5 truncate text-[10px] text-[#9299b2]">
                    {order.code} · {order.event}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-extrabold text-[#6262d8]">{formatCurrency(order.total)}</p>
                  <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[8px] font-bold ${statusStyle[order.status] ?? "border-slate-200 bg-slate-50 text-slate-600"}`}>
                    {statusLabel[order.status] ?? order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex h-28 flex-col items-center justify-center rounded-xl bg-[#fafbff] text-center">
            <Clock3 className="h-6 w-6 text-[#b3b7ca]" />
            <p className="mt-2 text-xs font-semibold text-[#9299b2]">Belum ada pesanan</p>
          </div>
        )}
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Kelola artis", href: "/admin/artists", icon: Mic2 },
          { label: "Kelola event", href: "/admin/events", icon: CalendarDays },
          { label: "Kelola tiket", href: "/admin/tickets", icon: Ticket },
          { label: "Lihat pengguna", href: "/admin/users", icon: Users },
        ].map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-20 items-center gap-3 rounded-2xl border border-[#e7e9f4] bg-white px-3 py-3 shadow-[0_8px_28px_rgba(67,78,140,0.045)] transition hover:-translate-y-0.5 hover:border-[#cfd3f2] sm:px-4"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2f1ff] text-[#6262d8]">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold text-[#343960]">{label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
