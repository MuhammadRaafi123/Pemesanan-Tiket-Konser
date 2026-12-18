import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { apiPatch, apiPost, type AuthUser } from '@/components/mobile/api';
import { fetchAdminUsers, type AdminUser } from '@/components/mobile/adminApi';
import {
  AdminButton,
  AdminCard,
  EmptyState,
  ErrorState,
  Field,
  FilterChips,
  FormSheet,
  GradientBackdrop,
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
import { formatAdminDate, formatLongDate, roleLabel } from './adminHelpers';

const C = AdminTheme.colors;
const EMPTY_USERS: AdminUser[] = [];

const ROLE_OPTIONS: { role: AdminUser['role']; title: string; description: string }[] = [
  { role: 'customer', title: 'Pelanggan', description: 'Pesan tiket dan lihat tiket miliknya.' },
  { role: 'staff', title: 'Staff', description: 'Penjualan loket dan check-in tiket.' },
  { role: 'admin', title: 'Admin', description: 'Kelola event, tiket, pesanan, dan pembayaran.' },
  { role: 'super_admin', title: 'Super admin', description: 'Kelola operasional dan hak akses pengguna.' },
];

function UsersStatGrid({
  total,
  customers,
  staff,
  admins,
}: {
  total: number;
  customers: number;
  staff: number;
  admins: number;
}) {
  const contentWidth = useAdminContentWidth(1160);
  const statCols = contentWidth >= 820 ? 4 : contentWidth < 330 ? 1 : 2;
  const statWidth = gridItemWidth(contentWidth, statCols, 12);
  const compactStats = statCols === 2 && contentWidth < 480;

  return (
    <View style={s.statGrid}>
      <StatCard label="Total pengguna" value={total} icon="users" tone="indigo" width={statWidth} compact={compactStats} />
      <StatCard label="Pelanggan" value={customers} icon="userRound" tone="blue" width={statWidth} compact={compactStats} />
      <StatCard label="Petugas" value={staff} icon="shieldCheck" tone="violet" width={statWidth} compact={compactStats} />
      <StatCard label="Admin dan super admin" value={admins} icon="keyRound" tone="purple" width={statWidth} compact={compactStats} />
    </View>
  );
}

export function AdminUsersScreen({ currentUser }: { currentUser: AuthUser }) {
  const resource = useAdminResource(fetchAdminUsers);
  const users = resource.data || EMPTY_USERS;

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AdminUser['role']>('all');
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [newRole, setNewRole] = useState<'staff' | 'admin'>('staff');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const isSuper = currentUser.role === 'super_admin';

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id');
    return users.filter((item) => {
      const matchesRole = roleFilter === 'all' || item.role === roleFilter;
      const matchesSearch =
        !query ||
        [item.name, item.email, item.phone, item.role]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase('id').includes(query));
      return matchesRole && matchesSearch;
    });
  }, [roleFilter, search, users]);

  const customerCount = users.filter((u) => u.role === 'customer').length;
  const staffCount = users.filter((u) => u.role === 'staff').length;
  const adminCount = users.filter((u) => u.role === 'admin' || u.role === 'super_admin').length;

  const createAccount = async () => {
    if (name.trim().length < 3) {
      setProblem('Nama minimal 3 karakter.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setProblem('Masukkan email yang valid.');
      return;
    }
    if (password.length < 8 || password.length > 100) {
      setProblem('Kata sandi harus berisi 8 sampai 100 karakter.');
      return;
    }
    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      await apiPost('/users', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        password,
        role: newRole,
      });
      setNotice('Akun berhasil ditambahkan.');
      setCreateOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setNewRole('staff');
      await resource.refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Akun tidak dapat ditambahkan.');
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (target: AdminUser, role: AdminUser['role']) => {
    if (!isSuper || String(target.id) === String(currentUser.id) || target.role === role) return;
    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      await apiPatch(`/users/${target.id}/role`, { role });
      setNotice('Role pengguna berhasil diperbarui.');
      setSelected({ ...target, role });
      resource.updateData(
        (current) =>
          current?.map((item) => (String(item.id) === String(target.id) ? { ...item, role } : item)) ?? null,
      );
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Role pengguna tidak dapat diperbarui.');
    } finally {
      setBusy(false);
    }
  };

  const { width: windowWidth } = useWindowDimensions();
  const detailCols = windowWidth < 520 ? 1 : 2;

  const headerActions = (
    <>
      {isSuper ? (
        <AdminButton
          label="Tambah staff/admin"
          icon="plus"
          variant="gradient"
          onPress={() => {
            setProblem('');
            setCreateOpen(true);
          }}
        />
      ) : null}
      <AdminButton
        label="Muat ulang"
        icon="refreshCw"
        variant="secondary"
        loading={resource.fetching}
        onPress={() => void resource.refresh()}
      />
    </>
  );

  if (resource.loading && !resource.data) {
    return (
      <PageFrame
        eyebrow="Admin · Pengguna"
        title={isSuper ? 'Pengguna & Role' : 'Data Pengguna'}
        subtitle="Lihat akun pelanggan, petugas, admin, dan super admin."
        actions={headerActions}
      >
        <LoadingState label="Memuat data pengguna..." />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Admin · Pengguna"
      title={isSuper ? 'Pengguna & Role' : 'Data Pengguna'}
      subtitle="Lihat akun pelanggan, petugas, admin, dan super admin."
      actions={headerActions}
      maxWidth={1160}
    >
      <NoticeBanner message={notice} tone="success" />
      <NoticeBanner message={problem || resource.error} tone="error" />

      <UsersStatGrid
        total={users.length}
        customers={customerCount}
        staff={staffCount}
        admins={adminCount}
      />

      <AdminCard style={s.filterCard}>
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Cari nama, email, atau nomor telepon..."
        />
        <FilterChips
          value={roleFilter}
          onChange={setRoleFilter}
          items={[
            { value: 'all', label: 'Semua role' },
            { value: 'customer', label: 'Pelanggan' },
            { value: 'staff', label: 'Staff' },
            { value: 'admin', label: 'Admin' },
            { value: 'super_admin', label: 'Super admin' },
          ]}
        />
      </AdminCard>

      {resource.error && !resource.data ? (
        <ErrorState message={resource.error} onRetry={() => void resource.refresh()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="users"
          title={users.length === 0 ? 'Belum ada pengguna' : 'Pengguna tidak ditemukan'}
          description="Ubah kata kunci pencarian atau filter role untuk melihat pengguna."
        />
      ) : (
        <AdminCard style={s.tableCard}>
          {filtered.map((item, idx) => (
            <View key={String(item.id)} style={[s.userRow, idx > 0 && s.userRowDivider]}>
              <View style={s.userAvatar}>
                <Text style={s.userAvatarText}>{item.name.trim().charAt(0).toUpperCase()}</Text>
              </View>

              <View style={s.flexOne}>
                <View style={s.userTitleLine}>
                  <View style={s.flexOne}>
                    <Text numberOfLines={1} style={s.userName}>
                      {item.name}
                    </Text>
                    <Text numberOfLines={1} style={s.userEmail}>
                      {item.email}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Lihat detail ${item.name}`}
                    onPress={() => {
                      setProblem('');
                      setSelected(item);
                    }}
                    style={s.rolePillBtn}
                  >
                    <GradientBackdrop colors={AdminTheme.gradients.action} radius={Radii.pill} />
                    <Text style={s.rolePillBtnText}>{roleLabel(item.role)}</Text>
                    <AdminIcon name="eye" size={12} color="#ffffff" />
                  </Pressable>
                </View>

                <View style={s.userMetaLine}>
                  <Text style={s.userMeta}>{item.phone || 'Nomor telepon belum diisi'}</Text>
                  <Text style={s.userMeta}>
                    {item.created_at ? `Bergabung ${formatAdminDate(item.created_at)}` : `ID #${item.id}`}
                  </Text>
                </View>
              </View>
            </View>
          ))}
          <View style={s.tableFooter}>
            <Text style={s.resultsCount}>
              Menampilkan {filtered.length} dari {users.length} pengguna
            </Text>
          </View>
        </AdminCard>
      )}

      <Text style={s.footerNote}>
        Halaman ini menyediakan akses lihat data pengguna. Perubahan data akun dikelola oleh pengguna melalui profil masing-masing.
      </Text>

      <FormSheet
        visible={createOpen && isSuper}
        eyebrow="Manajemen akses"
        title="Tambah akun staff atau admin"
        subtitle="Isi data akun dan kata sandi awal untuk pengguna."
        onClose={() => !busy && setCreateOpen(false)}
        footer={
          <>
            <AdminButton label="Batal" variant="secondary" disabled={busy} onPress={() => setCreateOpen(false)} />
            <AdminButton
              label={busy ? 'Menyimpan...' : 'Buat akun'}
              variant="gradient"
              loading={busy}
              onPress={() => void createAccount()}
            />
          </>
        }
      >
        <Field label="Nama" value={name} onChangeText={setName} placeholder="Nama lengkap pengguna" maxLength={150} />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="nama@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          maxLength={255}
        />
        <Field
          label="Nomor telepon"
          optional
          value={phone}
          onChangeText={setPhone}
          placeholder="08..."
          keyboardType="phone-pad"
          maxLength={30}
        />
        <Field
          label="Kata sandi awal"
          value={password}
          onChangeText={setPassword}
          placeholder="Minimal 8 karakter"
          secureTextEntry
          maxLength={100}
        />
        <SelectField
          label="Role"
          value={newRole}
          onChange={setNewRole}
          options={[
            { value: 'staff', label: 'Staff' },
            { value: 'admin', label: 'Admin' },
          ]}
        />
        <NoticeBanner message={problem} tone="error" />
      </FormSheet>

      <FormSheet
        visible={Boolean(selected)}
        eyebrow="Detail pengguna"
        title={selected?.name || 'Detail pengguna'}
        subtitle={selected ? `ID akun #${selected.id}` : undefined}
        onClose={() => !busy && setSelected(null)}
        maxWidth={660}
        footer={
          <AdminButton label="Tutup" variant="secondary" disabled={busy} onPress={() => setSelected(null)} />
        }
      >
        {selected ? (
          <View style={s.detailBody}>
            <View style={s.detailBanner}>
              <GradientBackdrop colors={AdminTheme.gradients.headerSoft} radius={Radii.lg} />
              <View style={s.detailAvatar}>
                <GradientBackdrop colors={AdminTheme.gradients.avatarSoft} radius={Radii.lg} horizontal={false} />
                <Text style={s.detailAvatarText}>{selected.name.trim().charAt(0).toUpperCase()}</Text>
              </View>
              <View style={s.flexOne}>
                <Text numberOfLines={1} style={s.detailName}>
                  {selected.name}
                </Text>
                <Text style={s.detailId}>ID akun #{selected.id}</Text>
              </View>
              <StatusBadge label={roleLabel(selected.role)} tone="indigo" />
            </View>

            <View style={s.sectionBlock}>
              <Text style={s.sectionLabel}>Informasi akun</Text>
              <View style={s.infoGrid}>
                {[
                  { icon: 'mail' as const, label: 'Email', value: selected.email, tone: 'blue' as const },
                  {
                    icon: 'phone' as const,
                    label: 'Nomor telepon',
                    value: selected.phone || 'Belum ditambahkan',
                    tone: 'violet' as const,
                  },
                  {
                    icon: 'music' as const,
                    label: 'Genre favorit',
                    value: selected.favorite_genre || 'Belum dipilih',
                    tone: 'violet' as const,
                  },
                  {
                    icon: 'calendarDays' as const,
                    label: 'Tanggal bergabung',
                    value: selected.created_at ? formatLongDate(selected.created_at) : 'Tidak tersedia',
                    tone: 'blue' as const,
                  },
                ].map((info) => (
                  <View
                    key={info.label}
                    style={[s.infoCard, { width: detailCols === 1 ? '100%' : '48.5%' }]}
                  >
                    <View
                      style={[
                        s.infoIconBox,
                        { backgroundColor: info.tone === 'blue' ? '#eaf0ff' : '#f1edff' },
                      ]}
                    >
                      <AdminIcon
                        name={info.icon}
                        size={16}
                        color={info.tone === 'blue' ? '#5369d4' : '#7655ce'}
                      />
                    </View>
                    <View style={s.flexOne}>
                      <Text style={s.infoLabel}>{info.label}</Text>
                      <Text style={s.infoValue}>{info.value}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View style={[s.sectionBlock, s.sectionDivider]}>
              <View style={s.accessHeader}>
                <AdminIcon name="shieldCheck" size={16} color={C.primaryHighlight} />
                <Text style={s.sectionLabel}>Akses dan role</Text>
              </View>

              {isSuper ? (
                <>
                  <Text style={s.accessHint}>Pilih role yang sesuai dengan tugas pengguna.</Text>
                  <View style={s.roleGrid}>
                    {ROLE_OPTIONS.map((option) => {
                      const active = selected.role === option.role;
                      const isSelf = String(selected.id) === String(currentUser.id);
                      const disabled = active || isSelf || busy;
                      return (
                        <Pressable
                          key={option.role}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active, disabled }}
                          disabled={disabled}
                          onPress={() => void changeRole(selected, option.role)}
                          style={[
                            s.roleCard,
                            { width: detailCols === 1 ? '100%' : '48.5%' },
                            active && s.roleCardActive,
                            isSelf && s.roleCardSelf,
                          ]}
                        >
                          <View style={s.roleCardTop}>
                            <Text style={s.roleCardTitle}>{option.title}</Text>
                            {active ? (
                              <View style={s.activePill}>
                                <Text style={s.activePillText}>Aktif</Text>
                              </View>
                            ) : busy ? (
                              <ActivityIndicator size="small" color={C.primary} />
                            ) : null}
                          </View>
                          <Text style={s.roleCardDesc}>{option.description}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {String(selected.id) === String(currentUser.id) ? (
                    <Text style={s.selfWarning}>Role akun yang sedang digunakan tidak dapat diubah.</Text>
                  ) : null}
                  <NoticeBanner message={problem} tone="error" />
                </>
              ) : (
                <View style={s.readOnlyRoleNote}>
                  <Text style={s.readOnlyRoleNoteText}>
                    Role ini menentukan akses pengguna. Hanya super admin yang dapat mengubahnya.
                  </Text>
                </View>
              )}
            </View>
          </View>
        ) : null}
      </FormSheet>
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  filterCard: { gap: 12 },
  tableCard: { padding: 0, overflow: 'hidden', gap: 0 },
  userRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  userRowDivider: { borderTopWidth: 1, borderTopColor: C.borderDivider },
  userAvatar: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: { color: C.primaryDark, fontSize: 14, fontWeight: '800' },
  userTitleLine: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  userName: { color: C.ink, fontSize: 14, fontWeight: '700' },
  userEmail: { marginTop: 2, color: C.muted, fontSize: 12 },
  rolePillBtn: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    overflow: 'hidden',
    ...(AdminTheme.shadow.cta ?? {}),
  },
  rolePillBtnText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  userMetaLine: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  userMeta: { color: C.muted, fontSize: 11 },
  tableFooter: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  resultsCount: { color: C.muted, fontSize: 11, fontWeight: '600' },
  footerNote: { color: C.muted, fontSize: 11, lineHeight: 17 },
  detailBody: { gap: 18 },
  detailBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.borderDivider,
    padding: 14,
    overflow: 'hidden',
  },
  detailAvatar: {
    width: 52,
    height: 52,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  detailAvatarText: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
  detailName: { color: C.inkDeep, fontSize: 16, fontWeight: '800' },
  detailId: { marginTop: 2, color: C.bodySecondary, fontSize: 12 },
  sectionBlock: { gap: 10 },
  sectionDivider: { borderTopWidth: 1, borderTopColor: C.borderDivider, paddingTop: 16 },
  sectionLabel: {
    color: C.bodySecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceSubtle,
    padding: 12,
  },
  infoIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: { color: C.muted, fontSize: 11, fontWeight: '600' },
  infoValue: { marginTop: 3, color: C.inkDeep, fontSize: 12, fontWeight: '700' },
  accessHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accessHint: { color: C.muted, fontSize: 12, lineHeight: 18 },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  roleCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
    padding: 13,
    gap: 6,
  },
  roleCardActive: {
    borderColor: C.primaryRing,
    backgroundColor: C.primarySoft,
  },
  roleCardSelf: { opacity: 0.6 },
  roleCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  roleCardTitle: { color: C.inkDeep, fontSize: 13, fontWeight: '800' },
  activePill: {
    borderRadius: Radii.pill,
    backgroundColor: '#665bd1',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  activePillText: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  roleCardDesc: { color: C.muted, fontSize: 11, lineHeight: 16 },
  selfWarning: { color: C.amber, fontSize: 11, fontWeight: '600' },
  readOnlyRoleNote: {
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceSubtle,
    padding: 12,
  },
  readOnlyRoleNoteText: { color: C.bodySecondary, fontSize: 12, lineHeight: 18 },
});
