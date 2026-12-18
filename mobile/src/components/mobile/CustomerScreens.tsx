import { useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { dateLabel, getAuthUser, isAuthRestored, isAuthenticated, mediaUrl, rupiah, subscribeAuth } from './api';
import { clearCart, getCartItems, removeCartItem, subscribeCart, updateCartQty } from './cart';
import { cancelCustomerOrder, createCustomerOrder, createMidtransCheckout, fetchMyOrders, fetchOrderById, syncMidtransPayment, type CustomerOrder } from './customerApi';
import { useResponsiveLayout } from './useResponsiveLayout';

const MAX_TICKETS_PER_CATEGORY = 4;

function useCustomerSession() {
  const restored = useSyncExternalStore(subscribeAuth, isAuthRestored, () => false);
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const user = useSyncExternalStore(subscribeAuth, getAuthUser, () => null);
  const customer = authenticated && user?.role === 'customer';
  return { restored, authenticated, customer };
}

function useRequireCustomer(next: string) {
  const { restored, authenticated, customer } = useCustomerSession();
  useFocusEffect(useCallback(() => {
    if (restored && !authenticated) router.replace(`/login?redirect=${encodeURIComponent(next)}` as never);
    else if (restored && authenticated && !customer) router.replace('/account' as never);
  }, [authenticated, customer, next, restored]));
  return { restored, authenticated, customer };
}

function Page({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { topInset, bottomInset, gutter, insets, maxContentWidth } = useResponsiveLayout();
  return <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: topInset + 18, paddingBottom: Math.max(bottomInset, 24) + 24, paddingHorizontal: Math.max(gutter, insets.left, insets.right), alignItems: 'center', gap: 16 }}>
    <View style={[styles.inner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
      <Text style={styles.eyebrow}>TIXORA · PESANAN</Text>
      <Text style={styles.heading}>{title}</Text>
      {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
      {children}
    </View>
  </ScrollView>;
}

function LoadingState({ label = 'Memuat...' }: { label?: string }) {
  return <View style={styles.center}><ActivityIndicator color="#7048e8" /><Text style={styles.muted}>{label}</Text></View>;
}

function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <View style={styles.card}><Text style={styles.error}>{message}</Text><ActionButton title="Coba lagi" onPress={retry} /></View>;
}

function ActionButton({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, secondary && styles.secondaryButton, disabled && styles.disabled]}><Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text></Pressable>;
}

export function CustomerCheckoutScreen() {
  const { restored, authenticated } = useRequireCustomer('/checkout');
  const items = useSyncExternalStore(subscribeCart, getCartItems, getCartItems);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const total = useMemo(() => items.reduce((sum, item) => sum + Number(item.price) * item.qty, 0), [items]);
  const totalQty = useMemo(() => items.reduce((sum, item) => sum + item.qty, 0), [items]);

  const placeOrder = async () => {
    if (!items.length || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const order = await createCustomerOrder(items.map((item) => ({ ticket_category_id: item.ticketCategoryId, qty: item.qty, seat_numbers: item.seatNumbers.slice(0, item.qty) })));
      clearCart();
      router.replace(`/payments/${order.id}` as never);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Pesanan gagal dibuat. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const retryCheckout = () => {
    if (error.toLocaleLowerCase('id').includes('kursi') && items.length > 0) {
      const item = items[0];
      removeCartItem(item.ticketCategoryId);
      if (router.canGoBack()) router.back();
      else router.replace(`/events/${encodeURIComponent(String(item.eventId))}` as never);
      return;
    }
    void placeOrder();
  };

  if (!restored || !authenticated) return <Page title="Checkout"><LoadingState label="Memeriksa sesi akun..." /></Page>;

  return <Page title="Amankan tiketmu" subtitle="Pastikan kategori dan jumlah tiket sudah benar sebelum lanjut ke pembayaran.">
    {!items.length ? <View style={styles.card}><Text style={styles.cardTitle}>Keranjangmu masih kosong</Text><Text style={styles.muted}>Pilih kategori tiket dari halaman detail konser untuk memulai pesanan.</Text><ActionButton title="Jelajahi konser" onPress={() => router.replace('/explore' as never)} /></View> : <>
      {items.map((item) => <View key={String(item.ticketCategoryId)} style={styles.card}>
        <View style={styles.rowBetween}><View style={styles.grow}><Text style={styles.eyebrow}>{item.categoryName}</Text><Text style={styles.cardTitle}>{item.eventTitle}</Text><Text style={styles.muted}>{dateLabel(item.eventDate)} · {item.eventLocation}</Text></View>{item.eventPoster ? <Image source={{ uri: mediaUrl(item.eventPoster) }} style={styles.poster} contentFit="cover" /> : null}</View>
        <View style={styles.rowBetween}>
          <View><Text style={styles.muted}>Harga tiket</Text><Text style={styles.amount}>{rupiah(item.price)} / tiket</Text><Text style={styles.muted}>Kursi: {item.seatNumbers.slice(0, item.qty).join(', ')}</Text></View>
          <View style={styles.quantityControl}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Kurangi jumlah ${item.categoryName}`} disabled={item.qty <= 1} onPress={() => updateCartQty(item.ticketCategoryId, item.qty - 1)} style={[styles.quantityButton, item.qty <= 1 && styles.disabled]}><Text style={styles.quantityText}>−</Text></Pressable>
            <Text style={styles.quantityValue}>{item.qty}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Tambah jumlah ${item.categoryName}`} disabled={item.qty >= Math.min(MAX_TICKETS_PER_CATEGORY, item.seatNumbers.length)} onPress={() => updateCartQty(item.ticketCategoryId, item.qty + 1)} style={[styles.quantityButton, item.qty >= Math.min(MAX_TICKETS_PER_CATEGORY, item.seatNumbers.length) && styles.disabled]}><Text style={styles.quantityText}>+</Text></Pressable>
          </View>
        </View>
        <View style={styles.rowBetween}><Text style={styles.muted}>Subtotal</Text><Text style={styles.amount}>{rupiah(item.price * item.qty)}</Text></View>
        <Pressable accessibilityRole="button" onPress={() => removeCartItem(item.ticketCategoryId)}><Text style={styles.link}>Hapus tiket ini</Text></Pressable>
      </View>)}
      <View style={styles.summary}><Text style={styles.eyebrow}>RINCIAN PEMBAYARAN</Text><View style={styles.rowBetween}><Text style={styles.muted}>Jumlah tiket</Text><Text style={styles.amount}>{totalQty} tiket</Text></View><View style={styles.rowBetween}><Text style={styles.totalLabel}>Total pembayaran</Text><Text style={styles.totalAmount}>{rupiah(total)}</Text></View><Text style={styles.summaryNote}>Pesanan ditahan selama 15 menit setelah dibuat.</Text><ActionButton title={submitting ? 'Memproses pesanan...' : 'Lanjut ke pembayaran'} disabled={submitting} onPress={() => void placeOrder()} /></View>
    </>}
    {error ? <ErrorState message={error} retry={retryCheckout} /> : null}
  </Page>;
}

const STATUS_LABEL: Record<CustomerOrder['status'], string> = { pending: 'Menunggu pembayaran', paid: 'Pembayaran lunas', rejected: 'Pembayaran ditolak', cancelled: 'Dibatalkan' };
const ORDER_FILTERS = ['Semua', 'Menunggu', 'Lunas', 'Ditolak', 'Dibatalkan'] as const;

function orderPayment(order: CustomerOrder) {
  return Array.isArray(order.payments) ? order.payments[0] : order.payments || undefined;
}

function isExpired(order: CustomerOrder, now: number) {
  return order.status === 'pending' && Boolean(order.expires_at && new Date(order.expires_at).getTime() <= now);
}

export function CustomerOrdersScreen() {
  const { restored, authenticated } = useRequireCustomer('/orders');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [filter, setFilter] = useState<(typeof ORDER_FILTERS)[number]>('Semua');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(0);
  const load = useCallback(async () => {
    setLoadError('');
    try { setOrders(await fetchMyOrders()); }
    catch (error) { setLoadError(error instanceof Error ? error.message : 'Riwayat pesanan gagal dimuat.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => {
    if (restored && authenticated) void load();
    return undefined;
  }, [authenticated, load, restored]));
  useFocusEffect(useCallback(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []));

  const filtered = useMemo(() => orders.filter((order) => {
    const status = isExpired(order, now) ? 'Dibatalkan' : ({ pending: 'Menunggu', paid: 'Lunas', rejected: 'Ditolak', cancelled: 'Dibatalkan' } as const)[order.status];
    return filter === 'Semua' || filter === status;
  }), [filter, now, orders]);

  if (!restored || !authenticated) return <Page title="Pesanan saya"><LoadingState label="Memeriksa sesi akun..." /></Page>;
  return <Page title="Pesanan saya" subtitle="Pantau status transaksi dan buka tiket setelah pembayaran dikonfirmasi.">
    <View style={styles.statsRow}><Stat label="Pesanan" value={orders.length} /><Stat label="Lunas" value={orders.filter((o) => o.status === 'paid').length} /><Stat label="Menunggu" value={orders.filter((o) => o.status === 'pending' && !isExpired(o, now)).length} /></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>{ORDER_FILTERS.map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: filter === item }} onPress={() => setFilter(item)} style={[styles.filterChip, filter === item && styles.filterActive]}><Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text></Pressable>)}</ScrollView>
    <ActionButton title="Muat ulang" secondary onPress={() => { setLoading(true); void load(); }} />
    {loading ? <LoadingState label="Memuat riwayat transaksi..." /> : loadError ? <ErrorState message={loadError} retry={() => { setLoading(true); void load(); }} /> : filtered.length ? filtered.map((order) => <OrderCard key={String(order.id)} order={order} now={now} />) : <View style={styles.card}><Text style={styles.cardTitle}>Belum ada pesanan</Text><Text style={styles.muted}>Pesanan dengan status ini akan muncul setelah kamu memilih konser.</Text><ActionButton title="Jelajahi konser" onPress={() => router.replace('/explore' as never)} /></View>}
  </Page>;
}

function Stat({ label, value }: { label: string; value: number }) {
  return <View style={styles.stat}><Text style={styles.muted}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

function OrderCard({ order, now }: { order: CustomerOrder; now: number }) {
  const event = order.events || order.order_items?.[0]?.ticket_categories?.events;
  const expired = isExpired(order, now) || (order.status === 'cancelled' && Boolean(order.expires_at && new Date(order.expires_at).getTime() <= now));
  const label = expired ? 'Pesanan hangus' : STATUS_LABEL[order.status];
  return <View style={styles.card}>
    <View style={styles.rowBetween}><View><Text style={styles.eyebrow}>NOMOR PESANAN</Text><Text style={styles.orderCode}>{order.order_code}</Text></View><Text style={[styles.status, order.status === 'paid' && styles.statusPaid, order.status === 'rejected' && styles.statusRejected]}>{label}</Text></View>
    {event ? <View><Text style={styles.cardTitle}>{event.title}</Text><Text style={styles.muted}>{event.location} · {dateLabel(event.event_date)}</Text></View> : null}
    {(order.order_items || []).map((item) => <View key={String(item.id)} style={styles.rowBetween}><Text style={styles.muted}>{item.qty}× {item.ticket_categories?.category_name || 'Tiket konser'}</Text><Text style={styles.amount}>{rupiah(item.subtotal)}</Text></View>)}
    <View style={styles.rowBetween}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalAmount}>{rupiah(order.total)}</Text></View>
    {order.status === 'pending' && !expired ? <ActionButton title="Bayar sekarang" onPress={() => router.push(`/payments/${order.id}` as never)} /> : order.status === 'paid' ? <ActionButton title="Buka e-ticket" onPress={() => router.push(`/tickets/${order.id}` as never)} /> : <ActionButton title="Lihat detail" secondary onPress={() => router.push(`/orders/${order.id}` as never)} />}
  </View>;
}

export function CustomerTicketsScreen() {
  const { restored, authenticated } = useRequireCustomer('/tickets');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try { setOrders(await fetchMyOrders()); }
    catch (requestError) { setError(requestError instanceof Error ? requestError.message : 'Tiket gagal dimuat.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => {
    if (restored && authenticated) void load();
    return undefined;
  }, [authenticated, load, restored]));
  const tickets = orders.filter((order) => order.status === 'paid' && Boolean(order.qr_code));

  if (!restored || !authenticated) return <Page title="Tiket saya"><LoadingState label="Memeriksa sesi akun..." /></Page>;
  return <Page title="Tiket saya" subtitle="Tunjukkan QR tiket ini kepada petugas saat tiba di venue.">
    {loading ? <LoadingState label="Memuat tiket..." /> : error ? <ErrorState message={error} retry={() => { setLoading(true); void load(); }} /> : tickets.length ? tickets.map((order) => <TicketCard key={String(order.id)} order={order} />) : <View style={styles.card}><Text style={styles.cardTitle}>Belum ada tiket aktif</Text><Text style={styles.muted}>E-ticket akan muncul di sini setelah pembayaran dikonfirmasi.</Text><ActionButton title="Lihat pesanan" secondary onPress={() => router.push('/orders' as never)} /><ActionButton title="Jelajahi konser" onPress={() => router.replace('/explore' as never)} /></View>}
  </Page>;
}

function TicketCard({ order }: { order: CustomerOrder }) {
  const event = order.events || order.order_items?.[0]?.ticket_categories?.events;
  const quantity = order.order_items?.reduce((sum, item) => sum + item.qty, 0) || 1;
  return <View style={[styles.card, styles.ticketCard]}>
    <Text style={styles.eyebrow}>E-TICKET · {order.order_items?.map((item) => item.ticket_categories?.category_name).filter(Boolean).join(', ')}</Text>
    <Text style={styles.cardTitle}>{event?.title || 'Tiket konser'}</Text>
    <Text style={styles.muted}>{event?.location || 'Lokasi konser'} · {event ? dateLabel(event.event_date) : dateLabel(order.created_at)}</Text>
    <Image source={{ uri: order.qr_code }} contentFit="contain" style={styles.qr} accessibilityLabel={`QR tiket pesanan ${order.order_code}`} />
    <Text style={styles.orderCode}>{order.order_code}</Text>
    <Text style={styles.muted}>{quantity} tiket · Tunjukkan QR ini di pintu masuk</Text>
  </View>;
}

export function CustomerOrderDetailScreen({ payment = false }: { payment?: boolean }) {
  const params = useLocalSearchParams<{ id?: string; orderId?: string }>();
  const orderId = payment ? params.orderId : params.id;
  const { restored, authenticated } = useRequireCustomer(payment ? `/payments/${orderId || ''}` : `/orders/${orderId || ''}`);
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(0);
  const load = useCallback(async (sync = false) => {
    if (!orderId) return;
    setError('');
    try {
      let latest = await fetchOrderById(orderId);
      const paymentInfo = latest ? orderPayment(latest) : undefined;
      if (sync && latest?.status === 'pending' && paymentInfo?.payment_method === 'midtrans_snap') {
        await syncMidtransPayment(orderId).catch(() => undefined);
        latest = await fetchOrderById(orderId);
      }
      setOrder(latest);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Detail pesanan gagal dimuat.');
    } finally { setLoading(false); }
  }, [orderId]);

  useFocusEffect(useCallback(() => {
    if (restored && authenticated) void load(payment);
    const interval = setInterval(() => setNow(Date.now()), 5000);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active' && payment) void load(true);
    });
    return () => { clearInterval(interval); appState.remove(); };
  }, [authenticated, load, payment, restored]));

  const startPayment = async () => {
    if (!order || busy) return;
    setBusy(true);
    setError('');
    try {
      const checkout = await createMidtransCheckout(order.id);
      await openBrowserAsync(checkout.redirect_url);
      await load(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Pembayaran tidak dapat dibuka.');
    } finally { setBusy(false); }
  };

  const cancel = async () => {
    if (!order || busy) return;
    setBusy(true);
    setError('');
    try {
      await cancelCustomerOrder(order.id);
      await load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Pesanan tidak dapat dibatalkan.');
    } finally { setBusy(false); }
  };

  if (!restored || !authenticated || loading) return <Page title={payment ? 'Pembayaran' : 'Detail pesanan'}><LoadingState label="Memuat detail pesanan..." /></Page>;
  if (error && !order) return <Page title={payment ? 'Pembayaran' : 'Detail pesanan'}><ErrorState message={error} retry={() => { setLoading(true); void load(payment); }} /></Page>;
  if (!order) return <Page title="Pesanan tidak ditemukan"><ActionButton title="Kembali ke pesanan" onPress={() => router.replace('/orders' as never)} /></Page>;

  const event = order.events || order.order_items?.[0]?.ticket_categories?.events;
  const pending = order.status === 'pending' && !isExpired(order, now);
  const paid = order.status === 'paid';
  return <Page title={payment ? 'Selesaikan pembayaran' : 'Detail pesanan'} subtitle={`Pesanan #${order.order_code}`}>
    <View style={styles.card}>
      <Text style={[styles.status, pending && styles.statusPending, paid && styles.statusPaid]}>{isExpired(order, now) ? 'Pesanan hangus' : STATUS_LABEL[order.status]}</Text>
      {event ? <><Text style={styles.cardTitle}>{event.title}</Text><Text style={styles.muted}>{event.location} · {dateLabel(event.event_date)}</Text></> : null}
      {(order.order_items || []).map((item) => <View key={String(item.id)} style={styles.rowBetween}><Text style={styles.muted}>{item.qty}× {item.ticket_categories?.category_name || 'Tiket konser'}</Text><Text style={styles.amount}>{rupiah(item.subtotal)}</Text></View>)}
      <View style={styles.rowBetween}><Text style={styles.totalLabel}>Total pembayaran</Text><Text style={styles.totalAmount}>{rupiah(order.total)}</Text></View>
      {pending && order.expires_at ? <Text style={styles.muted}>Batas pembayaran: {new Date(order.expires_at).toLocaleString('id-ID')}</Text> : null}
      {orderPayment(order) ? <Text style={styles.muted}>Metode: {orderPayment(order)?.payment_method} · Status: {orderPayment(order)?.status}</Text> : null}
      {pending ? <ActionButton title={busy ? 'Menyiapkan pembayaran...' : orderPayment(order) ? 'Lanjutkan pembayaran' : 'Lanjutkan ke Midtrans'} disabled={busy} onPress={() => void startPayment()} /> : null}
      {pending && orderPayment(order) ? <ActionButton title={busy ? 'Memeriksa...' : 'Periksa status pembayaran'} secondary disabled={busy} onPress={() => { setBusy(true); void load(true).finally(() => setBusy(false)); }} /> : null}
      {pending && !orderPayment(order) ? <ActionButton title="Batalkan pesanan" secondary disabled={busy} onPress={() => void cancel()} /> : null}
      {paid && order.qr_code ? <><Image source={{ uri: order.qr_code }} contentFit="contain" style={styles.qr} accessibilityLabel={`QR tiket pesanan ${order.order_code}`} /><ActionButton title="Buka semua tiket" onPress={() => router.push(`/tickets/${order.id}` as never)} /></> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <ActionButton title="Riwayat pesanan" secondary onPress={() => router.replace('/orders' as never)} />
    </View>
  </Page>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f5f2ff' },
  inner: { width: '100%', gap: 14 },
  center: { minHeight: 180, gap: 12, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: '#7048e8', fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  heading: { color: '#211a39', fontSize: 30, lineHeight: 36, fontWeight: '900', letterSpacing: -0.6 },
  muted: { color: '#766e8d', fontSize: 12, lineHeight: 18 },
  card: { width: '100%', gap: 12, padding: 17, borderRadius: 22, borderWidth: 1, borderColor: '#e4def5', backgroundColor: 'white' },
  cardTitle: { color: '#211a39', fontSize: 17, lineHeight: 23, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  grow: { flex: 1, gap: 3 },
  poster: { width: 58, height: 72, borderRadius: 10, backgroundColor: '#f0ebff' },
  amount: { color: '#51486c', fontSize: 13, fontWeight: '700' },
  totalLabel: { color: '#51486c', fontSize: 13, fontWeight: '800' },
  totalAmount: { color: '#7048e8', fontSize: 20, fontWeight: '900' },
  summary: { width: '100%', gap: 13, padding: 18, borderRadius: 22, backgroundColor: '#241b3e' },
  summaryNote: { color: '#c7c0d6', fontSize: 11, lineHeight: 16 },
  button: { minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: 13, backgroundColor: '#7048e8' },
  buttonText: { color: 'white', fontSize: 13, fontWeight: '800' },
  secondaryButton: { borderWidth: 1, borderColor: '#e4def5', backgroundColor: 'white' },
  secondaryText: { color: '#51486c' },
  disabled: { opacity: 0.45 },
  link: { color: '#7048e8', fontSize: 12, fontWeight: '800' },
  quantityControl: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 3, borderWidth: 1, borderColor: '#e9e4f0', borderRadius: 12 },
  quantityButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: '#f0ebff' },
  quantityText: { color: '#5b21b6', fontSize: 19, fontWeight: '900' },
  quantityValue: { minWidth: 25, textAlign: 'center', color: '#211a39', fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, gap: 4, padding: 12, borderRadius: 14, backgroundColor: 'white' },
  statValue: { color: '#211a39', fontSize: 22, fontWeight: '900' },
  filterRow: { gap: 8, paddingVertical: 2 },
  filterChip: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1, borderColor: '#e4def5', borderRadius: 12, backgroundColor: 'white' },
  filterActive: { borderColor: '#7048e8', backgroundColor: '#7048e8' },
  filterText: { color: '#51486c', fontSize: 11, fontWeight: '800' },
  filterTextActive: { color: 'white' },
  orderCode: { color: '#7048e8', fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  status: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, overflow: 'hidden', color: '#766e8d', backgroundColor: '#f1edff', fontSize: 10, fontWeight: '900' },
  statusPending: { color: '#9b671b', backgroundColor: '#fff8e9' },
  statusPaid: { color: '#21864b', backgroundColor: '#effbf3' },
  statusRejected: { color: '#b42318', backgroundColor: '#fff1ef' },
  qr: { width: 220, height: 220, alignSelf: 'center', marginVertical: 8, backgroundColor: 'white' },
  ticketCard: { alignItems: 'center' },
  error: { color: '#b42318', fontSize: 12, lineHeight: 18 },
});
