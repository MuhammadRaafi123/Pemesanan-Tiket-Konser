import { useEffect, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
import { router, Slot, usePathname } from 'expo-router';
import { getAuthUser, isAuthRestored, isAuthenticated, setAuthSession, subscribeAuth } from '@/components/mobile/api';
import { useResponsiveLayout } from '@/components/mobile/useResponsiveLayout';
import { Text } from '@/components/ui/AdminPrimitives';
import { AdminIcon, type AdminIconName } from '@/components/ui/AppIcons';
import { AdminTheme, Radii } from '@/theme/designSystem';
import { ADMIN_ROLES, STAFF_SECTIONS, roleLabel, type AdminRole, type AdminSection } from './adminHelpers';

const C = AdminTheme.colors;

const ADMIN_FONTS = {
  PlusJakartaSans_200ExtraLight,
  PlusJakartaSans_300Light,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
};

type NavItem = { section: AdminSection; label: string; icon: AdminIconName };

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Ringkasan',
    items: [{ section: 'dashboard', label: 'Dashboard', icon: 'layoutDashboard' }],
  },
  {
    label: 'Operasional',
    items: [
      { section: 'artists', label: 'Artis', icon: 'mic' },
      { section: 'events', label: 'Event', icon: 'music' },
      { section: 'orders', label: 'Kelola pesanan', icon: 'barChart' },
      { section: 'tickets', label: 'Tiket', icon: 'ticket' },
      { section: 'scan', label: 'Scan tiket', icon: 'scanLine' },
    ],
  },
  {
    label: 'Manajemen akses',
    items: [{ section: 'users', label: 'Pengguna', icon: 'users' }],
  },
  {
    label: 'Persetujuan',
    items: [{ section: 'requests', label: 'Permintaan staff', icon: 'clipboardCheck' }],
  },
];

export function useAdminAuth() {
  const restored = useSyncExternalStore(subscribeAuth, isAuthRestored, () => false);
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const user = useSyncExternalStore(subscribeAuth, getAuthUser, () => null);
  return {
    restored,
    authenticated,
    user,
    isAdmin: Boolean(authenticated && user && ADMIN_ROLES.includes(user.role as AdminRole)),
  };
}

export function AdminLayout() {
  const [fontsLoaded] = useFonts(ADMIN_FONTS);
  const path = usePathname();
  const { width, topInset, bottomInset, gutter, isNarrow, isDesktop } = useResponsiveLayout();
  const { restored, authenticated, user, isAdmin } = useAdminAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const role = user?.role || 'admin';
  const rawSection = path.split('/')[2] || 'dashboard';
  const section = rawSection === 'catalog' ? 'artists' : rawSection;
  const hasAccess = role !== 'staff' || STAFF_SECTIONS.includes(rawSection);
  const currentItem = NAV_GROUPS.flatMap((group) => group.items).find((item) => item.section === section);
  const currentLabel =
    section === 'profile'
      ? 'Profil akun'
      : currentItem
        ? role === 'super_admin' && currentItem.section === 'users'
          ? 'Pengguna & Role'
          : currentItem.label
        : 'Dashboard';

  useEffect(() => {
    if (!restored) return;
    if (!authenticated || !isAdmin) {
      router.replace(authenticated ? ('/home' as never) : (`/login?redirect=${encodeURIComponent(path)}` as never));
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
    return (
      <View style={s.gate}>
        <ActivityIndicator color={C.primary} />
        <Text style={s.gateText}>Memeriksa akses admin...</Text>
      </View>
    );
  }

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => role !== 'staff' || STAFF_SECTIONS.includes(item.section)),
  })).filter((group) => group.items.length > 0);

  const navigateTo = (href: string) => {
    setMenuOpen(false);
    router.replace(href as never);
  };

  const renderSidebarContent = (isCollapsed: boolean, onCloseDrawer?: () => void) => (
    <View style={[s.sidebarInner, !onCloseDrawer && { paddingTop: Math.max(topInset, 8) }]}>
      <View style={[s.sidebarHeader, isCollapsed && s.sidebarHeaderCollapsed]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Tixora admin"
          onPress={() => navigateTo('/admin')}
          style={[s.brandBtn, isCollapsed && s.brandBtnCollapsed]}
        >
          <View style={s.logoFrame}>
            <Image
              source={require('@/assets/images/tixora-logo.png')}
              style={s.logoImg}
              resizeMode="contain"
            />
          </View>
          {!isCollapsed ? (
            <View style={s.flexOne}>
              <Text style={s.brandName}>Tixora</Text>
              <Text numberOfLines={1} style={s.brandRole}>
                {roleLabel(role)} workspace
              </Text>
            </View>
          ) : null}
        </Pressable>

        {onCloseDrawer ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup menu"
            onPress={onCloseDrawer}
            style={s.iconSquareBtn}
          >
            <AdminIcon name="x" size={18} color={C.body} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            accessibilityState={{ expanded: !isCollapsed }}
            onPress={() => setCollapsed((v) => !v)}
            style={s.iconSquareBtn}
          >
            <View style={isCollapsed ? s.rotate180 : undefined}>
              <AdminIcon name="chevronLeft" size={16} color={C.body} />
            </View>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={s.navList} showsVerticalScrollIndicator={false}>
        {groups.map((group) => (
          <View key={group.label} style={s.navGroup}>
            {!isCollapsed ? <Text style={s.navGroupLabel}>{group.label}</Text> : null}
            {group.items.map((item) => {
              const active = item.section === section || (item.section === 'dashboard' && section === '');
              const displayLabel =
                role === 'super_admin' && item.section === 'users' ? 'Pengguna & Role' : item.label;
              return (
                <Pressable
                  key={item.section}
                  accessibilityRole="link"
                  accessibilityLabel={displayLabel}
                  accessibilityState={{ selected: active }}
                  onPress={() => navigateTo(item.section === 'dashboard' ? '/admin' : `/admin/${item.section}`)}
                  style={[s.navItem, isCollapsed && s.navItemCollapsed, active && s.navItemActive]}
                >
                  <View style={[s.navIconBox, active && s.navIconBoxActive]}>
                    <AdminIcon
                      name={item.icon}
                      size={18}
                      color={active ? C.primaryDark : C.bodySecondary}
                    />
                  </View>
                  {!isCollapsed ? (
                    <Text numberOfLines={1} style={[s.navText, active && s.navTextActive]}>
                      {displayLabel}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <View style={[s.sidebarFooter, { paddingBottom: Math.max(bottomInset, 12) }]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Buka profil ${role === 'staff' ? 'petugas' : 'admin'} ${user?.name || ''}`}
          accessibilityState={{ selected: section === 'profile' }}
          onPress={() => navigateTo('/admin/profile')}
          style={[
            s.profileCard,
            isCollapsed && s.profileCardCollapsed,
            section === 'profile' && s.profileCardActive,
          ]}
        >
          <View style={s.avatarBadge}>
            <Text style={s.avatarBadgeText}>{user?.name?.trim().charAt(0).toUpperCase() || 'A'}</Text>
          </View>
          {!isCollapsed ? (
            <View style={s.flexOne}>
              <Text numberOfLines={1} style={s.profileName}>
                {user?.name || 'Admin'}
              </Text>
              <Text numberOfLines={1} style={s.profileEmail}>
                {user?.email}
              </Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Keluar dari dashboard admin"
          disabled={logoutBusy}
          onPress={() => void logout()}
          style={[s.logoutBtn, isCollapsed && s.logoutBtnCollapsed]}
        >
          <AdminIcon name="logOut" size={16} color={C.rose} />
          {!isCollapsed ? (
            <Text style={s.logoutText}>{logoutBusy ? 'Keluar...' : 'Keluar'}</Text>
          ) : null}
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={[s.root, isDesktop && s.rootRow]}>
      {isDesktop ? (
        <View style={[s.desktopSidebar, collapsed && s.desktopSidebarCollapsed]}>
          {renderSidebarContent(collapsed)}
        </View>
      ) : null}

      <View style={s.mainCol}>
        {!isDesktop ? (
          <View
            style={[
              s.topBar,
              { paddingTop: Math.max(topInset, 10), paddingHorizontal: Math.max(gutter - 4, 14) },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buka menu navigasi"
              accessibilityState={{ expanded: menuOpen }}
              onPress={() => setMenuOpen(true)}
              style={s.menuBtn}
            >
              <AdminIcon name="menu" size={17} color={C.primaryDark} />
              <Text style={s.menuBtnText}>Menu</Text>
            </Pressable>

            <View style={s.brandLockup}>
              <Image
                source={require('@/assets/images/tixora-logo.png')}
                style={[s.topBarLogo, isNarrow && s.topBarLogoNarrow]}
                resizeMode="contain"
              />
              <Text numberOfLines={1} style={s.topBarTitle}>
                {currentLabel}
              </Text>
            </View>

            <View style={s.rolePill}>
              <Text style={s.rolePillText}>{roleLabel(role)}</Text>
            </View>
          </View>
        ) : null}

        {logoutError ? (
          <Text accessibilityRole="alert" style={s.logoutError}>
            {logoutError}
          </Text>
        ) : null}

        <View style={s.slot}>
          <Slot />
        </View>
      </View>

      {!isDesktop ? (
        <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
          <View style={s.drawerRoot}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup menu admin"
              onPress={() => setMenuOpen(false)}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                s.drawerPanel,
                { paddingTop: Math.max(topInset, 12), width: Math.min(width - 48, 300) },
              ]}
            >
              {renderSidebarContent(false, () => setMenuOpen(false))}
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.canvas },
  rootRow: { flexDirection: 'row' },
  flexOne: { flex: 1, minWidth: 0 },
  gate: {
    flex: 1,
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.canvas,
  },
  gateText: { color: C.bodySecondary, fontSize: 12, fontWeight: '600' },
  desktopSidebar: {
    width: 256,
    borderRightWidth: 1,
    borderRightColor: C.borderStrong,
    backgroundColor: C.surface,
    ...(AdminTheme.shadow.panel ?? {}),
  },
  desktopSidebarCollapsed: { width: 82 },
  mainCol: { flex: 1, minWidth: 0 },
  slot: { flex: 1, minHeight: 0 },
  topBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.borderStrong,
    backgroundColor: C.surface,
    paddingBottom: 10,
  },
  menuBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: Radii.md,
    backgroundColor: C.surface,
    paddingHorizontal: 12,
  },
  menuBtnText: { color: C.primaryDark, fontSize: 12, fontWeight: '700' },
  brandLockup: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  topBarLogo: { width: 56, height: 28 },
  topBarLogoNarrow: { width: 42, height: 22 },
  topBarTitle: { flexShrink: 1, color: C.ink, fontSize: 13, fontWeight: '800' },
  rolePill: {
    borderRadius: Radii.pill,
    backgroundColor: C.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  rolePillText: {
    color: C.primaryDark,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  logoutError: {
    backgroundColor: C.roseBg,
    color: C.rose,
    padding: 10,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  drawerRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(10, 27, 51, 0.45)',
  },
  drawerPanel: {
    flex: 1,
    maxWidth: 300,
    backgroundColor: C.surface,
    borderRightWidth: 1,
    borderRightColor: C.borderStrong,
  },
  sidebarInner: { flex: 1 },
  sidebarHeader: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.borderDivider,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sidebarHeaderCollapsed: {
    flexDirection: 'column',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  brandBtn: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandBtnCollapsed: { flex: 0, justifyContent: 'center' },
  logoFrame: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: C.primaryTint,
    borderWidth: 1,
    borderColor: '#e2e0fc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: { width: 32, height: 22 },
  brandName: { color: C.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  brandRole: {
    marginTop: 2,
    color: C.bodySecondary,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  iconSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotate180: { transform: [{ rotate: '180deg' }] },
  navList: { paddingHorizontal: 12, paddingVertical: 16, gap: 18 },
  navGroup: { gap: 4 },
  navGroupLabel: {
    marginBottom: 4,
    paddingHorizontal: 10,
    color: C.bodySecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  navItem: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  navItemCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  navItemActive: {
    backgroundColor: C.primarySoft,
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
  },
  navIconBox: {
    width: 34,
    height: 34,
    borderRadius: Radii.xs + 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconBoxActive: {
    backgroundColor: C.surface,
    ...(AdminTheme.shadow.panel ?? {}),
  },
  navText: { flex: 1, color: C.body, fontSize: 13, fontWeight: '600' },
  navTextActive: { color: C.primaryDark, fontWeight: '700' },
  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: C.borderDivider,
    padding: 12,
    gap: 8,
  },
  profileCard: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: Radii.md,
    backgroundColor: C.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  profileCardCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  profileCardActive: {
    borderColor: C.primaryBorder,
    backgroundColor: C.primarySoft,
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
  },
  avatarBadge: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadgeText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  profileName: { color: C.ink, fontSize: 12, fontWeight: '700' },
  profileEmail: { marginTop: 2, color: C.bodySecondary, fontSize: 11 },
  logoutBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
  },
  logoutBtnCollapsed: { justifyContent: 'center', paddingHorizontal: 0 },
  logoutText: { color: C.rose, fontSize: 12, fontWeight: '700' },
});
