import { apiGet, apiPatch, apiUpload, type Artist, type ConcertEvent } from './api';

export type AdminPayment = {
  id: number | string;
  status: string;
  payment_method: string;
  payer_name?: string | null;
  transaction_reference?: string | null;
  paid_amount?: number | string | null;
  proof_image?: string | null;
  verified_at?: string | null;
};

export type AdminOrder = {
  id: number | string;
  user_id?: number | string;
  order_code: string;
  total: number | string;
  status: 'pending' | 'paid' | 'rejected' | 'cancelled';
  created_at: string;
  users?: { id?: number | string; name: string; email?: string; phone?: string } | null;
  order_items?: {
    id?: number | string;
    qty: number;
    subtotal?: number | string;
    ticket_categories?: {
      id?: number | string;
      category_name: string;
      price?: number | string;
      events?: { id?: number | string; title: string } | null;
    } | null;
  }[];
  payments?: AdminPayment[] | AdminPayment | null;
};

export type AdminTicket = {
  id: number | string;
  event_id: number | string;
  category_name: string;
  price: number | string;
  quota: number | string;
  remaining: number | string;
  reserved?: number | string;
  events?: { id: number | string; title: string } | null;
};

export type AdminPerformance = {
  id?: number | string;
  artist_id: number | string;
  sort_order: number;
  start_time?: string | null;
  end_time?: string | null;
  artist?: { id: number | string; name: string; photo?: string | null } | null;
};

export type AdminSetlistItem =
  | { order?: number; title: string; artist_name?: string | null; note?: string | null }
  | { order: number; song: { title: string }; artist?: { name?: string } | null; note?: string | null };

export type AdminEvent = ConcertEvent & {
  id: number | string;
  title: string;
  description: string;
  genre?: string | null;
  location: string;
  address?: string | null;
  location_detail?: { address?: string | null } | null;
  event_date: string;
  status: 'open' | 'closed';
  poster?: string | null;
  artists?: { id: number | string; name: string; photo?: string | null; genre?: string | null } | null;
  performances?: AdminPerformance[];
  setlist?: AdminSetlistItem[];
  ticket_categories?: AdminTicket[];
};

export type VenueSuggestion = {
  id: number | string;
  name: string;
  city?: string | null;
  province?: string | null;
  address?: string | null;
};

export type AdminUser = {
  id: number | string;
  name: string;
  email: string;
  phone?: string | null;
  favorite_genre?: string | null;
  role: 'customer' | 'staff' | 'admin' | 'super_admin';
  created_at?: string;
};

export type CatalogRequest = {
  id: number;
  request_type: 'artist' | 'event';
  requested_data: {
    name?: string;
    description?: string;
    title?: string;
    location?: string;
    event_date?: string;
    performances?: { artist_id: number; start_time?: string | null; end_time?: string | null; sort_order: number }[];
  };
  attachment_path?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewer_note?: string | null;
  submitter?: { id: number; name: string; email?: string } | null;
};

export type AdminDashboard = {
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
};

export const fetchAdminArtists = () => apiGet<Artist[]>('/artists');
export const fetchAdminEvents = () => apiGet<AdminEvent[]>('/events');
export const fetchAdminTickets = () => apiGet<AdminTicket[]>('/tickets');
export const fetchAdminOrders = () => apiGet<AdminOrder[]>('/orders');
export const fetchAdminUsers = () => apiGet<AdminUser[]>('/users');
export const fetchCatalogRequests = () => apiGet<CatalogRequest[]>('/catalog-requests');
export async function fetchEventLocations(): Promise<VenueSuggestion[]> {
  try {
    const data = await apiGet<{ items?: VenueSuggestion[] }>('/dummy/locations?limit=100&sort=name');
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}
export const reviewCatalogRequest = (id: number, decision: 'approved' | 'rejected', note?: string) =>
  apiPatch(`/catalog-requests/${id}/review`, { decision, ...(note ? { note } : {}) });
export const verifyAdminPayment = (id: number | string, status: 'approved' | 'rejected', rejectionReason?: string) =>
  apiPatch(`/payments/${id}/verify`, { status, ...(rejectionReason ? { rejection_reason: rejectionReason } : {}) });

export function getOrderPayment(order: AdminOrder) {
  return Array.isArray(order.payments) ? order.payments[0] : order.payments ?? undefined;
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date).replace('.', '');
}

export async function fetchAdminDashboard(): Promise<AdminDashboard> {
  const [orders, events, artists] = await Promise.all([
    fetchAdminOrders(),
    fetchAdminEvents(),
    fetchAdminArtists(),
  ]);
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return { year: date.getFullYear(), month: date.getMonth(), label: monthLabel(date), orders: 0, tickets: 0 };
  });

  orders.forEach((order) => {
    if (order.status === 'cancelled' || order.status === 'rejected') return;
    const date = new Date(order.created_at);
    if (Number.isNaN(date.getTime())) return;
    const month = months.find((item) => item.year === date.getFullYear() && item.month === date.getMonth());
    if (!month) return;
    month.orders += 1;
    if (order.status === 'paid') {
      month.tickets += (order.order_items ?? []).reduce((sum, item) => sum + Number(item.qty), 0);
    }
  });

  const orderedOrders = [...orders].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const paidOrders = orders.filter((order) => order.status === 'paid');
  const ticketsRemaining = events.reduce((sum, event) => sum + (event.ticket_categories ?? []).reduce(
    (ticketSum, category) => ticketSum + Number(category.remaining ?? 0), 0,
  ), 0);
  const ticketsSold = paidOrders.reduce((sum, order) => sum + (order.order_items ?? []).reduce(
    (itemSum, item) => itemSum + Number(item.qty), 0,
  ), 0);

  return {
    totalEvents: events.length,
    openEvents: events.filter((event) => event.status === 'open').length,
    closedEvents: events.filter((event) => event.status === 'closed').length,
    totalArtists: artists.length,
    totalOrders: orders.length,
    ticketsSold,
    ticketsRemaining,
    totalRevenue: paidOrders.reduce((sum, order) => sum + Number(order.total), 0),
    monthlyTrend: months.map(({ label, orders: monthlyOrders, tickets }) => ({ label, orders: monthlyOrders, tickets })),
    recentOrders: orderedOrders.slice(0, 5).map((order) => ({
      id: order.id,
      code: order.order_code,
      name: order.users?.name ?? 'Pelanggan',
      event: order.order_items?.[0]?.ticket_categories?.events?.title ?? 'Event',
      total: Number(order.total),
      status: order.status,
      date: order.created_at,
    })),
  };
}

export function createImageFormData(field: 'photo' | 'poster', image: { uri: string; fileName?: string | null; mimeType?: string | null; file?: File | null }, values: Record<string, string>) {
  const form = createAdminFormData(values);
  if (image.file) {
    form.append(field, image.file);
  } else {
    form.append(field, {
      uri: image.uri,
      name: image.fileName || `${field}.jpg`,
      type: image.mimeType || 'image/jpeg',
    } as unknown as Blob);
  }
  return form;
}

export function createAdminFormData(values: Record<string, string>) {
  const form = new FormData();
  Object.entries(values).forEach(([key, value]) => form.append(key, value));
  return form;
}

export const uploadAdminForm = apiUpload;
export const submitOfflineArtistRequest = (body: FormData) => apiUpload('/catalog-requests/artists', body);
export const submitOfflineEventRequest = (body: FormData) => apiUpload('/catalog-requests/events', body);
