import { useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { apiDelete, apiPost, apiPut, mediaUrl, type Artist } from '@/components/mobile/api';
import {
  createImageFormData,
  fetchAdminArtists,
  submitOfflineArtistRequest,
  uploadAdminForm,
} from '@/components/mobile/adminApi';
import {
  AdminButton,
  AdminCard,
  ConfirmModal,
  EmptyState,
  ErrorState,
  Field,
  FormSheet,
  ImagePickerControl,
  LoadingState,
  NoticeBanner,
  PageFrame,
  SearchField,
  Text,
  gridItemWidth,
  useAdminContentWidth,
  useAdminResource,
} from '@/components/ui/AdminPrimitives';
import { AdminTheme, Radii } from '@/theme/designSystem';

const C = AdminTheme.colors;
const EMPTY_ARTISTS: Artist[] = [];

function ArtistsGrid({
  filtered,
  isStaff,
  busy,
  onEdit,
  onDelete,
}: {
  filtered: Artist[];
  isStaff: boolean;
  busy: boolean;
  onEdit: (artist: Artist) => void;
  onDelete: (artist: Artist) => void;
}) {
  const contentWidth = useAdminContentWidth(1160);
  const cardCols = contentWidth >= 900 ? 3 : contentWidth >= 560 ? 2 : 1;
  const cardWidth = gridItemWidth(contentWidth, cardCols, 12);

  return (
    <View style={s.grid}>
      {filtered.map((artist) => {
        const photoUri = mediaUrl(artist.photo);
        return (
          <AdminCard key={String(artist.id)} style={[s.artistCard, { width: cardWidth }]}>
            <View style={s.artistTop}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={s.artistPhoto} resizeMode="cover" />
              ) : (
                <View style={s.avatarFallback}>
                  <Text style={s.avatarInitial}>
                    {artist.name.trim().charAt(0).toUpperCase() || 'T'}
                  </Text>
                </View>
              )}
              <View style={s.flexOne}>
                <Text numberOfLines={1} style={s.artistName}>
                  {artist.name}
                </Text>
                <Text numberOfLines={1} style={s.artistGenre}>
                  {artist.genre || 'Genre belum diatur'}
                </Text>
                <Text numberOfLines={2} style={s.artistDesc}>
                  {artist.description || 'Belum ada deskripsi.'}
                </Text>
              </View>
            </View>

            {!isStaff ? (
              <View style={s.cardFooter}>
                <AdminButton
                  label="Edit"
                  icon="pencil"
                  variant="ghost"
                  onPress={() => onEdit(artist)}
                />
                <AdminButton
                  label="Hapus"
                  icon="trash"
                  variant="danger"
                  disabled={busy}
                  onPress={() => onDelete(artist)}
                />
              </View>
            ) : null}
          </AdminCard>
        );
      })}
    </View>
  );
}

export function AdminArtistsScreen({ isStaff }: { isStaff: boolean }) {
  const resource = useAdminResource(fetchAdminArtists);
  const artists = resource.data || EMPTY_ARTISTS;

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Artist | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Artist | null>(null);

  const [name, setName] = useState('');
  const [genre, setGenre] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id');
    if (!query) return artists;
    return artists.filter((artist) =>
      [artist.name, artist.description, artist.genre, artist.country]
        .filter(Boolean)
        .some((text) => String(text).toLocaleLowerCase('id').includes(query)),
    );
  }, [artists, search]);

  const openForm = (artist?: Artist) => {
    setEditing(artist || null);
    setName(artist?.name || '');
    setGenre(artist?.genre || '');
    setDescription(artist?.description || '');
    setPhoto(null);
    setNotice('');
    setProblem('');
    setFormOpen(true);
  };

  const save = async () => {
    if (name.trim().length < 2) {
      setProblem('Nama artis minimal 2 karakter.');
      return;
    }
    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      const values = {
        name: name.trim(),
        genre: genre.trim(),
        description: description.trim(),
      };
      if (isStaff && !editing) {
        const body = photo
          ? createImageFormData('photo', photo, values)
          : (() => {
              const form = new FormData();
              Object.entries(values).forEach(([k, v]) => form.append(k, v));
              return form;
            })();
        await submitOfflineArtistRequest(body);
        setNotice('Permintaan penambahan artis sudah dikirim ke admin.');
      } else if (photo) {
        await uploadAdminForm(
          `/artists${editing ? `/${editing.id}` : ''}`,
          createImageFormData('photo', photo, values),
          editing ? 'PUT' : 'POST',
        );
        setNotice(editing ? 'Data artis berhasil diperbarui.' : 'Artis berhasil ditambahkan.');
      } else if (editing) {
        await apiPut(`/artists/${editing.id}`, values);
        setNotice('Data artis berhasil diperbarui.');
      } else {
        await apiPost('/artists', values);
        setNotice('Artis berhasil ditambahkan.');
      }
      setFormOpen(false);
      await resource.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Data artis gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setProblem('');
    try {
      await apiDelete(`/artists/${deleteTarget.id}`);
      setNotice('Artis berhasil dihapus.');
      setDeleteTarget(null);
      await resource.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Artis gagal dihapus.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const headerActions = (
    <>
      <AdminButton
        label="Muat ulang"
        icon="refreshCw"
        variant="secondary"
        loading={resource.fetching}
        onPress={() => void resource.refresh()}
      />
      <AdminButton
        label={isStaff ? 'Ajukan artis' : 'Tambah artis'}
        icon="plus"
        variant="gradient"
        onPress={() => openForm()}
      />
    </>
  );

  if (resource.loading && !resource.data) {
    return (
      <PageFrame
        eyebrow="Admin · Katalog artis"
        title="Kelola Artis"
        subtitle={
          isStaff
            ? 'Ajukan profil artis baru untuk ditinjau admin.'
            : 'Tambahkan profil artis yang tampil pada katalog konser.'
        }
        actions={headerActions}
      >
        <LoadingState label="Memuat data artis..." />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Admin · Katalog artis"
      title="Kelola Artis"
      subtitle={
        isStaff
          ? 'Ajukan profil artis baru untuk ditinjau admin.'
          : 'Tambahkan profil artis yang tampil pada katalog konser.'
      }
      actions={headerActions}
      maxWidth={1160}
    >
      <NoticeBanner message={notice} tone="success" />
      <NoticeBanner message={problem || resource.error} tone="error" />

      <AdminCard style={s.filterBar}>
        <View style={s.searchBox}>
          <SearchField
            value={search}
            onChangeText={setSearch}
            placeholder="Cari nama atau genre artis..."
          />
        </View>
        <Text style={s.countLabel}>
          {filtered.length} dari {artists.length} artis
        </Text>
      </AdminCard>

      {resource.error && !resource.data ? (
        <ErrorState message={resource.error} onRetry={() => void resource.refresh()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="mic"
          title={artists.length === 0 ? 'Belum ada artis' : 'Artis tidak ditemukan'}
          description={
            artists.length === 0
              ? 'Tambahkan artis pertama untuk mengisi katalog.'
              : 'Coba kata kunci pencarian yang lain.'
          }
          action={
            artists.length === 0 ? (
              <AdminButton
                label={isStaff ? 'Ajukan artis' : 'Tambah artis'}
                icon="plus"
                variant="gradient"
                onPress={() => openForm()}
              />
            ) : undefined
          }
        />
      ) : (
        <ArtistsGrid
          filtered={filtered}
          isStaff={isStaff}
          busy={busy}
          onEdit={(artist) => openForm(artist)}
          onDelete={(artist) => setDeleteTarget(artist)}
        />
      )}

      <FormSheet
        visible={formOpen}
        eyebrow="Katalog artis"
        title={editing ? 'Edit artis' : isStaff ? 'Ajukan artis baru' : 'Tambah artis'}
        subtitle={
          isStaff
            ? 'Permintaan akan ditinjau admin sebelum masuk ke katalog.'
            : 'Isi informasi profil artis.'
        }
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
              label={
                busy
                  ? 'Menyimpan...'
                  : editing
                    ? 'Simpan perubahan'
                    : isStaff
                      ? 'Kirim permintaan'
                      : 'Tambah artis'
              }
              variant="gradient"
              loading={busy}
              onPress={() => void save()}
            />
          </>
        }
      >
        <Field
          label="Nama artis"
          value={name}
          onChangeText={setName}
          placeholder="Nama artis"
          maxLength={150}
        />
        <Field
          label="Genre artis"
          value={genre}
          onChangeText={setGenre}
          placeholder="Contoh: Pop / Soul"
          maxLength={100}
          helperText="Genre ini dipakai untuk mengisi genre event dari lineup artis."
        />
        <Field
          label="Deskripsi"
          value={description}
          onChangeText={setDescription}
          placeholder="Ceritakan profil atau gaya musik artis"
          multiline
          maxLength={2000}
        />
        <ImagePickerControl
          image={photo}
          setImage={setPhoto}
          existingUri={editing?.photo}
          label="Foto artis"
        />
        <NoticeBanner message={problem} tone="error" />
      </FormSheet>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Hapus artis?"
        description={deleteTarget ? `Artis "${deleteTarget.name}" akan dihapus dari katalog.` : ''}
        confirmLabel="Hapus artis"
        loading={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  searchBox: { flex: 1, minWidth: 220 },
  countLabel: { color: C.muted, fontSize: 12, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  artistCard: { padding: 0, overflow: 'hidden', gap: 0 },
  artistTop: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 15 },
  artistPhoto: {
    width: 76,
    height: 76,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceMuted,
  },
  avatarFallback: {
    width: 76,
    height: 76,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: C.primary, fontSize: 24, fontWeight: '800' },
  artistName: { color: C.ink, fontSize: 15, fontWeight: '800' },
  artistGenre: { marginTop: 3, color: C.primaryHighlight, fontSize: 12, fontWeight: '700' },
  artistDesc: { marginTop: 4, color: C.muted, fontSize: 12, lineHeight: 17 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
