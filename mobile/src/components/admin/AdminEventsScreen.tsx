import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { apiDelete, mediaUrl, type Artist } from '@/components/mobile/api';
import {
  createAdminFormData,
  createImageFormData,
  fetchAdminArtists,
  fetchAdminEvents,
  fetchEventLocations,
  submitOfflineEventRequest,
  uploadAdminForm,
  type AdminEvent,
  type AdminSetlistItem,
  type VenueSuggestion,
} from '@/components/mobile/adminApi';
import {
  AdminButton,
  AdminCard,
  ConfirmModal,
  DateTimeFields,
  EmptyState,
  ErrorState,
  Field,
  FilterChips,
  FormSheet,
  ImagePickerControl,
  Label,
  LoadingState,
  NoticeBanner,
  PageFrame,
  SearchField,
  SelectField,
  StatCard,
  StatusBadge,
  Text,
  gridItemWidth,
  useAdminContentWidth,
  useAdminResource,
} from '@/components/ui/AdminPrimitives';
import { AdminIcon } from '@/components/ui/AppIcons';
import { AdminTheme, Radii } from '@/theme/designSystem';
import {
  BASE_GENRES,
  dateTimeForInput,
  formatAdminDate,
  matchesGenreValue,
  toJakartaIso,
} from './adminHelpers';

const C = AdminTheme.colors;
const EMPTY_ARTISTS: Artist[] = [];
const EMPTY_EVENTS: AdminEvent[] = [];
const EMPTY_LOCATIONS: VenueSuggestion[] = [];

type PerformanceDraft = { artistId: string; startTime: string; endTime: string };
type SetlistDraft = { title: string; artistName: string; note: string };

function setlistTitle(song: AdminSetlistItem) {
  return 'song' in song ? song.song.title : song.title;
}

function setlistArtistName(song: AdminSetlistItem) {
  return 'song' in song ? song.artist?.name || '' : song.artist_name || '';
}

function timeRange(start?: string | null, end?: string | null) {
  return [start?.slice(0, 5), end?.slice(0, 5)].filter(Boolean).join('–');
}

function EventsListSection({
  events,
  filtered,
  artistsCount,
  isStaff,
  busy,
  hasError,
  errorText,
  onRetry,
  onOpenForm,
  onDelete,
}: {
  events: AdminEvent[];
  filtered: AdminEvent[];
  artistsCount: number;
  isStaff: boolean;
  busy: boolean;
  hasError: boolean;
  errorText: string;
  onRetry: () => void;
  onOpenForm: (event?: AdminEvent) => void;
  onDelete: (event: AdminEvent) => void;
}) {
  const contentWidth = useAdminContentWidth(1160);
  const openCount = events.filter((event) => event.status === 'open').length;
  const closedCount = events.length - openCount;
  const statCols = contentWidth < 540 ? 1 : 3;
  const statWidth = gridItemWidth(contentWidth, statCols, 12);
  const cardCols = contentWidth >= 760 ? 2 : 1;
  const cardWidth = gridItemWidth(contentWidth, cardCols, 12);

  return (
    <>
      <View style={s.statGrid}>
        <StatCard label="Total event" value={events.length} icon="calendarDays" tone="indigo" width={statWidth} />
        <StatCard label="Penjualan buka" value={openCount} icon="ticket" tone="blue" width={statWidth} />
        <StatCard label="Penjualan tutup" value={closedCount} icon="music" tone="violet" width={statWidth} />
      </View>

      {hasError ? (
        <ErrorState message={errorText} onRetry={onRetry} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="music"
          title={events.length ? 'Event tidak ditemukan' : 'Belum ada event'}
          description={
            events.length
              ? 'Ubah kata kunci pencarian atau filter status untuk melihat event.'
              : 'Tambahkan event pertama untuk mulai mengelola jadwal konser.'
          }
          action={
            events.length === 0 && artistsCount > 0 ? (
              <AdminButton
                label={isStaff ? 'Ajukan event' : 'Tambah event'}
                icon="plus"
                variant="gradient"
                onPress={() => onOpenForm()}
              />
            ) : undefined
          }
        />
      ) : (
        <View style={s.eventGrid}>
          {filtered.map((event) => {
            const lineup = [...(event.performances || [])].sort((a, b) => a.sort_order - b.sort_order);
            const posterUri = mediaUrl(event.poster);
            const remainingTotal =
              event.ticket_categories?.reduce((sum, ticket) => sum + Number(ticket.remaining || 0), 0) || 0;

            return (
              <AdminCard key={String(event.id)} style={[s.eventCard, { width: cardWidth }]}>
                <View style={s.eventHead}>
                  {posterUri ? (
                    <Image source={{ uri: posterUri }} resizeMode="cover" style={s.posterThumb} />
                  ) : (
                    <View style={s.posterPlaceholder}>
                      <AdminIcon name="music" size={20} color={C.primaryHighlight} />
                    </View>
                  )}

                  <View style={s.flexOne}>
                    <View style={s.eventTitleRow}>
                      <Text numberOfLines={2} style={s.eventTitle}>
                        {event.title}
                      </Text>
                      <StatusBadge
                        label={event.status === 'open' ? 'Penjualan buka' : 'Penjualan tutup'}
                        tone={event.status === 'open' ? 'emerald' : 'slate'}
                      />
                    </View>

                    <Text numberOfLines={2} style={s.lineupSummary}>
                      {lineup.length
                        ? lineup
                            .map(
                              (item) =>
                                `${item.artist?.name || 'Artis'}${
                                  timeRange(item.start_time, item.end_time)
                                    ? ` · ${timeRange(item.start_time, item.end_time)}`
                                    : ''
                                }`,
                            )
                            .join(' · ')
                        : event.artists?.name || 'Lineup belum diisi'}
                    </Text>

                    {event.genre ? (
                      <Text numberOfLines={1} style={s.genreSummary}>
                        {event.genre}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={s.metaRow}>
                  <AdminIcon name="mapPin" size={14} color={C.primaryHighlight} />
                  <Text numberOfLines={1} style={s.metaText}>
                    {event.location}
                  </Text>
                </View>
                <View style={s.metaRow}>
                  <AdminIcon name="calendarDays" size={14} color={C.muted} />
                  <Text style={s.metaText}>{formatAdminDate(event.event_date, true)}</Text>
                </View>

                <View style={s.factsRow}>
                  <View style={s.factPill}>
                    <Text style={s.factText}>{event.ticket_categories?.length || 0} kategori</Text>
                  </View>
                  <View style={s.factPill}>
                    <Text style={s.factText}>{remainingTotal} tiket tersisa</Text>
                  </View>
                  <View style={s.factPill}>
                    <Text style={s.factText}>{event.setlist?.length || 0} lagu</Text>
                  </View>
                </View>

                <View style={s.setlistBox}>
                  <Text style={s.setlistLabel}>
                    {event.setlist?.length ? `Setlist · ${event.setlist.length} lagu` : 'Setlist belum diisi'}
                  </Text>
                  <Text numberOfLines={2} style={s.setlistPreview}>
                    {event.setlist?.length
                      ? `${event.setlist.slice(0, 3).map(setlistTitle).join(', ')}${
                          event.setlist.length > 3 ? `, +${event.setlist.length - 3} lagu lainnya` : ''
                        }`
                      : 'Belum ada setlist'}
                  </Text>
                </View>

                {!isStaff ? (
                  <View style={s.cardFooter}>
                    <AdminButton
                      label="Edit event"
                      icon="pencil"
                      variant="ghost"
                      onPress={() => onOpenForm(event)}
                    />
                    <AdminButton
                      label="Hapus"
                      icon="trash"
                      variant="danger"
                      disabled={busy}
                      onPress={() => onDelete(event)}
                    />
                  </View>
                ) : null}
              </AdminCard>
            );
          })}
        </View>
      )}
    </>
  );
}

export function AdminEventsScreen({ isStaff }: { isStaff: boolean }) {
  const eventsResource = useAdminResource(fetchAdminEvents);
  const artistsResource = useAdminResource(fetchAdminArtists);
  const locationsResource = useAdminResource(fetchEventLocations);

  const events = eventsResource.data || EMPTY_EVENTS;
  const artists = artistsResource.data || EMPTY_ARTISTS;
  const locations = locationsResource.data || EMPTY_LOCATIONS;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminEvent | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('');
  const [customGenres, setCustomGenres] = useState<string[]>([]);
  const [newGenreCategory, setNewGenreCategory] = useState('');
  const [location, setLocation] = useState('');
  const [address, setAddress] = useState('');
  const [venuePickerOpen, setVenuePickerOpen] = useState(false);
  const [eventDate, setEventDate] = useState('');
  const [status, setStatus] = useState<'open' | 'closed'>('open');
  const [performances, setPerformances] = useState<PerformanceDraft[]>([
    { artistId: '', startTime: '', endTime: '' },
  ]);
  const [setlist, setSetlist] = useState<SetlistDraft[]>([]);
  const [poster, setPoster] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const loading = eventsResource.loading || artistsResource.loading;

  const genreOptions = useMemo(() => {
    const categories = [
      ...BASE_GENRES.map((item) => item.label),
      ...events.flatMap((event) => (event.genre ?? '').split('/').map((item) => item.trim())),
      ...customGenres,
    ].filter(Boolean);
    return [...new Map(categories.map((cat) => [cat.toLocaleLowerCase('id'), cat])).values()];
  }, [customGenres, events]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id');
    return events.filter((event) => {
      const names = event.performances?.map((item) => item.artist?.name) || [event.artists?.name];
      const textMatch =
        !query ||
        [event.title, event.location, ...names]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase('id').includes(query));
      return textMatch && (statusFilter === 'all' || event.status === statusFilter);
    });
  }, [events, search, statusFilter]);

  const clearForm = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setGenre('');
    setCustomGenres([]);
    setNewGenreCategory('');
    setLocation('');
    setAddress('');
    setVenuePickerOpen(false);
    setEventDate('');
    setStatus('open');
    setPerformances([{ artistId: '', startTime: '', endTime: '' }]);
    setSetlist([]);
    setPoster(null);
    setProblem('');
  };

  const openForm = (event?: AdminEvent) => {
    clearForm();
    if (event) {
      setEditing(event);
      setTitle(event.title);
      setDescription(event.description || '');
      setLocation(event.location || '');
      setAddress(event.address || event.location_detail?.address || '');
      setEventDate(dateTimeForInput(event.event_date));
      setStatus(event.status);

      const lineup = [...(event.performances || [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((item) => ({
          artistId: String(item.artist_id),
          startTime: item.start_time?.slice(0, 5) || '',
          endTime: item.end_time?.slice(0, 5) || '',
        }));
      const nextPerformances = lineup.length
        ? lineup
        : event.artists
          ? [{ artistId: String(event.artists.id), startTime: '', endTime: '' }]
          : [{ artistId: '', startTime: '', endTime: '' }];
      setPerformances(nextPerformances);

      const lineupGenres = nextPerformances
        .map((perf) => artists.find((artist) => String(artist.id) === perf.artistId)?.genre?.trim())
        .filter((val): val is string => Boolean(val));
      const resolvedGenre =
        event.genre?.trim() ||
        [...new Map(lineupGenres.map((v) => [v.toLocaleLowerCase('id'), v])).values()].join(' / ');
      setGenre(resolvedGenre);
      const savedGenres = resolvedGenre
        .split('/')
        .map((v) => v.trim())
        .filter(Boolean);
      setCustomGenres(
        savedGenres.filter((v) => !BASE_GENRES.some((item) => matchesGenreValue(v, item.id))),
      );

      setSetlist(
        (event.setlist || []).map((song) => ({
          title: setlistTitle(song),
          artistName: setlistArtistName(song),
          note: song.note || '',
        })),
      );
    }
    setNotice('');
    setFormOpen(true);
  };

  const updatePerformance = (index: number, patch: Partial<PerformanceDraft>) => {
    const next = performances.map((row, idx) => (idx === index ? { ...row, ...patch } : row));
    setPerformances(next);

    if (patch.artistId !== undefined) {
      const lineupGenres = next
        .map((perf) => artists.find((artist) => String(artist.id) === perf.artistId)?.genre?.trim())
        .filter((val): val is string => Boolean(val));
      if (lineupGenres.length) {
        setGenre(
          [...new Map(lineupGenres.map((v) => [v.toLocaleLowerCase('id'), v])).values()].join(' / '),
        );
      }
    }
  };

  const toggleGenreLabel = (label: string) => {
    setGenre((current) => {
      const selected = current
        .split('/')
        .map((item) => item.trim())
        .filter(Boolean);
      const next = selected.some((item) => item.toLocaleLowerCase('id') === label.toLocaleLowerCase('id'))
        ? selected.filter((item) => item.toLocaleLowerCase('id') !== label.toLocaleLowerCase('id'))
        : [...selected, label];
      return next.join(' / ');
    });
  };

  const addCustomGenre = () => {
    const category = newGenreCategory.trim();
    if (!category) return;
    const exists = genreOptions.some(
      (item) => item.toLocaleLowerCase('id') === category.toLocaleLowerCase('id'),
    );
    if (!exists) setCustomGenres((current) => [...current, category]);
    setGenre((current) => {
      const parts = current
        .split('/')
        .map((item) => item.trim())
        .filter(Boolean);
      if (parts.some((item) => item.toLocaleLowerCase('id') === category.toLocaleLowerCase('id'))) {
        return current;
      }
      return [...parts, category].join(' / ');
    });
    setNewGenreCategory('');
  };

  const save = async () => {
    if (title.trim().length < 3) {
      setProblem('Judul event minimal 3 karakter.');
      return;
    }
    if (description.trim().length < 10) {
      setProblem('Deskripsi event minimal 10 karakter.');
      return;
    }
    if (location.trim().length < 3) {
      setProblem('Lokasi event minimal 3 karakter.');
      return;
    }
    if (!eventDate.trim()) {
      setProblem('Tanggal dan waktu event wajib diisi.');
      return;
    }
    if (!performances.length || performances.some((item) => !item.artistId)) {
      setProblem('Pilih artis untuk setiap penampilan.');
      return;
    }
    if (new Set(performances.map((item) => item.artistId)).size !== performances.length) {
      setProblem('Artis tidak boleh dipilih lebih dari sekali dalam satu event.');
      return;
    }
    if (performances.some((item) => item.endTime && !item.startTime)) {
      setProblem('Isi jam mulai jika jam selesai penampilan ditentukan.');
      return;
    }
    if (performances.some((item) => item.endTime && item.startTime && item.endTime <= item.startTime)) {
      setProblem('Jam selesai setiap penampilan harus setelah jam mulai.');
      return;
    }

    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      const eventIso = toJakartaIso(eventDate);
      const values = {
        title: title.trim(),
        description: description.trim(),
        genre: genre.trim(),
        location: location.trim(),
        address: address.trim(),
        event_date: eventIso,
        status,
        performances: JSON.stringify(
          performances.map((item, sort_order) => ({
            artist_id: Number(item.artistId),
            start_time: item.startTime || null,
            end_time: item.endTime || null,
            sort_order,
          })),
        ),
        setlist: JSON.stringify(
          setlist
            .filter((song) => song.title.trim())
            .map((song, index) => ({
              order: index + 1,
              title: song.title.trim(),
              artist_name: song.artistName.trim() || null,
              note: song.note.trim() || null,
            })),
        ),
      };
      const body = poster ? createImageFormData('poster', poster, values) : createAdminFormData(values);
      if (isStaff && !editing) {
        await submitOfflineEventRequest(body);
        setNotice('Permintaan event sudah dikirim ke admin.');
      } else {
        await uploadAdminForm(
          `/events${editing ? `/${editing.id}` : ''}`,
          body,
          editing ? 'PUT' : 'POST',
        );
        setNotice(editing ? 'Event berhasil diperbarui.' : 'Event berhasil ditambahkan.');
      }
      setFormOpen(false);
      await Promise.all([eventsResource.refresh(), artistsResource.refresh()]);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Event gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setProblem('');
    try {
      await apiDelete(`/events/${deleteTarget.id}`);
      setNotice('Event berhasil dihapus.');
      setDeleteTarget(null);
      await eventsResource.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Event gagal dihapus.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const refresh = () => {
    void Promise.all([eventsResource.refresh(), artistsResource.refresh()]);
  };

  const headerActions = (
    <>
      <AdminButton
        label="Muat ulang"
        icon="refreshCw"
        variant="secondary"
        loading={eventsResource.fetching || artistsResource.fetching}
        onPress={refresh}
      />
      <AdminButton
        label={isStaff ? 'Ajukan event' : 'Tambah event'}
        icon="plus"
        variant="gradient"
        disabled={!artists.length}
        onPress={() => openForm()}
      />
    </>
  );

  if (loading && !eventsResource.data) {
    return (
      <PageFrame
        eyebrow="Admin · Manajemen event"
        title="Kelola Event"
        subtitle={
          isStaff
            ? 'Ajukan event baru untuk ditinjau admin sebelum masuk ke katalog.'
            : 'Buat dan atur informasi konser yang tersedia untuk pelanggan.'
        }
        actions={headerActions}
      >
        <LoadingState label="Memuat data event..." />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Admin · Manajemen event"
      title="Kelola Event"
      subtitle={
        isStaff
          ? 'Ajukan event baru untuk ditinjau admin sebelum masuk ke katalog.'
          : 'Buat dan atur informasi konser yang tersedia untuk pelanggan.'
      }
      actions={headerActions}
      maxWidth={1160}
    >
      {!artists.length && !artistsResource.loading ? (
        <View style={s.warningBanner}>
          <AdminIcon name="alertCircle" size={16} color={C.amber} />
          <Text style={s.warningText}>
            Tambahkan artis terlebih dahulu di{' '}
            <Text
              onPress={() => router.push('/admin/artists' as never)}
              style={s.warningLink}
            >
              halaman Artis
            </Text>{' '}
            sebelum membuat event.
          </Text>
        </View>
      ) : null}

      <NoticeBanner message={notice} tone="success" />
      <NoticeBanner message={problem || eventsResource.error || artistsResource.error} tone="error" />

      <AdminCard style={s.filterBar}>
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Cari nama event, artis, atau lokasi..."
        />
        <FilterChips
          value={statusFilter}
          onChange={setStatusFilter}
          items={[
            { value: 'all', label: 'Semua' },
            { value: 'open', label: 'Buka' },
            { value: 'closed', label: 'Tutup' },
          ]}
        />
      </AdminCard>

      <EventsListSection
        events={events}
        filtered={filtered}
        artistsCount={artists.length}
        isStaff={isStaff}
        busy={busy}
        hasError={Boolean(eventsResource.error && !eventsResource.data)}
        errorText={eventsResource.error}
        onRetry={refresh}
        onOpenForm={openForm}
        onDelete={(event) => setDeleteTarget(event)}
      />

      <FormSheet
        visible={formOpen}
        eyebrow="Informasi konser"
        title={editing ? 'Edit event' : isStaff ? 'Ajukan event baru' : 'Tambah event'}
        subtitle={
          isStaff
            ? 'Lengkapi detail event. Admin akan meninjau sebelum event ditambahkan.'
            : 'Lengkapi detail event. Poster menerima format JPG, PNG, atau WEBP hingga 5 MB.'
        }
        onClose={() => !busy && setFormOpen(false)}
        maxWidth={680}
        footer={
          <>
            <AdminButton
              label="Batal"
              variant="secondary"
              disabled={busy}
              onPress={() => setFormOpen(false)}
            />
            <AdminButton
              label={
                busy
                  ? 'Menyimpan...'
                  : editing
                    ? 'Simpan perubahan'
                    : isStaff
                      ? 'Kirim permintaan'
                      : 'Buat event'
              }
              variant="gradient"
              loading={busy}
              disabled={!artists.length}
              onPress={() => void save()}
            />
          </>
        }
      >
        <View style={s.sectionBlock}>
          <View style={s.inlineHeader}>
            <Label>Lineup artis & jadwal tampil</Label>
            <AdminButton
              label="Tambah artis"
              icon="plus"
              variant="ghost"
              disabled={performances.length >= artists.length}
              onPress={() =>
                setPerformances((current) => [...current, { artistId: '', startTime: '', endTime: '' }])
              }
            />
          </View>

          {performances.map((item, index) => (
            <View key={`perf-${index}`} style={s.subPanel}>
              <View style={s.inlineHeader}>
                <Text style={s.subPanelTitle}>Penampilan {index + 1}</Text>
                {performances.length > 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus penampilan ${index + 1}`}
                    onPress={() =>
                      setPerformances((current) => current.filter((_, row) => row !== index))
                    }
                    style={s.trashBtn}
                  >
                    <AdminIcon name="trash" size={15} color={C.rose} />
                  </Pressable>
                ) : null}
              </View>

              <SelectField
                label="Artis"
                value={item.artistId}
                onChange={(artistId) => updatePerformance(index, { artistId })}
                options={[
                  { value: '', label: 'Pilih artis' },
                  ...artists
                    .filter(
                      (artist) =>
                        !performances.some((other, i) => i !== index && other.artistId === String(artist.id)),
                    )
                    .map((artist) => ({ value: String(artist.id), label: artist.name })),
                ]}
              />

              <View style={s.twoFields}>
                <View style={s.flexOne}>
                  <Field
                    label="Jam mulai"
                    optional
                    value={item.startTime}
                    onChangeText={(startTime) => updatePerformance(index, { startTime })}
                    placeholder="19:00"
                    maxLength={5}
                  />
                </View>
                <View style={s.flexOne}>
                  <Field
                    label="Jam selesai"
                    optional
                    value={item.endTime}
                    onChangeText={(endTime) => updatePerformance(index, { endTime })}
                    placeholder="20:00"
                    maxLength={5}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>

        <View style={s.sectionBlock}>
          <View style={s.inlineHeader}>
            <View style={s.flexOne}>
              <Label>Setlist lagu</Label>
              <Text style={s.smallNote}>Opsional. Lagu yang diisi akan tampil di detail event.</Text>
            </View>
            <AdminButton
              label="Tambah lagu"
              icon="plus"
              variant="ghost"
              disabled={setlist.length >= 100}
              onPress={() => setSetlist((current) => [...current, { title: '', artistName: '', note: '' }])}
            />
          </View>

          {setlist.map((song, index) => (
            <View key={`song-${index}`} style={s.subPanel}>
              <View style={s.inlineHeader}>
                <Text style={s.subPanelTitle}>Lagu {index + 1}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus lagu ${index + 1}`}
                  onPress={() => setSetlist((current) => current.filter((_, row) => row !== index))}
                  style={s.trashBtn}
                >
                  <AdminIcon name="trash" size={15} color={C.rose} />
                </Pressable>
              </View>
              <Field
                label="Judul lagu"
                value={song.title}
                onChangeText={(titleValue) =>
                  setSetlist((current) =>
                    current.map((row, i) => (i === index ? { ...row, title: titleValue } : row)),
                  )
                }
                placeholder={`Judul lagu ${index + 1}`}
                maxLength={255}
              />
              <Field
                label="Nama artis"
                optional
                value={song.artistName}
                onChangeText={(artistName) =>
                  setSetlist((current) =>
                    current.map((row, i) => (i === index ? { ...row, artistName } : row)),
                  )
                }
                placeholder="Opsional"
                maxLength={255}
              />
              <Field
                label="Catatan"
                optional
                value={song.note}
                onChangeText={(note) =>
                  setSetlist((current) =>
                    current.map((row, i) => (i === index ? { ...row, note } : row)),
                  )
                }
                placeholder="Opsional"
                maxLength={500}
              />
            </View>
          ))}
        </View>

        <Field
          label="Nama event"
          value={title}
          onChangeText={setTitle}
          placeholder="Contoh: Tur Konser 2026"
          maxLength={255}
        />

        <View style={s.sectionBlock}>
          <Field
            label="Lokasi"
            value={location}
            onChangeText={(nextLoc) => {
              setLocation(nextLoc);
              const matched = locations.find((v) => v.name === nextLoc);
              if (matched?.address) setAddress(matched.address);
            }}
            placeholder="Ketik nama venue, GOR, stadion, atau kota"
            maxLength={255}
          />
          {locations.length > 0 ? (
            <View>
              <Pressable
                accessibilityRole="button"
                onPress={() => setVenuePickerOpen((v) => !v)}
                style={s.suggestionToggle}
              >
                <AdminIcon name="mapPin" size={14} color={C.primaryHighlight} />
                <Text style={s.suggestionToggleText}>
                  {venuePickerOpen ? 'Sembunyikan daftar venue' : 'Pilih dari daftar venue terdaftar'}
                </Text>
              </Pressable>
              {venuePickerOpen ? (
                <View style={s.suggestionList}>
                  <ScrollView nestedScrollEnabled style={s.suggestionScroll}>
                    {locations.slice(0, 25).map((venue) => (
                      <Pressable
                        key={String(venue.id)}
                        accessibilityRole="button"
                        onPress={() => {
                          setLocation(venue.name);
                          if (venue.address) setAddress(venue.address);
                          setVenuePickerOpen(false);
                        }}
                        style={s.suggestionRow}
                      >
                        <Text style={s.suggestionName}>{venue.name}</Text>
                        <Text numberOfLines={1} style={s.suggestionMeta}>
                          {[venue.city, venue.province].filter(Boolean).join(', ')}
                          {venue.address ? ` · ${venue.address}` : ''}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <Field
          label="Alamat venue"
          optional
          value={address}
          onChangeText={setAddress}
          placeholder="Pilih venue atau ketik alamat lengkap"
          maxLength={500}
        />

        <DateTimeFields value={eventDate} onChange={setEventDate} />

        <View style={s.sectionBlock}>
          <Label>Genre event</Label>
          <View style={s.genreGrid}>
            {genreOptions.map((label) => {
              const checked = genre
                .split('/')
                .map((item) => item.trim().toLocaleLowerCase('id'))
                .includes(label.toLocaleLowerCase('id'));
              return (
                <Pressable
                  key={label}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleGenreLabel(label)}
                  style={[s.genreCheck, checked && s.genreCheckActive]}
                >
                  <View style={[s.checkSquare, checked && s.checkSquareActive]}>
                    {checked ? <AdminIcon name="check" size={12} color="#ffffff" /> : null}
                  </View>
                  <Text numberOfLines={1} style={[s.genreCheckText, checked && s.genreCheckTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={s.customGenreRow}>
            <View style={s.flexOne}>
              <Field
                label="Tambah kategori genre baru"
                optional
                value={newGenreCategory}
                onChangeText={setNewGenreCategory}
                placeholder="Nama kategori baru"
                maxLength={50}
              />
            </View>
            <AdminButton
              label="Tambah"
              variant="secondary"
              disabled={!newGenreCategory.trim()}
              onPress={addCustomGenre}
              style={s.addGenreBtn}
            />
          </View>
          <Text style={s.smallNote}>
            Pilih satu atau beberapa kategori. Pilihan awal mengikuti genre artis lineup.
          </Text>
        </View>

        <Field
          label="Deskripsi"
          value={description}
          onChangeText={setDescription}
          placeholder="Ceritakan informasi dan detail event..."
          multiline
        />

        {editing ? (
          <SelectField
            label="Status penjualan"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'open', label: 'Buka' },
              { value: 'closed', label: 'Tutup' },
            ]}
          />
        ) : null}

        <ImagePickerControl
          image={poster}
          setImage={setPoster}
          existingUri={editing?.poster}
          label={editing ? 'Poster (opsional untuk mengganti)' : 'Poster (opsional)'}
        />

        <NoticeBanner message={problem} tone="error" />
      </FormSheet>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Hapus event?"
        description={
          deleteTarget
            ? `Event "${deleteTarget.title}" akan dihapus. Kategori tiket terkait juga dapat terhapus.`
            : ''
        }
        confirmLabel="Hapus event"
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
  filterBar: { gap: 12 },
  eventGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  eventCard: { gap: 10 },
  eventHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  posterThumb: {
    width: 64,
    height: 86,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceMuted,
  },
  posterPlaceholder: {
    width: 64,
    height: 86,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventTitle: { flexGrow: 1, flexShrink: 1, minWidth: 140, color: C.ink, fontSize: 15, fontWeight: '800', lineHeight: 20 },
  lineupSummary: { marginTop: 4, color: C.bodySecondary, fontSize: 12, lineHeight: 17 },
  genreSummary: { marginTop: 3, color: C.primaryHighlight, fontSize: 11, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { flex: 1, color: C.muted, fontSize: 12 },
  factsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  factPill: {
    borderRadius: Radii.xs,
    backgroundColor: C.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  factText: { color: C.bodySecondary, fontSize: 11, fontWeight: '700' },
  setlistBox: {
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    padding: 10,
    gap: 3,
  },
  setlistLabel: { color: C.bodySecondary, fontSize: 11, fontWeight: '700' },
  setlistPreview: { color: C.muted, fontSize: 11, lineHeight: 16 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 10,
  },
  sectionBlock: { gap: 10 },
  inlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  smallNote: { color: C.muted, fontSize: 11, lineHeight: 16 },
  subPanel: {
    gap: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceSubtle,
    padding: 12,
  },
  subPanelTitle: {
    color: C.bodySecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  trashBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  twoFields: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  suggestionToggle: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  suggestionToggleText: { color: C.primaryHighlight, fontSize: 12, fontWeight: '700' },
  suggestionList: {
    maxHeight: 180,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    overflow: 'hidden',
  },
  suggestionScroll: { flexGrow: 0 },
  suggestionRow: {
    minHeight: 46,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  suggestionName: { color: C.ink, fontSize: 12, fontWeight: '700' },
  suggestionMeta: { marginTop: 2, color: C.muted, fontSize: 11 },
  genreGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genreCheck: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  genreCheckActive: {
    borderColor: C.primaryRing,
    backgroundColor: C.primarySoft,
  },
  checkSquare: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkSquareActive: {
    borderColor: C.primary,
    backgroundColor: C.primary,
  },
  genreCheckText: { color: C.bodySecondary, fontSize: 12, fontWeight: '600' },
  genreCheckTextActive: { color: C.primaryDark, fontWeight: '700' },
  customGenreRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  addGenreBtn: { marginBottom: 0 },
});
