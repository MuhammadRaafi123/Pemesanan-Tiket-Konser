export type CartItem = {
  ticketCategoryId: number | string;
  categoryName: string;
  price: number;
  qty: number;
  seatNumbers: string[];
  eventId: number | string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventPoster?: string;
};

let items: CartItem[] = [];
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function getCartItems() {
  return items;
}

export function subscribeCart(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function addCartItem(item: Omit<CartItem, 'qty' | 'seatNumbers'>, qty = 1, seatNumbers: string[] = []) {
  const current = items.find((entry) => String(entry.ticketCategoryId) === String(item.ticketCategoryId));
  items = current
    ? items.map((entry) => String(entry.ticketCategoryId) === String(item.ticketCategoryId)
      ? { ...entry, qty: Math.min(4, entry.qty + qty), seatNumbers: [...entry.seatNumbers, ...seatNumbers].slice(0, 4) }
      : entry)
    : [...items, { ...item, qty, seatNumbers }];
  notify();
}

export function updateCartQty(ticketCategoryId: number | string, qty: number) {
  if (qty <= 0) {
    removeCartItem(ticketCategoryId);
    return;
  }
  items = items.map((entry) => String(entry.ticketCategoryId) === String(ticketCategoryId) ? { ...entry, qty } : entry);
  notify();
}

export function removeCartItem(ticketCategoryId: number | string) {
  items = items.filter((entry) => String(entry.ticketCategoryId) !== String(ticketCategoryId));
  notify();
}

export function clearCart() {
  items = [];
  notify();
}
