import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ActivityIndicator, Alert, AppState, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text as NativeText, TextInput as NativeTextInput, View, useWindowDimensions, type TextInputProps, type TextProps } from 'react-native';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_200ExtraLight,
  PlusJakartaSans_300Light,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import * as ImagePicker from 'expo-image-picker';
import { openBrowserAsync } from 'expo-web-browser';
import { router, Slot, usePathname } from 'expo-router';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut, getAuthUser, isAuthRestored, isAuthenticated, mediaUrl, rupiah, subscribeAuth, setAuthSession, updateAuthUser, type Artist, type AuthUser } from './api';
import { useResponsiveLayout } from './useResponsiveLayout';
import {
  createImageFormData,
  createAdminFormData,
  fetchAdminArtists,
  fetchAdminDashboard,
  fetchAdminEvents,
  fetchAdminOrders,
  fetchAdminTickets,
  fetchAdminUsers,
  fetchCatalogRequests,
  getOrderPayment,
  reviewCatalogRequest,
  submitOfflineArtistRequest,
  submitOfflineEventRequest,
  uploadAdminForm,
  verifyAdminPayment,
  type AdminDashboard,
  type AdminEvent,
  type AdminOrder,
  type AdminSetlistItem,
  type AdminTicket,
  type AdminUser,
  type CatalogRequest,
} from './adminApi';

// Admin pages follow the palette and Plus Jakarta Sans used by frontend's .admin-theme.
const C = {
  page: '#f5f7ff', paper: '#ffffff', ink: '#252a54', body: '#4b5373', muted: '#9299b2', subtle: '#9299b2',
  line: '#e7e9f4', soft: '#f8f9fd', accent: '#4f46e5', accentSoft: '#eef0ff', violet: '#7c3aed', highlight: '#6262d8', gold: '#6262d8',
  dark: '#ffffff', darkInput: '#fbfcff', darkText: '#252a54', darkMuted: '#9299b2', darkSubtle: '#9299b2', darkLine: '#e7e9f4',
  green: '#047857', greenBg: '#ecfdf5', red: '#be123c', redBg: '#fff1f2', amber: '#a16207', amberBg: '#fffbeb',
};

const ADMIN_FONTS = {
  PlusJakartaSans_200ExtraLight,
  PlusJakartaSans_300Light,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
};
const FONT_BY_WEIGHT: Record<string, string> = {
  '100': 'PlusJakartaSans_200ExtraLight', '200': 'PlusJakartaSans_200ExtraLight', '300': 'PlusJakartaSans_300Light',
  '400': 'PlusJakartaSans_400Regular', normal: 'PlusJakartaSans_400Regular', '500': 'PlusJakartaSans_500Medium',
  '600': 'PlusJakartaSans_600SemiBold', '700': 'PlusJakartaSans_700Bold', bold: 'PlusJakartaSans_700Bold',
  '800': 'PlusJakartaSans_800ExtraBold', '900': 'PlusJakartaSans_800ExtraBold',
};

function Text({ style, ...props }: TextProps) {
  const weight = String(StyleSheet.flatten(style)?.fontWeight ?? '400');
  return <NativeText {...props} style={[style, { fontFamily: FONT_BY_WEIGHT[weight] || FONT_BY_WEIGHT['400'] }]} />;
}

function TextInput({ style, ...props }: TextInputProps) {
  const weight = String(StyleSheet.flatten(style)?.fontWeight ?? '400');
  return <NativeTextInput {...props} style={[style, { fontFamily: FONT_BY_WEIGHT[weight] || FONT_BY_WEIGHT['400'] }]} />;
}

type AdminRole = 'staff' | 'admin' | 'super_admin';
type AdminSection = 'dashboard' | 'artists' | 'events' | 'orders' | 'tickets' | 'scan' | 'requests' | 'users' | 'profile';
const ADMIN_ROLES: AdminRole[] = ['staff', 'admin', 'super_admin'];
const EMPTY_ARTISTS: Artist[] = [];
const EMPTY_EVENTS: AdminEvent[] = [];
const EMPTY_ORDERS: AdminOrder[] = [];
const EMPTY_TICKETS: AdminTicket[] = [];
const EMPTY_USERS: AdminUser[] = [];
const EMPTY_REQUESTS: CatalogRequest[] = [];
const ROLE_LABEL: Record<string, string> = { staff: 'Petugas', admin: 'Admin', super_admin: 'Super admin', customer: 'Pelanggan' };
const ORDER_LABEL: Record<string, string> = { pending: 'Menunggu pembayaran', paid: 'Dibayar', rejected: 'Ditolak', cancelled: 'Dibatalkan' };
const NAV_GROUPS: { label: string; items: { section: AdminSection; label: string }[] }[] = [
  { label: 'Ringkasan', items: [{ section: 'dashboard', label: 'Dashboard' }] },
  { label: 'Operasional', items: [
    { section: 'artists', label: 'Artis' }, { section: 'events', label: 'Event' }, { section: 'orders', label: 'Kelola pesanan' },
    { section: 'tickets', label: 'Tiket' }, { section: 'scan', label: 'Scan tiket' },
  ] },
  { label: 'Manajemen akses', items: [{ section: 'users', label: 'Pengguna' }] },
  { label: 'Persetujuan', items: [{ section: 'requests', label: 'Permintaan staff' }] },
];
const STAFF_SECTIONS: AdminSection[] = ['dashboard', 'artists', 'events', 'orders', 'scan', 'profile'];

function roleLabel(role?: string) { return ROLE_LABEL[role || ''] || 'Admin'; }
function formatDate(value?: string, withTime = false) {
  if (!value) return 'Tanggal tidak tersedia';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', withTime
    ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
}
function dateTimeForInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const part = (name: string) => parts.find((item) => item.type === name)?.value || '00';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}
function toJakartaIso(value: string) {
  const result = new Date(`${value}:00+07:00`);
  if (Number.isNaN(result.getTime())) throw new Error('Tanggal dan waktu event tidak valid.');
  return result.toISOString();
}
function orderStatusStyle(status: string, _dark = false) {
  if (status === 'paid') return { backgroundColor: C.greenBg, color: C.green };
  if (status === 'pending') return { backgroundColor: C.amberBg, color: C.amber };
  if (status === 'rejected') return { backgroundColor: C.redBg, color: C.red };
  return { backgroundColor: '#f3f4f6', color: C.body };
}

function useAdminAuth() {
  const restored = useSyncExternalStore(subscribeAuth, isAuthRestored, () => false);
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const user = useSyncExternalStore(subscribeAuth, getAuthUser, () => null);
  return { restored, authenticated, user, isAdmin: Boolean(authenticated && user && ADMIN_ROLES.includes(user.role as AdminRole)) };
}

export function AdminLayout() {
  const [fontsLoaded] = useFonts(ADMIN_FONTS);
  const path = usePathname();
  const { width, topInset, gutter } = useResponsiveLayout();
  const { restored, authenticated, user, isAdmin } = useAdminAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const role = user?.role || 'admin';
  const section = path.split('/')[2] || 'dashboard';
  const hasAccess = role !== 'staff' || STAFF_SECTIONS.includes(section as AdminSection);
  const currentLabel = NAV_GROUPS.flatMap((group) => group.items).find((item) => item.section === section)?.label || (section === 'profile' ? 'Profil admin' : 'Dashboard');

  useEffect(() => {
    if (!restored) return;
    if (!authenticated || !isAdmin) {
      router.replace(authenticated ? '/home' as never : `/login?redirect=${encodeURIComponent(path)}` as never);
      return;
    }
    if (!hasAccess) router.replace('/admin' as never);
  }, [authenticated, hasAccess, isAdmin, path, restored]);

  const logout = async () => {
    setLogoutBusy(true);
    setLogoutError('');
    try {
      await setAuthSession(null, null);
      setMenuOpen(false);
      router.replace('/' as never);
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Logout gagal. Coba lagi.');
    } finally {
      setLogoutBusy(false);
    }
  };

  if (!fontsLoaded || !restored || !authenticated || !isAdmin || !hasAccess) {
    return <View style={styles.gate}><ActivityIndicator color={C.accent} /><NativeText style={styles.smallMuted}>Memeriksa akses admin...</NativeText></View>;
  }

  const groups = NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => role !== 'staff' || STAFF_SECTIONS.includes(item.section)) })).filter((group) => group.items.length);
  return <View style={styles.layout}>
    <View style={[styles.topBar, { paddingTop: Math.max(topInset, 10), paddingHorizontal: Math.max(gutter - 4, 14) }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Buka menu admin" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen(true)} style={styles.menuButton}>
        <Text style={styles.menuGlyph}>☰</Text><Text style={styles.menuButtonText}>Menu</Text>
      </Pressable>
      <View style={styles.brandLockup}><Image source={require('@/assets/images/tixora-logo.png')} style={styles.brandImage} resizeMode="contain" /><Text numberOfLines={1} style={styles.pageTopTitle}>{currentLabel}</Text></View>
      <Text style={styles.rolePill}>{roleLabel(role)}</Text>
    </View>
    {logoutError ? <Text accessibilityRole="alert" style={styles.logoutError}>{logoutError}</Text> : null}
    <View style={styles.slot}><Slot /></View>

    <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
      <View style={styles.drawerRoot}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tutup menu admin" onPress={() => setMenuOpen(false)} style={styles.drawerScrim} />
        <View style={[styles.drawer, { paddingTop: Math.max(topInset, 12), width: Math.min(width - 48, 360) }]}>
          <View style={styles.drawerHeader}>
            <View style={styles.drawerLogo}><Image source={require('@/assets/images/tixora-logo.png')} style={styles.drawerImage} resizeMode="contain" /></View>
            <View style={styles.flexOne}><Text style={styles.drawerBrand}>Tixora</Text><Text style={styles.drawerRole}>{roleLabel(role)} workspace</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Tutup menu" onPress={() => setMenuOpen(false)} style={styles.closeButton}><Text style={styles.closeGlyph}>×</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.drawerNav}>
            {groups.map((group) => <View key={group.label} style={styles.navGroup}>
              <Text style={styles.navGroupLabel}>{group.label}</Text>
              {group.items.map((item) => {
                const active = item.section === section || (item.section === 'dashboard' && section === '');
                return <Pressable key={item.section} accessibilityRole="link" accessibilityState={{ selected: active }} onPress={() => { setMenuOpen(false); router.replace((item.section === 'dashboard' ? '/admin' : `/admin/${item.section}`) as never); }} style={[styles.navItem, active && styles.navItemActive]}>
                  <Text style={[styles.navItemMark, active && styles.navItemMarkActive]}>{item.section === 'dashboard' ? '▦' : item.section === 'artists' ? '♫' : item.section === 'events' ? '◷' : item.section === 'orders' ? '▤' : item.section === 'tickets' ? '◇' : item.section === 'scan' ? '▣' : item.section === 'users' ? '◎' : '✓'}</Text>
                  <Text style={[styles.navItemText, active && styles.navItemTextActive]}>{role === 'super_admin' && item.section === 'users' ? 'Pengguna & Role' : item.label}</Text>
                </Pressable>;
              })}
            </View>)}
          </ScrollView>
          <View style={styles.drawerFooter}>
            <Pressable accessibilityRole="link" onPress={() => { setMenuOpen(false); router.replace('/admin/profile' as never); }} style={styles.profileLink}>
              <View style={styles.initialAvatar}><Text style={styles.initialAvatarText}>{user?.name?.trim().charAt(0).toUpperCase() || 'A'}</Text></View>
              <View style={styles.flexOne}><Text numberOfLines={1} style={styles.profileName}>{user?.name || 'Admin'}</Text><Text numberOfLines={1} style={styles.profileEmail}>{user?.email}</Text></View>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={logoutBusy} onPress={() => void logout()} style={styles.logoutButton}>
              <Text style={styles.logoutGlyph}>↪</Text><Text style={styles.logoutText}>{logoutBusy ? 'Keluar...' : 'Keluar'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  </View>;
}

function useResource<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setError('');
    setLoading(true);
    try { setData(await loader()); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Data gagal dimuat.'); }
    finally { setLoading(false); }
  }, [loader]);
  const updateData = useCallback((update: (current: T | null) => T | null) => setData(update), []);
  useEffect(() => {
    let active = true;
    loader().then((value) => { if (active) setData(value); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Data gagal dimuat.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loader]);
  return { data, loading, error, refresh, updateData };
}

function PageFrame({ eyebrow, title, subtitle, children, dark = false, maxWidth = 920 }: { eyebrow: string; title: string; subtitle?: string; children: ReactNode; dark?: boolean; maxWidth?: number }) {
  const { bottomInset, gutter, insets } = useResponsiveLayout();
  return <ScrollView style={[styles.pageScroll, { backgroundColor: C.page }]} contentContainerStyle={{ paddingTop: 14, paddingBottom: Math.max(bottomInset, 24) + 30, paddingHorizontal: Math.max(gutter, insets.left, insets.right), alignItems: 'center' }} keyboardShouldPersistTaps="handled">
    <View style={{ width: '100%', maxWidth }}>
      <Text style={[styles.eyebrow, dark && styles.darkEyebrow]}>{eyebrow}</Text>
      <Text style={[styles.pageTitle, dark && styles.darkText]}>{title}</Text>
      {subtitle ? <Text style={[styles.pageSubtitle, dark && styles.darkMuted]}>{subtitle}</Text> : null}
      <View style={styles.pageContent}>{children}</View>
    </View>
  </ScrollView>;
}

function Surface({ children, dark = false, style }: { children: ReactNode; dark?: boolean; style?: object }) {
  return <View style={[styles.surface, dark && styles.surfaceDark, style]}>{children}</View>;
}
function Label({ children, dark = false }: { children: ReactNode; dark?: boolean }) { return <Text style={[styles.label, dark && styles.darkMuted]}>{children}</Text>; }
function Muted({ children, dark = false, style }: { children: ReactNode; dark?: boolean; style?: object }) { return <Text style={[styles.muted, dark && styles.darkSubtle, style]}>{children}</Text>; }
function Field({ label, value, onChangeText, placeholder, dark = false, multiline = false, keyboardType, secureTextEntry, maxLength }: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string; dark?: boolean; multiline?: boolean; keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad'; secureTextEntry?: boolean; maxLength?: number }) {
  return <View style={styles.fieldGroup}><Label dark={dark}>{label}</Label><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#adb3c7" keyboardType={keyboardType} secureTextEntry={secureTextEntry} maxLength={maxLength} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} style={[styles.input, dark && styles.inputDark, multiline && styles.multiline]} /></View>;
}
function Action({ label, onPress, variant = 'primary', disabled = false, style }: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'gold'; disabled?: boolean; style?: object }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, variant === 'secondary' && styles.actionSecondary, variant === 'danger' && styles.actionDanger, variant === 'success' && styles.actionSuccess, variant === 'gold' && styles.actionGold, disabled && styles.disabled, style]}><Text style={[styles.actionText, variant !== 'primary' && styles.actionSecondaryText, variant === 'gold' && styles.actionGoldText]}>{label}</Text></Pressable>;
}
function Notice({ message, error = false, dark = false }: { message: string; error?: boolean; dark?: boolean }) {
  if (!message) return null;
  return <Text accessibilityRole={error ? 'alert' : 'text'} style={[styles.notice, error ? styles.noticeError : styles.noticeSuccess, dark && !error && styles.noticeSuccessDark]}>{message}</Text>;
}
function Loading({ label = 'Memuat data...' }: { label?: string }) { return <View style={styles.state}><ActivityIndicator color={C.accent} /><Muted>{label}</Muted></View>; }
function DataProblem({ message, retry, dark = false }: { message: string; retry: () => void; dark?: boolean }) { return <Surface dark={dark}><Text accessibilityRole="alert" style={styles.errorText}>{message}</Text><Action label="Coba lagi" onPress={retry} variant="secondary" style={styles.retryAction} /></Surface>; }
function SearchField({ value, onChangeText, placeholder, dark = false }: { value: string; onChangeText: (value: string) => void; placeholder: string; dark?: boolean }) { return <TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#adb3c7" style={[styles.search, dark && styles.inputDark]} />; }
function Chips<T extends string>({ items, value, onChange, dark = false }: { items: { value: T; label: string }[]; value: T; onChange: (next: T) => void; dark?: boolean }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{items.map((item) => <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: value === item.value }} onPress={() => onChange(item.value)} style={[styles.chip, dark && styles.chipDark, value === item.value && (dark ? styles.chipActiveDark : styles.chipActive)]}><Text style={[styles.chipText, dark && styles.darkMuted, value === item.value && (dark ? styles.chipTextActiveDark : styles.chipTextActive)]}>{item.label}</Text></Pressable>)}</ScrollView>;
}
function FormSheet({ visible, title, subtitle, onClose, children, footer, dark = false }: { visible: boolean; title: string; subtitle?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; dark?: boolean }) {
  const { height, width } = useWindowDimensions();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.sheetOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel="Tutup formulir" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={[styles.sheetCard, dark && styles.sheetDark, { maxHeight: Math.min(height * 0.92, 760), width: Math.min(width - 24, 600) }]}>
        <View style={[styles.sheetHeader, dark && styles.sheetHeaderDark]}><View style={styles.flexOne}><Text style={[styles.sheetEyebrow, dark && styles.darkEyebrow]}>TIXORA · ADMIN</Text><Text style={[styles.sheetTitle, dark && styles.darkText]}>{title}</Text>{subtitle ? <Text style={[styles.sheetSubtitle, dark && styles.darkSubtle]}>{subtitle}</Text> : null}</View><Pressable accessibilityRole="button" accessibilityLabel="Tutup" onPress={onClose} style={styles.closeButton}><Text style={styles.closeGlyph}>×</Text></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetBody}>{children}</ScrollView>
        {footer ? <View style={[styles.sheetFooter, dark && styles.sheetFooterDark]}>{footer}</View> : null}
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
function SelectField<T extends string>({ label, value, options, onChange, dark = false }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((item) => item.value === value)?.label || 'Pilih';
  return <>
    <View style={styles.fieldGroup}><Label dark={dark}>{label}</Label><Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${selected}`} accessibilityState={{ expanded: open }} onPress={() => setOpen((current) => !current)} style={[styles.select, dark && styles.inputDark]}><Text style={[styles.selectText, dark && styles.darkText]}>{selected}</Text><Text style={[styles.selectArrow, dark && styles.darkMuted]}>{open ? '⌃' : '⌄'}</Text></Pressable></View>
    {open ? <View style={[styles.pickerList, dark && styles.pickerListDark]}><ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={styles.pickerListScroll}>{options.map((item) => <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: item.value === value }} onPress={() => { onChange(item.value); setOpen(false); }} style={[styles.pickerOption, dark && styles.pickerOptionDark, item.value === value && styles.pickerOptionActive]}><Text style={[styles.pickerOptionText, dark && styles.darkMuted, item.value === value && styles.pickerOptionTextActive]}>{item.label}</Text>{item.value === value ? <Text style={styles.pickerCheck}>✓</Text> : null}</Pressable>)}</ScrollView></View> : null}
  </>;
}

function pickerDate(value: string) {
  const [datePart, timePart = '00:00'] = value.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day, hour || 0, minute || 0);
}

function localDateValue(value: Date) {
  const part = (number: number) => String(number).padStart(2, '0');
  return `${value.getFullYear()}-${part(value.getMonth() + 1)}-${part(value.getDate())}`;
}

function localTimeValue(value: Date) {
  const part = (number: number) => String(number).padStart(2, '0');
  return `${part(value.getHours())}:${part(value.getMinutes())}`;
}

function DateTimeFields({ value, onChange, dark = false }: { value: string; onChange: (value: string) => void; dark?: boolean }) {
  const [pickerMode, setPickerMode] = useState<'date' | 'time' | null>(null);
  const [datePart, timePart = ''] = value.split('T');
  const pickerValue = pickerDate(value);
  const applyPicker = (_event: unknown, selectedDate: Date) => {
    const selectedDatePart = pickerMode === 'date' ? localDateValue(selectedDate) : datePart;
    const selectedTimePart = pickerMode === 'time' ? localTimeValue(selectedDate) : timePart || '19:00';
    onChange(`${selectedDatePart}T${selectedTimePart}`);
    if (Platform.OS === 'android' || Platform.OS === 'web') setPickerMode(null);
  };
  if (Platform.OS === 'web') return <Field label="Tanggal & waktu (WIB)" value={value} onChangeText={onChange} placeholder="YYYY-MM-DDTHH:mm" dark />;
  return <View style={styles.fieldGroup}>
    <Label dark={dark}>Tanggal & waktu (WIB)</Label>
    <View style={styles.twoFields}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Pilih tanggal: ${datePart || 'belum dipilih'}`} onPress={() => setPickerMode('date')} style={[styles.dateTimeButton, dark && styles.inputDark]}><Text style={[styles.dateTimeText, dark && styles.darkText]}>{datePart || 'Pilih tanggal'}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Pilih jam: ${timePart || 'belum dipilih'}`} onPress={() => setPickerMode('time')} style={[styles.dateTimeButton, dark && styles.inputDark]}><Text style={[styles.dateTimeText, dark && styles.darkText]}>{timePart || 'Pilih jam'}</Text></Pressable>
    </View>
    {pickerMode ? <View style={[styles.nativePickerWrap, dark && styles.nativePickerWrapDark]}>
      <DateTimePicker value={pickerValue} mode={pickerMode} presentation="dialog" display={Platform.OS === 'ios' ? 'compact' : 'default'} accentColor={dark ? C.highlight : C.accent} is24Hour locale={Platform.OS === 'ios' ? 'id_ID' : undefined} timeZoneName={Platform.OS === 'ios' ? 'Asia/Jakarta' : undefined} onValueChange={applyPicker} onDismiss={() => setPickerMode(null)} style={styles.nativePicker} />
      {Platform.OS === 'ios' ? <Action label="Selesai" variant="secondary" onPress={() => setPickerMode(null)} /> : null}
    </View> : null}
  </View>;
}
function pickImage() {
  return ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.86 });
}
function chooseImage(setImage: (image: ImagePicker.ImagePickerAsset | null) => void) {
  void pickImage().then((result) => {
    if (result.canceled) return;
    const image = result.assets[0];
    if (image.fileSize && image.fileSize > 5 * 1024 * 1024) { Alert.alert('Ukuran gambar terlalu besar', 'Pilih file berukuran maksimal 5 MB.'); return; }
    if (image.mimeType && !['image/jpeg', 'image/png', 'image/webp'].includes(image.mimeType)) { Alert.alert('Format gambar tidak didukung', 'Pilih gambar JPG, PNG, atau WEBP.'); return; }
    setImage(image);
  }).catch((error: unknown) => Alert.alert('Gambar tidak dapat dibuka', error instanceof Error ? error.message : 'Coba pilih gambar lain.'));
}
function ImagePickerControl({ image, setImage, existingUri, label = 'Pilih gambar', dark = false }: { image: ImagePicker.ImagePickerAsset | null; setImage: (image: ImagePicker.ImagePickerAsset | null) => void; existingUri?: string | null; label?: string; dark?: boolean }) {
  const uri = image?.uri || mediaUrl(existingUri);
  return <View style={styles.fieldGroup}><Label dark={dark}>{label}</Label><View style={styles.imageChoiceRow}>{uri ? <Image source={{ uri }} resizeMode="cover" style={styles.imagePreview} /> : <View style={styles.imagePlaceholder}><Text style={styles.imagePlaceholderGlyph}>▧</Text></View>}<Pressable accessibilityRole="button" onPress={() => chooseImage(setImage)} style={[styles.select, dark && styles.inputDark]}><Text style={[styles.selectText, dark && styles.darkText]}>{uri ? 'Ubah gambar' : 'Ambil dari galeri'}</Text></Pressable>{image ? <Pressable accessibilityRole="button" accessibilityLabel="Hapus pilihan gambar" onPress={() => setImage(null)} style={styles.closeButton}><Text style={styles.closeGlyph}>×</Text></Pressable> : null}</View></View>;
}
function avatarFallback(name: string, dark = false) { return <View style={[styles.avatarFallback, dark && styles.avatarFallbackDark]}><Text style={[styles.avatarFallbackText, dark && { color: C.highlight }]}>{name.trim().charAt(0).toUpperCase() || 'T'}</Text></View>; }

export function AdminDashboardScreen() {
  const { user } = useAdminAuth();
  const dashboard = useResource(fetchAdminDashboard);
  const [chartMode, setChartMode] = useState<'new' | 'accumulated'>('new');
  if (dashboard.loading && !dashboard.data) return <PageFrame eyebrow="Overview" title="Ringkasan bisnis"><Loading label="Memuat dashboard..." /></PageFrame>;
  if (dashboard.error && !dashboard.data) return <PageFrame eyebrow="Overview" title="Ringkasan bisnis"><DataProblem message={dashboard.error} retry={() => void dashboard.refresh()} /></PageFrame>;
  const data = dashboard.data as AdminDashboard;
  const trend = data.monthlyTrend;
  const chart = trend.reduce<{ label: string; orders: number; tickets: number }[]>((points, month) => {
    const prev = points.at(-1);
    return [...points, { label: month.label, orders: chartMode === 'new' ? month.orders : (prev?.orders || 0) + month.orders, tickets: chartMode === 'new' ? month.tickets : (prev?.tickets || 0) + month.tickets }];
  }, []);
  const max = Math.max(...chart.flatMap((item) => [item.orders, item.tickets]), 1);
  const point = (key: 'orders' | 'tickets') => chart.map((item, index) => `${20 + index * (280 / Math.max(chart.length - 1, 1))},${130 - (item[key] / max) * 106}`).join(' ');
  const paid = data.recentOrders.filter((item) => item.status === 'paid').length;
  const stats = [
    { label: 'Pendapatan', value: rupiah(data.totalRevenue), note: 'Dari pembayaran lunas', mark: 'Rp', tone: '#2563eb' },
    { label: 'Pesanan', value: data.totalOrders.toLocaleString('id-ID'), note: 'Seluruh transaksi', mark: '▤', tone: '#7c3aed' },
    { label: 'Tiket terjual', value: data.ticketsSold.toLocaleString('id-ID'), note: `${data.ticketsRemaining.toLocaleString('id-ID')} tiket tersisa`, mark: '◇', tone: '#6d5bd0' },
    { label: 'Total event', value: data.totalEvents.toLocaleString('id-ID'), note: `${data.totalArtists.toLocaleString('id-ID')} artis terdaftar`, mark: '◷', tone: '#4f46e5' },
  ];
  return <PageFrame eyebrow="Overview" title="Ringkasan bisnis" subtitle={`Selamat datang kembali, ${user?.name?.split(' ')[0] || 'Admin'}.`} maxWidth={1100}>
    <View style={styles.topActions}><Action label={dashboard.loading ? 'Memuat...' : 'Muat ulang'} variant="secondary" onPress={() => void dashboard.refresh()} disabled={dashboard.loading} /><Action label="Buka pesanan" onPress={() => router.push('/admin/orders' as never)} /></View>
    {dashboard.error ? <Notice message={dashboard.error} error /> : null}
    <View style={styles.statGrid}>{stats.map((item) => <Surface key={item.label} style={styles.statCard}><View style={[styles.statMark, { backgroundColor: `${item.tone}14` }]}><Text style={[styles.statMarkText, { color: item.tone }]}>{item.mark}</Text></View><Text style={styles.statLabel}>{item.label}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={styles.statValue}>{item.value}</Text><Muted>{item.note}</Muted></Surface>)}</View>
    <Surface style={styles.chartCard}>
      <View style={styles.rowBetween}><View style={styles.flexOne}><Text style={styles.sectionTitle}>Tren pesanan & tiket</Text><Muted>{chartMode === 'new' ? 'Jumlah per bulan, 6 bulan terakhir' : 'Total berjalan selama 6 bulan'}</Muted></View><Pressable accessibilityRole="button" accessibilityLabel="Muat ulang ringkasan" onPress={() => void dashboard.refresh()} style={styles.refreshSmall}><Text style={styles.refreshGlyph}>↻</Text></Pressable></View>
      <Chips items={[{ value: 'new', label: 'Bulanan' }, { value: 'accumulated', label: 'Akumulasi' }]} value={chartMode} onChange={setChartMode} />
      <View style={styles.chartLegend}><Text style={styles.legendItem}><Text style={{ color: '#2563eb' }}>● </Text>Pesanan</Text><Text style={styles.legendItem}><Text style={{ color: '#7c3aed' }}>● </Text>Tiket terjual</Text></View>
      <Svg width="100%" height={152} viewBox="0 0 320 150" accessibilityLabel="Grafik tren pesanan dan tiket enam bulan terakhir">
        {[24, 56, 88, 120].map((y) => <Line key={y} x1="18" y1={y} x2="302" y2={y} stroke="#e8ebf5" strokeWidth="1" />)}
        <Polyline points={point('orders')} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <Polyline points={point('tickets')} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {chart.map((item, index) => <SvgText key={item.label} x={20 + index * (280 / Math.max(chart.length - 1, 1))} y="148" fill="#9299b2" fontSize="9" textAnchor="middle">{item.label}</SvgText>)}
        {chart.map((item, index) => <Circle key={`o-${index}`} cx={20 + index * (280 / Math.max(chart.length - 1, 1))} cy={130 - (item.orders / max) * 106} r="3.3" fill="#2563eb" />)}
        {chart.map((item, index) => <Circle key={`t-${index}`} cx={20 + index * (280 / Math.max(chart.length - 1, 1))} cy={130 - (item.tickets / max) * 106} r="3.3" fill="#7c3aed" />)}
      </Svg>
    </Surface>
    <Surface style={styles.eventHealth}>
      <Text style={styles.sectionTitle}>Status penjualan event</Text>
      <View style={styles.rowBetween}><Text style={styles.bodyText}>Penjualan dibuka</Text><Text style={styles.boldValue}>{data.openEvents} <Muted>({data.totalEvents ? Math.round(data.openEvents / data.totalEvents * 100) : 0}%)</Muted></Text></View>
      <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${data.totalEvents ? data.openEvents / data.totalEvents * 100 : 0}%` }]} /></View>
      <View style={styles.rowBetween}><Text style={styles.bodyText}>Penjualan ditutup</Text><Text style={styles.boldValue}>{data.closedEvents} <Muted>({data.totalEvents ? Math.round(data.closedEvents / data.totalEvents * 100) : 0}%)</Muted></Text></View>
    </Surface>
    <Surface style={styles.recentCard}>
      <View style={styles.rowBetween}><View><Text style={styles.sectionTitle}>Pesanan terbaru</Text><Muted>{paid} pesanan lunas dari lima terbaru</Muted></View><Pressable accessibilityRole="link" onPress={() => router.push('/admin/orders' as never)} style={styles.textLink}><Text style={styles.textLinkText}>Lihat semua</Text></Pressable></View>
      {data.recentOrders.length ? data.recentOrders.map((order) => <View key={String(order.id)} style={styles.recentRow}><View style={styles.flexOne}><Text style={styles.orderCode}>{order.code}</Text><Text numberOfLines={1} style={styles.bodyText}>{order.name} · {order.event}</Text><Muted>{formatDate(order.date, true)}</Muted></View><View style={styles.recentValue}><Text numberOfLines={1} style={styles.orderTotal}>{rupiah(order.total)}</Text><Text style={[styles.orderBadgeText, orderStatusStyle(order.status)]}>{ORDER_LABEL[order.status] || order.status}</Text></View></View>) : <Muted>Belum ada pesanan untuk ditampilkan.</Muted>}
    </Surface>
  </PageFrame>;
}

export function AdminArtistsScreen({ isStaff }: { isStaff: boolean }) {
  const resource = useResource(fetchAdminArtists);
  const artists = resource.data || EMPTY_ARTISTS;
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Artist | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const filtered = useMemo(() => artists.filter((artist) => [artist.name, artist.description, artist.genre, artist.country].filter(Boolean).some((text) => String(text).toLocaleLowerCase('id').includes(search.trim().toLocaleLowerCase('id')))), [artists, search]);
  const openForm = (artist?: Artist) => { setEditing(artist || null); setName(artist?.name || ''); setDescription(artist?.description || ''); setPhoto(null); setNotice(''); setProblem(''); setFormOpen(true); };
  const save = async () => {
    if (name.trim().length < 2) { setProblem('Nama artis minimal 2 karakter.'); return; }
    setBusy(true); setProblem(''); setNotice('');
    try {
      const values = { name: name.trim(), description: description.trim() };
      if (isStaff) {
        const body = photo ? createImageFormData('photo', photo, values) : (() => { const form = new FormData(); Object.entries(values).forEach(([k, v]) => form.append(k, v)); return form; })();
        await submitOfflineArtistRequest(body);
        setNotice('Permintaan artis sudah dikirim ke admin.');
      } else if (photo) {
        await uploadAdminForm(`/artists${editing ? `/${editing.id}` : ''}`, createImageFormData('photo', photo, values), editing ? 'PUT' : 'POST');
        setNotice(editing ? 'Data artis berhasil diperbarui.' : 'Artis berhasil ditambahkan.');
      } else if (editing) {
        await apiPut(`/artists/${editing.id}`, values);
        setNotice('Data artis berhasil diperbarui.');
      } else {
        await apiPost('/artists', values);
        setNotice('Artis berhasil ditambahkan.');
      }
      setFormOpen(false); await resource.refresh();
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Data artis gagal disimpan.'); }
    finally { setBusy(false); }
  };
  const remove = (artist: Artist) => Alert.alert('Hapus artis?', `Profil ${artist.name} akan dihapus dari katalog.`, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: () => { void (async () => { setBusy(true); setProblem(''); try { await apiDelete(`/artists/${artist.id}`); setNotice('Artis berhasil dihapus.'); await resource.refresh(); } catch (error) { setProblem(error instanceof Error ? error.message : 'Artis gagal dihapus.'); } finally { setBusy(false); } })(); } }]);
  if (resource.loading && !resource.data) return <PageFrame eyebrow="Admin · Katalog artis" title="Kelola Artis"><Loading label="Memuat data artis..." /></PageFrame>;
  return <PageFrame eyebrow="Admin · Katalog artis" title="Kelola Artis" subtitle={isStaff ? 'Ajukan profil artis baru untuk ditinjau admin.' : 'Tambahkan profil artis yang tampil pada katalog konser.'} maxWidth={1040}>
    <View style={styles.topActions}><Action label="Muat ulang" variant="secondary" onPress={() => void resource.refresh()} disabled={resource.loading} /><Action label={isStaff ? 'Ajukan artis' : 'Tambah artis'} onPress={() => openForm()} /></View>
    <Notice message={notice} /><Notice message={problem || resource.error} error />
    <Surface><View style={styles.filterHeader}><SearchField value={search} onChangeText={setSearch} placeholder="Cari nama atau genre artis..." /><Muted>{filtered.length} dari {artists.length} artis</Muted></View></Surface>
    {resource.error && !resource.data ? <DataProblem message={resource.error} retry={() => void resource.refresh()} /> : filtered.length === 0 ? <Surface style={styles.emptyState}><Text style={styles.emptyMark}>♫</Text><Text style={styles.sectionTitle}>{artists.length ? 'Artis tidak ditemukan' : 'Belum ada artis'}</Text><Muted>{artists.length ? 'Coba kata kunci pencarian yang lain.' : 'Tambahkan artis pertama untuk mengisi katalog.'}</Muted></Surface> : filtered.map((artist) => <Surface key={String(artist.id)} style={styles.artistCard}>
      {artist.photo ? <Image source={{ uri: mediaUrl(artist.photo) }} style={styles.artistImage} resizeMode="cover" /> : avatarFallback(artist.name)}
      <View style={styles.flexOne}><Text style={styles.sectionTitle}>{artist.name}</Text><Text numberOfLines={3} style={styles.bodyText}>{artist.description || 'Belum ada deskripsi.'}</Text>{artist.genre || artist.country ? <Muted>{[artist.genre, artist.country].filter(Boolean).join(' · ')}</Muted> : null}</View>
      {!isStaff ? <View style={styles.cardActions}><Action label="Edit" variant="secondary" onPress={() => openForm(artist)} /><Action label="Hapus" variant="danger" disabled={busy} onPress={() => remove(artist)} /></View> : null}
    </Surface>)}
    <FormSheet visible={formOpen} title={editing ? 'Edit artis' : isStaff ? 'Ajukan artis baru' : 'Tambah artis'} subtitle={isStaff ? 'Permintaan akan ditinjau admin sebelum masuk ke katalog.' : 'Isi informasi profil artis.'} onClose={() => setFormOpen(false)} footer={<><Action label="Batal" variant="secondary" disabled={busy} onPress={() => setFormOpen(false)} /><Action label={busy ? 'Menyimpan...' : isStaff ? 'Kirim permintaan' : 'Simpan artis'} disabled={busy} onPress={() => void save()} /></>}>
      <Field label="Nama artis" value={name} onChangeText={setName} placeholder="Nama artis" maxLength={150} />
      <Field label="Deskripsi" value={description} onChangeText={setDescription} placeholder="Deskripsi artis" multiline maxLength={2000} />
      <ImagePickerControl image={photo} setImage={setPhoto} existingUri={editing?.photo} label="Foto artis" />
      <Notice message={problem} error />
    </FormSheet>
  </PageFrame>;
}

type PerformanceDraft = { artistId: string; startTime: string; endTime: string };
type SetlistDraft = { title: string; artistName: string; note: string };
function setlistTitle(song: AdminSetlistItem) { return 'song' in song ? song.song.title : song.title; }
function setlistArtistName(song: AdminSetlistItem) { return 'song' in song ? song.artist?.name || '' : song.artist_name || ''; }
function timeRange(start?: string | null, end?: string | null) { return [start?.slice(0, 5), end?.slice(0, 5)].filter(Boolean).join('–'); }

export function AdminEventsScreen({ isStaff }: { isStaff: boolean }) {
  const eventsResource = useResource(fetchAdminEvents);
  const artistsResource = useResource(fetchAdminArtists);
  const events = eventsResource.data || EMPTY_EVENTS;
  const artists = artistsResource.data || EMPTY_ARTISTS;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminEvent | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [status, setStatus] = useState<'open' | 'closed'>('open');
  const [performances, setPerformances] = useState<PerformanceDraft[]>([{ artistId: '', startTime: '', endTime: '' }]);
  const [setlist, setSetlist] = useState<SetlistDraft[]>([]);
  const [poster, setPoster] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const loading = eventsResource.loading || artistsResource.loading;
  const filtered = useMemo(() => events.filter((event) => {
    const query = search.trim().toLocaleLowerCase('id');
    const names = event.performances?.map((item) => item.artist?.name) || [event.artists?.name];
    const textMatch = !query || [event.title, event.location, ...names].filter(Boolean).some((value) => String(value).toLocaleLowerCase('id').includes(query));
    return textMatch && (statusFilter === 'all' || event.status === statusFilter);
  }), [events, search, statusFilter]);

  const clearForm = () => { setEditing(null); setTitle(''); setDescription(''); setLocation(''); setEventDate(''); setStatus('open'); setPerformances([{ artistId: '', startTime: '', endTime: '' }]); setSetlist([]); setPoster(null); setProblem(''); };
  const openForm = (event?: AdminEvent) => {
    clearForm();
    if (event) {
      setEditing(event); setTitle(event.title); setDescription(event.description || ''); setLocation(event.location || '');
      setEventDate(dateTimeForInput(event.event_date)); setStatus(event.status);
      const lineup = [...(event.performances || [])].sort((a, b) => a.sort_order - b.sort_order).map((item) => ({ artistId: String(item.artist_id), startTime: item.start_time?.slice(0, 5) || '', endTime: item.end_time?.slice(0, 5) || '' }));
      setPerformances(lineup.length ? lineup : event.artists ? [{ artistId: String(event.artists.id), startTime: '', endTime: '' }] : [{ artistId: '', startTime: '', endTime: '' }]);
      setSetlist((event.setlist || []).map((song) => ({ title: setlistTitle(song), artistName: setlistArtistName(song), note: song.note || '' })));
    }
    setNotice(''); setFormOpen(true);
  };
  const save = async () => {
    if (title.trim().length < 3) { setProblem('Judul event minimal 3 karakter.'); return; }
    if (description.trim().length < 10) { setProblem('Deskripsi event minimal 10 karakter.'); return; }
    if (location.trim().length < 3) { setProblem('Lokasi event minimal 3 karakter.'); return; }
    if (!eventDate.trim()) { setProblem('Tanggal dan waktu event wajib diisi.'); return; }
    if (!performances.length || performances.some((item) => !item.artistId)) { setProblem('Pilih artis untuk setiap penampilan.'); return; }
    if (new Set(performances.map((item) => item.artistId)).size !== performances.length) { setProblem('Artis tidak boleh dipilih lebih dari sekali dalam satu event.'); return; }
    if (performances.some((item) => item.endTime && !item.startTime)) { setProblem('Isi jam mulai jika jam selesai penampilan ditentukan.'); return; }
    if (performances.some((item) => item.endTime && item.startTime && item.endTime <= item.startTime)) { setProblem('Jam selesai setiap penampilan harus setelah jam mulai.'); return; }
    setBusy(true); setProblem(''); setNotice('');
    try {
      const eventIso = toJakartaIso(eventDate);
      const values = {
        title: title.trim(), description: description.trim(), location: location.trim(), event_date: eventIso, status,
        performances: JSON.stringify(performances.map((item, sort_order) => ({ artist_id: Number(item.artistId), start_time: item.startTime || null, end_time: item.endTime || null, sort_order }))),
        setlist: JSON.stringify(setlist.filter((song) => song.title.trim()).map((song, index) => ({ order: index + 1, title: song.title.trim(), artist_name: song.artistName.trim() || null, note: song.note.trim() || null }))),
      };
      const body = poster ? createImageFormData('poster', poster, values) : createAdminFormData(values);
      if (isStaff) {
        await submitOfflineEventRequest(body);
        setNotice('Permintaan event sudah dikirim ke admin.');
      } else {
        await uploadAdminForm(`/events${editing ? `/${editing.id}` : ''}`, body, editing ? 'PUT' : 'POST');
        setNotice(editing ? 'Event berhasil diperbarui.' : 'Event berhasil ditambahkan.');
      }
      setFormOpen(false); await Promise.all([eventsResource.refresh(), artistsResource.refresh()]);
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Event gagal disimpan.'); }
    finally { setBusy(false); }
  };
  const remove = (event: AdminEvent) => Alert.alert('Hapus event?', `${event.title} akan dihapus bersama data event yang terkait.`, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: () => { void (async () => { setBusy(true); setProblem(''); try { await apiDelete(`/events/${event.id}`); setNotice('Event berhasil dihapus.'); await eventsResource.refresh(); } catch (error) { setProblem(error instanceof Error ? error.message : 'Event gagal dihapus.'); } finally { setBusy(false); } })(); } }]);
  const refresh = () => { void Promise.all([eventsResource.refresh(), artistsResource.refresh()]); };
  if (loading && !eventsResource.data) return <PageFrame eyebrow="Admin · Katalog event" title="Kelola Event" dark><Loading label="Memuat data event..." /></PageFrame>;
  return <PageFrame eyebrow="Admin · Katalog event" title="Kelola Event" subtitle={isStaff ? 'Ajukan event baru untuk ditinjau admin sebelum masuk ke katalog.' : 'Buat dan atur informasi konser yang tersedia untuk pelanggan.'} dark maxWidth={1100}>
    <View style={styles.topActions}><Action label="Muat ulang" variant="secondary" onPress={refresh} disabled={loading} /><Action label={isStaff ? 'Ajukan event' : 'Tambah event'} variant="gold" onPress={() => openForm()} disabled={!artists.length} /></View>
    {!artists.length && !artistsResource.loading ? <Notice message="Tambahkan artis terlebih dahulu sebelum membuat event." error /> : null}
    <Notice message={notice} dark /><Notice message={problem || eventsResource.error || artistsResource.error} error />
    <View style={styles.statGrid}>{[
      { label: 'Total event', value: events.length }, { label: 'Penjualan buka', value: events.filter((event) => event.status === 'open').length }, { label: 'Penjualan tutup', value: events.filter((event) => event.status !== 'open').length },
    ].map((item) => <Surface key={item.label} dark style={styles.statCard}><Text style={styles.statLabelDark}>{item.label}</Text><Text style={styles.statValueDark}>{item.value}</Text></Surface>)}</View>
    <Surface dark><SearchField value={search} onChangeText={setSearch} placeholder="Cari event, lokasi, atau artis..." dark /><Chips dark value={statusFilter} onChange={setStatusFilter} items={[{ value: 'all', label: 'Semua' }, { value: 'open', label: 'Buka' }, { value: 'closed', label: 'Tutup' }]} /></Surface>
    {eventsResource.error && !eventsResource.data ? <DataProblem message={eventsResource.error} retry={refresh} dark /> : filtered.length === 0 ? <Surface dark style={styles.emptyState}><Text style={styles.emptyMarkDark}>◷</Text><Text style={styles.sectionTitleDark}>{events.length ? 'Event tidak ditemukan' : 'Belum ada event'}</Text><Muted dark>{events.length ? 'Ubah kata kunci atau filter status.' : 'Buat event pertama untuk mengelola jadwal konser.'}</Muted>{events.length === 0 && artists.length ? <Action label={isStaff ? 'Ajukan event' : 'Tambah event'} variant="gold" onPress={() => openForm()} style={styles.emptyButton} /> : null}</Surface> : filtered.map((event) => {
      const lineup = [...(event.performances || [])].sort((a, b) => a.sort_order - b.sort_order);
      return <Surface dark key={String(event.id)} style={styles.eventCard}>
        <View style={styles.eventHeading}>{event.poster ? <Image source={{ uri: mediaUrl(event.poster) || undefined }} resizeMode="cover" style={styles.eventPosterThumbnail} /> : null}<View style={styles.flexOne}><View style={styles.rowBetween}><Text style={[styles.sectionTitleDark, styles.flexOne]}>{event.title}</Text><Text style={[styles.orderBadgeText, orderStatusStyle(event.status === 'open' ? 'paid' : 'cancelled', true)]}>{event.status === 'open' ? 'Penjualan buka' : 'Penjualan tutup'}</Text></View><Muted dark>{lineup.length ? lineup.map((item) => `${item.artist?.name || 'Artis'}${timeRange(item.start_time, item.end_time) ? ` · ${timeRange(item.start_time, item.end_time)}` : ''}`).join(' · ') : event.artists?.name || 'Lineup belum diisi'}</Muted></View></View>
        <Muted dark>{event.location} · {formatDate(event.event_date, true)}</Muted>
        <View style={styles.eventFacts}><Text style={styles.eventFact}>{event.ticket_categories?.length || 0} kategori tiket</Text><Text style={styles.eventFact}>{event.ticket_categories?.reduce((sum, ticket) => sum + Number(ticket.remaining || 0), 0) || 0} tiket tersisa</Text><Text style={styles.eventFact}>{event.setlist?.length || 0} lagu di setlist</Text></View>
        <Muted dark>{event.setlist?.length ? `Setlist: ${event.setlist.slice(0, 3).map(setlistTitle).join(', ')}${event.setlist.length > 3 ? `, +${event.setlist.length - 3} lagu lainnya` : ''}` : 'Setlist belum diisi'}</Muted>
        {!isStaff ? <View style={styles.cardActions}><Action label="Edit event" variant="secondary" onPress={() => openForm(event)} /><Action label="Hapus" variant="danger" disabled={busy} onPress={() => remove(event)} /></View> : null}
      </Surface>;
    })}
    <FormSheet visible={formOpen} title={editing ? 'Edit event' : isStaff ? 'Ajukan event baru' : 'Tambah event'} subtitle={isStaff ? 'Admin akan meninjau detail sebelum event masuk katalog.' : 'Poster menerima JPG, PNG, atau WEBP hingga 5 MB.'} onClose={() => setFormOpen(false)} dark footer={<><Action label="Batal" variant="secondary" disabled={busy} onPress={() => setFormOpen(false)} /><Action label={busy ? 'Menyimpan...' : isStaff ? 'Kirim permintaan' : 'Simpan event'} variant="gold" disabled={busy} onPress={() => void save()} /></>}>
      <Field label="Nama event" value={title} onChangeText={setTitle} placeholder="Judul konser" dark maxLength={255} />
      <Field label="Deskripsi" value={description} onChangeText={setDescription} placeholder="Ceritakan detail event" dark multiline />
      <Field label="Lokasi" value={location} onChangeText={setLocation} placeholder="Nama venue dan kota" dark maxLength={255} />
      <DateTimeFields value={eventDate} onChange={setEventDate} dark />
      <Muted dark>Waktu menggunakan WIB (UTC+7).</Muted>
      <SelectField dark label="Status penjualan" value={status} onChange={setStatus} options={[{ value: 'open', label: 'Penjualan dibuka' }, { value: 'closed', label: 'Penjualan ditutup' }]} />
      <View style={styles.inlineHeader}><Label dark>Lineup artis & jadwal tampil</Label><Pressable accessibilityRole="button" disabled={performances.length >= artists.length} onPress={() => setPerformances((current) => [...current, { artistId: '', startTime: '', endTime: '' }])} style={[styles.smallAdd, performances.length >= artists.length && styles.disabled]}><Text style={styles.smallAddText}>+ Tambah artis</Text></Pressable></View>
      {performances.map((item, index) => <View key={`perf-${index}`} style={styles.formBlockDark}>
        <View style={styles.rowBetween}><Label dark>Penampilan {index + 1}</Label>{performances.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel={`Hapus artis lineup ${index + 1}`} onPress={() => setPerformances((current) => current.filter((_, row) => row !== index))}><Text style={styles.removeRow}>Hapus</Text></Pressable> : null}</View>
        <SelectField dark label="Artis" value={item.artistId} onChange={(artistId) => setPerformances((current) => current.map((row, i) => i === index ? { ...row, artistId } : row))} options={[{ value: '', label: 'Pilih artis' }, ...artists.filter((artist) => !performances.some((other, i) => i !== index && other.artistId === String(artist.id))).map((artist) => ({ value: String(artist.id), label: artist.name }))]} />
        <View style={styles.twoFields}><View style={styles.flexOne}><Field label="Jam mulai" value={item.startTime} onChangeText={(startTime) => setPerformances((current) => current.map((row, i) => i === index ? { ...row, startTime } : row))} placeholder="19:00" dark maxLength={5} /></View><View style={styles.flexOne}><Field label="Jam selesai" value={item.endTime} onChangeText={(endTime) => setPerformances((current) => current.map((row, i) => i === index ? { ...row, endTime } : row))} placeholder="20:00" dark maxLength={5} /></View></View>
      </View>)}
      <View style={styles.inlineHeader}><Label dark>Setlist</Label><Pressable accessibilityRole="button" disabled={setlist.length >= 100} onPress={() => setSetlist((current) => [...current, { title: '', artistName: '', note: '' }])} style={styles.smallAdd}><Text style={styles.smallAddText}>+ Tambah lagu</Text></Pressable></View>
      {setlist.map((song, index) => <View key={`song-${index}`} style={styles.formBlockDark}><View style={styles.rowBetween}><Label dark>Lagu {index + 1}</Label><Pressable accessibilityRole="button" accessibilityLabel={`Hapus lagu ${index + 1}`} onPress={() => setSetlist((current) => current.filter((_, row) => row !== index))}><Text style={styles.removeRow}>Hapus</Text></Pressable></View><Field label="Judul lagu" value={song.title} onChangeText={(titleValue) => setSetlist((current) => current.map((row, i) => i === index ? { ...row, title: titleValue } : row))} placeholder="Judul lagu" dark maxLength={255} /><Field label="Nama artis" value={song.artistName} onChangeText={(artistName) => setSetlist((current) => current.map((row, i) => i === index ? { ...row, artistName } : row))} placeholder="Opsional" dark maxLength={255} /><Field label="Catatan" value={song.note} onChangeText={(note) => setSetlist((current) => current.map((row, i) => i === index ? { ...row, note } : row))} placeholder="Opsional" dark maxLength={500} multiline /></View>)}
      <ImagePickerControl image={poster} setImage={setPoster} existingUri={editing?.poster} label="Poster event" dark />
      <Notice message={problem} error dark />
    </FormSheet>
  </PageFrame>;
}

export function AdminTicketsScreen() {
  const ticketsResource = useResource(fetchAdminTickets);
  const eventsResource = useResource(fetchAdminEvents);
  const tickets = ticketsResource.data || EMPTY_TICKETS;
  const events = eventsResource.data || EMPTY_EVENTS;
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTicket | null>(null);
  const [eventId, setEventId] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [price, setPrice] = useState('');
  const [quota, setQuota] = useState('');
  const [remaining, setRemaining] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const filtered = useMemo(() => tickets.filter((ticket) => `${ticket.category_name} ${ticket.events?.title || ''}`.toLocaleLowerCase('id').includes(search.trim().toLocaleLowerCase('id'))), [search, tickets]);
  const openForm = (ticket?: AdminTicket) => { setEditing(ticket || null); setEventId(String(ticket?.event_id || events[0]?.id || '')); setCategoryName(ticket?.category_name || ''); setPrice(String(ticket?.price || '')); setQuota(String(ticket?.quota || '')); setRemaining(String(ticket?.remaining ?? '')); setProblem(''); setFormOpen(true); };
  const save = async () => {
    if (!eventId && !editing) { setProblem('Pilih event untuk kategori tiket.'); return; }
    if (categoryName.trim().length < 2) { setProblem('Nama kategori minimal 2 karakter.'); return; }
    if (!Number.isFinite(Number(price)) || Number(price) <= 0) { setProblem('Harga harus lebih dari 0.'); return; }
    if (!Number.isInteger(Number(quota)) || Number(quota) <= 0) { setProblem('Kuota harus berupa bilangan bulat di atas 0.'); return; }
    if (editing && (!Number.isInteger(Number(remaining)) || Number(remaining) < 0 || Number(remaining) > Number(quota))) { setProblem('Sisa tiket harus bilangan bulat dari 0 sampai kuota.'); return; }
    setBusy(true); setProblem(''); setNotice('');
    try {
      if (editing) await apiPut(`/tickets/${editing.id}`, { category_name: categoryName.trim(), price: Number(price), quota: Number(quota), remaining: Number(remaining) });
      else await apiPost('/tickets', { event_id: Number(eventId), category_name: categoryName.trim(), price: Number(price), quota: Number(quota) });
      setNotice(editing ? 'Kategori tiket berhasil diperbarui.' : 'Kategori tiket berhasil dibuat.'); setFormOpen(false); await ticketsResource.refresh();
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Kategori tiket gagal disimpan.'); }
    finally { setBusy(false); }
  };
  const remove = (ticket: AdminTicket) => Alert.alert('Hapus kategori tiket?', `${ticket.category_name} akan dihapus.`, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: () => { void (async () => { setBusy(true); setProblem(''); try { await apiDelete(`/tickets/${ticket.id}`); setNotice('Kategori tiket berhasil dihapus.'); await ticketsResource.refresh(); } catch (error) { setProblem(error instanceof Error ? error.message : 'Kategori tiket gagal dihapus.'); } finally { setBusy(false); } })(); } }]);
  const loading = ticketsResource.loading || eventsResource.loading;
  if (loading && !ticketsResource.data) return <PageFrame eyebrow="Operasional · Tiket" title="Kelola Tiket" dark><Loading label="Memuat kategori tiket..." /></PageFrame>;
  return <PageFrame eyebrow="Operasional · Tiket" title="Kelola Tiket" subtitle="Atur kategori, harga, kuota, dan sisa tiket per event." dark maxWidth={1000}>
    <View style={styles.topActions}><Action label="Muat ulang" variant="secondary" onPress={() => void Promise.all([ticketsResource.refresh(), eventsResource.refresh()])} disabled={loading} /><Action label="Tambah kategori" variant="gold" onPress={() => openForm()} disabled={!events.length} /></View>
    <Notice message={notice} dark /><Notice message={problem || ticketsResource.error || eventsResource.error} error />
    <View style={styles.statGrid}>{[
      { label: 'Kategori tiket', value: tickets.length }, { label: 'Kuota', value: tickets.reduce((sum, item) => sum + Number(item.quota), 0) }, { label: 'Tiket tersisa', value: tickets.reduce((sum, item) => sum + Number(item.remaining), 0) },
    ].map((item) => <Surface key={item.label} dark style={styles.statCard}><Text style={styles.statLabelDark}>{item.label}</Text><Text style={styles.statValueDark}>{item.value.toLocaleString('id-ID')}</Text></Surface>)}</View>
    <Surface dark><SearchField value={search} onChangeText={setSearch} placeholder="Cari kategori atau nama event..." dark /></Surface>
    {ticketsResource.error && !ticketsResource.data ? <DataProblem message={ticketsResource.error} retry={() => void ticketsResource.refresh()} dark /> : filtered.length ? filtered.map((ticket) => <Surface dark key={String(ticket.id)} style={styles.ticketCard}>
      <View style={styles.rowBetween}><View style={styles.flexOne}><Muted dark>{ticket.events?.title || `Event #${ticket.event_id}`}</Muted><Text style={styles.sectionTitleDark}>{ticket.category_name}</Text></View><Text style={styles.ticketPrice}>{rupiah(Number(ticket.price))}</Text></View>
      <View style={styles.eventFacts}><Text style={styles.eventFact}>Kuota {Number(ticket.quota).toLocaleString('id-ID')}</Text><Text style={styles.eventFact}>Tersisa {Number(ticket.remaining).toLocaleString('id-ID')}</Text><Text style={styles.eventFact}>Terjual {Math.max(Number(ticket.quota) - Number(ticket.remaining), 0).toLocaleString('id-ID')}</Text></View>
      <View style={styles.ticketProgressTrack}><View style={[styles.ticketProgressFill, { width: `${Number(ticket.quota) > 0 ? Math.min(Math.max((Number(ticket.quota) - Number(ticket.remaining)) / Number(ticket.quota) * 100, 0), 100) : 0}%` }]} /></View>
      <View style={styles.cardActions}><Action label="Edit" variant="secondary" onPress={() => openForm(ticket)} /><Action label="Hapus" variant="danger" disabled={busy} onPress={() => remove(ticket)} /></View>
    </Surface>) : <Surface dark style={styles.emptyState}><Text style={styles.sectionTitleDark}>{tickets.length ? 'Kategori tidak ditemukan' : 'Belum ada kategori tiket'}</Text><Muted dark>{tickets.length ? 'Ubah kata kunci pencarian.' : 'Tambahkan kategori tiket ke event yang tersedia.'}</Muted></Surface>}
    <FormSheet visible={formOpen} title={editing ? 'Edit kategori tiket' : 'Tambah kategori tiket'} onClose={() => setFormOpen(false)} dark footer={<><Action label="Batal" variant="secondary" disabled={busy} onPress={() => setFormOpen(false)} /><Action label={busy ? 'Menyimpan...' : 'Simpan kategori'} variant="gold" disabled={busy} onPress={() => void save()} /></>}>
      {!editing ? <SelectField dark label="Event" value={eventId} onChange={setEventId} options={events.map((event) => ({ value: String(event.id), label: event.title }))} /> : <View style={styles.fieldGroup}><Label dark>Event</Label><View style={[styles.readOnlyField, styles.inputDark]}><Text style={styles.darkText}>{editing.events?.title || `Event #${editing.event_id}`}</Text></View></View>}
      <Field label="Nama kategori" value={categoryName} onChangeText={setCategoryName} placeholder="Contoh: Festival" dark maxLength={100} />
      <Field label="Harga (Rp)" value={price} onChangeText={setPrice} placeholder="250000" keyboardType="numeric" dark />
      <Field label="Kuota" value={quota} onChangeText={setQuota} placeholder="100" keyboardType="numeric" dark />
      {editing ? <Field label="Sisa tiket" value={remaining} onChangeText={setRemaining} placeholder="100" keyboardType="numeric" dark /> : null}
      <Notice message={problem} error dark />
    </FormSheet>
  </PageFrame>;
}

export function AdminOrdersScreen({ role }: { role: string }) {
  const resource = useResource(fetchAdminOrders);
  const orders = resource.data || EMPTY_ORDERS;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | AdminOrder['status']>('all');
  const [updatingId, setUpdatingId] = useState<string | number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{ order: AdminOrder; paymentId: string | number } | null>(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const lastAppState = useRef(AppState.currentState);
  const refreshOrders = resource.refresh;
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if ((lastAppState.current ?? 'active').match(/inactive|background/) && nextState === 'active') void refreshOrders();
      lastAppState.current = nextState;
    });
    const interval = setInterval(() => { if (AppState.currentState === 'active') void refreshOrders(); }, 30_000);
    return () => { subscription.remove(); clearInterval(interval); };
  }, [refreshOrders]);
  const filtered = useMemo(() => orders.filter((order) => {
    const eventNames = order.order_items?.map((item) => item.ticket_categories?.events?.title).filter(Boolean).join(' ');
    const query = search.trim().toLocaleLowerCase('id');
    const matches = !query || [order.order_code, order.users?.name, order.users?.email, eventNames].filter(Boolean).some((value) => String(value).toLocaleLowerCase('id').includes(query));
    return matches && (filter === 'all' || order.status === filter);
  }), [filter, orders, search]);
  const counts = { all: orders.length, pending: orders.filter((item) => item.status === 'pending').length, paid: orders.filter((item) => item.status === 'paid').length, rejected: orders.filter((item) => item.status === 'rejected').length, cancelled: orders.filter((item) => item.status === 'cancelled').length };
  const revenue = orders.reduce((sum, item) => sum + (item.status === 'paid' ? Number(item.total) : 0), 0);
  const verify = async (order: AdminOrder, paymentId: string | number, decision: 'approved' | 'rejected', rejectionReason?: string) => {
    const cleanReason = rejectionReason?.trim();
    if (decision === 'rejected' && (!cleanReason || cleanReason.length < 3)) { setProblem('Alasan penolakan minimal 3 karakter.'); return; }
    setUpdatingId(order.id); setProblem(''); setNotice('');
    try {
      await verifyAdminPayment(paymentId, decision, cleanReason);
      setNotice(decision === 'approved' ? 'Pembayaran berhasil disetujui.' : 'Pembayaran berhasil ditolak.');
      setRejectTarget(null); setReason(''); await resource.refresh();
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Status pembayaran gagal diperbarui.'); }
    finally { setUpdatingId(null); }
  };
  const openProof = async (proof?: string | null) => { const url = mediaUrl(proof); if (url) await openBrowserAsync(url); };
  if (resource.loading && !resource.data) return <PageFrame eyebrow="Operasional · Transaksi" title="Kelola Pesanan" dark><Loading label="Memuat pesanan..." /></PageFrame>;
  return <PageFrame eyebrow="Operasional · Transaksi" title="Kelola Pesanan" subtitle="Pantau order dan verifikasi pembayaran manual." dark maxWidth={1100}>
    <View style={styles.topActions}><Action label="Muat ulang" variant="secondary" disabled={resource.loading} onPress={() => void resource.refresh()} /><View style={styles.revenueTotal}><Text style={styles.statLabelDark}>Pendapatan lunas</Text><Text style={styles.ticketPrice}>{rupiah(revenue)}</Text></View></View>
    <Notice message={notice} dark /><Notice message={problem || resource.error} error />
    <Surface dark style={styles.statGrid}>{(['all', 'pending', 'paid', 'rejected', 'cancelled'] as const).map((key) => <View key={key} style={styles.orderCount}><Text style={styles.statLabelDark}>{key === 'all' ? 'Semua' : ORDER_LABEL[key]}</Text><Text style={styles.statValueDark}>{counts[key]}</Text></View>)}</Surface>
    <Surface dark><SearchField value={search} onChangeText={setSearch} placeholder="Cari kode order, nama, email, atau event..." dark /><Chips dark value={filter} onChange={setFilter} items={[{ value: 'all', label: 'Semua' }, { value: 'pending', label: 'Menunggu' }, { value: 'paid', label: 'Dibayar' }, { value: 'rejected', label: 'Ditolak' }, { value: 'cancelled', label: 'Dibatalkan' }]} /></Surface>
    {resource.error && !resource.data ? <DataProblem message={resource.error} retry={() => void resource.refresh()} dark /> : filtered.length === 0 ? <Surface dark style={styles.emptyState}><Text style={styles.sectionTitleDark}>{orders.length ? 'Pesanan tidak ditemukan' : 'Belum ada pesanan'}</Text><Muted dark>{orders.length ? 'Ubah pencarian atau filter status.' : 'Pesanan customer akan muncul di halaman ini.'}</Muted></Surface> : filtered.map((order) => {
      const payment = getOrderPayment(order);
      const canVerify = role !== 'staff' && order.status === 'pending' && payment?.status === 'pending' && payment.payment_method !== 'midtrans_snap';
      const eventName = [...new Set(order.order_items?.map((item) => item.ticket_categories?.events?.title).filter(Boolean))].join(', ');
      return <Surface dark key={String(order.id)} style={styles.orderCard}>
        <View style={styles.rowBetween}><View style={styles.flexOne}><Text style={styles.orderCode}>{order.order_code}</Text><Text style={styles.bodyTextDark}>{order.users?.name || 'Pelanggan'}</Text><Muted dark>{order.users?.email || 'Email tidak tercatat'}</Muted></View><Text style={[styles.orderBadgeText, orderStatusStyle(order.status, true)]}>{ORDER_LABEL[order.status] || order.status}</Text></View>
        <View style={styles.orderDetailBlock}><Text style={styles.orderDetailLabel}>Event</Text><Text style={styles.bodyTextDark}>{eventName || 'Event tidak tersedia'}</Text></View>
        {order.order_items?.map((item, index) => <View key={`${order.id}-${item.id || index}`} style={styles.orderItemRow}><Text style={styles.bodyTextDark}>{item.ticket_categories?.category_name || 'Kategori tiket'} × {item.qty}</Text><Text style={styles.bodyTextDark}>{rupiah(Number(item.subtotal || 0))}</Text></View>)}
        <View style={styles.orderDetailBlock}><Text style={styles.orderDetailLabel}>Pembayaran</Text><Text style={styles.bodyTextDark}>{payment?.payment_method?.replaceAll('_', ' ') || 'Belum ada pembayaran'}</Text>{payment?.payer_name ? <Muted dark>Pengirim: {payment.payer_name}</Muted> : null}{payment?.transaction_reference ? <Muted dark>Referensi: {payment.transaction_reference}</Muted> : null}{payment?.paid_amount != null ? <Muted dark>Nominal: {rupiah(Number(payment.paid_amount))}</Muted> : null}{payment?.verified_at ? <Muted dark>Diverifikasi: {formatDate(payment.verified_at, true)}</Muted> : null}</View>
        <View style={styles.rowBetween}><View><Text style={styles.orderDetailLabel}>Total</Text><Text style={styles.ticketPrice}>{rupiah(Number(order.total))}</Text></View><Muted dark>{formatDate(order.created_at, true)}</Muted></View>
        {payment?.proof_image ? <Action label="Lihat bukti pembayaran" variant="secondary" onPress={() => void openProof(payment.proof_image)} style={styles.fullButton} /> : null}
        {canVerify ? <View style={styles.cardActions}><Action label={updatingId === order.id ? 'Memproses...' : 'Setujui'} variant="success" disabled={updatingId !== null} onPress={() => void verify(order, payment!.id, 'approved')} /><Action label="Tolak" variant="danger" disabled={updatingId !== null} onPress={() => { setReason(''); setRejectTarget({ order, paymentId: payment!.id }); }} /></View> : role === 'staff' ? <Muted dark>Aksi verifikasi hanya tersedia untuk admin.</Muted> : payment?.payment_method === 'midtrans_snap' && order.status === 'pending' ? <Muted dark>Status Midtrans diperbarui otomatis oleh notifikasi pembayaran.</Muted> : null}
      </Surface>;
    })}
    <FormSheet visible={Boolean(rejectTarget)} title="Tolak pembayaran" subtitle={rejectTarget ? `Order ${rejectTarget.order.order_code}` : undefined} onClose={() => setRejectTarget(null)} dark footer={<><Action label="Batal" variant="secondary" disabled={updatingId !== null} onPress={() => setRejectTarget(null)} /><Action label={updatingId !== null ? 'Memproses...' : 'Tolak pembayaran'} variant="danger" disabled={updatingId !== null} onPress={() => rejectTarget && void verify(rejectTarget.order, rejectTarget.paymentId, 'rejected', reason)} /></>}>
      <Field label="Alasan penolakan" value={reason} onChangeText={setReason} placeholder="Jelaskan alasan pembayaran ditolak" dark multiline maxLength={500} />
      <Muted dark>Minimal 3 karakter. Catatan ini diteruskan ke pemesan.</Muted><Notice message={problem} error dark />
    </FormSheet>
  </PageFrame>;
}

export function AdminRequestsScreen() {
  const resource = useResource(fetchCatalogRequests);
  const artistsResource = useResource(fetchAdminArtists);
  const requests = resource.data || EMPTY_REQUESTS;
  const artists = artistsResource.data || [];
  const [filter, setFilter] = useState<'all' | CatalogRequest['status']>('pending');
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const filtered = useMemo(() => filter === 'all' ? requests : requests.filter((item) => item.status === filter), [filter, requests]);
  const pendingCount = requests.filter((item) => item.status === 'pending').length;
  const review = async (request: CatalogRequest, decision: 'approved' | 'rejected') => {
    setReviewingId(request.id); setProblem(''); setNotice('');
    try {
      await reviewCatalogRequest(request.id, decision, notes[request.id]?.trim());
      setNotice(decision === 'approved' ? 'Permintaan disetujui dan ditambahkan ke katalog.' : 'Permintaan ditolak.');
      await Promise.all([resource.refresh(), artistsResource.refresh()]);
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Permintaan tidak dapat diproses.'); }
    finally { setReviewingId(null); }
  };
  if (resource.loading && !resource.data) return <PageFrame eyebrow="Persetujuan" title="Permintaan Staff"><Loading label="Memuat permintaan..." /></PageFrame>;
  return <PageFrame eyebrow="Persetujuan · Review katalog" title="Permintaan Staff" subtitle="Tinjau penambahan artis dan event sebelum ditampilkan ke pelanggan." maxWidth={1050}>
    <View style={styles.topActions}><View style={styles.pendingCount}><Text style={styles.statLabel}>Perlu ditinjau</Text><Text style={styles.pendingCountValue}>{pendingCount}</Text></View><Action label="Muat ulang" variant="secondary" disabled={resource.loading} onPress={() => void Promise.all([resource.refresh(), artistsResource.refresh()])} /></View>
    <Notice message={notice} /><Notice message={problem || resource.error || artistsResource.error} error />
    <Surface><Chips value={filter} onChange={setFilter} items={[{ value: 'pending', label: 'Menunggu' }, { value: 'approved', label: 'Disetujui' }, { value: 'rejected', label: 'Ditolak' }, { value: 'all', label: 'Semua' }]} /></Surface>
    {resource.error && !resource.data ? <DataProblem message={resource.error} retry={() => void resource.refresh()} /> : filtered.length === 0 ? <Surface style={styles.emptyState}><Text style={styles.emptyMark}>✓</Text><Text style={styles.sectionTitle}>Tidak ada permintaan {filter === 'pending' ? 'yang menunggu' : 'untuk ditampilkan'}</Text><Muted>Permintaan baru dari staff akan muncul di sini.</Muted></Surface> : filtered.map((request) => {
      const data = request.requested_data;
      const isEvent = request.request_type === 'event';
      const lineup = (data.performances || []).map((performance) => artists.find((artist) => String(artist.id) === String(performance.artist_id))?.name || `Artis #${performance.artist_id}`);
      const attachment = mediaUrl(request.attachment_path);
      return <Surface key={request.id} style={styles.requestCard}>
        <View style={styles.rowBetween}><View style={styles.flexOne}><Text style={styles.requestType}>{isEvent ? 'EVENT BARU' : 'ARTIS BARU'} · #{request.id}</Text><Text style={styles.sectionTitle}>{isEvent ? data.title : data.name}</Text></View><Text style={[styles.orderBadgeText, orderStatusStyle(request.status === 'approved' ? 'paid' : request.status === 'rejected' ? 'rejected' : 'pending')]}>{request.status === 'pending' ? 'Menunggu persetujuan' : request.status === 'approved' ? 'Disetujui' : 'Ditolak'}</Text></View>
        {attachment ? <Pressable accessibilityRole="button" accessibilityLabel="Lihat lampiran permintaan" onPress={() => void openBrowserAsync(attachment)}><Image source={{ uri: attachment }} style={isEvent ? styles.requestPoster : styles.requestArtistImage} resizeMode="cover" /></Pressable> : null}
        <Muted>Diajukan {request.submitter?.name || 'Staff'}{request.submitter?.email ? ` · ${request.submitter.email}` : ''} · {formatDate(request.created_at, true)}</Muted>
        {isEvent ? <><Text style={styles.bodyText}>{data.location || 'Lokasi belum diisi'}{data.event_date ? ` · ${formatDate(data.event_date, true)}` : ''}</Text>{lineup.length ? <Muted>Lineup: {lineup.join(', ')}</Muted> : null}</> : null}
        <Text style={styles.bodyText}>{data.description || 'Belum ada deskripsi.'}</Text>
        {request.status === 'rejected' && request.reviewer_note ? <Text style={styles.rejectionNote}>Catatan admin: {request.reviewer_note}</Text> : null}
        {request.status === 'pending' ? <View style={styles.requestReview}>
          <Field label="Catatan review (opsional)" value={notes[request.id] || ''} onChangeText={(text) => setNotes((current) => ({ ...current, [request.id]: text }))} placeholder="Tulis alasan atau arahan jika diperlukan" multiline maxLength={1000} />
          <View style={styles.cardActions}><Action label={reviewingId === request.id ? 'Memproses...' : 'Tolak'} variant="danger" disabled={reviewingId !== null} onPress={() => void review(request, 'rejected')} /><Action label={reviewingId === request.id ? 'Memproses...' : 'Setujui & tambahkan'} variant="primary" disabled={reviewingId !== null} onPress={() => void review(request, 'approved')} /></View>
        </View> : null}
      </Surface>;
    })}
  </PageFrame>;
}

export function AdminUsersScreen({ currentUser }: { currentUser: AuthUser }) {
  const resource = useResource(fetchAdminUsers);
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
  const filtered = useMemo(() => users.filter((user) => {
    const query = search.trim().toLocaleLowerCase('id');
    return (roleFilter === 'all' || user.role === roleFilter) && (!query || [user.name, user.email, user.phone].filter(Boolean).some((value) => String(value).toLocaleLowerCase('id').includes(query)));
  }), [roleFilter, search, users]);
  const count = (roles: AdminUser['role'][]) => users.filter((user) => roles.includes(user.role)).length;
  const createAccount = async () => {
    if (name.trim().length < 3) { setProblem('Nama minimal 3 karakter.'); return; }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setProblem('Masukkan email yang valid.'); return; }
    if (password.length < 8 || password.length > 100) { setProblem('Kata sandi harus berisi 8 sampai 100 karakter.'); return; }
    setBusy(true); setProblem(''); setNotice('');
    try {
      await apiPost('/users', { name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim() || undefined, password, role: newRole });
      setNotice('Akun berhasil ditambahkan.'); setCreateOpen(false); setName(''); setEmail(''); setPhone(''); setPassword(''); setNewRole('staff'); await resource.refresh();
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Akun gagal dibuat.'); }
    finally { setBusy(false); }
  };
  const changeRole = async (user: AdminUser, role: AdminUser['role']) => {
    if (!isSuper || String(user.id) === String(currentUser.id) || user.role === role) return;
    setBusy(true); setProblem(''); setNotice('');
    try {
      await apiPatch(`/users/${user.id}/role`, { role });
      setNotice(`Role ${user.name} sekarang ${roleLabel(role)}.`);
      setSelected({ ...user, role });
      resource.updateData((current) => current?.map((item) => String(item.id) === String(user.id) ? { ...item, role } : item) ?? null);
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Role pengguna gagal diperbarui.'); }
    finally { setBusy(false); }
  };
  if (resource.loading && !resource.data) return <PageFrame eyebrow="Manajemen akses" title="Pengguna & Role" dark><Loading label="Memuat data pengguna..." /></PageFrame>;
  return <PageFrame eyebrow="Manajemen akses" title="Pengguna & Role" subtitle="Lihat akun dan atur hak akses pengguna." dark maxWidth={1100}>
    <View style={styles.topActions}>{isSuper ? <Action label="Tambah staff/admin" variant="gold" onPress={() => { setProblem(''); setCreateOpen(true); }} /> : <Muted dark>Hanya super admin yang dapat mengubah role dan membuat akun.</Muted>}<Action label="Muat ulang" variant="secondary" disabled={resource.loading} onPress={() => void resource.refresh()} /></View>
    <Notice message={notice} dark /><Notice message={problem || resource.error} error />
    <View style={styles.userStats}>{[
      { label: 'Total pengguna', value: users.length }, { label: 'Pelanggan', value: count(['customer']) }, { label: 'Petugas', value: count(['staff']) }, { label: 'Admin dan super admin', value: count(['admin', 'super_admin']) },
    ].map((item) => <Surface key={item.label} dark style={styles.statCard}><Text style={styles.statLabelDark}>{item.label}</Text><Text style={styles.statValueDark}>{item.value}</Text></Surface>)}</View>
    <Surface dark><SearchField value={search} onChangeText={setSearch} placeholder="Cari nama, email, atau nomor telepon..." dark /><Chips dark value={roleFilter} onChange={setRoleFilter} items={[{ value: 'all', label: 'Semua role' }, { value: 'customer', label: 'Pelanggan' }, { value: 'staff', label: 'Staff' }, { value: 'admin', label: 'Admin' }, { value: 'super_admin', label: 'Super admin' }]} /></Surface>
    {resource.error && !resource.data ? <DataProblem message={resource.error} retry={() => void resource.refresh()} dark /> : filtered.length === 0 ? <Surface dark style={styles.emptyState}><Text style={styles.sectionTitleDark}>{users.length ? 'Pengguna tidak ditemukan' : 'Belum ada pengguna'}</Text><Muted dark>Ubah pencarian atau filter role untuk melihat akun.</Muted></Surface> : filtered.map((user) => <Pressable key={String(user.id)} accessibilityRole="button" onPress={() => setSelected(user)} style={styles.userCard}>
      {avatarFallback(user.name, true)}
      <View style={styles.flexOne}><Text numberOfLines={1} style={styles.sectionTitleDark}>{user.name}</Text><Text numberOfLines={1} style={styles.bodyTextDark}>{user.email}</Text><Muted dark>{user.phone || 'Nomor telepon belum diisi'}</Muted></View>
      <View style={styles.userRoleWrap}><Text style={styles.userRoleText}>{roleLabel(user.role)}</Text><Muted dark>{formatDate(user.created_at)}</Muted></View>
    </Pressable>)}
    {resource.data ? <Muted dark style={styles.resultsCount}>Menampilkan {filtered.length} dari {users.length} pengguna</Muted> : null}

    <FormSheet visible={createOpen} title="Tambah akun staff atau admin" subtitle="Isi data akun dan kata sandi awal untuk pengguna." onClose={() => setCreateOpen(false)} dark footer={<><Action label="Batal" variant="secondary" disabled={busy} onPress={() => setCreateOpen(false)} /><Action label={busy ? 'Membuat akun...' : 'Buat akun'} variant="gold" disabled={busy} onPress={() => void createAccount()} /></>}>
      <Field label="Nama lengkap" value={name} onChangeText={setName} placeholder="Nama pengguna" dark maxLength={150} />
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" dark maxLength={255} />
      <Field label="Nomor telepon (opsional)" value={phone} onChangeText={setPhone} placeholder="08..." keyboardType="phone-pad" dark maxLength={30} />
      <Field label="Kata sandi awal" value={password} onChangeText={setPassword} placeholder="Minimal 8 karakter" secureTextEntry dark maxLength={100} />
      <SelectField dark label="Role akun" value={newRole} onChange={setNewRole} options={[{ value: 'staff', label: 'Staff' }, { value: 'admin', label: 'Admin' }]} />
      <Notice message={problem} error dark />
    </FormSheet>

    <FormSheet visible={Boolean(selected)} title="Detail pengguna" subtitle={selected ? `ID akun #${selected.id}` : undefined} onClose={() => setSelected(null)} dark footer={<Action label="Tutup" variant="secondary" onPress={() => setSelected(null)} />}>
      {selected ? <>
        <View style={styles.userDetailHeader}>{avatarFallback(selected.name, true)}<View style={styles.flexOne}><Text style={styles.sectionTitleDark}>{selected.name}</Text><Text style={styles.bodyTextDark}>{roleLabel(selected.role)}</Text></View></View>
        <View style={styles.detailField}><Muted dark>Email</Muted><Text style={styles.bodyTextDark}>{selected.email}</Text></View>
        <View style={styles.detailField}><Muted dark>Nomor telepon</Muted><Text style={styles.bodyTextDark}>{selected.phone || 'Belum ditambahkan'}</Text></View>
        <View style={styles.detailField}><Muted dark>Genre favorit</Muted><Text style={styles.bodyTextDark}>{selected.favorite_genre || 'Belum dipilih'}</Text></View>
        <View style={styles.detailField}><Muted dark>Tanggal bergabung</Muted><Text style={styles.bodyTextDark}>{formatDate(selected.created_at)}</Text></View>
        <Text style={styles.sectionTitleDark}>Akses dan role</Text>
        {isSuper ? <>
          <Muted dark>Pilih role yang sesuai dengan tugas pengguna.</Muted>
          {([
            { role: 'customer', label: 'Pelanggan', description: 'Pesan tiket dan lihat tiket miliknya.' },
            { role: 'staff', label: 'Staff', description: 'Penjualan loket dan check-in tiket.' },
            { role: 'admin', label: 'Admin', description: 'Kelola event, tiket, pesanan, dan pembayaran.' },
            { role: 'super_admin', label: 'Super admin', description: 'Kelola operasional dan hak akses pengguna.' },
          ] as { role: AdminUser['role']; label: string; description: string }[]).map((option) => {
            const active = selected.role === option.role;
            const self = String(selected.id) === String(currentUser.id);
            return <Pressable key={option.role} accessibilityRole="button" accessibilityState={{ selected: active }} disabled={busy || active || self} onPress={() => void changeRole(selected, option.role)} style={[styles.roleOption, active && styles.roleOptionActive, self && styles.disabled]}>
              <View style={styles.rowBetween}><Text style={styles.label}>{option.label}</Text>{active ? <Text style={styles.roleActiveBadge}>Aktif</Text> : null}</View><Muted>{option.description}</Muted>
            </Pressable>;
          })}
          {String(selected.id) === String(currentUser.id) ? <Muted dark>Role akun yang sedang digunakan tidak dapat diubah.</Muted> : null}
        </> : <Muted dark>Hanya super admin yang dapat mengubah role pengguna.</Muted>}
      </> : null}
    </FormSheet>
  </PageFrame>;
}

type AdminProfile = AuthUser & { favorite_genre?: string | null; created_at?: string; orders_count?: number; tickets_count?: number };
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
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');
  const fetchProfile = useCallback(() => apiGet<AdminProfile>('/auth/profile'), []);
  const applyProfile = useCallback((data: AdminProfile) => { setProfile(data); setName(data.name); setPhone(data.phone || ''); }, []);
  const handleProfileError = useCallback((error: unknown) => {
    setProfile((current) => current || user);
    if (user) { setName((current) => current || user.name); setPhone((current) => current || user.phone || ''); }
    setProblem(error instanceof Error ? error.message : 'Profil admin tidak dapat dimuat.');
  }, [user]);
  const refreshProfile = useCallback(() => {
    setLoading(true); setProblem('');
    void fetchProfile().then(applyProfile)
      .catch(handleProfileError)
      .finally(() => setLoading(false));
  }, [applyProfile, fetchProfile, handleProfileError]);
  useEffect(() => {
    let active = true;
    fetchProfile().then((data) => { if (active) applyProfile(data); })
      .catch((error: unknown) => { if (active) handleProfileError(error); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applyProfile, fetchProfile, handleProfileError]);
  const hasChanges = name.trim() !== (profile?.name || '') || phone.trim() !== (profile?.phone || '');
  const save = async () => {
    if (name.trim().length < 3) { setProblem('Nama minimal 3 karakter.'); return; }
    setSaving(true); setProblem(''); setNotice('');
    try {
      const updated = await apiPatch<AdminProfile>('/auth/profile', { name: name.trim(), phone: phone.trim() });
      setProfile(updated); setName(updated.name); setPhone(updated.phone || '');
      await updateAuthUser({ id: updated.id, name: updated.name, email: updated.email, phone: updated.phone, role: updated.role });
      setNotice('Profil admin berhasil diperbarui.');
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Profil admin gagal diperbarui.'); }
    finally { setSaving(false); }
  };
  const savePassword = async () => {
    if (newPassword.length < 8 || newPassword.length > 100) { setProblem('Kata sandi baru harus berisi 8 sampai 100 karakter.'); return; }
    if (newPassword !== confirmPassword) { setProblem('Konfirmasi kata sandi baru tidak cocok.'); return; }
    setPasswordSaving(true); setProblem(''); setNotice('');
    try { await apiPatch('/auth/change-password', { current_password: currentPassword, new_password: newPassword }); setPasswordOpen(false); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setNotice('Kata sandi berhasil diubah.'); }
    catch (error) { setProblem(error instanceof Error ? error.message : 'Kata sandi gagal diubah.'); }
    finally { setPasswordSaving(false); }
  };
  if (loading && !profile) return <PageFrame eyebrow="Akun admin" title="Profil admin"><Loading label="Memuat profil admin..." /></PageFrame>;
  return <PageFrame eyebrow="Akun admin" title="Profil admin" subtitle="Perbarui informasi akun dan kata sandi." maxWidth={760}>
    <View style={styles.topActions}><Action label="Muat ulang" variant="secondary" disabled={loading} onPress={refreshProfile} /><Action label="Ubah kata sandi" variant="secondary" onPress={() => { setProblem(''); setPasswordOpen(true); }} /></View>
    <Notice message={notice} /><Notice message={problem} error />
    {profile ? <>
      <Surface style={styles.profileHero}><View style={styles.profileAvatar}><Text style={styles.profileAvatarText}>{profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase()}</Text></View><View style={styles.flexOne}><Text style={styles.sectionTitle}>{profile.name}</Text><Text style={styles.bodyText}>{profile.email}</Text><Text style={styles.rolePillProfile}>{roleLabel(profile.role)}</Text></View></Surface>
      <Surface><Text style={styles.sectionTitle}>Informasi akun</Text><View style={styles.detailField}><Muted>Email akun</Muted><Text style={styles.bodyText}>{profile.email}</Text></View><View style={styles.detailField}><Muted>Role</Muted><Text style={styles.bodyText}>{roleLabel(profile.role)}</Text></View><View style={styles.detailField}><Muted>Bergabung</Muted><Text style={styles.bodyText}>{formatDate(profile.created_at)}</Text></View></Surface>
      <Surface><Text style={styles.sectionTitle}>Edit profil</Text><Field label="Nama lengkap" value={name} onChangeText={setName} placeholder="Nama lengkap" maxLength={150} /><Field label="Nomor telepon (opsional)" value={phone} onChangeText={setPhone} placeholder="Tambahkan nomor telepon" keyboardType="phone-pad" maxLength={30} /><Action label={saving ? 'Menyimpan...' : 'Simpan perubahan'} disabled={!hasChanges || saving} onPress={() => void save()} style={styles.formAction} /></Surface>
    </> : <DataProblem message={problem || 'Profil belum tersedia.'} retry={refreshProfile} />}
    <FormSheet visible={passwordOpen} title="Ubah kata sandi" subtitle="Gunakan kata sandi baru yang berbeda dari kata sandi saat ini." onClose={() => { setPasswordOpen(false); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); }} footer={<><Action label="Batal" variant="secondary" disabled={passwordSaving} onPress={() => setPasswordOpen(false)} /><Action label={passwordSaving ? 'Menyimpan...' : 'Simpan kata sandi'} disabled={passwordSaving} onPress={() => void savePassword()} /></>}>
      <Field label="Kata sandi saat ini" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Masukkan kata sandi saat ini" secureTextEntry />
      <Field label="Kata sandi baru" value={newPassword} onChangeText={setNewPassword} placeholder="8 sampai 100 karakter" secureTextEntry maxLength={100} />
      <Field label="Konfirmasi kata sandi baru" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Ulangi kata sandi baru" secureTextEntry maxLength={100} />
      <Notice message={problem} error />
    </FormSheet>
  </PageFrame>;
}

type CheckInResult = {
  order_code: string;
  checked_in_at: string;
  items: { name: string; quantity: number; event?: string }[];
  event?: { title?: string; location?: string } | null;
};

export function AdminScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOn, setCameraOn] = useState(false);
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [problem, setProblem] = useState('');
  const processing = useRef(false);
  const { width } = useWindowDimensions();
  const scan = async (qrData: string) => {
    if (processing.current) return;
    processing.current = true; setCameraOn(false); setBusy(true); setProblem(''); setResult(null);
    try { setResult(await apiPost<CheckInResult>('/tickets/scan', { qr_data: qrData })); }
    catch (error) { setProblem(error instanceof Error ? error.message : 'Tiket tidak dapat digunakan.'); }
    finally { setBusy(false); processing.current = false; }
  };
  const startCamera = async () => {
    setProblem(''); setResult(null);
    try {
      if (!permission?.granted) {
        const requested = await requestPermission();
        if (!requested.granted) { setProblem(requested.canAskAgain ? 'Izin kamera diperlukan untuk memindai QR tiket.' : 'Izin kamera ditolak. Ubah izin kamera Tixora melalui pengaturan perangkat.'); return; }
      }
      setCameraOn(true);
    } catch (error) { setProblem(error instanceof Error ? error.message : 'Kamera tidak dapat dibuka.'); }
  };
  return <PageFrame eyebrow="Tixora · Check-in" title="Pemindai tiket" subtitle="Pindai QR tiket untuk memvalidasi dan mencatat check-in." maxWidth={760}>
    <Surface style={styles.scannerCard}>
      <View style={styles.scannerHeader}><View style={styles.scannerMark}><Text style={styles.scannerMarkText}>▣</Text></View><View style={styles.flexOne}><Text style={styles.sectionTitle}>Pemindai QR</Text><Muted>{cameraOn ? 'Kamera aktif' : 'Siap scan'}</Muted></View><Text style={[styles.orderBadgeText, orderStatusStyle(cameraOn ? 'paid' : 'cancelled')]}>{cameraOn ? 'Kamera aktif' : 'Kamera mati'}</Text></View>
      {cameraOn ? <View style={[styles.cameraFrame, { height: Math.min(width * 0.95, 420) }]}>
        <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data }) => void scan(data)} onMountError={({ message }) => { setCameraOn(false); setProblem(message || 'Kamera tidak dapat dimulai.'); }} />
        <View pointerEvents="none" style={styles.scanGuide}><View style={styles.scanCornerTopLeft} /><View style={styles.scanCornerTopRight} /><View style={styles.scanCornerBottomLeft} /><View style={styles.scanCornerBottomRight} /></View>
        <View style={styles.cameraControls}><Pressable accessibilityRole="button" accessibilityLabel={torch ? 'Matikan lampu kamera' : 'Nyalakan lampu kamera'} onPress={() => setTorch((value) => !value)} style={styles.cameraControl}><Text style={styles.cameraControlText}>{torch ? 'Lampu mati' : 'Lampu nyala'}</Text></Pressable><Pressable accessibilityRole="button" onPress={() => setCameraOn(false)} style={styles.cameraControl}><Text style={styles.cameraControlText}>Matikan kamera</Text></Pressable></View>
      </View> : <View style={styles.cameraOff}><Text style={styles.cameraOffMark}>▣</Text><Text style={styles.sectionTitle}>{busy ? 'Memvalidasi tiket...' : 'Arahkan kamera ke QR tiket'}</Text><Muted>QR akan diverifikasi ke server dan hanya bisa digunakan satu kali.</Muted>{busy ? <ActivityIndicator color={C.accent} /> : null}</View>}
      {problem ? <View style={styles.scanError}><Text style={styles.scanErrorTitle}>Tiket tidak dapat digunakan</Text><Text style={styles.scanErrorText}>{problem}</Text><Action label="Scan ulang" variant="danger" onPress={() => void startCamera()} /></View> : null}
      {result ? <View style={styles.scanResult}>
        <View style={styles.scanSuccessTitle}><Text style={styles.scanSuccessMark}>✓</Text><View><Text style={styles.scanSuccessEyebrow}>CHECK-IN BERHASIL</Text><Text style={styles.sectionTitle}>Tiket valid</Text></View></View>
        <View style={styles.scanFacts}><View style={styles.scanFact}><Muted>Kode order</Muted><Text style={styles.orderCode}>{result.order_code}</Text></View><View style={styles.scanFact}><Muted>Waktu masuk</Muted><Text style={styles.bodyText}>{formatDate(result.checked_in_at, true)}</Text></View></View>
        {result.event?.title ? <Text style={styles.bodyText}>{result.event.title}{result.event.location ? ` · ${result.event.location}` : ''}</Text> : null}
        <View style={styles.orderDetailBlock}><Text style={styles.orderDetailLabel}>TIKET</Text>{result.items.map((item, index) => <View key={`${item.name}-${index}`} style={styles.orderItemRow}><Text style={styles.bodyText}>{item.name}</Text><Text style={styles.ticketQuantity}>× {item.quantity}</Text></View>)}</View>
        <Text style={styles.checkinNote}>Tiket sudah tercatat masuk dan tidak bisa digunakan ulang.</Text>
        <Action label="Scan tiket berikutnya" onPress={() => void startCamera()} style={styles.fullButton} />
      </View> : null}
      {!cameraOn && !result && !problem && !busy ? <Action label="Mulai scan" onPress={() => void startCamera()} style={styles.fullButton} /> : null}
    </Surface>
  </PageFrame>;
}

export function AdminScreen({ section }: { section: string }) {
  const { user } = useAdminAuth();
  if (!user) return null;
  if (section === 'dashboard' || section === '') return <AdminDashboardScreen />;
  if (section === 'artists' || section === 'catalog') return <AdminArtistsScreen isStaff={user.role === 'staff'} />;
  if (section === 'events') return <AdminEventsScreen isStaff={user.role === 'staff'} />;
  if (section === 'orders') return <AdminOrdersScreen role={user.role} />;
  if (section === 'tickets') return <AdminTicketsScreen />;
  if (section === 'scan') return <AdminScanScreen />;
  if (section === 'requests') return <AdminRequestsScreen />;
  if (section === 'users') return <AdminUsersScreen currentUser={user} />;
  if (section === 'profile') return <AdminProfileScreen />;
  return <PageFrame eyebrow="Admin" title="Halaman tidak ditemukan" subtitle="Halaman admin ini tidak tersedia."><Action label="Kembali ke dashboard" onPress={() => router.replace('/admin' as never)} /></PageFrame>;
}

const baseStyles = StyleSheet.create({
  layout: { flex: 1, backgroundColor: C.page },
  gate: { flex: 1, gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.page },
  slot: { flex: 1, minHeight: 0 },
  topBar: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.paper, paddingBottom: 10 },
  menuButton: { minHeight: 44, minWidth: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 10 },
  menuGlyph: { color: C.accent, fontSize: 16, fontWeight: '800' }, menuButtonText: { color: C.accent, fontSize: 12, fontWeight: '800' },
  brandLockup: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandImage: { width: 55, height: 30 }, pageTopTitle: { flexShrink: 1, color: C.ink, fontSize: 13, fontWeight: '800' }, rolePill: { overflow: 'hidden', color: C.accent, backgroundColor: C.accentSoft, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12, fontSize: 9, fontWeight: '900', textTransform: 'uppercase' },
  logoutError: { backgroundColor: C.redBg, color: C.red, padding: 9, textAlign: 'center', fontSize: 11 },
  drawerRoot: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(10,27,51,0.45)' }, drawerScrim: { ...StyleSheet.absoluteFill },
  drawer: { maxWidth: 360, flex: 1, backgroundColor: C.paper, borderRightWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingBottom: 8 },
  drawerHeader: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderColor: '#eef0f7' }, drawerLogo: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#f2f1ff' }, drawerImage: { width: 36, height: 24 }, drawerBrand: { color: C.ink, fontSize: 15, fontWeight: '900' }, drawerRole: { marginTop: 2, color: C.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' }, closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: C.line }, closeGlyph: { color: C.body, fontSize: 24, lineHeight: 26 },
  drawerNav: { paddingVertical: 16, gap: 20 }, navGroup: { gap: 5 }, navGroupLabel: { marginBottom: 3, paddingHorizontal: 10, color: C.subtle, fontSize: 9, fontWeight: '900', letterSpacing: 1.6, textTransform: 'uppercase' }, navItem: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, paddingHorizontal: 10 }, navItemActive: { backgroundColor: C.accentSoft, borderLeftWidth: 3, borderLeftColor: C.accent }, navItemMark: { width: 32, height: 32, textAlign: 'center', textAlignVertical: 'center', color: C.muted, borderRadius: 9, fontSize: 17 }, navItemMarkActive: { backgroundColor: C.paper, color: C.accent }, navItemText: { color: C.body, fontSize: 12, fontWeight: '700' }, navItemTextActive: { color: C.accent, fontWeight: '900' },
  drawerFooter: { marginTop: 'auto', borderTopWidth: 1, borderColor: '#eef0f7', paddingTop: 10, gap: 4 }, profileLink: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 8 }, initialAvatar: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: C.accent }, initialAvatarText: { color: '#fff', fontSize: 13, fontWeight: '900' }, profileName: { color: C.ink, fontSize: 11, fontWeight: '800' }, profileEmail: { marginTop: 2, color: C.muted, fontSize: 10 }, logoutButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11 }, logoutGlyph: { color: '#be123c', fontSize: 18, fontWeight: '900' }, logoutText: { color: '#9f1239', fontSize: 12, fontWeight: '800' },
  pageScroll: { flex: 1 }, pageContent: { marginTop: 18, gap: 12 }, eyebrow: { color: '#6262d8', fontSize: 9, fontWeight: '900', letterSpacing: 1.8, textTransform: 'uppercase' }, darkEyebrow: { color: C.gold }, pageTitle: { marginTop: 7, color: C.ink, fontSize: 26, lineHeight: 32, fontWeight: '900', letterSpacing: -0.5 }, darkText: { color: C.darkText }, pageSubtitle: { marginTop: 5, color: C.muted, fontSize: 12, lineHeight: 18 }, darkMuted: { color: C.darkMuted }, darkSubtle: { color: C.darkSubtle },
  surface: { gap: 12, borderWidth: 1, borderColor: C.line, borderRadius: 17, backgroundColor: C.paper, padding: 14 }, surfaceDark: { borderColor: C.darkLine, backgroundColor: C.dark }, flexOne: { flex: 1, minWidth: 0 }, rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, topActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, statCard: { width: '48%', minHeight: 126, alignItems: 'flex-start', justifyContent: 'center', flexGrow: 1 }, statMark: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 11 }, statMarkText: { fontSize: 17, fontWeight: '900' }, statLabel: { color: C.muted, fontSize: 10, fontWeight: '700' }, statLabelDark: { color: C.darkSubtle, fontSize: 10, fontWeight: '700' }, statValue: { color: C.ink, fontSize: 21, fontWeight: '900' }, statValueDark: { color: C.darkText, fontSize: 23, fontWeight: '900' }, muted: { color: C.muted, fontSize: 11, lineHeight: 17 }, smallMuted: { color: C.muted, fontSize: 12 }, bodyText: { color: C.body, fontSize: 12, lineHeight: 18 }, bodyTextDark: { color: '#d8d1c1', fontSize: 12, lineHeight: 18 }, sectionTitle: { color: C.ink, fontSize: 14, fontWeight: '900' }, sectionTitleDark: { color: C.darkText, fontSize: 14, fontWeight: '900' },
  action: { minHeight: 44, minWidth: 92, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.accent, borderRadius: 11, backgroundColor: C.accent, paddingHorizontal: 13 }, actionText: { color: '#ffffff', fontSize: 11, fontWeight: '900' }, actionSecondary: { borderColor: C.line, backgroundColor: C.paper }, actionSecondaryText: { color: C.accent }, actionDanger: { borderColor: '#fecdd3', backgroundColor: '#fff1f2' }, actionSuccess: { borderColor: '#a7f3d0', backgroundColor: '#ecfdf5' }, actionGold: { borderColor: C.gold, backgroundColor: C.gold }, actionGoldText: { color: '#17140d' }, disabled: { opacity: 0.52 },
  notice: { borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, fontSize: 11, lineHeight: 17 }, noticeError: { color: C.red, backgroundColor: C.redBg }, noticeSuccess: { color: C.green, backgroundColor: C.greenBg }, noticeSuccessDark: { color: '#86efac', backgroundColor: 'rgba(16,185,129,0.12)' }, errorText: { color: C.red, fontSize: 12, lineHeight: 18 }, retryAction: { alignSelf: 'flex-start' }, state: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 12 },
  fieldGroup: { gap: 7 }, label: { color: '#555d82', fontSize: 11, fontWeight: '800' }, input: { minHeight: 46, borderWidth: 1, borderColor: '#dfe4f0', borderRadius: 11, backgroundColor: '#f8faff', paddingHorizontal: 12, color: C.ink, fontSize: 13 }, inputDark: { borderColor: 'rgba(255,255,255,0.12)', backgroundColor: C.darkInput, color: C.darkText }, readOnlyField: { minHeight: 46, justifyContent: 'center', borderWidth: 1, borderRadius: 11, paddingHorizontal: 12 }, multiline: { minHeight: 92, paddingTop: 11 }, search: { minHeight: 46, width: '100%', borderWidth: 1, borderColor: C.line, borderRadius: 11, backgroundColor: C.soft, paddingHorizontal: 12, color: C.ink, fontSize: 12 }, select: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderWidth: 1, borderColor: C.line, borderRadius: 11, backgroundColor: C.soft, paddingHorizontal: 12 }, selectText: { flex: 1, color: C.ink, fontSize: 12, fontWeight: '700' }, selectArrow: { color: C.muted, fontSize: 18 },
  pickerList: { overflow: 'hidden', maxHeight: 228, borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.paper }, pickerListDark: { borderColor: C.darkLine, backgroundColor: C.darkInput }, pickerListScroll: { flexGrow: 0 }, pickerOptionDark: { borderColor: 'rgba(255,255,255,0.08)' }, dateTimeButton: { flex: 1, minHeight: 46, justifyContent: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 11, backgroundColor: C.soft, paddingHorizontal: 12 }, dateTimeText: { color: C.ink, fontSize: 12, fontWeight: '700' }, nativePickerWrap: { alignItems: 'flex-start', gap: 8, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 10 }, nativePickerWrapDark: { borderColor: C.darkLine }, nativePicker: { alignSelf: 'stretch' },
  chips: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 2 }, chip: { minHeight: 44, justifyContent: 'center', borderRadius: 10, backgroundColor: '#f2f4fc', paddingHorizontal: 12 }, chipDark: { backgroundColor: 'rgba(255,255,255,0.06)' }, chipActive: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line }, chipActiveDark: { backgroundColor: 'rgba(201,168,94,0.14)', borderWidth: 1, borderColor: C.darkLine }, chipText: { color: C.muted, fontSize: 10, fontWeight: '800' }, chipTextActive: { color: C.accent }, chipTextActiveDark: { color: '#dfc786' }, filterHeader: { gap: 8 },
  sheetOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(12,22,52,0.46)', padding: 12 }, sheetCard: { overflow: 'hidden', borderWidth: 1, borderColor: C.line, borderRadius: 22, backgroundColor: C.paper }, sheetDark: { borderColor: C.darkLine, backgroundColor: C.dark }, sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderBottomWidth: 1, borderColor: '#edf0f7', paddingHorizontal: 17, paddingVertical: 14 }, sheetHeaderDark: { borderColor: 'rgba(255,255,255,0.08)' }, sheetEyebrow: { color: C.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 }, sheetTitle: { marginTop: 4, color: C.ink, fontSize: 17, fontWeight: '900' }, sheetSubtitle: { marginTop: 4, color: C.muted, fontSize: 10, lineHeight: 15 }, sheetBody: { gap: 14, padding: 17 }, sheetFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, borderTopWidth: 1, borderColor: '#edf0f7', padding: 12 }, sheetFooterDark: { borderColor: 'rgba(255,255,255,0.08)' }, pickerOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(12,22,52,0.48)', padding: 18 }, pickerCard: { width: '100%', maxWidth: 460, maxHeight: '72%', borderRadius: 18, backgroundColor: C.paper, padding: 14 }, pickerTitle: { marginBottom: 8, color: C.ink, fontSize: 15, fontWeight: '900' }, pickerOption: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#eef0f7', paddingHorizontal: 9 }, pickerOptionActive: { backgroundColor: C.accentSoft }, pickerOptionText: { color: C.body, fontSize: 12, fontWeight: '700' }, pickerOptionTextActive: { color: C.accent }, pickerCheck: { color: C.accent, fontWeight: '900' },
  imageChoiceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, imagePreview: { width: 66, height: 66, borderRadius: 12, backgroundColor: '#e9edf7' }, imagePlaceholder: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 12, backgroundColor: C.soft }, imagePlaceholderGlyph: { color: C.subtle, fontSize: 25 }, avatarFallback: { width: 70, height: 70, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.accentSoft }, avatarFallbackDark: { width: 44, height: 44, borderColor: C.darkLine, backgroundColor: 'rgba(201,168,94,0.15)' }, avatarFallbackText: { color: C.accent, fontSize: 22, fontWeight: '900' },
  cardActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, borderTopWidth: 1, borderColor: '#edf0f7', paddingTop: 10 }, emptyState: { minHeight: 180, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }, emptyMark: { color: C.accent, fontSize: 27, fontWeight: '900' }, emptyMarkDark: { color: C.gold, fontSize: 27, fontWeight: '900' }, emptyButton: { marginTop: 3 }, artistCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }, artistImage: { width: 70, height: 70, borderRadius: 15, backgroundColor: C.soft },
  chartCard: { gap: 10 }, refreshSmall: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 12 }, refreshGlyph: { color: C.accent, fontSize: 21, fontWeight: '800' }, chartLegend: { flexDirection: 'row', gap: 16 }, legendItem: { color: C.muted, fontSize: 10, fontWeight: '700' }, eventHealth: { gap: 13 }, progressTrack: { height: 8, overflow: 'hidden', borderRadius: 8, backgroundColor: '#eeeaf8' }, progressFill: { height: '100%', borderRadius: 8, backgroundColor: C.accent }, boldValue: { color: C.ink, fontSize: 12, fontWeight: '900' }, recentCard: { gap: 13 }, recentRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: '#edf0f7', paddingTop: 11 }, orderCode: { color: C.accent, fontSize: 11, fontWeight: '900' }, recentValue: { maxWidth: 120, alignItems: 'flex-end', gap: 5 }, orderTotal: { color: C.ink, fontSize: 11, fontWeight: '900' }, orderBadgeText: { overflow: 'hidden', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, fontSize: 9, fontWeight: '800' }, textLink: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 }, textLinkText: { color: C.accent, fontSize: 11, fontWeight: '900' },
  eventCard: { gap: 10 }, eventHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 }, eventPosterThumbnail: { width: 56, height: 70, borderRadius: 9, backgroundColor: C.darkInput }, eventFacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, eventFact: { overflow: 'hidden', borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.06)', color: C.darkMuted, paddingHorizontal: 8, paddingVertical: 6, fontSize: 9, fontWeight: '700' }, inlineHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, smallAdd: { minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: C.darkLine, borderRadius: 10, paddingHorizontal: 10 }, smallAddText: { color: '#dfc786', fontSize: 10, fontWeight: '800' }, formBlockDark: { gap: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.18)', padding: 11 }, removeRow: { minHeight: 44, textAlignVertical: 'center', color: '#fda4af', fontSize: 10, fontWeight: '800' }, twoFields: { flexDirection: 'row', gap: 9 },
  ticketCard: { gap: 11 }, ticketProgressTrack: { height: 6, overflow: 'hidden', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.08)' }, ticketProgressFill: { height: '100%', borderRadius: 6, backgroundColor: C.gold }, ticketPrice: { color: '#dfc786', fontSize: 13, fontWeight: '900' }, revenueTotal: { gap: 2, alignItems: 'flex-end' }, orderCount: { flexGrow: 1, flexBasis: 98, minHeight: 62, justifyContent: 'center', gap: 5, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.035)', padding: 9 }, orderCard: { gap: 11 }, orderDetailBlock: { gap: 4, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.08)', paddingTop: 8 }, orderDetailLabel: { color: C.darkSubtle, fontSize: 9, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase' }, orderItemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 }, fullButton: { alignSelf: 'stretch' }, pendingCount: { gap: 2 }, pendingCountValue: { color: C.accent, fontSize: 26, fontWeight: '900' }, requestCard: { gap: 10 }, requestType: { color: C.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 }, requestPoster: { width: '100%', height: 180, borderRadius: 13, backgroundColor: '#eef0ff' }, requestArtistImage: { width: 88, height: 88, borderRadius: 14, backgroundColor: '#eef0ff' }, requestReview: { gap: 10, borderTopWidth: 1, borderColor: '#edf0f7', paddingTop: 10 }, rejectionNote: { color: '#9f1239', backgroundColor: C.redBg, borderRadius: 10, padding: 10, fontSize: 11, lineHeight: 16 },
  userStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, userCard: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.darkLine, borderRadius: 15, backgroundColor: C.dark, padding: 11 }, userRoleWrap: { maxWidth: 106, alignItems: 'flex-end', gap: 5 }, userRoleText: { color: '#dfc786', fontSize: 10, fontWeight: '900' }, resultsCount: { textAlign: 'center' }, userDetailHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 }, detailField: { gap: 4, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.08)', paddingTop: 10 }, roleOption: { gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 13, padding: 12 }, roleOptionActive: { borderColor: C.gold, backgroundColor: 'rgba(201,168,94,0.1)' }, roleActiveBadge: { color: '#17140d', backgroundColor: C.gold, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4, fontSize: 9, fontWeight: '900' },
  profileHero: { flexDirection: 'row', alignItems: 'center', gap: 13 }, profileAvatar: { width: 62, height: 62, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: C.accent }, profileAvatarText: { color: 'white', fontSize: 19, fontWeight: '900' }, rolePillProfile: { alignSelf: 'flex-start', overflow: 'hidden', marginTop: 4, borderRadius: 9, backgroundColor: C.accentSoft, color: C.accent, paddingHorizontal: 8, paddingVertical: 4, fontSize: 9, fontWeight: '900' }, formAction: { alignSelf: 'flex-start' },
  scannerCard: { gap: 13 }, scannerHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 }, scannerMark: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: C.accentSoft }, scannerMarkText: { color: C.accent, fontSize: 20, fontWeight: '900' }, cameraFrame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: '#101a35' }, scanGuide: { width: 185, height: 185 }, scanCornerTopLeft: { position: 'absolute', top: 0, left: 0, width: 30, height: 30, borderTopWidth: 3, borderLeftWidth: 3, borderColor: '#ffffff' }, scanCornerTopRight: { position: 'absolute', top: 0, right: 0, width: 30, height: 30, borderTopWidth: 3, borderRightWidth: 3, borderColor: '#ffffff' }, scanCornerBottomLeft: { position: 'absolute', bottom: 0, left: 0, width: 30, height: 30, borderBottomWidth: 3, borderLeftWidth: 3, borderColor: '#ffffff' }, scanCornerBottomRight: { position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderBottomWidth: 3, borderRightWidth: 3, borderColor: '#ffffff' }, cameraControls: { position: 'absolute', left: 10, right: 10, bottom: 12, flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, cameraControl: { minHeight: 40, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', borderRadius: 11, backgroundColor: 'rgba(12,22,52,0.75)', paddingHorizontal: 11 }, cameraControlText: { color: '#fff', fontSize: 10, fontWeight: '800' }, cameraOff: { minHeight: 230, alignItems: 'center', justifyContent: 'center', gap: 11, borderRadius: 15, backgroundColor: '#f8f9ff', padding: 18 }, cameraOffMark: { color: C.accent, fontSize: 38 }, scanError: { alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#fecdd3', borderRadius: 14, backgroundColor: C.redBg, padding: 13 }, scanErrorTitle: { color: '#9f1239', fontSize: 13, fontWeight: '900' }, scanErrorText: { color: '#881337', fontSize: 11, lineHeight: 17, textAlign: 'center' }, scanResult: { gap: 12, borderWidth: 1, borderColor: '#bbf7d0', borderRadius: 15, backgroundColor: '#ffffff', padding: 13 }, scanSuccessTitle: { flexDirection: 'row', alignItems: 'center', gap: 10 }, scanSuccessMark: { width: 44, height: 44, textAlign: 'center', textAlignVertical: 'center', overflow: 'hidden', borderRadius: 14, backgroundColor: C.greenBg, color: C.green, fontSize: 23, fontWeight: '900' }, scanSuccessEyebrow: { color: '#555bc3', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 }, scanFacts: { flexDirection: 'row', gap: 9 }, scanFact: { flex: 1, minWidth: 0, gap: 4, borderRadius: 10, backgroundColor: '#f8f9ff', padding: 10 }, ticketQuantity: { color: C.ink, borderRadius: 8, backgroundColor: '#eef0fb', paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, fontWeight: '900' }, checkinNote: { color: C.green, borderRadius: 10, backgroundColor: C.greenBg, padding: 10, fontSize: 10, lineHeight: 15 },
});

// Legacy dark-screen variants are mapped here to the light website admin theme.
const styles = {
  ...baseStyles,
  surface: { ...baseStyles.surface, shadowColor: '#434e8c', shadowOpacity: 0.045, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  darkEyebrow: { color: C.highlight },
  surfaceDark: { borderColor: C.line, backgroundColor: C.paper },
  bodyTextDark: { color: C.body, fontSize: 12, lineHeight: 18 },
  noticeSuccessDark: { color: C.green, backgroundColor: C.greenBg },
  actionGold: { borderColor: C.accent, backgroundColor: C.accent },
  actionGoldText: { color: '#ffffff' },
  input: { ...baseStyles.input, borderColor: '#e3e6f1', backgroundColor: '#fbfcff' },
  inputDark: { borderColor: '#e3e6f1', backgroundColor: C.darkInput, color: C.darkText },
  label: { ...baseStyles.label, color: '#535b7a' },
  search: { ...baseStyles.search, borderColor: '#e3e6f1', backgroundColor: '#fbfcff' },
  pickerListDark: { borderColor: C.line, backgroundColor: C.paper },
  pickerOptionDark: { borderColor: '#edf0f7' },
  chipDark: { backgroundColor: '#f8f9fd' },
  chipActiveDark: { backgroundColor: C.accentSoft, borderWidth: 1, borderColor: '#c9c7f5' },
  chipTextActiveDark: { color: C.highlight },
  sheetDark: { borderColor: C.line, backgroundColor: C.paper },
  sheetHeaderDark: { borderColor: '#edf0f7' },
  sheetFooterDark: { borderColor: '#edf0f7' },
  avatarFallbackDark: { width: 44, height: 44, borderColor: C.line, backgroundColor: C.accentSoft },
  emptyMarkDark: { color: C.highlight, fontSize: 27, fontWeight: '900' as const },
  eventFact: { overflow: 'hidden' as const, borderRadius: 9, backgroundColor: '#f8f9fd', color: C.muted, paddingHorizontal: 8, paddingVertical: 6, fontSize: 9, fontWeight: '700' as const },
  smallAddText: { color: C.highlight, fontSize: 10, fontWeight: '800' as const },
  formBlockDark: { gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: 13, backgroundColor: '#fafbff', padding: 11 },
  ticketProgressTrack: { height: 6, overflow: 'hidden' as const, borderRadius: 6, backgroundColor: '#e9ebf5' },
  ticketProgressFill: { height: '100%' as const, borderRadius: 6, backgroundColor: C.accent },
  ticketPrice: { color: C.highlight, fontSize: 13, fontWeight: '900' as const },
  orderCount: { flexGrow: 1, flexBasis: 98, minHeight: 62, justifyContent: 'center' as const, gap: 5, borderRadius: 11, backgroundColor: '#f8f9fd', padding: 9 },
  orderDetailBlock: { gap: 4, borderTopWidth: 1, borderColor: C.line, paddingTop: 8 },
  userCard: { minHeight: 74, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: 15, backgroundColor: C.paper, padding: 11 },
  userRoleText: { color: C.highlight, fontSize: 10, fontWeight: '900' as const },
  detailField: { gap: 4, borderTopWidth: 1, borderColor: C.line, paddingTop: 10 },
  roleOption: { gap: 6, borderWidth: 1, borderColor: '#edf0f7', borderRadius: 13, padding: 12 },
  roleOptionActive: { borderColor: '#8b80e6', backgroundColor: '#f2f1ff' },
  roleActiveBadge: { color: '#ffffff', backgroundColor: C.accent, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4, fontSize: 9, fontWeight: '900' as const },
};
