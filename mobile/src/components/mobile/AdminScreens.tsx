import { router } from 'expo-router';
import { AdminArtistsScreen } from '@/components/admin/AdminArtistsScreen';
import { AdminDashboardScreen } from '@/components/admin/AdminDashboardScreen';
import { AdminEventsScreen } from '@/components/admin/AdminEventsScreen';
import { AdminOrdersScreen } from '@/components/admin/AdminOrdersScreen';
import { AdminProfileScreen } from '@/components/admin/AdminProfileScreen';
import { AdminRequestsScreen } from '@/components/admin/AdminRequestsScreen';
import { AdminScanScreen } from '@/components/admin/AdminScanScreen';
import { AdminLayout, useAdminAuth } from '@/components/admin/AdminShell';
import { AdminTicketsScreen } from '@/components/admin/AdminTicketsScreen';
import { AdminUsersScreen } from '@/components/admin/AdminUsersScreen';
import { AdminButton, PageFrame } from '@/components/ui/AdminPrimitives';

export { AdminLayout };

export function AdminScreen({ section }: { section: string }) {
  const { user } = useAdminAuth();
  if (!user) return null;

  if (section === 'dashboard' || section === '') return <AdminDashboardScreen />;
  if (section === 'artists' || section === 'catalog') {
    return <AdminArtistsScreen isStaff={user.role === 'staff'} />;
  }
  if (section === 'events') return <AdminEventsScreen isStaff={user.role === 'staff'} />;
  if (section === 'orders') return <AdminOrdersScreen role={user.role} />;
  if (section === 'tickets') return <AdminTicketsScreen />;
  if (section === 'scan') return <AdminScanScreen />;
  if (section === 'requests') return <AdminRequestsScreen />;
  if (section === 'users') return <AdminUsersScreen currentUser={user} />;
  if (section === 'profile') return <AdminProfileScreen />;

  return (
    <PageFrame
      eyebrow="Admin"
      title="Halaman tidak ditemukan"
      subtitle="Halaman admin ini tidak tersedia."
    >
      <AdminButton
        label="Kembali ke dashboard"
        variant="gradient"
        onPress={() => router.replace('/admin' as never)}
      />
    </PageFrame>
  );
}
