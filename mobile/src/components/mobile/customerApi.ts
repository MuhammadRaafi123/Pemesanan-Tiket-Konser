import { apiGet, apiPatch, apiPost } from './api';

export type CustomerOrderItem = {
  id: number | string;
  ticket_category_id: number | string;
  qty: number;
  subtotal: number;
  ticket_categories?: {
    id?: number | string;
    category_name: string;
    price?: number;
    events?: { id?: number | string; title: string; event_date?: string; location?: string; poster?: string; status?: string };
  };
};

export type CustomerOrder = {
  id: number | string;
  user_id?: number | string;
  order_code: string;
  total: number;
  status: 'pending' | 'paid' | 'rejected' | 'cancelled';
  qr_code?: string;
  created_at: string;
  expires_at?: string | null;
  users?: { name: string; email?: string };
  order_items?: CustomerOrderItem[];
  events?: { id: number | string; title: string; event_date: string; location: string; poster?: string; status?: string };
  payments?: { payment_method: string; status: string; proof_image?: string }[] | { payment_method: string; status: string; proof_image?: string } | null;
};

type CreateOrderResponse = { order: CustomerOrder };
type MidtransResponse = { token: string; redirect_url: string };

export function fetchMyOrders() {
  return apiGet<CustomerOrder[]>('/orders/my');
}

export function fetchOrderById(id: number | string) {
  return apiGet<CustomerOrder>(`/orders/${encodeURIComponent(String(id))}`);
}

export async function createCustomerOrder(items: { ticket_category_id: number | string; qty: number; seat_numbers: string[] }[]) {
  const result = await apiPost<CreateOrderResponse>('/orders', { items });
  if (!result?.order) throw new Error('Respons pesanan dari server tidak valid.');
  return result.order;
}

export async function cancelCustomerOrder(id: number | string) {
  return apiPatch<unknown>(`/orders/${encodeURIComponent(String(id))}/cancel`);
}

export async function createMidtransCheckout(id: number | string) {
  const result = await apiPost<MidtransResponse>(`/payments/midtrans/${encodeURIComponent(String(id))}`, {});
  if (!result?.token || !result.redirect_url) throw new Error('Link pembayaran tidak berhasil dibuat.');
  return result;
}

export function syncMidtransPayment(id: number | string) {
  return apiPost<unknown>(`/payments/midtrans/${encodeURIComponent(String(id))}/sync`, {});
}
