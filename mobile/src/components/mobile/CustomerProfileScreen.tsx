import { useCallback, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AdminIcon, type AdminIconName } from '@/components/ui/AppIcons';
import { getAuthUser, isAuthRestored, isAuthenticated, setAuthSession, subscribeAuth, updateAuthUser } from './api';
import { changeCustomerPassword, fetchCustomerProfile, updateCustomerProfile, type CustomerProfile } from './profileApi';
import { useResponsiveLayout } from './useResponsiveLayout';

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  icon: AdminIconName;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences';
  secureTextEntry?: boolean;
  maxLength?: number;
  rightAction?: { icon: AdminIconName; label: string; onPress: () => void };
};

function ProfileField({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  secureTextEntry = false,
  maxLength,
  rightAction,
}: FieldProps) {
  return <View style={styles.fieldGroup}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={styles.inputWrap}>
      <AdminIcon name={icon} size={17} color="#717995" />
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9299b2"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        secureTextEntry={secureTextEntry}
        maxLength={maxLength}
        style={styles.input}
      />
      {rightAction ? <Pressable accessibilityRole="button" accessibilityLabel={rightAction.label} onPress={rightAction.onPress} hitSlop={8}>
        <AdminIcon name={rightAction.icon} size={17} color="#6262d8" />
      </Pressable> : null}
    </View>
  </View>;
}

function ActionButton({ title, onPress, secondary = false, disabled = false, icon, style }: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  icon?: AdminIconName;
  style?: StyleProp<ViewStyle>;
}) {
  return <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && styles.buttonSecondary, disabled && styles.disabled, pressed && !disabled && styles.buttonPressed, style]}
  >
    {icon ? <AdminIcon name={icon} size={16} color={secondary ? '#555d82' : '#ffffff'} /> : null}
    <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text>
  </Pressable>;
}

function formatJoinedDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function CustomerProfileScreen() {
  const { topInset, bottomInset, gutter, insets, maxContentWidth, isTablet, isDesktop } = useResponsiveLayout();
  const restored = useSyncExternalStore(subscribeAuth, isAuthRestored, () => false);
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const user = useSyncExternalStore(subscribeAuth, getAuthUser, () => null);
  const isCustomer = authenticated && user?.role === 'customer';
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [favoriteGenre, setFavoriteGenre] = useState(user?.favorite_genre || '');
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

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setProblem('');
    try {
      const data = await fetchCustomerProfile();
      setProfile(data);
      setName(data.name || '');
      setEmail(data.email || '');
      setPhone(data.phone || '');
      setFavoriteGenre(data.favorite_genre || '');
    } catch (error) {
      if (user) {
        setProfile(user);
        setName(user.name || '');
        setEmail(user.email || '');
        setPhone(user.phone || '');
        setFavoriteGenre(user.favorite_genre || '');
      }
      setProblem(error instanceof Error ? error.message : 'Profil customer tidak dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => {
    if (!restored) return undefined;
    if (!authenticated) {
      router.replace('/login?redirect=%2Fprofile' as never);
      return undefined;
    }
    if (!isCustomer) {
      router.replace('/account' as never);
      return undefined;
    }
    void loadProfile();
    return undefined;
  }, [authenticated, isCustomer, loadProfile, restored]));

  const saveProfile = async () => {
    if (name.trim().length < 3 || name.trim().length > 150) {
      setProblem('Nama harus berisi 3 sampai 150 karakter.');
      setNotice('');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProblem('Masukkan alamat email yang valid.');
      setNotice('');
      return;
    }
    setSaving(true);
    setProblem('');
    setNotice('');
    try {
      const updated = await updateCustomerProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        favorite_genre: favoriteGenre.trim(),
      });
      setProfile(updated);
      setName(updated.name);
      setEmail(updated.email);
      setPhone(updated.phone || '');
      setFavoriteGenre(updated.favorite_genre || '');
      if (user) {
        await updateAuthUser({
          ...user,
          name: updated.name,
          email: updated.email,
          phone: updated.phone,
          favorite_genre: updated.favorite_genre,
        });
      }
      setNotice('Profil akun berhasil diperbarui.');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  const resetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswords(false);
    setPasswordOpen(false);
  };

  const closePasswordForm = () => {
    if (!passwordSaving) resetPasswordForm();
  };

  const savePassword = async () => {
    if (!currentPassword) {
      setProblem('Masukkan kata sandi saat ini.');
      setNotice('');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 100) {
      setProblem('Kata sandi baru harus berisi 8 sampai 100 karakter.');
      setNotice('');
      return;
    }
    if (newPassword !== confirmPassword) {
      setProblem('Konfirmasi kata sandi baru tidak cocok.');
      setNotice('');
      return;
    }
    setPasswordSaving(true);
    setProblem('');
    setNotice('');
    try {
      await changeCustomerPassword({ current_password: currentPassword, new_password: newPassword });
      resetPasswordForm();
      setNotice('Kata sandi berhasil diubah.');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Kata sandi gagal diubah. Periksa kata sandi saat ini lalu coba lagi.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const logout = async () => {
    setProblem('');
    setNotice('');
    try {
      await setAuthSession(null, null);
      router.replace('/' as never);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Gagal keluar dari akun.');
    }
  };

  const initials = (profile?.name || user?.name || 'Customer')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();

  if (!restored || !authenticated || !isCustomer || (loading && !profile)) {
    return <View style={[styles.loadingScreen, { paddingTop: topInset, paddingBottom: bottomInset }]}>
      <ActivityIndicator color="#6262d8" />
      <Text style={styles.muted}>Memuat profil customer...</Text>
    </View>;
  }

  return <View style={[styles.screen, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: topInset + 18, paddingBottom: Math.max(bottomInset, 24) + 24, paddingHorizontal: Math.max(gutter, insets.left, insets.right), alignItems: 'center' }}
    >
      <View style={[styles.content, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <View style={[styles.header, (isTablet || isDesktop) && styles.headerWide]}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>PENGATURAN AKUN</Text>
            <Text style={styles.heading}>Profil customer</Text>
            <Text style={styles.muted}>Kelola informasi akun dan preferensi konsermu.</Text>
          </View>
          <ActionButton title="Keluar dari akun" onPress={() => void logout()} secondary icon="logOut" style={styles.headerAction} />
        </View>

        {!!notice && <View accessibilityRole="text" style={styles.notice}><AdminIcon name="checkCircle" size={17} color="#047857" /><Text style={styles.noticeText}>{notice}</Text></View>}
        {!!problem && <View accessibilityRole="alert" style={styles.problem}><AdminIcon name="alertCircle" size={17} color="#be123c" /><Text style={styles.problemText}>{problem}</Text></View>}
        {loading ? <View style={styles.refreshing}><ActivityIndicator size="small" color="#6262d8" /><Text style={styles.muted}>Memperbarui profil...</Text></View> : null}

        {!profile ? <View style={styles.card}>
          <Text style={styles.cardTitle}>Profil belum tersedia</Text>
          <Text style={styles.muted}>Coba muat ulang data profil customer.</Text>
          <ActionButton title="Coba lagi" onPress={() => void loadProfile()} icon="refreshCw" />
        </View> : <>
          <View style={styles.profileCard}>
            <View style={styles.identity}>
              <View style={styles.avatarOuter}>
                <View style={styles.avatarInner}><Text style={styles.initials}>{initials}</Text></View>
                <View style={styles.shield}><AdminIcon name="shieldCheck" size={15} color="#ffffff" /></View>
              </View>
              <Text numberOfLines={1} style={styles.profileName}>{profile.name || 'Customer'}</Text>
              <View style={styles.roleBadge}><AdminIcon name="userRound" size={13} color="#5b54cc" /><Text style={styles.roleText}>Customer</Text></View>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, styles.infoIconBlue]}><AdminIcon name="mail" size={16} color="#2563eb" /></View>
              <Text numberOfLines={1} style={styles.infoValue}>{profile.email || email}</Text>
            </View>
            {profile.created_at ? <View style={styles.infoRow}>
              <View style={[styles.infoIcon, styles.infoIconViolet]}><AdminIcon name="calendarDays" size={16} color="#7c3aed" /></View>
              <View style={styles.infoCopy}><Text style={styles.infoLabel}>Terdaftar sejak</Text><Text style={styles.infoValue}>{formatJoinedDate(profile.created_at)}</Text></View>
            </View> : null}
            <View style={styles.statsPanel}>
              <View style={styles.statRow}>
                <View style={styles.statLabel}><AdminIcon name="ticket" size={16} color="#6262d8" /><Text style={styles.statText}>Tiket dimiliki</Text></View>
                <Text style={styles.statValue}>{profile.tickets_count ?? 0}</Text>
              </View>
              <View style={styles.statRow}>
                <View style={styles.statLabel}><AdminIcon name="shoppingBag" size={16} color="#6262d8" /><Text style={styles.statText}>Total pesanan</Text></View>
                <Text style={styles.statValue}>{profile.orders_count ?? 0}</Text>
              </View>
              <View style={[styles.statRow, styles.favoriteRow]}>
                <View style={styles.statLabel}><AdminIcon name="music" size={16} color="#6262d8" /><Text style={styles.statText}>Genre favorit</Text></View>
                <Text numberOfLines={1} style={styles.favoriteValue}>{profile.favorite_genre || 'Belum diatur'}</Text>
              </View>
            </View>
            <View style={styles.securityBlock}>
              <Text style={styles.eyebrow}>KEAMANAN AKUN</Text>
              <Text style={styles.muted}>Perbarui kata sandi untuk menjaga akunmu tetap aman.</Text>
              <ActionButton title="Ubah kata sandi" onPress={() => { setProblem(''); setPasswordOpen(true); }} secondary icon="keyRound" />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHead}>
              <Text style={styles.eyebrow}>INFORMASI AKUN</Text>
              <Text style={styles.cardTitle}>Data pribadi</Text>
              <Text style={styles.muted}>Detail ini digunakan untuk mengelola pesanan dan menghubungimu.</Text>
            </View>
            <ProfileField label="Nama lengkap" value={name} onChangeText={setName} placeholder="Nama lengkap" icon="userRound" maxLength={150} />
            <ProfileField label="Alamat email" value={email} onChangeText={setEmail} placeholder="nama@email.com" icon="mail" keyboardType="email-address" autoCapitalize="none" maxLength={254} />
            <ProfileField label="Nomor telepon" value={phone} onChangeText={setPhone} placeholder="081234567890" icon="phone" keyboardType="phone-pad" autoCapitalize="none" maxLength={30} />
            <ProfileField label="Genre musik favorit" value={favoriteGenre} onChangeText={setFavoriteGenre} placeholder="Contoh: Alternative rock, EDM, jazz" icon="music" maxLength={100} />
            <View style={styles.formFooter}>
              <Text style={styles.formHint}>Perubahan akan tersimpan ke akun Tixora kamu.</Text>
              <ActionButton title={saving ? 'Menyimpan...' : 'Simpan perubahan'} onPress={() => void saveProfile()} disabled={saving} icon={saving ? undefined : 'save'} />
            </View>
          </View>
        </>}
      </View>
    </ScrollView>

    <Modal visible={passwordOpen} transparent animationType="fade" onRequestClose={closePasswordForm}>
      <View style={styles.modalBackdrop}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tutup dialog" disabled={passwordSaving} onPress={closePasswordForm} style={StyleSheet.absoluteFill} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalKeyboard}>
          <View style={styles.passwordCard}>
            <View style={styles.passwordHeader}>
              <View style={styles.passwordHeadingCopy}>
                <Text style={styles.eyebrow}>KEAMANAN AKUN</Text>
                <Text style={styles.cardTitle}>Ubah kata sandi</Text>
                <Text style={styles.muted}>Masukkan kata sandi saat ini dan kata sandi baru.</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Tutup" disabled={passwordSaving} onPress={closePasswordForm} hitSlop={8} style={styles.closeButton}>
                <AdminIcon name="x" size={18} color="#717995" />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.passwordFields}>
              {!!problem && <View accessibilityRole="alert" style={styles.problem}><AdminIcon name="alertCircle" size={17} color="#be123c" /><Text style={styles.problemText}>{problem}</Text></View>}
              <ProfileField label="Kata sandi saat ini" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Masukkan kata sandi saat ini" icon="keyRound" secureTextEntry={!showPasswords} autoCapitalize="none" maxLength={100} rightAction={{ icon: showPasswords ? 'eyeOff' : 'eye', label: showPasswords ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi', onPress: () => setShowPasswords((visible) => !visible) }} />
              <ProfileField label="Kata sandi baru" value={newPassword} onChangeText={setNewPassword} placeholder="Minimal 8 karakter" icon="keyRound" secureTextEntry={!showPasswords} autoCapitalize="none" maxLength={100} rightAction={{ icon: showPasswords ? 'eyeOff' : 'eye', label: showPasswords ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi', onPress: () => setShowPasswords((visible) => !visible) }} />
              <ProfileField label="Ulangi kata sandi baru" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Masukkan ulang kata sandi baru" icon="keyRound" secureTextEntry={!showPasswords} autoCapitalize="none" maxLength={100} rightAction={{ icon: showPasswords ? 'eyeOff' : 'eye', label: showPasswords ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi', onPress: () => setShowPasswords((visible) => !visible) }} />
              <View style={styles.passwordFooter}>
                <Pressable accessibilityRole="button" disabled={passwordSaving} onPress={() => { closePasswordForm(); router.push('/forgot-password' as never); }}>
                  <Text style={styles.forgotLink}>Lupa kata sandi?</Text>
                </Pressable>
                <ActionButton title={passwordSaving ? 'Menyimpan...' : 'Simpan kata sandi'} onPress={() => void savePassword()} disabled={passwordSaving} icon={passwordSaving ? undefined : 'keyRound'} />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f7f8fc' },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#f7f8fc' },
  content: { width: '100%', gap: 16 },
  header: { gap: 14, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#e7e9f4' },
  headerWide: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  headerCopy: { flex: 1, gap: 5 },
  headerAction: { alignSelf: 'flex-end' },
  eyebrow: { color: '#6262d8', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  heading: { color: '#252a54', fontSize: 27, lineHeight: 34, fontWeight: '900', letterSpacing: -0.5 },
  muted: { color: '#9299b2', fontSize: 12, lineHeight: 18 },
  card: { width: '100%', gap: 15, padding: 18, borderRadius: 23, borderWidth: 1, borderColor: '#e7e9f4', backgroundColor: '#ffffff' },
  profileCard: { width: '100%', gap: 15, padding: 18, borderRadius: 23, borderWidth: 1, borderColor: '#e7e9f4', backgroundColor: '#ffffff' },
  identity: { alignItems: 'center', gap: 8 },
  avatarOuter: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center', padding: 3, borderRadius: 52, backgroundColor: '#7667e8' },
  avatarInner: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 50, backgroundColor: '#ffffff' },
  initials: { color: '#4f46e5', fontSize: 30, fontWeight: '900', letterSpacing: 1 },
  shield: { position: 'absolute', right: -1, bottom: 0, width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#ffffff', borderRadius: 17, backgroundColor: '#047857' },
  profileName: { maxWidth: '100%', color: '#252a54', fontSize: 18, fontWeight: '900' },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: '#f2f1ff' },
  roleText: { color: '#5b54cc', fontSize: 10, fontWeight: '800' },
  divider: { height: 1, backgroundColor: '#edf0f7' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  infoIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  infoIconBlue: { backgroundColor: '#eff6ff' },
  infoIconViolet: { backgroundColor: '#f5f3ff' },
  infoCopy: { flex: 1, gap: 2 },
  infoLabel: { color: '#9299b2', fontSize: 10 },
  infoValue: { flex: 1, color: '#555d82', fontSize: 12, fontWeight: '700' },
  statsPanel: { gap: 5, padding: 12, borderRadius: 17, borderWidth: 1, borderColor: '#edf0f7', backgroundColor: '#fafbff' },
  statRow: { minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 3 },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statText: { color: '#626987', fontSize: 11, fontWeight: '600' },
  statValue: { color: '#252a54', fontSize: 14, fontWeight: '900' },
  favoriteRow: { marginTop: 3, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#edf0f7' },
  favoriteValue: { maxWidth: '55%', color: '#252a54', fontSize: 11, fontWeight: '700', textAlign: 'right' },
  securityBlock: { gap: 9, paddingTop: 4 },
  sectionHead: { gap: 5, paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: '#edf0f7' },
  cardTitle: { color: '#252a54', fontSize: 18, lineHeight: 24, fontWeight: '900' },
  fieldGroup: { gap: 7 },
  fieldLabel: { color: '#343960', fontSize: 12, fontWeight: '800' },
  inputWrap: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: 13, borderWidth: 1, borderColor: '#dfe4f0', backgroundColor: '#f8faff' },
  input: { flex: 1, minHeight: 46, paddingVertical: 9, color: '#252a54', fontSize: 13 },
  formFooter: { gap: 12, marginTop: 3, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#edf0f7' },
  formHint: { color: '#9299b2', fontSize: 10, lineHeight: 15 },
  button: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 15, borderRadius: 13, backgroundColor: '#6262d8' },
  buttonSecondary: { borderWidth: 1, borderColor: '#e7e9f4', backgroundColor: '#ffffff' },
  buttonText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  buttonTextSecondary: { color: '#555d82' },
  buttonPressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 13, borderWidth: 1, borderColor: '#a7f3d0', backgroundColor: '#ecfdf5' },
  noticeText: { flex: 1, color: '#065f46', fontSize: 12, lineHeight: 17 },
  problem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 13, borderWidth: 1, borderColor: '#fecdd3', backgroundColor: '#fff1f2' },
  problemText: { flex: 1, color: '#9f1239', fontSize: 12, lineHeight: 17 },
  refreshing: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 2 },
  modalBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(17, 24, 58, 0.55)' },
  modalKeyboard: { width: '100%', maxWidth: 520 },
  passwordCard: { maxHeight: '90%', gap: 16, padding: 19, borderRadius: 24, borderWidth: 1, borderColor: '#e7e9f4', backgroundColor: '#ffffff' },
  passwordHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: '#edf0f7' },
  passwordHeadingCopy: { flex: 1, gap: 5 },
  closeButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#f5f6fb' },
  passwordFields: { gap: 14, paddingBottom: 2 },
  passwordFooter: { gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#edf0f7' },
  forgotLink: { color: '#6262d8', fontSize: 11, fontWeight: '700' },
});
