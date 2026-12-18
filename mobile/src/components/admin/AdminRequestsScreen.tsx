import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';
import { mediaUrl } from '@/components/mobile/api';
import {
  fetchAdminArtists,
  fetchCatalogRequests,
  reviewCatalogRequest,
  type CatalogRequest,
} from '@/components/mobile/adminApi';
import {
  AdminButton,
  AdminCard,
  EmptyState,
  ErrorState,
  Field,
  FilterChips,
  LoadingState,
  NoticeBanner,
  PageFrame,
  StatusBadge,
  Text,
  useAdminResource,
} from '@/components/ui/AdminPrimitives';
import { AdminIcon } from '@/components/ui/AppIcons';
import { AdminTheme, Radii } from '@/theme/designSystem';
import { formatAdminDate, formatLongDate } from './adminHelpers';

const C = AdminTheme.colors;
const EMPTY_REQUESTS: CatalogRequest[] = [];

const STATUS_META = {
  pending: { label: 'Menunggu persetujuan', tone: 'amber' as const },
  approved: { label: 'Disetujui', tone: 'emerald' as const },
  rejected: { label: 'Ditolak', tone: 'rose' as const },
};

export function AdminRequestsScreen() {
  const resource = useAdminResource(fetchCatalogRequests);
  const artistsResource = useAdminResource(fetchAdminArtists);
  const requests = resource.data || EMPTY_REQUESTS;
  const artists = artistsResource.data || [];

  const [filter, setFilter] = useState<'all' | CatalogRequest['status']>('pending');
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const filtered = useMemo(
    () => (filter === 'all' ? requests : requests.filter((item) => item.status === filter)),
    [filter, requests],
  );
  const pendingCount = requests.filter((item) => item.status === 'pending').length;

  const review = async (request: CatalogRequest, decision: 'approved' | 'rejected') => {
    setReviewingId(request.id);
    setProblem('');
    setNotice('');
    try {
      await reviewCatalogRequest(request.id, decision, notes[request.id]?.trim());
      setNotice(
        decision === 'approved'
          ? 'Permintaan disetujui dan ditambahkan ke katalog.'
          : 'Permintaan ditolak.',
      );
      await Promise.all([resource.refresh(), artistsResource.refresh()]);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Permintaan tidak dapat diproses.');
    } finally {
      setReviewingId(null);
    }
  };

  const refreshAll = () => {
    void Promise.all([resource.refresh(), artistsResource.refresh()]);
  };

  const headerActions = (
    <AdminButton
      label="Muat ulang"
      icon="refreshCw"
      variant="secondary"
      loading={resource.fetching}
      onPress={refreshAll}
    />
  );

  if (resource.loading && !resource.data) {
    return (
      <PageFrame
        eyebrow="Review katalog"
        eyebrowIcon="clipboardCheck"
        title="Permintaan Staff"
        subtitle="Tinjau penambahan artis dan event sebelum ditampilkan ke pelanggan."
        actions={headerActions}
      >
        <LoadingState label="Memuat permintaan..." />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Review katalog"
      eyebrowIcon="clipboardCheck"
      title="Permintaan Staff"
      subtitle="Tinjau penambahan artis dan event sebelum ditampilkan ke pelanggan."
      actions={headerActions}
      maxWidth={1060}
    >
      <NoticeBanner message={notice} tone="success" />
      <NoticeBanner message={problem || resource.error || artistsResource.error} tone="error" />

      <AdminCard style={s.summaryBar}>
        <View style={s.pendingBlock}>
          <Text style={s.pendingLabel}>Perlu ditinjau</Text>
          <Text style={s.pendingCount}>{pendingCount}</Text>
        </View>
        <FilterChips
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'pending', label: 'Menunggu' },
            { value: 'approved', label: 'Disetujui' },
            { value: 'rejected', label: 'Ditolak' },
            { value: 'all', label: 'Semua' },
          ]}
        />
      </AdminCard>

      {resource.error && !resource.data ? (
        <ErrorState message={resource.error} onRetry={refreshAll} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="clipboardCheck"
          title={`Tidak ada permintaan ${filter === 'pending' ? 'yang menunggu' : 'untuk ditampilkan'}`}
          description="Permintaan baru dari staff akan muncul di sini."
        />
      ) : (
        filtered.map((request) => {
          const data = request.requested_data;
          const isEvent = request.request_type === 'event';
          const isReviewing = reviewingId === request.id;
          const lineup = (data.performances || []).map(
            (performance) =>
              artists.find((artist) => String(artist.id) === String(performance.artist_id))?.name ||
              `Artis #${performance.artist_id}`,
          );
          const attachment = mediaUrl(request.attachment_path);
          const statusMeta = STATUS_META[request.status];

          return (
            <AdminCard key={request.id} radius={Radii.xxl} style={s.card}>
              <View style={s.cardTop}>
                {attachment ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Lihat lampiran permintaan"
                    onPress={() => void openBrowserAsync(attachment)}
                  >
                    <Image
                      source={{ uri: attachment }}
                      style={isEvent ? s.eventPoster : s.artistThumb}
                      resizeMode="cover"
                    />
                  </Pressable>
                ) : (
                  <View style={s.placeholderThumb}>
                    <AdminIcon name={isEvent ? 'music' : 'mic'} size={24} color={C.primaryHighlight} />
                  </View>
                )}

                <View style={s.flexOne}>
                  <View style={s.badgeRow}>
                    <StatusBadge label={isEvent ? 'Event baru' : 'Artis baru'} tone="indigo" />
                    <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                    <Text style={s.reqId}>#{request.id}</Text>
                  </View>
                  <Text style={s.reqTitle}>{isEvent ? data.title : data.name}</Text>
                  <Text style={s.submitterMeta}>
                    Diajukan {request.submitter?.name || 'Staff'}
                    {request.submitter?.email ? ` · ${request.submitter.email}` : ''} ·{' '}
                    {formatAdminDate(request.created_at, true)}
                  </Text>

                  {isEvent ? (
                    <View style={s.eventMetaRow}>
                      <View style={s.metaPin}>
                        <AdminIcon name="mapPin" size={13} color={C.primaryHighlight} />
                        <Text style={s.metaText}>{data.location || 'Lokasi belum diisi'}</Text>
                      </View>
                      {data.event_date ? (
                        <Text style={s.metaText}>{formatLongDate(data.event_date)}</Text>
                      ) : null}
                    </View>
                  ) : null}

                  {isEvent && lineup.length > 0 ? (
                    <Text style={s.lineupText}>Lineup: {lineup.join(', ')}</Text>
                  ) : null}

                  <Text style={s.descText}>{data.description || 'Belum ada deskripsi.'}</Text>

                  {request.status === 'rejected' && request.reviewer_note ? (
                    <View style={s.rejectNoteBox}>
                      <Text style={s.rejectNoteText}>Catatan admin: {request.reviewer_note}</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {request.status === 'pending' ? (
                <View style={s.reviewBox}>
                  <Field
                    label="Catatan review"
                    optional
                    value={notes[request.id] || ''}
                    onChangeText={(text) => setNotes((current) => ({ ...current, [request.id]: text }))}
                    placeholder="Tulis alasan atau arahan jika diperlukan..."
                    multiline
                    maxLength={1000}
                  />
                  <View style={s.reviewActions}>
                    <AdminButton
                      label="Tolak"
                      icon="x"
                      variant="danger"
                      loading={isReviewing}
                      disabled={reviewingId !== null}
                      onPress={() => void review(request, 'rejected')}
                    />
                    <AdminButton
                      label="Setujui & tambahkan"
                      icon="check"
                      variant="gradient"
                      gradientColors={AdminTheme.gradients.action}
                      loading={isReviewing}
                      disabled={reviewingId !== null}
                      onPress={() => void review(request, 'approved')}
                    />
                  </View>
                </View>
              ) : null}
            </AdminCard>
          );
        })
      )}
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  summaryBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pendingBlock: { gap: 2 },
  pendingLabel: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  pendingCount: { color: C.primaryDark, fontSize: 24, fontWeight: '800' },
  card: { padding: 0, overflow: 'hidden', gap: 0 },
  cardTop: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, padding: 16 },
  eventPoster: {
    width: 86,
    height: 122,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.primaryTint,
  },
  artistThumb: {
    width: 84,
    height: 84,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.primaryTint,
  },
  placeholderThumb: {
    width: 78,
    height: 78,
    borderRadius: Radii.lg,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  reqId: { color: C.muted, fontSize: 11, fontWeight: '600' },
  reqTitle: { marginTop: 8, color: C.inkDeep, fontSize: 17, fontWeight: '800' },
  submitterMeta: { marginTop: 3, color: C.muted, fontSize: 12, lineHeight: 17 },
  eventMetaRow: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metaPin: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { color: C.body, fontSize: 12, fontWeight: '600' },
  lineupText: { marginTop: 6, color: C.body, fontSize: 12, fontWeight: '600' },
  descText: { marginTop: 8, color: C.bodySecondary, fontSize: 12, lineHeight: 18 },
  rejectNoteBox: {
    marginTop: 10,
    borderRadius: Radii.md,
    backgroundColor: C.roseBg,
    borderWidth: 1,
    borderColor: C.roseBorder,
    padding: 10,
  },
  rejectNoteText: { color: C.roseText, fontSize: 12, lineHeight: 17 },
  reviewBox: {
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    padding: 16,
  },
  reviewActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
});
