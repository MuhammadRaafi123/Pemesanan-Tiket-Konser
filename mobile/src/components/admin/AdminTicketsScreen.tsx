import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { apiDelete, apiPost, apiPut, rupiah } from '@/components/mobile/api';
import {
  fetchAdminEvents,
  fetchAdminTickets,
  type AdminEvent,
  type AdminTicket,
} from '@/components/mobile/adminApi';
import {
  AdminButton,
  AdminCard,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Field,
  FormSheet,
  Label,
  LoadingState,
  NoticeBanner,
  PageFrame,
  SearchField,
  SelectField,
  StatCard,
  Text,
  gridItemWidth,
  useAdminContentWidth,
  useAdminResource,
} from '@/components/ui/AdminPrimitives';
import { AdminIcon } from '@/components/ui/AppIcons';
import { AdminTheme, Radii } from '@/theme/designSystem';

const C = AdminTheme.colors;
const EMPTY_TICKETS: AdminTicket[] = [];
const EMPTY_EVENTS: AdminEvent[] = [];

function soldCount(ticket: AdminTicket) {
  return Math.max(Number(ticket.quota) - Number(ticket.remaining), 0);
}

function TicketsBody({
  tickets,
  events,
  loading,
  error,
  notice,
  problem,
  search,
  setSearch,
  busy,
  onOpenForm,
  onDelete,
  onRetry,
}: {
  tickets: AdminTicket[];
  events: AdminEvent[];
  loading: boolean;
  error: string;
  notice: string;
  problem: string;
  search: string;
  setSearch: (v: string) => void;
  busy: boolean;
  onOpenForm: (ticket?: AdminTicket) => void;
  onDelete: (ticket: AdminTicket) => void;
  onRetry: () => void;
}) {
  const contentWidth = useAdminContentWidth(1160);
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id');
    if (!query) return tickets;
    return tickets.filter((ticket) =>
      `${ticket.category_name} ${ticket.events?.title || ''}`
        .toLocaleLowerCase('id')
        .includes(query),
    );
  }, [search, tickets]);

  const totalSold = tickets.reduce((sum, ticket) => sum + soldCount(ticket), 0);
  const totalRemaining = tickets.reduce((sum, ticket) => sum + Number(ticket.remaining || 0), 0);
  const statCols = contentWidth < 540 ? 1 : 3;
  const statWidth = gridItemWidth(contentWidth, statCols, 12);

  return (
    <>
      {events.length === 0 && !loading ? (
        <View style={s.warningBanner}>
          <AdminIcon name="alertCircle" size={16} color={C.amber} />
          <Text style={s.warningText}>
            Belum ada event. Buat event terlebih dahulu di halaman{' '}
            <Text onPress={() => router.push('/admin/events' as never)} style={s.warningLink}>
              Event
            </Text>
            .
          </Text>
        </View>
      ) : null}

      <NoticeBanner message={notice} tone="success" />
      <NoticeBanner message={problem || error} tone="error" />

      <View style={s.statGrid}>
        <StatCard label="Kategori tiket" value={tickets.length} icon="ticket" tone="indigo" width={statWidth} />
        <StatCard label="Tiket terjual" value={totalSold} icon="shoppingBag" tone="purple" width={statWidth} />
        <StatCard label="Tiket tersedia" value={totalRemaining} icon="calendarDays" tone="blue" width={statWidth} />
      </View>

      <AdminCard>
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Cari kategori atau nama event..."
        />
      </AdminCard>

      {error && tickets.length === 0 ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="ticket"
          title={tickets.length === 0 ? 'Belum ada kategori tiket' : 'Kategori tidak ditemukan'}
          description={
            tickets.length === 0
              ? 'Buat kategori agar pelanggan dapat memesan tiket event.'
              : 'Coba kata kunci pencarian yang lain.'
          }
          action={
            tickets.length === 0 && events.length > 0 ? (
              <AdminButton
                label="Tambah kategori"
                icon="plus"
                variant="gradient"
                onPress={() => onOpenForm()}
              />
            ) : undefined
          }
        />
      ) : (
        <AdminCard style={s.listCard}>
          {filtered.map((ticket, idx) => {
            const sold = soldCount(ticket);
            const quotaNum = Number(ticket.quota) || 0;
            const pct = quotaNum > 0 ? Math.min((sold / quotaNum) * 100, 100) : 0;
            return (
              <View key={String(ticket.id)} style={[s.ticketRow, idx > 0 && s.ticketRowDivider]}>
                <View style={s.ticketTop}>
                  <View style={s.flexOne}>
                    <Text style={s.ticketName}>{ticket.category_name}</Text>
                    <Text numberOfLines={2} style={s.ticketEvent}>
                      {ticket.events?.title || `Event #${ticket.event_id}`}
                    </Text>
                  </View>
                  <Text style={s.ticketPrice}>{rupiah(Number(ticket.price))}</Text>
                </View>

                <View style={s.progressMeta}>
                  <Text style={s.progressMetaText}>
                    Terjual {sold.toLocaleString('id-ID')} / {quotaNum.toLocaleString('id-ID')}
                  </Text>
                  <Text style={s.progressMetaText}>
                    {Number(ticket.remaining).toLocaleString('id-ID')} tersedia
                  </Text>
                </View>

                <View style={s.progressTrack}>
                  <View style={[s.progressFill, { width: `${pct}%` }]} />
                </View>

                <View style={s.cardFooter}>
                  <AdminButton
                    label="Edit"
                    icon="pencil"
                    variant="ghost"
                    onPress={() => onOpenForm(ticket)}
                  />
                  <AdminButton
                    label="Hapus"
                    icon="trash"
                    variant="danger"
                    disabled={busy}
                    onPress={() => onDelete(ticket)}
                  />
                </View>
              </View>
            );
          })}
          <View style={s.listFooter}>
            <Text style={s.resultsCount}>
              Menampilkan {filtered.length} dari {tickets.length} kategori
            </Text>
          </View>
        </AdminCard>
      )}
    </>
  );
}

export function AdminTicketsScreen() {
  const ticketsResource = useAdminResource(fetchAdminTickets);
  const eventsResource = useAdminResource(fetchAdminEvents);
  const tickets = ticketsResource.data || EMPTY_TICKETS;
  const events = eventsResource.data || EMPTY_EVENTS;

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTicket | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminTicket | null>(null);

  const [eventId, setEventId] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [price, setPrice] = useState('');
  const [quota, setQuota] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const openForm = (ticket?: AdminTicket) => {
    setEditing(ticket || null);
    setEventId(String(ticket?.event_id || events[0]?.id || ''));
    setCategoryName(ticket?.category_name || '');
    setPrice(String(ticket?.price || ''));
    setQuota(String(ticket?.quota || ''));
    setProblem('');
    setFormOpen(true);
  };

  const save = async () => {
    if (!eventId && !editing) {
      setProblem('Pilih event untuk kategori tiket.');
      return;
    }
    if (categoryName.trim().length < 2) {
      setProblem('Nama kategori minimal 2 karakter.');
      return;
    }
    if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
      setProblem('Harga harus lebih dari 0.');
      return;
    }
    const nextQuota = Number(quota);
    if (!Number.isInteger(nextQuota) || nextQuota <= 0) {
      setProblem('Kuota harus berupa bilangan bulat di atas 0.');
      return;
    }
    const sold = editing ? soldCount(editing) : 0;
    if (editing && nextQuota < sold) {
      setProblem(`Kuota tidak boleh kurang dari tiket terjual (${sold}).`);
      return;
    }

    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      if (editing) {
        await apiPut(`/tickets/${editing.id}`, {
          category_name: categoryName.trim(),
          price: Number(price),
          quota: nextQuota,
          remaining: nextQuota - sold,
        });
        setNotice('Kategori tiket berhasil diperbarui.');
      } else {
        await apiPost('/tickets', {
          event_id: Number(eventId),
          category_name: categoryName.trim(),
          price: Number(price),
          quota: nextQuota,
        });
        setNotice('Kategori tiket berhasil ditambahkan.');
      }
      setFormOpen(false);
      await ticketsResource.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Kategori tiket gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setProblem('');
    try {
      await apiDelete(`/tickets/${deleteTarget.id}`);
      setNotice('Kategori tiket berhasil dihapus.');
      setDeleteTarget(null);
      await ticketsResource.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Kategori tiket gagal dihapus.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const loading = ticketsResource.loading || eventsResource.loading;

  const headerActions = (
    <>
      <AdminButton
        label="Muat ulang"
        icon="refreshCw"
        variant="secondary"
        loading={ticketsResource.fetching || eventsResource.fetching}
        onPress={() => void Promise.all([ticketsResource.refresh(), eventsResource.refresh()])}
      />
      <AdminButton
        label="Tambah kategori"
        icon="plus"
        variant="gradient"
        disabled={!events.length}
        onPress={() => openForm()}
      />
    </>
  );

  if (loading && !ticketsResource.data) {
    return (
      <PageFrame
        eyebrow="Admin · Manajemen tiket"
        title="Kategori Tiket"
        subtitle="Atur harga dan kuota tiket untuk setiap event."
        actions={headerActions}
        maxWidth={1160}
      >
        <LoadingState label="Memuat kategori tiket..." />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Admin · Manajemen tiket"
      title="Kategori Tiket"
      subtitle="Atur harga dan kuota tiket untuk setiap event."
      actions={headerActions}
      maxWidth={1160}
    >
      <TicketsBody
        tickets={tickets}
        events={events}
        loading={loading}
        error={ticketsResource.error || eventsResource.error}
        notice={notice}
        problem={problem}
        search={search}
        setSearch={setSearch}
        busy={busy}
        onOpenForm={openForm}
        onDelete={setDeleteTarget}
        onRetry={() => void ticketsResource.refresh()}
      />

      <FormSheet
        visible={formOpen}
        eyebrow="Penjualan tiket"
        title={editing ? 'Edit kategori' : 'Tambah kategori tiket'}
        onClose={() => !busy && setFormOpen(false)}
        footer={
          <>
            <AdminButton
              label="Batal"
              variant="secondary"
              disabled={busy}
              onPress={() => setFormOpen(false)}
            />
            <AdminButton
              label={busy ? 'Menyimpan...' : editing ? 'Simpan perubahan' : 'Buat kategori'}
              variant="gradient"
              loading={busy}
              disabled={!events.length}
              onPress={() => void save()}
            />
          </>
        }
      >
        {!editing ? (
          <SelectField
            label="Event"
            value={eventId}
            onChange={setEventId}
            options={events.map((event) => ({ value: String(event.id), label: event.title }))}
          />
        ) : (
          <View style={s.readOnlyGroup}>
            <Label>Event</Label>
            <View style={s.readOnlyBox}>
              <Text style={s.readOnlyText}>
                {editing.events?.title || `Event #${editing.event_id}`}
              </Text>
            </View>
            <Text style={s.readOnlyHint}>Kategori tidak dapat dipindahkan ke event lain.</Text>
          </View>
        )}

        <Field
          label="Nama kategori"
          value={categoryName}
          onChangeText={setCategoryName}
          placeholder="VIP, Festival, Regular..."
          maxLength={100}
        />

        <View style={s.twoFields}>
          <View style={s.twoFieldItem}>
            <Field
              label="Harga (Rp)"
              value={price}
              onChangeText={setPrice}
              placeholder="250000"
              keyboardType="numeric"
            />
          </View>
          <View style={s.twoFieldItem}>
            <Field
              label="Kuota"
              value={quota}
              onChangeText={setQuota}
              placeholder="100"
              keyboardType="numeric"
              helperText={
                editing
                  ? `Minimal ${soldCount(editing)} sesuai tiket yang sudah terjual.`
                  : undefined
              }
            />
          </View>
        </View>

        <NoticeBanner message={problem} tone="error" />
      </FormSheet>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Hapus kategori tiket?"
        description={
          deleteTarget
            ? `Kategori "${deleteTarget.category_name}" akan dihapus. Pastikan kategori ini tidak digunakan dalam transaksi.`
            : ''
        }
        confirmLabel="Hapus kategori"
        loading={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.amberBorder,
    backgroundColor: C.amberBg,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  warningText: { flex: 1, color: C.amber, fontSize: 12, lineHeight: 18 },
  warningLink: { fontWeight: '800', textDecorationLine: 'underline' },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  listCard: { padding: 0, overflow: 'hidden', gap: 0 },
  ticketRow: { padding: 16, gap: 10 },
  ticketRowDivider: { borderTopWidth: 1, borderTopColor: C.borderDivider },
  ticketTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  ticketName: { color: C.ink, fontSize: 15, fontWeight: '800' },
  ticketEvent: { marginTop: 2, color: C.muted, fontSize: 12 },
  ticketPrice: { color: C.primaryHighlight, fontSize: 14, fontWeight: '800' },
  progressMeta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  progressMetaText: { color: C.muted, fontSize: 11, fontWeight: '600' },
  progressTrack: {
    height: 7,
    overflow: 'hidden',
    borderRadius: Radii.pill,
    backgroundColor: C.surfaceTint,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
    backgroundColor: C.primary,
  },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, paddingTop: 2 },
  listFooter: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  resultsCount: { color: C.muted, fontSize: 11, fontWeight: '600' },
  readOnlyGroup: { gap: 6 },
  readOnlyBox: {
    minHeight: 46,
    justifyContent: 'center',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.inputReadOnly,
    paddingHorizontal: 12,
  },
  readOnlyText: { color: C.bodySecondary, fontSize: 13, fontWeight: '600' },
  readOnlyHint: { color: C.muted, fontSize: 11 },
  twoFields: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  twoFieldItem: { flex: 1, minWidth: 150 },
});
