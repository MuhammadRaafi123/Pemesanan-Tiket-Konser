import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { GenericPage } from '@/components/mobile/AppScreen';

export default function WebsitePage() {
  const pathname = usePathname();
  const isProfilePath = pathname.replace(/\/$/, '').toLocaleLowerCase() === '/profile';

  useEffect(() => {
    if (isProfilePath) router.replace('/(tabs)/profile' as never);
  }, [isProfilePath]);

  if (isProfilePath) return <View style={styles.redirecting}><ActivityIndicator color="#6262d8" /></View>;
  return <GenericPage />;
}

const styles = StyleSheet.create({
  redirecting: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f7f8fc' },
});
