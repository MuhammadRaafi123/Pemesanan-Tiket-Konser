import api from "@/lib/axios";
import { fetchAdminEvents, fetchAdminOrders, type AdminOrder } from "@/features/orders/adminApi";
import type { Artist } from "@/features/artists/types";
import type { Event, TicketCategory } from "@/features/events/types";
import type { User } from "@/features/auth/types";
import type { ApiResponse } from "@/types/api";

type AdminTicket = TicketCategory & {
  events?: { id: number | string; title: string };
};

export const adminQueryKeys = {
  root: ["admin"] as const,
  artists: ["admin", "artists"] as const,
  events: ["admin", "events"] as const,
  tickets: ["admin", "tickets"] as const,
  orders: ["admin", "orders"] as const,
  users: ["admin", "users"] as const,
  dashboard: ["admin", "dashboard"] as const,
};

export const adminQueryDefaults = {
  staleTime: 0,
  refetchOnWindowFocus: true,
} as const;

export async function fetchAdminArtistsList(): Promise<Artist[]> {
  const response = await api.get<ApiResponse<Artist[]>>("/artists");
  return response.data.data ?? [];
}

export async function fetchAdminEventList(): Promise<Event[]> {
  const response = await api.get<ApiResponse<Event[]>>("/events");
  return response.data.data ?? [];
}

export async function fetchAdminTicketList(): Promise<AdminTicket[]> {
  const response = await api.get<ApiResponse<AdminTicket[]>>("/tickets");
  return response.data.data ?? [];
}

export async function fetchAdminUserList(): Promise<User[]> {
  const response = await api.get<ApiResponse<User[]>>("/users");
  return response.data.data ?? [];
}

export interface AdminDashboardData {
  totalEvents: number;
  openEvents: number;
  closedEvents: number;
  totalArtists: number;
  totalOrders: number;
  ticketsSold: number;
  ticketsRemaining: number;
  totalRevenue: number;
  monthlyTrend: { label: string; orders: number; tickets: number }[];
  recentOrders: {
    id: number | string;
    code: string;
    name: string;
    event: string;
    total: number;
    status: string;
    date: string;
  }[];
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  const [orders, events, artists] = await Promise.all([
    fetchAdminOrders(),
    fetchAdminEvents(),
    fetchAdminArtistsList(),
  ]);
  const monthFormatter = new Intl.DateTimeFormat("id-ID", { month: "short" });
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      label: monthFormatter.format(date).replace(".", ""),
      orders: 0,
      tickets: 0,
    };
  });

  orders.forEach((order) => {
    if (order.status === "cancelled" || order.status === "rejected") return;
    const date = new Date(order.created_at);
    if (Number.isNaN(date.getTime())) return;
    const month = months.find(
      (item) => item.year === date.getFullYear() && item.month === date.getMonth(),
    );
    if (!month) return;
    month.orders += 1;
    if (order.status === "paid") {
      month.tickets += (order.order_items ?? []).reduce(
        (sum, item) => sum + Number(item.qty),
        0,
      );
    }
  });

  const orderedOrders = [...orders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const ticketsRemaining = events.reduce(
    (sum, event) =>
      sum +
      (event.ticket_categories ?? []).reduce(
        (ticketSum, category) => ticketSum + Number(category.remaining ?? 0),
        0,
      ),
    0,
  );
  const paidOrders = orders.filter((order) => order.status === "paid");
  const ticketsSold = paidOrders.reduce(
    (sum, order) =>
      sum +
      (order.order_items ?? []).reduce((itemSum, item) => itemSum + Number(item.qty), 0),
    0,
  );

  return {
    totalEvents: events.length,
    openEvents: events.filter((event) => event.status === "open").length,
    closedEvents: events.filter((event) => event.status === "closed").length,
    totalArtists: artists.length,
    totalOrders: orders.length,
    ticketsSold,
    ticketsRemaining,
    totalRevenue: paidOrders.reduce((sum, order) => sum + Number(order.total), 0),
    monthlyTrend: months.map(({ label, orders: monthOrders, tickets }) => ({
      label,
      orders: monthOrders,
      tickets,
    })),
    recentOrders: orderedOrders.slice(0, 5).map((order: AdminOrder) => ({
      id: order.id,
      code: order.order_code,
      name: order.users?.name ?? "Pelanggan",
      event: order.order_items?.[0]?.ticket_categories?.events?.title ?? "Event",
      total: Number(order.total),
      status: order.status,
      date: order.created_at,
    })),
  };
}
