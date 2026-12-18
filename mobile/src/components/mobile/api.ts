import { Platform } from 'react-native';
import Constants from 'expo-constants';

function getLocalApiUrl() {
  if (Platform.OS === 'web') {
    const hostname = typeof window === 'undefined' ? 'localhost' : window.location.hostname;
    return `http://${hostname}:5000/api`;
  }

  const packagerHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (packagerHost && packagerHost !== 'localhost' && packagerHost !== '127.0.0.1') {
    return `http://${packagerHost}:5000/api`;
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api';
}

function isLoopbackHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return host === 'localhost' || host === '::1' || host === '0.0.0.0' || host.startsWith('127.');
}

function isIpAddress(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, '');
  const octets = host.split('.');
  if (octets.length === 4 && octets.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)) return true;
  return host.includes(':') && /^[\da-f:]+$/i.test(host);
}

function isPrivateLanHost(hostname: string) {
  const host = hostname.replace(/^\[|\]$/g, '');
  const octets = host.split('.').map(Number);
  if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return octets[0] === 10 ||
    (octets[0] === 192 && octets[1] === 168) ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31);
}

function getPackagerHost() {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;
  try {
    const hostname = new URL(hostUri.includes('://') ? hostUri : `http://${hostUri}`).hostname;
    return isIpAddress(hostname) && !isLoopbackHost(hostname) ? hostname.replace(/^\[|\]$/g, '') : null;
  } catch {
    return null;
  }
}

function resolveApiBase() {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!configuredUrl) return getLocalApiUrl().replace(/\/$/, '');

  try {
    const url = new URL(configuredUrl);
    if (Platform.OS === 'web') {
      const currentHost = typeof window === 'undefined' ? 'localhost' : window.location.hostname;
      if (isLoopbackHost(url.hostname) || (isPrivateLanHost(url.hostname) && isPrivateLanHost(currentHost))) {
        url.hostname = currentHost;
      }
    } else if (isLoopbackHost(url.hostname) || isPrivateLanHost(url.hostname)) {
      const packagerHost = getPackagerHost();
      if (packagerHost) url.hostname = packagerHost;
      else if (isLoopbackHost(url.hostname) && Platform.OS === 'android') url.hostname = '10.0.2.2';
    }
    return url.toString().replace(/\/$/, '');
  } catch {
    return configuredUrl.replace(/\/$/, '');
  }
}

export const API_BASE = resolveApiBase();

const AUTH_TOKEN_KEY = 'tixora_auth_token';
const AUTH_USER_KEY = 'tixora_auth_user';
let authToken: string | null = null;
let authUser: AuthUser | null = null;
let authRestored = false;
let authStorageError: string | null = null;
const authListeners = new Set<() => void>();

function notifyAuthListeners() {
  authListeners.forEach((listener) => listener());
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Kesalahan penyimpanan sesi yang tidak diketahui.';
}

function restoreWebAuth() {
  if (typeof window === 'undefined') return;
  try {
    authToken = window.localStorage.getItem(AUTH_TOKEN_KEY);
    const storedUser = window.localStorage.getItem(AUTH_USER_KEY);
    authUser = storedUser ? JSON.parse(storedUser) as AuthUser : null;
    if (!authUser) {
      authToken = null;
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch (error) {
    authStorageError = `Sesi login tidak dapat dipulihkan: ${getErrorMessage(error)}`;
  }
  authRestored = true;
  notifyAuthListeners();
}

async function restoreNativeAuth() {
  try {
    const SecureStore = await import('expo-secure-store');
    authToken = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
    const storedUser = await SecureStore.getItemAsync(AUTH_USER_KEY);
    authUser = storedUser ? JSON.parse(storedUser) as AuthUser : null;
    if (!authUser) {
      authToken = null;
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    }
  } catch (error) {
    authStorageError = `Sesi login tidak dapat dipulihkan: ${getErrorMessage(error)}`;
  }
  authRestored = true;
  notifyAuthListeners();
}

if (Platform.OS === 'web') {
  restoreWebAuth();
} else {
  void restoreNativeAuth();
}

export async function setAuthSession(token: string | null, user: AuthUser | null) {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') throw new Error('Penyimpanan browser tidak tersedia.');
      if (token && user) {
        window.localStorage.setItem(AUTH_TOKEN_KEY, token);
        window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
        window.localStorage.removeItem(AUTH_USER_KEY);
      }
    } else {
      const SecureStore = await import('expo-secure-store');
      if (token && user) {
        await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
        await SecureStore.setItemAsync(AUTH_USER_KEY, JSON.stringify(user));
      } else {
        await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
        await SecureStore.deleteItemAsync(AUTH_USER_KEY);
      }
    }
  } catch (error) {
    throw new Error(`Sesi login tidak dapat disimpan: ${getErrorMessage(error)}`);
  }

  authToken = token;
  authUser = token ? user : null;
  authStorageError = null;
  authRestored = true;
  notifyAuthListeners();
}

export async function updateAuthUser(user: AuthUser) {
  if (!authToken) throw new Error('Sesi login sudah berakhir. Silakan masuk kembali.');
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') throw new Error('Penyimpanan browser tidak tersedia.');
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      const SecureStore = await import('expo-secure-store');
      await SecureStore.setItemAsync(AUTH_USER_KEY, JSON.stringify(user));
    }
  } catch (error) {
    throw new Error(`Profil sesi tidak dapat disimpan: ${getErrorMessage(error)}`);
  }
  authUser = user;
  notifyAuthListeners();
}

export function isAuthenticated() {
  return Boolean(authToken);
}

export function getAuthUser() {
  return authUser;
}

export function isAuthRestored() {
  return authRestored;
}

export function getAuthStorageError() {
  return authStorageError;
}

export function subscribeAuth(listener: () => void) {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}

export async function apiPost<T>(path: string, payload: unknown): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Koneksi ditolak';
    throw new Error(`Tidak dapat menghubungi ${API_BASE}. ${reason}`);
  }

  let json: { data?: T; message?: string } | null;
  try {
    json = await response.json();
  } catch {
    throw new Error(`Respons API tidak valid (${path})`);
  }

  if (!response.ok) {
    throw new Error(json?.message || `API ${response.status} saat memproses ${path}`);
  }
  if (!json || !Object.prototype.hasOwnProperty.call(json, 'data')) {
    throw new Error(`Format respons API tidak sesuai (${path})`);
  }
  return json.data as T;
}

export type AuthUser = {
  id: string | number;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  favorite_genre?: string | null;
};

export type LoginResult = { user: AuthUser; token: string };

export function loginUser(payload: { email: string; password: string }) {
  return apiPost<LoginResult>('/auth/login', payload);
}

export function registerUser(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  return apiPost<AuthUser>('/auth/register', payload);
}

export function forgotPassword(email: string) {
  return apiPost<null>('/auth/forgot-password', { email });
}

export function resetPassword(token: string, newPassword: string) {
  return apiPost<null>('/auth/reset-password', {
    token,
    new_password: newPassword,
  });
}

export async function apiGet<T>(path: string): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Koneksi ditolak';
    throw new Error(`Tidak dapat menghubungi ${API_BASE}. ${reason}`);
  }
  const json = await response.json();
  if (!response.ok) throw new Error(json?.message || `API ${response.status} saat memuat ${path}`);
  if (!json || !Object.prototype.hasOwnProperty.call(json, 'data')) {
    throw new Error(`Format respons API tidak sesuai (${path})`);
  }
  return json.data as T;
}

export async function apiPatch<T>(path: string, payload: unknown = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Koneksi ditolak';
    throw new Error(`Tidak dapat menghubungi ${API_BASE}. ${reason}`);
  }

  let json: { data?: T; message?: string } | null;
  try {
    json = await response.json();
  } catch {
    throw new Error(`Respons API tidak valid (${path})`);
  }
  if (!response.ok) throw new Error(json?.message || `API ${response.status} saat memproses ${path}`);
  if (!json || !Object.prototype.hasOwnProperty.call(json, 'data')) {
    throw new Error(`Format respons API tidak sesuai (${path})`);
  }
  return json.data as T;
}

async function apiWrite<T>(path: string, method: 'PUT' | 'DELETE', payload?: unknown): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && payload instanceof FormData;
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(!isForm && payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      ...(payload !== undefined ? { body: isForm ? payload as FormData : JSON.stringify(payload) } : {}),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Koneksi ditolak';
    throw new Error(`Tidak dapat menghubungi ${API_BASE}. ${reason}`);
  }

  let json: { data?: T; message?: string } | null = null;
  try {
    json = await response.json();
  } catch {
    if (response.ok && response.status === 204) return undefined as T;
    throw new Error(`Respons API tidak valid (${path})`);
  }
  if (!response.ok) throw new Error(json?.message || `API ${response.status} saat memproses ${path}`);
  if (!json || !Object.prototype.hasOwnProperty.call(json, 'data')) {
    throw new Error(`Format respons API tidak sesuai (${path})`);
  }
  return json.data as T;
}

export function apiPut<T>(path: string, payload: unknown) {
  return apiWrite<T>(path, 'PUT', payload);
}

export function apiDelete<T>(path: string) {
  return apiWrite<T>(path, 'DELETE');
}

export async function apiUpload<T>(path: string, payload: FormData, method: 'POST' | 'PUT' = 'POST') {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
      body: payload,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Koneksi ditolak';
    throw new Error(`Tidak dapat menghubungi ${API_BASE}. ${reason}`);
  }
  let json: { data?: T; message?: string } | null;
  try {
    json = await response.json();
  } catch {
    throw new Error(`Respons API tidak valid (${path})`);
  }
  if (!response.ok) throw new Error(json?.message || `API ${response.status} saat memproses ${path}`);
  if (!json || !Object.prototype.hasOwnProperty.call(json, 'data')) {
    throw new Error(`Format respons API tidak sesuai (${path})`);
  }
  return json.data as T;
}

export function mediaUrl(path?: string | null) {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  try { return `${new URL(API_BASE).origin}${path.startsWith('/') ? path : `/${path}`}`; }
  catch { return undefined; }
}

export function rupiah(value?: number) {
  return value == null ? 'Cek detail' : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

export function dateLabel(value?: string) {
  if (!value) return 'Jadwal segera';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export function timeLabel(value?: string) {
  if (!value) return '';
  const match = /T(\d{2}:\d{2})/.exec(value);
  return match?.[1] || value.slice(0, 5);
}

export type ConcertEvent = { id: number | string; slug?: string; title: string; description?: string; event_date: string; start_time?: string; doors_open?: string; location?: string; venue?: string; poster?: string; status?: string; genre?: string; min_price?: number; featured?: boolean; total_remaining?: number; min_age?: number; dress_code?: string | null; highlights?: string[]; artists?: { id?: number | string; name: string; photo?: string; genre?: string }; artists_list?: { id?: number | string; slug?: string; name: string; photo?: string; genre?: string }[]; artist_names?: string[]; ticket_categories?: { id: number | string; category_name: string; price: number; quota?: number; remaining?: number; perks?: string[] }[] };
export type Artist = { id: number | string; slug?: string; name: string; photo?: string; genre?: string; description?: string; country?: string; popularity_rank?: number; monthlyListeners?: string; upcomingEventsCount?: number; events?: ConcertEvent[] };

type DbEvent = ConcertEvent & {
  artists?: { id: number | string; name: string; photo?: string; genre?: string } | null;
  performances?: { artist_id: number | string; sort_order: number; artist?: { id: number | string; name: string; photo?: string; genre?: string } | null }[];
  ticket_categories?: { id: number | string; category_name: string; price: number; quota: number; remaining: number; reserved?: number; perks?: string[] }[];
};
type DummyEvent = Omit<ConcertEvent, 'location' | 'artists' | 'ticket_categories'> & {
  slug: string;
  location?: { name?: string; city?: string; province?: string } | null;
  location_label?: string | null;
  artists?: { id: number | string; slug?: string; name: string; photo?: string; genre?: string }[];
  ticket_categories?: { id: number | string; name: string; price: number; quota: number; remaining: number; reserved?: number; perks?: string[] }[];
};

function currentStatus(status?: string, eventDate?: string) {
  return status === 'open' && eventDate && new Date(eventDate).getTime() <= Date.now() ? 'closed' : status || 'open';
}

export function mapDatabaseEvent(event: DbEvent): ConcertEvent {
  const performers = (event.performances || []).slice().sort((a, b) => a.sort_order - b.sort_order).map((row) => row.artist).filter((artist): artist is NonNullable<typeof artist> => Boolean(artist));
  const artists = performers.length ? performers : event.artists ? [event.artists] : [];
  const categories = event.ticket_categories || [];
  return { ...event, slug: String(event.id), status: currentStatus(event.status, event.event_date), artists: artists[0], artists_list: artists.map((artist) => ({ ...artist, slug: `db-artist-${artist.id}` })), artist_names: artists.map((artist) => artist.name), min_price: categories.length ? Math.min(...categories.map((item) => Number(item.price))) : event.min_price, ticket_categories: categories };
}

export function mapDummyEvent(event: DummyEvent): ConcertEvent {
  const artists = (event.artists || []).map(({ id, slug, name, photo, genre }) => ({ id, slug, name, photo, genre }));
  const categories = (event.ticket_categories || []).map(({ id, name, ...category }) => ({ id, category_name: name, ...category }));
  const place = event.location_label || [event.location?.city, event.location?.province].filter(Boolean).join(', ');
  return { ...event, status: currentStatus(event.status, event.event_date), location: place, venue: event.location?.name, artists: artists[0], artists_list: artists, artist_names: event.artist_names || artists.map((artist) => artist.name), ticket_categories: categories };
}

export async function fetchEvents(): Promise<ConcertEvent[]> {
  const data = await apiGet<DbEvent[]>('/events');
  return (Array.isArray(data) ? data : []).map(mapDatabaseEvent);
}

export async function fetchArtists(): Promise<Artist[]> {
  const data = await apiGet<{ items?: any[] }>('/dummy/artists?limit=100');
  return (data?.items || []).map((artist) => ({ id: artist.id, slug: artist.slug, name: artist.name, photo: artist.photo, genre: artist.genre, description: artist.description, country: artist.country, popularity_rank: artist.popularity_rank, monthlyListeners: artist.monthly_listeners ? `${(artist.monthly_listeners / 1_000_000).toFixed(1)} Juta` : undefined, upcomingEventsCount: artist.upcoming_event_count }));
}

export async function fetchEventById(id: string): Promise<ConcertEvent | null> {
  if (/^\d+$/.test(id)) {
    try { return mapDatabaseEvent(await apiGet<DbEvent>(`/events/${id}`)); }
    catch { if (Number(id) < 900000) return null; }
  }
  try { return mapDummyEvent(await apiGet<DummyEvent>(`/dummy/events/${id}`)); }
  catch { return null; }
}

export async function fetchArtistById(id: string): Promise<Artist | null> {
  const dbId = /^db-artist-(\d+)$/.exec(id)?.[1];
  if (dbId) {
    const [artist, eventList] = await Promise.all([apiGet<any>(`/artists/${dbId}`), apiGet<DbEvent[]>('/events')]);
    const events = (eventList || []).filter((event) => event.performances?.some((performance) => String(performance.artist_id) === dbId)).map(mapDatabaseEvent);
    return { ...artist, slug: id, events, upcomingEventsCount: events.filter((event) => event.status === 'open').length };
  }
  const artist = await apiGet<any>(`/dummy/artists/${id}`);
  return { id: artist.id, slug: artist.slug, name: artist.name, photo: artist.photo, genre: artist.genre, description: artist.description, country: artist.country, popularity_rank: artist.popularity_rank, monthlyListeners: artist.monthly_listeners ? `${(artist.monthly_listeners / 1_000_000).toFixed(1)} Juta` : undefined, upcomingEventsCount: artist.upcoming_event_count, events: (artist.events || []).map(mapDummyEvent) };
}
