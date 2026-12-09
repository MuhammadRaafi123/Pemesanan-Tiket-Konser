import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { dateLabel, fetchArtistById, fetchArtists, fetchEventById, fetchEvents, isAuthenticated, mediaUrl, rupiah, type Artist, type ConcertEvent } from './api';
import AuthScreen from './AuthScreen';

function goBackOrHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/' as never);
}

const C = { ink: '#171329', muted: '#656078', purple: '#6d28d9', lavender: '#ede9fe', paper: '#fffdfc', bg: '#f2effb', border: '#e5deed', green: '#17784c' };
type Mode = 'home' | 'events' | 'artists' | 'account';

function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable onPress={onPress} style={[s.button, secondary && s.secondaryButton]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text></Pressable>;
}

function EventCard({ event }: { event: ConcertEvent }) {
  const poster = mediaUrl(event.poster);
  return <Pressable style={s.eventCard} onPress={() => router.push(`/events/${event.slug || event.id}` as never)}>
    {poster ? <Image source={{ uri: poster }} style={s.poster} /> : <View style={[s.poster, s.posterFallback]}><Text style={s.posterMark}>TIXORA</Text><Text style={s.posterTitle}>{event.title}</Text></View>}
    <View style={s.cardBody}><Text style={s.eyebrow}>{event.artist_names?.join(', ') || event.artists_list?.map((a) => a.name).join(', ') || event.artists?.name || 'LIVE MUSIC'}</Text><Text style={s.cardTitle}>{event.title}</Text><Text style={s.meta}>{dateLabel(event.event_date)} · {event.location || 'Lokasi menyusul'}</Text><View style={s.cardFoot}><Text style={s.price}>{rupiah(event.min_price ?? event.ticket_categories?.[0]?.price)}</Text><Text style={s.pill}>{event.status === 'closed' ? 'Ditutup' : 'Tiket tersedia'}</Text></View></View>
  </Pressable>;
}

function ArtistCard({ artist }: { artist: Artist }) {
  const photo = mediaUrl(artist.photo);
  return <Pressable style={s.artistCard} onPress={() => router.push(`/artists/${artist.slug || artist.id}` as never)}>{photo ? <Image source={{ uri: photo }} style={s.artistPhoto} /> : <View style={[s.artistPhoto, s.photoFallback]}><Text style={s.initial}>{artist.name.slice(0, 1)}</Text></View>}<Text style={s.cardTitle}>{artist.name}</Text><Text style={s.meta}>{artist.genre || 'Musisi'}</Text></Pressable>;
}

export default function AppScreen({ mode }: { mode?: Mode }) {
  const path = usePathname();
  const params = useLocalSearchParams<{ id?: string; rest?: string[] }>();
  const [events, setEvents] = useState<ConcertEvent[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [detail, setDetail] = useState<ConcertEvent | Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.allSettled([fetchEvents(), fetchArtists()]).then(([e, a]) => {
      if (!alive) return;
      if (e.status === 'fulfilled') setEvents(e.value);
      if (a.status === 'fulfilled') setArtists(a.value);
      if (e.status === 'rejected' || a.status === 'rejected') setError('Sebagian katalog belum dapat dimuat. Periksa koneksi dan alamat server pada mobile/.env.');
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const isEventDetail = path.startsWith('/events/') && params.id;
  const isArtistDetail = path.startsWith('/artists/') && params.id;
  const isDetail = Boolean(isEventDetail || isArtistDetail);
  useEffect(() => {
    if (!isDetail || !params.id) { setDetail(null); return; }
    let alive = true;
    const request = isArtistDetail ? fetchArtistById(params.id) : fetchEventById(params.id);
    request.then((item) => alive && setDetail(item)).catch(() => alive && setDetail(null));
    return () => { alive = false; };
  }, [isDetail, isArtistDetail, params.id]);

  const section = mode || (path.startsWith('/artists') ? 'artists' : path.startsWith('/account') ? 'account' : 'events');
  const filteredEvents = useMemo(() => events.filter((event) => `${event.title} ${event.location || ''} ${event.genre || ''} ${(event.artist_names || []).join(' ')}`.toLowerCase().includes(query.toLowerCase())), [events, query]);
  const filteredArtists = useMemo(() => artists.filter((artist) => `${artist.name} ${artist.genre || ''}`.toLowerCase().includes(query.toLowerCase())), [artists, query]);

  if (isDetail) {
    const item = detail as any;
    return <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Pressable onPress={goBackOrHome}><Text style={s.back}>‹  Kembali</Text></Pressable>
      {item ? <>
        {mediaUrl(item.poster || item.photo) ? <Image source={{ uri: mediaUrl(item.poster || item.photo) }} style={s.detailImage} /> : <View style={[s.detailImage, s.posterFallback]}><Text style={s.posterMark}>TIXORA LIVE</Text></View>}
        <Text style={s.eyebrow}>{isEventDetail ? (item.genre || 'KONSER PILIHAN') : (item.genre || 'ARTIS')}</Text><Text style={s.heading}>{item.title || item.name}</Text>
        <Text style={s.meta}>{isEventDetail ? `${dateLabel(item.event_date)} · ${item.location || ''}` : `${item.upcoming_event_count ?? item.upcomingEventsCount ?? 0} konser mendatang`}</Text>
        {!!item.description && <Text style={s.body}>{item.description}</Text>}
        {isEventDetail ? <><Text style={s.sectionTitle}>Kategori tiket</Text>{(item.ticket_categories || []).map((ticket: any) => <View key={ticket.id} style={s.ticketRow}><View><Text style={s.cardTitle}>{ticket.category_name}</Text><Text style={s.meta}>Sisa {ticket.remaining ?? '—'} tiket</Text></View><Text style={s.price}>{rupiah(ticket.price)}</Text></View>)}<Button title="Pilih tiket" onPress={() => router.push('/checkout' as never)} /></> : <><Text style={s.sectionTitle}>Konser mendatang</Text>{(item.events || []).map((event: ConcertEvent) => <EventCard key={event.id} event={event} />)}</>}
      </> : <Text style={s.meta}>Memuat detail…</Text>}
    </ScrollView>;
  }

  if (section === 'account') return <AccountScreen />;

  return <ScrollView style={s.screen} contentContainerStyle={s.content}>
    <View style={s.topline}><View><Text style={s.brand}>TIXORA</Text><Text style={s.meta}>Temukan konser favoritmu</Text></View><Pressable onPress={() => router.push('/login' as never)} style={s.avatar}><Text style={s.avatarText}>→</Text></Pressable></View>
    {section === 'home' && <View style={s.hero}><Text style={s.heroKicker}>LIVE MUSIC, LIVE MOMENTS</Text><Text style={s.heroTitle}>Malam yang{ '\n' }pantas dikenang.</Text><Text style={s.heroText}>Cari konser, pilih tiket, dan nikmati momen bersama musisi favorit.</Text><Button title="Jelajahi konser" onPress={() => router.push('/explore' as never)} /></View>}
    <Text style={s.sectionTitle}>{section === 'artists' ? 'Temukan artis' : section === 'home' ? 'Konser pilihan' : 'Semua konser'}</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder={section === 'artists' ? 'Cari artis atau genre' : 'Cari konser, kota, atau artis'} placeholderTextColor="#8b8497" style={s.search} />
    {section === 'home' && <View style={s.quickLinks}><Button title="Konser" onPress={() => router.push('/explore' as never)} secondary /><Button title="Artis" onPress={() => router.push('/artists' as never)} secondary /></View>}
    {loading && <ActivityIndicator color={C.purple} style={{ marginVertical: 24 }} />}
    {!!error && <View style={s.notice}><Text style={s.body}>{error}</Text><Button title="Coba lagi" onPress={() => router.replace(path as never)} secondary /></View>}
    {!loading && section === 'artists' ? <View style={s.artistGrid}>{filteredArtists.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}</View> : null}
    {!loading && section !== 'artists' ? filteredEvents.map((event) => <EventCard key={event.id} event={event} />) : null}
    {!loading && !error && (section === 'artists' ? filteredArtists.length === 0 : filteredEvents.length === 0) && <Text style={s.meta}>Belum ada data yang cocok.</Text>}
    {section === 'home' && <View style={s.footerLinks}><Text style={s.sectionTitle}>Akun & layanan</Text>{['Pesanan', 'Tiket saya', 'Profil', 'Masuk'].map((label, i) => <Pressable key={label} style={s.linkRow} onPress={() => router.push((['/orders', '/tickets', '/profile', '/login'][i]) as never)}><Text style={s.body}>{label}</Text><Text style={s.meta}>›</Text></Pressable>)}</View>}
  </ScrollView>;
}

function AccountScreen() {
  const items = [
    ['Masuk', '/login'], ['Buat akun', '/register'], ['Pesanan saya', '/orders'], ['Tiket saya', '/tickets'], ['Profil', '/profile'], ['Kebijakan pembayaran', '/scan-payment'], ['Dashboard admin', '/admin'], ['Kelola event', '/admin/events'], ['Kelola artis', '/admin/artists'], ['Kelola pesanan', '/admin/orders'], ['Kelola pengguna', '/admin/users'], ['Permintaan katalog', '/admin/requests'], ['Pemindaian tiket', '/admin/scan'],
  ];
  return <ScrollView style={s.screen} contentContainerStyle={s.content}><Text style={s.brand}>TIXORA</Text><Text style={s.heading}>Akun & layanan</Text><Text style={s.body}>Masuk untuk mengelola pesanan, tiket, dan profilmu.</Text><Button title="Masuk" onPress={() => router.push('/login' as never)} /><Button title="Buat akun" onPress={() => router.push('/register' as never)} secondary />{items.slice(2).map(([title, href]) => <Pressable key={href} style={s.linkRow} onPress={() => router.push(href as never)}><Text style={s.body}>{title}</Text><Text style={s.meta}>›</Text></Pressable>)}</ScrollView>;
}

export function GenericPage({ title, subtitle }: { title?: string; subtitle?: string }) {
  const path = usePathname();
  const params = useLocalSearchParams<{ rest?: string[]; token?: string | string[]; redirect?: string | string[]; eventId?: string }>();
  const raw = (params.rest || []).join('/');
  const finalTitle = title || raw.split('/').filter(Boolean).map((v) => v.replace(/-/g, ' ')).join(' · ') || 'Layanan';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const isCheckout = path.includes('checkout');
  const checkoutPath = `/checkout${params.eventId ? `?eventId=${encodeURIComponent(params.eventId)}` : ''}`;
  useEffect(() => {
    if (isCheckout && !isAuthenticated()) {
      router.replace(`/login?redirect=${encodeURIComponent(checkoutPath)}` as never);
    }
  }, [checkoutPath, isCheckout]);
  const isAuth = path.includes('login') || path.includes('register') || path.includes('forgot-password');
  if (isAuth || path.includes('forgot-token')) return <AuthScreen path={path} token={params.token} redirect={params.redirect} />;
  if (isCheckout && !isAuthenticated()) return <View style={s.empty}><Text style={s.cardTitle}>Mengalihkan ke halaman login...</Text></View>;
  return <ScrollView style={s.screen} contentContainerStyle={s.content}><Pressable onPress={goBackOrHome}><Text style={s.back}>‹  Kembali</Text></Pressable><Text style={s.eyebrow}>TIXORA</Text><Text style={s.heading}>{finalTitle}</Text><Text style={s.body}>{subtitle || (isAuth ? 'Masuk ke akun Tixora untuk melanjutkan.' : 'Kelola informasi dan aktivitas konser kamu.')}</Text>
    {isAuth ? <View style={s.form}><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email" style={s.field} /><TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Kata sandi" style={s.field} />{path.includes('register') && <TextInput placeholder="Nama lengkap" style={s.field} />}<Button title={path.includes('register') ? 'Buat akun' : 'Masuk'} onPress={() => setNotice('Hubungkan alamat API mobile agar autentikasi dapat digunakan.')} /><Pressable onPress={() => router.push('/forgot-password' as never)}><Text style={s.link}>Lupa kata sandi?</Text></Pressable></View> : <>
      {path.includes('checkout') && <><Text style={s.sectionTitle}>Ringkasan pesanan</Text><View style={s.ticketRow}><Text style={s.body}>Tiket konser</Text><Text style={s.price}>Pilih dari detail konser</Text></View><Button title="Lanjut ke pembayaran" onPress={() => router.push('/payments/demo' as never)} /></>}
      {path.includes('payment') && <><Text style={s.sectionTitle}>Pilih metode pembayaran</Text>{['Transfer bank', 'QRIS', 'Unggah bukti pembayaran'].map((v) => <View key={v} style={s.linkRow}><Text style={s.body}>{v}</Text><Text style={s.meta}>›</Text></View>)}</>}
      {(path.includes('orders') || path.includes('tickets')) && <View style={s.empty}><Text style={s.cardTitle}>Belum ada {path.includes('orders') ? 'pesanan' : 'tiket'}</Text><Text style={s.meta}>Pesanan dan tiket kamu akan muncul di sini.</Text><Button title="Cari konser" onPress={() => router.replace('/explore' as never)} /></View>}
      {(path.includes('/admin') || path.includes('/profile')) && <View style={s.grid}>{(path.includes('/admin') ? ['Pendapatan', 'Pesanan', 'Tiket terjual', 'Total event'] : ['Nama lengkap', 'Email', 'Nomor telepon', 'Simpan profil']).map((v) => <View key={v} style={s.stat}><Text style={s.meta}>{v}</Text><Text style={s.cardTitle}>{path.includes('/admin') ? '—' : 'Atur informasi'}</Text></View>)}</View>}
      {path.includes('/admin') && <View style={s.footerLinks}>{['Events', 'Artists', 'Orders', 'Users', 'Tickets', 'Requests', 'Scan'].map((v) => <Pressable key={v} style={s.linkRow} onPress={() => router.push(`/admin/${v.toLowerCase()}` as never)}><Text style={s.body}>Kelola {v}</Text><Text style={s.meta}>›</Text></Pressable>)}</View>}
      {!path.includes('checkout') && !path.includes('payment') && !path.includes('orders') && !path.includes('tickets') && !path.includes('/admin') && !path.includes('/profile') && <Button title="Buka katalog konser" onPress={() => router.replace('/explore' as never)} />}
    </>}
    {!!notice && <Text style={s.noticeText}>{notice}</Text>}
  </ScrollView>;
}

const s = StyleSheet.create({ screen: { flex: 1, backgroundColor: C.bg }, content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 42, gap: 14 }, topline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }, brand: { color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: 2 }, avatar: { width: 42, height: 42, borderRadius: 22, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: 'white', fontSize: 22 }, hero: { padding: 22, borderRadius: 24, backgroundColor: C.ink, gap: 12, marginTop: 8, overflow: 'hidden' }, heroKicker: { color: '#d4c4ef', fontSize: 10, letterSpacing: 2, fontWeight: '800' }, heroTitle: { color: 'white', fontSize: 32, lineHeight: 36, fontWeight: '900' }, heroText: { color: '#ddd5e8', fontSize: 14, lineHeight: 21 }, sectionTitle: { marginTop: 12, color: C.ink, fontSize: 20, fontWeight: '800' }, search: { minHeight: 50, borderRadius: 14, backgroundColor: 'white', borderColor: C.border, borderWidth: 1, paddingHorizontal: 15, fontSize: 15, color: C.ink }, eventCard: { backgroundColor: C.paper, borderRadius: 18, borderColor: C.border, borderWidth: 1, overflow: 'hidden', marginBottom: 2 }, poster: { width: '100%', height: 190, backgroundColor: '#271d40' }, posterFallback: { alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: '#281c43' }, posterMark: { color: '#d5c5ed', fontWeight: '800', letterSpacing: 3, fontSize: 11 }, posterTitle: { color: 'white', fontWeight: '900', fontSize: 22, textAlign: 'center', marginTop: 10 }, cardBody: { padding: 15, gap: 6 }, eyebrow: { color: C.purple, fontSize: 10, letterSpacing: 1.2, fontWeight: '800', textTransform: 'uppercase' }, cardTitle: { color: C.ink, fontSize: 17, lineHeight: 22, fontWeight: '800' }, meta: { color: C.muted, fontSize: 12, lineHeight: 18 }, cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 }, price: { color: '#071653', fontWeight: '900', fontSize: 14 }, pill: { overflow: 'hidden', color: C.green, backgroundColor: '#e4f5ed', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, fontSize: 10, fontWeight: '800' }, button: { backgroundColor: C.purple, minHeight: 48, paddingHorizontal: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 5 }, buttonText: { color: 'white', fontWeight: '800', fontSize: 14 }, secondaryButton: { backgroundColor: C.lavender }, secondaryText: { color: C.purple }, quickLinks: { flexDirection: 'row', gap: 10 }, artistGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, artistCard: { width: '47%', padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.border }, artistPhoto: { width: '100%', aspectRatio: 1, borderRadius: 14, backgroundColor: '#d9cdea', marginBottom: 10 }, photoFallback: { alignItems: 'center', justifyContent: 'center' }, initial: { fontSize: 42, color: C.purple, fontWeight: '900' }, detailImage: { width: '100%', height: 260, borderRadius: 22, backgroundColor: '#281c43' }, heading: { color: C.ink, fontSize: 29, fontWeight: '900', lineHeight: 34, textTransform: 'capitalize' }, body: { color: '#514b60', fontSize: 14, lineHeight: 22 }, back: { color: C.purple, fontWeight: '800', fontSize: 15, paddingVertical: 6 }, ticketRow: { backgroundColor: C.paper, borderRadius: 15, borderWidth: 1, borderColor: C.border, padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, footerLinks: { marginTop: 14 }, linkRow: { minHeight: 54, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, link: { color: C.purple, fontWeight: '700', marginTop: 14 }, form: { gap: 12, marginTop: 12 }, field: { minHeight: 50, backgroundColor: 'white', borderColor: C.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, color: C.ink }, empty: { backgroundColor: C.paper, padding: 20, borderRadius: 18, gap: 8, alignItems: 'flex-start' }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, stat: { width: '47%', padding: 14, borderRadius: 15, backgroundColor: C.paper, borderWidth: 1, borderColor: C.border, gap: 8 }, notice: { padding: 14, borderRadius: 15, backgroundColor: C.paper, gap: 8 }, noticeText: { color: C.purple, marginTop: 10 } });
