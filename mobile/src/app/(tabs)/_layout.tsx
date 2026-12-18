import { router, Slot, usePathname } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getAuthStorageError, getAuthUser, isAuthRestored, isAuthenticated, subscribeAuth } from '@/components/mobile/api';
import { useResponsiveLayout } from '@/components/mobile/useResponsiveLayout';

const publicTabs = [
  { label: 'Beranda', href: '/', icon: 'home' },
  { label: 'Event', href: '/explore', icon: 'event' },
  { label: 'Artis', href: '/artists', icon: 'artist' },
] as const;

const customerTabs = [
  ...publicTabs,
  { label: 'Akun', href: '/account', icon: 'account' },
  { label: 'Tiket', href: '/tickets', icon: 'ticket' },
  { label: 'Pesanan', href: '/orders', icon: 'orders' },
] as const;

type Tab = (typeof customerTabs)[number];
type TabIconName = Tab['icon'];

function NavigationTab({ tab, selected, onPress }: { tab: Tab; selected: boolean; onPress: () => void }) {
  const [selection] = useState(() => new Animated.Value(selected ? 1 : 0));
  const [interaction] = useState(() => new Animated.Value(0));
  const hovered = useRef(false);

  useEffect(() => {
    Animated.spring(selection, { toValue: selected ? 1 : 0, useNativeDriver: false, damping: 18, stiffness: 190 }).start();
  }, [selected, selection]);

  const animateInteraction = (toValue: number) => {
    Animated.spring(interaction, { toValue, useNativeDriver: false, damping: 14, stiffness: 260 }).start();
  };

  const activeScale = selection.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const interactionScale = interaction.interpolate({ inputRange: [-1, 0, 1], outputRange: [.96, 1, 1.06] });
  const interactionY = interaction.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 0, -2] });

  return <Pressable
    accessibilityRole="tab"
    accessibilityState={{ selected }}
    onPress={onPress}
    onHoverIn={() => { hovered.current = true; animateInteraction(1); }}
    onHoverOut={() => { hovered.current = false; animateInteraction(0); }}
    onPressIn={() => animateInteraction(-1)}
    onPressOut={() => animateInteraction(hovered.current ? 1 : 0)}
    style={styles.tabPressable}
  >
    <Animated.View style={[styles.tab, { transform: [{ scale: interactionScale }, { translateY: interactionY }] }]}>
      <Animated.View pointerEvents="none" style={[styles.tabSelectedBackground, {
        opacity: selection,
        transform: [{ scale: selection.interpolate({ inputRange: [0, 1], outputRange: [.86, 1] }) }],
      }]} />
      <Animated.View style={{ transform: [{ scale: activeScale }] }}>
        <TabIcon name={tab.icon} color={selected ? '#6d28d9' : '#777087'} />
      </Animated.View>
      <Text style={[styles.label, selected && styles.labelSelected]}>{tab.label}</Text>
    </Animated.View>
  </Pressable>;
}

function TabIcon({ name, color }: { name: TabIconName; color: string }) {
  const paths: Record<TabIconName, string> = {
    home: 'M3 10.5 12 3l9 7.5 M5 9.5V21h14V9.5 M9 21v-7h6v7',
    event: 'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2 M8 18h2',
    artist: 'M20 21a8 8 0 0 0-16 0 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
    account: 'M20 21a8 8 0 0 0-16 0 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
    ticket: 'M2 9a3 3 0 0 1 0 6v5h20v-5a3 3 0 0 1 0-6V4H2z M13 4v2 M13 10v2 M13 16v2',
    orders: 'M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5',
  };

  return <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
    <Path d={paths[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>;
}

export default function TabsLayout() {
  const pathname = usePathname();
  const activePath = pathname.replace(/\/$/, '') || '/';
  const authRestored = useSyncExternalStore(subscribeAuth, isAuthRestored, () => false);
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const authUser = useSyncExternalStore(subscribeAuth, getAuthUser, () => null);
  const authStorageError = useSyncExternalStore(subscribeAuth, getAuthStorageError, () => null);
  const { bottomInset, insets, gutter } = useResponsiveLayout();
  const isCustomer = authenticated && authUser?.role === 'customer';
  const tabs = isCustomer ? customerTabs : publicTabs;

  useEffect(() => {
    if (!authRestored) return;
    const isCustomerRoute = activePath === '/orders' || activePath.startsWith('/orders/') || activePath === '/tickets' || activePath.startsWith('/tickets/');
    if (isCustomerRoute && !isCustomer) {
      router.replace(authenticated ? '/account' as never : '/login' as never);
    }
  }, [activePath, authRestored, authenticated, isCustomer]);

  if (!authRestored) return <View style={styles.loadingRoot}><ActivityIndicator color="#6d28d9" /></View>;

  return <View style={styles.root}>
    <View style={styles.content}>
      <Slot />
    </View>
    <View style={[
      styles.navSafeArea,
      {
        paddingBottom: Math.max(bottomInset, 10),
        paddingLeft: Math.max(gutter, insets.left),
        paddingRight: Math.max(gutter, insets.right),
      },
    ]}>
      {authStorageError ? <Text style={styles.authStorageError}>{authStorageError}</Text> : null}
      <View style={styles.navBar}>
        {tabs.map((tab) => {
          const selected = activePath === tab.href || (tab.href === '/' && activePath === '/home') || (tab.href !== '/' && activePath.startsWith(`${tab.href}/`));

          return <NavigationTab
            key={tab.href}
            tab={tab}
            selected={selected}
            onPress={() => router.replace((tab.href === '/' && isAuthenticated() ? '/home' : tab.href) as never)}
          />;
        })}
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f2effb' },
  loadingRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f2effb' },
  content: { flex: 1 },
  navSafeArea: {
    backgroundColor: '#f2effb',
    paddingTop: 6,
  },
  authStorageError: { color: '#b42318', fontSize: 11, textAlign: 'center', marginBottom: 6 },
  navBar: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#e9e4f0',
    borderRadius: 20,
    backgroundColor: '#ffffff',
    shadowColor: '#201536',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  tabPressable: {
    flex: 1,
    minWidth: 44,
  },
  tab: {
    position: 'relative',
    minHeight: 48,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
    borderRadius: 15,
  },
  tabSelectedBackground: {
    ...StyleSheet.absoluteFill,
    borderRadius: 15,
    backgroundColor: '#f0ebff',
  },
  label: { color: '#5d566f', fontSize: 11, fontWeight: '700' },
  labelSelected: { color: '#5b21b6', fontWeight: '900' },
});
