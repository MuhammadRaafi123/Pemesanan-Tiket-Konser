import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';
import { mediaUrl, rupiah } from '@/components/mobile/api';
import {
  fetchAdminOrders,
  getOrderPayment,
  verifyAdminPayment,
  type AdminOrder,
} from '@/components/mobile/adminApi';
import {
  AdminButton,
  AdminCard,
  EmptyState,
  ErrorState,
  Field,
  FilterChips,
  FormSheet,
  LoadingState,
  NoticeBanner,
  PageFrame,
  SearchField,
  StatCard,
  StatusBadge,
  Text,
  gridItemWidth,
  useAdminContentWidth,
  useAdminResource,
} from '@/components/ui/AdminPrimitives';
import { AdminIcon } from '@/components/ui/AppIcons';
import { AdminTheme } from '@/theme/designSystem';
import { ORDER_STATUS_META, formatAdminDate } from './adminHelpers';

const C = AdminTheme.colors;
const EMPTY_ORDERS: AdminOrder[] = [];

function OrdersStatGrid({
  all,
  pending,
  paid,
  revenue,
}: {
  all: number;
  pending: number;
  paid: number;
  revenue: string;
}) {
  const contentWidth = useAdminContentWidth(1160);
  const statCols = contentWidth >= 820 ? 4 : contentWidth < 330 ? 1 : 2;
  const statWidth = gridItemWidth(contentWidth, statCols, 12);
  const compactStats = statCols === 2 && contentWidth < 480;

  return (
    <View style={s.statGrid}>
      <StatCard label="Total pesanan" value={all} icon="shoppingBag" tone="indigo" width={statWidth} compact={compactStats} />
      <StatCard label="Menunggu pembayaran" value={pending} icon="clock" tone="purple" width={statWidth} compact={compactStats} />
      <StatCard label="Pesanan dibayar" value={paid} icon="checkCircle" tone="violet" width={statWidth} compact={compactStats} />
      <StatCard label="Pendapatan terbayar" value={revenue} icon="circleDollarSign" tone="blue" width={statWidth} compact={compactStats} />
    </View>
  );
}

export function AdminOrdersScreen({ role }: { role: string }) {
  const resource = useAdminResource(fetchAdminOrders);
  const orders = resource.data || EMPTY_ORDERS;

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | AdminOrder['status']>('all');
  const [updatingId, setUpdatingId] = useState<string | number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{
    order: AdminOrder;
    paymentId: string | number;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const lastAppState = useRef(AppState.currentState);
  const refreshOrders = resource.refresh;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if ((lastAppState.current ?? 'active').match(/inactive|background/) && nextState === 'active') {
        void refreshOrders();
      }
      lastAppState.current = nextState;
    });
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') void refreshOrders();
    }, 30_000);
    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, [refreshOrders]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id');
    return orders.filter((order) => {
      const eventNames = order.order_items
        ?.map((item) => item.ticket_categories?.events?.title)
        .filter(Boolean)
        .join(' ');
      const matches =
        !query ||
        [order.order_code, order.users?.name, order.users?.email, eventNames]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase('id').includes(query));
      return matches && (filter === 'all' || order.status === filter);
    });
  }, [filter, orders, search]);

  const counts = {
    all: orders.length,
    pending: orders.filter((item) => item.status === 'pending').length,
    paid: orders.filter((item) => item.status === 'paid').length,
    rejected: orders.filter((item) => item.status === 'rejected').length,
    cancelled: orders.filter((item) => item.status === 'cancelled').length,
  };
  const revenue = orders.reduce(
    (sum, item) => sum + (item.status === 'paid' ? Number(item.total) : 0),
    0,
  );

  const verify = async (
    order: AdminOrder,
    paymentId: string | number,
    decision: 'approved' | 'rejected',
    rejectionReason?: string,
  ) => {
    const cleanReason = rejectionReason?.trim();
    if (decision === 'rejected' && (!cleanReason || cleanReason.length < 3)) {
      setProblem('Alasan penolakan minimal 3 karakter.');
      return;
    }
    setUpdatingId(order.id);
    setProblem('');
    setNotice('');
    try {
      await verifyAdminPayment(paymentId, decision, cleanReason);
      setNotice(
        decision === 'approved'
          ? 'Pembayaran berhasil disetujui.'
          : 'Pembayaran berhasil ditolak.',
      );
      setRejectTarget(null);
      setReason('');
      await resource.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Status pembayaran gagal diperbarui.');
    } finally {
      setUpdatingId(null);
    }
  };

  const openProof = async (proof?: string | null) => {
    const url = mediaUrl(proof);
    if (url) await openBrowserAsync(url);
  };

  const headerActions = (
    <AdminButton
      label="Muat ulang"
      icon="refreshCw"
      variant="secondary"
      loading={resource.fetching}
      onPress={() => void resource.refresh()}
    />
  );

  if (resource.loading && !resource.data) {
    return (
      <PageFrame
        eyebrow="Admin · Transaksi"
        title="Pesanan"
        subtitle="Pantau transaksi dan verifikasi bukti pembayaran pelanggan."
        actions={headerActions}
      >
        <LoadingState label="Memuat pesanan..." />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Admin · Transaksi"
      title="Pesanan"
      subtitle="Pantau transaksi dan verifikasi bukti pembayaran pelanggan."
      actions={headerActions}
      maxWidth={1160}
    >
      <NoticeBanner message={notice} tone="success" />
      <NoticeBanner message={problem || resource.error} tone="error" />

      <OrdersStatGrid
        all={counts.all}
        pending={counts.pending}
        paid={counts.paid}
        revenue={rupiah(revenue)}
      />

      <AdminCard style={s.filterBar}>
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Cari kode pesanan, pelanggan, atau event..."
        />
        <FilterChips
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: 'Semua', count: counts.all },
            { value: 'pending', label: 'Menunggu', count: counts.pending },
            { value: 'paid', label: 'Dibayar', count: counts.paid },
            { value: 'rejected', label: 'Ditolak', count: counts.rejected },
            { value: 'cancelled', label: 'Batal', count: counts.cancelled },
          ]}
        />
      </AdminCard>

      {resource.error && !resource.data ? (
        <ErrorState message={resource.error} onRetry={() => void resource.refresh()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="clock"
          title={orders.length === 0 ? 'Belum ada pesanan' : 'Pesanan tidak ditemukan'}
          description={
            orders.length === 0
              ? 'Pesanan customer akan muncul di halaman ini.'
              : 'Ubah kata kunci pencarian atau filter status untuk melihat pesanan.'
          }
        />
      ) : (
        <AdminCard style={s.listCard}>
          {filtered.map((order, idx) => {
            const payment = getOrderPayment(order);
            const canVerify =
              role !== 'staff' &&
              order.status === 'pending' &&
              payment?.status === 'pending' &&
              payment.payment_method !== 'midtrans_snap';
            const statusMeta = ORDER_STATUS_META[order.status] ?? {
              label: order.status,
              shortLabel: order.status,
              tone: 'slate' as const,
            };

            return (
              <View key={String(order.id)} style={[s.orderRow, idx > 0 && s.orderRowDivider]}>
                <View style={s.orderTop}>
                  <View style={s.flexOne}>
                    <Text style={s.orderCode}>{order.order_code}</Text>
                    <Text style={s.orderDate}>{formatAdminDate(order.created_at, true)}</Text>
                  </View>
                  <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                </View>

                <View style={s.infoTwoCol}>
                  <View style={s.infoBlock}>
                    <Text style={s.blockLabel}>Pelanggan</Text>
                    <Text numberOfLines={1} style={s.blockValue}>
                      {order.users?.name || 'Pelanggan'}
                    </Text>
                    <Text numberOfLines={1} style={s.blockSub}>
                      {order.users?.email || 'Email tidak tercatat'}
                    </Text>
                  </View>

                  <View style={s.infoBlock}>
                    <Text style={s.blockLabel}>Pembayaran</Text>
                    <Text style={s.blockValue}>
                      {payment?.payment_method?.replaceAll('_', ' ') || 'Belum ada pembayaran'}
                    </Text>
                    {payment?.status === 'approved' ? (
                      <Text style={s.payApproved}>Pembayaran berhasil</Text>
                    ) : null}
                    {payment?.status === 'pending' ? (
                      <Text style={s.payPending}>Menunggu pembayaran</Text>
                    ) : null}
                    {payment?.payer_name ? (
                      <Text style={s.blockSub}>Pengirim: {payment.payer_name}</Text>
                    ) : null}
                    {payment?.transaction_reference ? (
                      <Text style={s.blockSub}>Ref: {payment.transaction_reference}</Text>
                    ) : null}
                    {payment?.paid_amount != null ? (
                      <Text style={s.blockSub}>Dibayar: {rupiah(Number(payment.paid_amount))}</Text>
                    ) : null}
                    {payment?.proof_image ? (
                      <Pressable
                        accessibilityRole="link"
                        onPress={() => void openProof(payment.proof_image)}
                        style={s.proofLink}
                      >
                        <Text style={s.proofLinkText}>Lihat bukti</Text>
                        <AdminIcon name="externalLink" size={13} color={C.primaryHighlight} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>

                <View style={s.itemsBox}>
                  {order.order_items?.map((item, itemIdx) => (
                    <View key={`${order.id}-${item.id || itemIdx}`} style={s.itemRow}>
                      <Text style={s.itemText}>
                        {item.ticket_categories?.events?.title || 'Event'} ·{' '}
                        {item.ticket_categories?.category_name || 'Tiket'} × {item.qty}
                      </Text>
                      <Text style={s.itemSubtotal}>{rupiah(Number(item.subtotal || 0))}</Text>
                    </View>
                  ))}
                  <View style={s.totalRow}>
                    <Text style={s.totalLabel}>Total pesanan</Text>
                    <Text style={s.totalPrice}>{rupiah(Number(order.total))}</Text>
                  </View>
                </View>

                {canVerify ? (
                  <View style={s.verifyActions}>
                    <AdminButton
                      label={updatingId === order.id ? 'Memproses...' : 'Setujui'}
                      icon="check"
                      variant="success"
                      disabled={updatingId !== null}
                      onPress={() => void verify(order, payment!.id, 'approved')}
                    />
                    <AdminButton
                      label="Tolak"
                      icon="x"
                      variant="danger"
                      disabled={updatingId !== null}
                      onPress={() => {
                        setReason('');
                        setProblem('');
                        setRejectTarget({ order, paymentId: payment!.id });
                      }}
                    />
                  </View>
                ) : role === 'staff' &&
                  order.status === 'pending' &&
                  payment?.status === 'pending' &&
                  payment.payment_method !== 'midtrans_snap' ? (
                  <Text style={s.staffNote}>
                    Menunggu verifikasi pembayaran manual oleh admin.
                  </Text>
                ) : payment?.payment_method === 'midtrans_snap' && order.status === 'pending' ? (
                  <Text style={s.staffNote}>
                    Status Midtrans diperbarui otomatis oleh notifikasi pembayaran.
                  </Text>
                ) : null}
              </View>
            );
          })}
          <View style={s.listFooter}>
            <Text style={s.resultsCount}>
              Menampilkan {filtered.length} dari {orders.length} pesanan
            </Text>
          </View>
        </AdminCard>
      )}

      <FormSheet
        visible={Boolean(rejectTarget)}
        eyebrow="Verifikasi pembayaran"
        title="Tolak pembayaran"
        subtitle={
          rejectTarget
            ? `Tuliskan alasan penolakan untuk pesanan ${rejectTarget.order.order_code}.`
            : undefined
        }
        onClose={() => updatingId === null && setRejectTarget(null)}
        footer={
          <>
            <AdminButton
              label="Batal"
              variant="secondary"
              disabled={updatingId !== null}
              onPress={() => setRejectTarget(null)}
            />
            <AdminButton
              label={updatingId !== null ? 'Memproses...' : 'Tolak pembayaran'}
              variant="danger"
              loading={updatingId !== null}
              onPress={() =>
                rejectTarget && void verify(rejectTarget.order, rejectTarget.paymentId, 'rejected', reason)
              }
            />
          </>
        }
      >
        <Field
          label="Alasan penolakan"
          value={reason}
          onChangeText={setReason}
          placeholder="Contoh: Nominal transfer tidak sesuai atau bukti tidak terbaca..."
          multiline
          maxLength={500}
          helperText="Minimal 3 karakter. Catatan ini diteruskan ke pemesan."
        />
        <NoticeBanner message={problem} tone="error" />
      </FormSheet>
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  filterBar: { gap: 12 },
  listCard: { padding: 0, overflow: 'hidden', gap: 0 },
  orderRow: { padding: 16, gap: 12 },
  orderRowDivider: { borderTopWidth: 1, borderTopColor: C.borderDivider },
  orderTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  orderCode: { color: C.primaryHighlight, fontSize: 13, fontWeight: '800' },
  orderDate: { marginTop: 2, color: C.muted, fontSize: 11 },
  infoTwoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  infoBlock: { flex: 1, minWidth: 200, gap: 3 },
  blockLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  blockValue: { color: C.ink, fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  blockSub: { color: C.muted, fontSize: 11, lineHeight: 16 },
  payApproved: { color: C.emerald, fontSize: 11, fontWeight: '700' },
  payPending: { color: C.amber, fontSize: 11, fontWeight: '700' },
  proofLink: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  proofLinkText: { color: C.primaryHighlight, fontSize: 12, fontWeight: '700' },
  itemsBox: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 10,
    gap: 6,
  },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  itemText: { flex: 1, color: C.bodySecondary, fontSize: 12 },
  itemSubtotal: { color: C.ink, fontSize: 12, fontWeight: '600' },
  totalRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: { color: C.muted, fontSize: 12 },
  totalPrice: { color: C.ink, fontSize: 15, fontWeight: '800' },
  verifyActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
  staffNote: { color: C.muted, fontSize: 11, fontStyle: 'italic' },
  listFooter: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  resultsCount: { color: C.muted, fontSize: 11, fontWeight: '600' },
});
