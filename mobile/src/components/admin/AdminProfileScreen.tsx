import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { apiGet, apiPatch, updateAuthUser, type AuthUser } from '@/components/mobile/api';
import {
  AdminButton,
  AdminCard,
  ErrorState,
  Field,
  GradientBackdrop,
  LoadingState,
  NoticeBanner,
  PageFrame,
  StatusBadge,
  Text,
  useAdminContentWidth,
} from '@/components/ui/AdminPrimitives';
import { AdminIcon } from '@/components/ui/AppIcons';
import { AdminTheme, Radii } from '@/theme/designSystem';
import { useAdminAuth } from './AdminShell';
import { formatLongDate, roleLabel } from './adminHelpers';

const C = AdminTheme.colors;

type AdminProfile = AuthUser & {
  favorite_genre?: string | null;
  created_at?: string;
};

function ProfileBody({
  profile,
  initials,
  currentRoleLabel,
  name,
  setName,
  phone,
  setPhone,
  hasChanges,
  saving,
  onSave,
  passwordOpen,
  setPasswordOpen,
  closePasswordForm,
  passwordSaving,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  showPasswords,
  setShowPasswords,
  onSavePassword,
}: {
  profile: AdminProfile;
  initials: string;
  currentRoleLabel: string;
  name: string;
  setName: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  hasChanges: boolean;
  saving: boolean;
  onSave: () => void;
  passwordOpen: boolean;
  setPasswordOpen: (v: boolean) => void;
  closePasswordForm: () => void;
  passwordSaving: boolean;
  currentPassword: string;
  setCurrentPassword: (v: string) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  showPasswords: boolean;
  setShowPasswords: (fn: (v: boolean) => boolean) => void;
  onSavePassword: () => void;
}) {
  const contentWidth = useAdminContentWidth(1100);
  const twoColLayout = contentWidth >= 780;
  const twoColForm = (twoColLayout ? contentWidth - 310 : contentWidth) >= 520;

  return (
    <View style={[s.layoutGrid, twoColLayout && s.layoutGridWide]}>
      <AdminCard radius={Radii.xxl} style={[s.asideCard, twoColLayout && s.asideCardWide]}>
        <View style={s.avatarSection}>
          <View style={s.avatarRing}>
            <GradientBackdrop colors={AdminTheme.gradients.avatar} radius={999} horizontal={false} />
            <View style={s.avatarInner}>
              <Text style={s.avatarInitials}>{initials}</Text>
            </View>
            <View style={s.avatarShield}>
              <AdminIcon name="shieldCheck" size={16} color="#ffffff" />
            </View>
          </View>
          <Text numberOfLines={1} style={s.heroName}>
            {profile.name || 'Pengguna'}
          </Text>
          <View style={s.roleBadge}>
            <AdminIcon name="shieldCheck" size={13} color={C.primaryDark} />
            <Text style={s.roleBadgeText}>{currentRoleLabel}</Text>
          </View>
        </View>

        <View style={s.asideDetails}>
          <View style={s.asideRow}>
            <View style={[s.asideIconBox, { backgroundColor: C.blueSoft }]}>
              <AdminIcon name="mail" size={16} color={C.blue} />
            </View>
            <Text numberOfLines={1} style={s.asideRowText}>
              {profile.email}
            </Text>
          </View>

          {profile.created_at ? (
            <View style={s.asideRow}>
              <View style={[s.asideIconBox, { backgroundColor: C.violetSoft }]}>
                <AdminIcon name="calendarDays" size={16} color={C.violet} />
              </View>
              <View style={s.flexOne}>
                <Text style={s.asideRowLabel}>Terdaftar sejak</Text>
                <Text style={s.asideRowValue}>{formatLongDate(profile.created_at)}</Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={s.roleInfoBox}>
          <View style={s.roleInfoHead}>
            <AdminIcon name="shieldCheck" size={16} color={C.emerald} />
            <Text style={s.roleInfoTitle}>Role akun: {currentRoleLabel}</Text>
          </View>
          <Text style={s.roleInfoDesc}>
            Akses dashboard admin diberikan sesuai peran akun yang terdaftar.
          </Text>
        </View>
      </AdminCard>

      <View style={s.mainStack}>
        <AdminCard radius={Radii.xxl}>
          <View style={s.sectionHead}>
            <Text style={s.sectionEyebrow}>Informasi akun</Text>
            <Text style={s.sectionTitle}>Data administrator</Text>
          </View>

          <View style={[s.formGrid, twoColForm && s.formGridTwoCol]}>
            <View style={twoColForm ? s.formColHalf : undefined}>
              <Field
                label="Nama administrator"
                leftIcon="userRound"
                value={name}
                onChangeText={setName}
                placeholder="Nama lengkap"
                maxLength={150}
              />
            </View>
            <View style={twoColForm ? s.formColHalf : undefined}>
              <Field
                label="Alamat email"
                leftIcon="mail"
                value={profile.email}
                readOnly
                helperText="Email login hanya dapat diubah melalui dukungan administrator."
              />
            </View>
            <View style={twoColForm ? s.formColHalf : undefined}>
              <Field
                label="Nomor telepon"
                optional
                leftIcon="phone"
                value={phone}
                onChangeText={setPhone}
                placeholder="Tambahkan nomor telepon"
                keyboardType="phone-pad"
                maxLength={30}
              />
            </View>
            <View style={twoColForm ? s.formColHalf : undefined}>
              <Field
                label="Jabatan"
                leftIcon="shieldCheck"
                value={currentRoleLabel}
                readOnly
                helperText="Hak akses dikelola oleh sistem."
              />
            </View>
          </View>

          <View style={s.formFooter}>
            <Text style={s.formFooterHint}>
              Perubahan nama dan nomor telepon disimpan pada akun Anda.
            </Text>
            <AdminButton
              label={saving ? 'Menyimpan...' : 'Simpan perubahan'}
              icon="save"
              variant="gradient"
              gradientColors={AdminTheme.gradients.profileSave}
              disabled={!hasChanges || saving}
              loading={saving}
              onPress={onSave}
            />
          </View>
        </AdminCard>

        <AdminCard radius={Radii.xxl}>
          <View style={s.securityHeader}>
            <View style={s.securityIconBox}>
              <AdminIcon name="keyRound" size={18} color={C.blue} />
            </View>
            <View style={s.flexOne}>
              <Text style={s.sectionEyebrow}>Keamanan</Text>
              <Text style={s.sectionTitle}>Akses & keamanan</Text>
            </View>
          </View>

          <View style={s.securityRow}>
            <View style={s.rowIconGray}>
              <AdminIcon name="lockKeyhole" size={16} color={C.bodySecondary} />
            </View>
            <View style={s.flexOne}>
              <Text style={s.secRowTitle}>Kata sandi</Text>
              <Text style={s.secRowDesc}>Ubah kata sandi akun untuk menjaga keamanan.</Text>
            </View>
            <AdminButton
              label={passwordOpen ? 'Tutup' : 'Ubah kata sandi'}
              icon={passwordOpen ? 'x' : 'keyRound'}
              variant="secondary"
              disabled={passwordSaving}
              onPress={() => (passwordOpen ? closePasswordForm() : setPasswordOpen(true))}
            />
          </View>

          {passwordOpen ? (
            <View style={s.passwordPanel}>
              <Field
                label="Kata sandi saat ini"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Masukkan kata sandi saat ini"
                secureTextEntry={!showPasswords}
                maxLength={100}
              />
              <View style={[s.formGrid, twoColForm && s.formGridTwoCol]}>
                <View style={twoColForm ? s.formColHalf : undefined}>
                  <Field
                    label="Kata sandi baru"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="8 sampai 100 karakter"
                    secureTextEntry={!showPasswords}
                    maxLength={100}
                  />
                </View>
                <View style={twoColForm ? s.formColHalf : undefined}>
                  <Field
                    label="Ulangi kata sandi baru"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Ulangi kata sandi baru"
                    secureTextEntry={!showPasswords}
                    maxLength={100}
                  />
                </View>
              </View>

              <View style={s.passwordFooter}>
                <View style={s.passwordLinks}>
                  <AdminButton
                    label="Batal"
                    variant="secondary"
                    disabled={passwordSaving}
                    onPress={closePasswordForm}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setShowPasswords((v) => !v)}
                    style={s.inlineTextBtn}
                  >
                    <AdminIcon
                      name={showPasswords ? 'eyeOff' : 'eye'}
                      size={15}
                      color={C.primaryHighlight}
                    />
                    <Text style={s.inlineTextBtnLabel}>
                      {showPasswords ? 'Sembunyikan' : 'Tampilkan'}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => router.push('/forgot-password' as never)}
                    style={s.inlineTextBtn}
                  >
                    <Text style={s.forgotText}>Lupa kata sandi?</Text>
                  </Pressable>
                </View>

                <AdminButton
                  label={passwordSaving ? 'Menyimpan...' : 'Simpan kata sandi'}
                  icon="keyRound"
                  variant="gradient"
                  gradientColors={AdminTheme.gradients.profileSave}
                  loading={passwordSaving}
                  onPress={onSavePassword}
                />
              </View>
            </View>
          ) : null}

          <View style={[s.securityRow, s.securityRowDivider]}>
            <View style={s.rowIconGray}>
              <AdminIcon name="shieldCheck" size={16} color={C.bodySecondary} />
            </View>
            <View style={s.flexOne}>
              <Text style={s.secRowTitle}>Verifikasi dua langkah</Text>
              <Text style={s.secRowDesc}>
                Fitur verifikasi dua langkah belum tersedia untuk akun ini.
              </Text>
            </View>
            <StatusBadge label="Belum tersedia" tone="slate" />
          </View>
        </AdminCard>
      </View>
    </View>
  );
}

export function AdminProfileScreen() {
  const { user } = useAdminAuth();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const fetchProfile = useCallback(() => apiGet<AdminProfile>('/auth/profile'), []);

  const applyProfile = useCallback((data: AdminProfile) => {
    setProfile(data);
    setName(data.name);
    setPhone(data.phone || '');
  }, []);

  const handleProfileError = useCallback(
    (error: unknown) => {
      setProfile((current) => current || user);
      if (user) {
        setName((current) => current || user.name);
        setPhone((current) => current || user.phone || '');
      }
      setProblem(error instanceof Error ? error.message : 'Profil admin tidak dapat dimuat.');
    },
    [user],
  );

  const refreshProfile = useCallback(() => {
    setLoading(true);
    setProblem('');
    void fetchProfile()
      .then(applyProfile)
      .catch(handleProfileError)
      .finally(() => setLoading(false));
  }, [applyProfile, fetchProfile, handleProfileError]);

  useEffect(() => {
    let active = true;
    fetchProfile()
      .then((data) => {
        if (active) applyProfile(data);
      })
      .catch((error: unknown) => {
        if (active) handleProfileError(error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyProfile, fetchProfile, handleProfileError]);

  const hasChanges =
    name.trim() !== (profile?.name || '') || phone.trim() !== (profile?.phone || '');

  const save = async () => {
    if (name.trim().length < 3) {
      setProblem('Nama minimal 3 karakter.');
      return;
    }
    setSaving(true);
    setProblem('');
    setNotice('');
    try {
      const updated = await apiPatch<AdminProfile>('/auth/profile', {
        name: name.trim(),
        phone: phone.trim(),
      });
      setProfile(updated);
      setName(updated.name);
      setPhone(updated.phone || '');
      await updateAuthUser({
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        role: updated.role,
      });
      setNotice('Profil admin berhasil diperbarui.');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Profil admin gagal diperbarui.');
    } finally {
      setSaving(false);
    }
  };

  const closePasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswords(false);
    setPasswordOpen(false);
  };

  const savePassword = async () => {
    if (!currentPassword) {
      setProblem('Masukkan kata sandi saat ini.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 100) {
      setProblem('Kata sandi baru harus berisi 8 sampai 100 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setProblem('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setPasswordSaving(true);
    setProblem('');
    setNotice('');
    try {
      await apiPatch('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      closePasswordForm();
      setNotice('Kata sandi berhasil diubah.');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Kata sandi gagal diubah.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const initials = (profile?.name ?? user?.name ?? 'AD')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();

  const role = profile?.role ?? user?.role ?? 'admin';
  const currentRoleLabel = roleLabel(role);

  if (loading && !profile) {
    return (
      <PageFrame
        eyebrow="Pengaturan akun"
        title="Profil akun"
        subtitle="Kelola informasi akun dan pengaturan keamanan."
      >
        <LoadingState label="Memuat profil admin..." />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      eyebrow="Pengaturan akun"
      title="Profil akun"
      subtitle="Kelola informasi akun dan pengaturan keamanan."
      maxWidth={1100}
    >
      <NoticeBanner message={notice} tone="success" />
      <NoticeBanner
        message={problem ? (profile ? `${problem} Data lokal akun tetap ditampilkan.` : problem) : ''}
        tone={profile ? 'warning' : 'error'}
      />

      {!profile ? (
        <ErrorState message={problem || 'Profil belum tersedia.'} onRetry={refreshProfile} />
      ) : (
        <ProfileBody
          profile={profile}
          initials={initials}
          currentRoleLabel={currentRoleLabel}
          name={name}
          setName={setName}
          phone={phone}
          setPhone={setPhone}
          hasChanges={hasChanges}
          saving={saving}
          onSave={() => void save()}
          passwordOpen={passwordOpen}
          setPasswordOpen={setPasswordOpen}
          closePasswordForm={closePasswordForm}
          passwordSaving={passwordSaving}
          currentPassword={currentPassword}
          setCurrentPassword={setCurrentPassword}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          confirmPassword={confirmPassword}
          setConfirmPassword={setConfirmPassword}
          showPasswords={showPasswords}
          setShowPasswords={setShowPasswords}
          onSavePassword={() => void savePassword()}
        />
      )}
    </PageFrame>
  );
}

const s = StyleSheet.create({
  flexOne: { flex: 1, minWidth: 0 },
  layoutGrid: { gap: 16 },
  layoutGridWide: { flexDirection: 'row', alignItems: 'flex-start' },
  asideCard: { gap: 16 },
  asideCardWide: { width: 290 },
  mainStack: { flex: 1, minWidth: 0, gap: 16 },
  avatarSection: { alignItems: 'center' },
  avatarRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...(AdminTheme.shadow.cta ?? {}),
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { color: C.primary, fontSize: 28, fontWeight: '800' },
  avatarShield: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.emerald,
    borderWidth: 3,
    borderColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: { marginTop: 14, color: C.ink, fontSize: 18, fontWeight: '800' },
  roleBadge: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radii.pill,
    backgroundColor: C.primaryTint,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  roleBadgeText: { color: C.primaryDark, fontSize: 11, fontWeight: '700' },
  asideDetails: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 14,
    gap: 12,
  },
  asideRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  asideIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  asideRowText: { flex: 1, color: C.bodySecondary, fontSize: 12, fontWeight: '600' },
  asideRowLabel: { color: C.muted, fontSize: 10, fontWeight: '600' },
  asideRowValue: { marginTop: 2, color: C.bodySecondary, fontSize: 12, fontWeight: '700' },
  roleInfoBox: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: C.emeraldBorder,
    backgroundColor: C.emeraldBg,
    padding: 14,
    gap: 6,
  },
  roleInfoHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  roleInfoTitle: { color: C.emeraldText, fontSize: 12, fontWeight: '700' },
  roleInfoDesc: { color: C.emerald, fontSize: 11, lineHeight: 17 },
  sectionHead: {
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    paddingBottom: 12,
  },
  sectionEyebrow: {
    color: C.primaryHighlight,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  sectionTitle: { marginTop: 3, color: C.ink, fontSize: 17, fontWeight: '800' },
  formGrid: { gap: 14 },
  formGridTwoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  formColHalf: { width: '48.2%', flexGrow: 1, minWidth: 210 },
  formFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 14,
  },
  formFooterHint: { flex: 1, minWidth: 180, color: C.muted, fontSize: 11, lineHeight: 16 },
  securityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    paddingBottom: 12,
  },
  securityIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: C.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  securityRowDivider: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 14,
  },
  rowIconGray: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: C.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secRowTitle: { color: C.inkSecondary, fontSize: 13, fontWeight: '700' },
  secRowDesc: { marginTop: 2, color: C.muted, fontSize: 12, lineHeight: 17 },
  passwordPanel: {
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 14,
  },
  passwordFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    paddingTop: 12,
  },
  passwordLinks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  inlineTextBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  inlineTextBtnLabel: { color: C.primaryHighlight, fontSize: 12, fontWeight: '600' },
  forgotText: { color: C.muted, fontSize: 12, fontWeight: '600' },
});
