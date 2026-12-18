import type { BadgeTone } from '@/components/ui/AdminPrimitives';

export type AdminRole = 'staff' | 'admin' | 'super_admin';
export type AdminSection =
  | 'dashboard'
  | 'artists'
  | 'events'
  | 'orders'
  | 'tickets'
  | 'scan'
  | 'requests'
  | 'users'
  | 'profile';

export const ADMIN_ROLES: AdminRole[] = ['staff', 'admin', 'super_admin'];
export const STAFF_SECTIONS: string[] = [
  'dashboard',
  'artists',
  'catalog',
  'events',
  'orders',
  'scan',
  'profile',
];

export const ROLE_LABEL: Record<string, string> = {
  customer: 'Pelanggan',
  staff: 'Petugas',
  admin: 'Admin',
  super_admin: 'Super admin',
};

export function roleLabel(role?: string) {
  return ROLE_LABEL[role || ''] || 'Admin';
}

export const ORDER_STATUS_META: Record<string, { label: string; shortLabel: string; tone: BadgeTone }> = {
  paid: { label: 'Dibayar', shortLabel: 'Dibayar', tone: 'emerald' },
  pending: { label: 'Menunggu pembayaran', shortLabel: 'Menunggu', tone: 'amber' },
  rejected: { label: 'Ditolak', shortLabel: 'Ditolak', tone: 'rose' },
  cancelled: { label: 'Dibatalkan', shortLabel: 'Batal', tone: 'slate' },
};

export const BASE_GENRES = [
  { id: 'pop', label: 'Pop', terms: ['pop'] },
  { id: 'rock', label: 'Rock & Indie', terms: ['rock', 'indie'] },
  { id: 'kpop', label: 'K-Pop', terms: ['k-pop', 'kpop', 'korean'] },
  { id: 'hiphop', label: 'Hip-Hop & Rap', terms: ['hip-hop', 'hip hop', 'hiphop', 'rap'] },
  { id: 'rnb', label: 'R&B & Soul', terms: ['r&b', 'rnb', 'rhythm and blues', 'soul'] },
  { id: 'edm', label: 'EDM & Electronic', terms: ['edm', 'electronic', 'dance'] },
  { id: 'jazz', label: 'Jazz & Blues', terms: ['jazz', 'blues'] },
  { id: 'metal', label: 'Metal & Punk', terms: ['metal', 'punk', 'hardcore'] },
  { id: 'folk', label: 'Folk & Country', terms: ['folk', 'country', 'bluegrass'] },
  { id: 'reggae', label: 'Reggae', terms: ['reggae', 'ska', 'dancehall'] },
  { id: 'classical', label: 'Klasik', terms: ['classical', 'klasik', 'orchestra', 'orchestral'] },
  { id: 'dangdut', label: 'Dangdut', terms: ['dangdut'] },
  { id: 'festival', label: 'Festival', terms: ['festival'] },
] as const;

export function matchesGenreValue(value: string, genreId: string) {
  const normalized = value.toLocaleLowerCase('id');
  const def = BASE_GENRES.find((item) => item.id === genreId);
  const terms = def ? def.terms : [genreId.toLocaleLowerCase('id')];
  return terms.some((term) => normalized.includes(term));
}

export function formatAdminDate(value?: string | null, withTime = false) {
  if (!value) return 'Tanggal tidak tersedia';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(
    'id-ID',
    withTime
      ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: 'numeric', month: 'short', year: 'numeric' },
  ).format(parsed);
}

export function formatLongDate(value?: string | null) {
  if (!value) return 'Tidak tersedia';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function dateTimeForInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const part = (name: string) => parts.find((item) => item.type === name)?.value || '00';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

export function toJakartaIso(value: string) {
  const result = new Date(`${value}:00+07:00`);
  if (Number.isNaN(result.getTime())) {
    throw new Error('Tanggal dan waktu event tidak valid.');
  }
  return result.toISOString();
}
