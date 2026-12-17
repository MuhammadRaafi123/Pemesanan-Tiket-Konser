import { useLocalSearchParams } from 'expo-router';
import { AdminScreen } from '@/components/mobile/AdminScreens';

export default function AdminSectionRoute() {
  const { section } = useLocalSearchParams<{ section: string }>();
  return <AdminScreen section={Array.isArray(section) ? section[0] : section} />;
}
