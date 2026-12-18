import { router, Stack, usePathname } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { getAuthUser, isAuthRestored, isAuthenticated, subscribeAuth } from '@/components/mobile/api';
import { TixoraSplashOverlay } from '@/components/mobile/TixoraSplashOverlay';

const ADMIN_ROLES = new Set(['staff', 'admin', 'super_admin']);

if (Platform.OS !== 'web') {
  void ExpoSplashScreen.preventAutoHideAsync().catch(() => undefined);
}

export default function RootLayout() {
  const pathname = usePathname();
  const [splashComplete, setSplashComplete] = useState(false);
  const authRestored = useSyncExternalStore(subscribeAuth, isAuthRestored, () => false);
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const user = useSyncExternalStore(subscribeAuth, getAuthUser, () => null);
  const inAdminWorkspace =
    pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/forgot-password';
  const adminOutsideWorkspace = authRestored && authenticated && ADMIN_ROLES.has(user?.role || '') && !inAdminWorkspace;

  useEffect(() => {
    if (adminOutsideWorkspace) router.replace('/admin' as never);
  }, [adminOutsideWorkspace]);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style={splashComplete ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#f2effb' } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="events/[id]" />
        <Stack.Screen name="artists/[id]" />
        <Stack.Screen name="[...rest]" />
      </Stack>
      {(!authRestored && Platform.OS !== 'web') || adminOutsideWorkspace ? <View style={styles.routeGate}><ActivityIndicator color="#4f46e5" /><Text style={styles.routeGateText}>Membuka dashboard...</Text></View> : null}
      <TixoraSplashOverlay onComplete={() => setSplashComplete(true)} />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  routeGate: { ...StyleSheet.absoluteFill, zIndex: 10, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#f2effb' },
  routeGateText: { color: '#687395', fontSize: 12, fontWeight: '700' },
});
