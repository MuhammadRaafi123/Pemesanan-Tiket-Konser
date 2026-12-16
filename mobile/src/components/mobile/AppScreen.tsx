import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ActivityIndicator, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { dateLabel, fetchArtistById, fetchArtists, fetchEventById, fetchEvents, isAuthenticated, mediaUrl, rupiah, subscribeAuth, type Artist, type ConcertEvent } from './api';
import { homeStyles as homeS } from './HomeDashboard.styles';
import { useResponsiveLayout } from './useResponsiveLayout';
import AuthScreen from './AuthScreen';

function goBackOrHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/' as never);
}

const C = { ink: '#171329', muted: '#656078', purple: '#6d28d9', lavender: '#ede9fe', paper: '#fffdfc', bg: '#f2effb', border: '#e5deed', green: '#17784c' };
type Mode = 'home' | 'events' | 'artists' | 'account';
type HomeDateFilter = 'all' | 'week' | 'month';
type HomeSort = 'popular' | 'date' | 'price';
const HOME_GENRES = [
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
];

function normalizeArtistName(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id');
}

function getHomeGenreText(event: ConcertEvent, artists: Artist[]) {
  const names = new Set([
    event.artists?.name,
    ...(event.artist_names || []),
    ...(event.artists_list || []).map((artist) => artist.name),
  ].filter((name): name is string => Boolean(name)).map(normalizeArtistName));
  const catalogGenres = artists.filter((artist) => names.has(normalizeArtistName(artist.name))).map((artist) => artist.genre || '');
  return [
    event.genre || '',
    event.artists?.genre || '',
    ...(event.artists_list || []).map((artist) => artist.genre || ''),
    ...catalogGenres,
  ].filter(Boolean).join(' ');
}

function getHomeGenreLabel(event: ConcertEvent, artists: Artist[]) {
  const genres = [...new Set(getHomeGenreText(event, artists).split(/\s*\/\s*|\s*\|\s*/).map((genre) => genre.trim()).filter(Boolean))];
  if (genres.length) return genres.join(' / ');
  return /festival/i.test(event.title) ? 'Festival' : '';
}

function matchesHomeGenre(event: ConcertEvent, genre: string, artists: Artist[]) {
  if (genre === 'all') return true;
  const definition = HOME_GENRES.find((item) => item.id === genre);
  const value = `${getHomeGenreText(event, artists)} ${event.title}`.toLocaleLowerCase('id');
  return (definition?.terms || [genre]).some((term) => value.includes(term));
}

function homeCity(event: ConcertEvent) {
  return event.location?.split(',')[0]?.trim() || '';
}

function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[s.button, secondary && s.secondaryButton]}><Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text></Pressable>;
}

function EventCard({ event, genreLabel, compact = false, cardWidth }: { event: ConcertEvent; genreLabel?: string; compact?: boolean; cardWidth?: number }) {
  const poster = mediaUrl(event.poster);
  return <Pressable accessibilityRole="button" style={[s.eventCard, compact && s.eventCardCompact, cardWidth ? { width: cardWidth } : null]} onPress={() => router.push(`/events/${event.slug || event.id}` as never)}>
    {poster ? <Image source={{ uri: poster }} style={[s.poster, compact && s.posterCompact]} /> : <View style={[s.poster, compact && s.posterCompact, s.posterFallback]}><Text style={s.posterMark}>TIXORA</Text><Text style={[s.posterTitle, compact && s.posterTitleCompact]}>{event.title}</Text></View>}
    <View style={[s.cardBody, compact && s.cardBodyCompact]}><Text style={[s.eyebrow, compact && s.eyebrowCompact]} numberOfLines={1}>{event.artist_names?.join(', ') || event.artists_list?.map((a) => a.name).join(', ') || event.artists?.name || 'LIVE MUSIC'}</Text><Text style={[s.cardTitle, compact && s.cardTitleCompact]} numberOfLines={2}>{event.title}</Text>{genreLabel ? <Text style={homeS.genreBadge} numberOfLines={1}>{genreLabel}</Text> : null}<Text style={[s.meta, compact && s.metaCompact]} numberOfLines={2}>{dateLabel(event.event_date)} · {event.location || 'Lokasi menyusul'}</Text><View style={[s.cardFoot, compact && s.cardFootCompact]}><Text style={[s.price, compact && s.priceCompact]}>{rupiah(event.min_price ?? event.ticket_categories?.[0]?.price)}</Text><Text style={[s.pill, compact && s.pillCompact]}>{event.status === 'closed' ? 'Ditutup' : 'Tiket tersedia'}</Text></View></View>
  </Pressable>;
}

function ArtistCard({ artist, cardWidth }: { artist: Artist; cardWidth?: number }) {
  const photo = mediaUrl(artist.photo);
  return <Pressable accessibilityRole="button" style={[s.artistCard, cardWidth ? { width: cardWidth } : null]} onPress={() => router.push(`/artists/${artist.slug || artist.id}` as never)}>{photo ? <Image source={{ uri: photo }} style={s.artistPhoto} /> : <View style={[s.artistPhoto, s.photoFallback]}><Text style={s.initial}>{artist.name.slice(0, 1)}</Text></View>}<Text style={s.cardTitle}>{artist.name}</Text><Text style={s.meta}>{artist.genre || 'Musisi'}</Text></Pressable>;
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
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    Promise.allSettled([fetchEvents(), fetchArtists()]).then(([e, a]) => {
      if (!alive) return;
      if (e.status === 'fulfilled') setEvents(e.value);
      if (a.status === 'fulfilled') setArtists(a.value);
      if (e.status === 'rejected' || a.status === 'rejected') setError('Sebagian katalog belum dapat dimuat. Periksa koneksi dan alamat server pada mobile/.env.');
      setLoading(false);
    });
    return () => { alive = false; };
  }, [reloadKey]);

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

  const { insets, topInset, bottomInset, gutter, maxContentWidth, getColumns, getCardWidth } = useResponsiveLayout();
  const artistCols = getColumns('artists');
  const artistCardWidth = getCardWidth(artistCols, 12);

  if (isDetail) {
    const item = detail as any;
    return <View style={[s.screen, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      <StatusBar style="dark" />
      <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: topInset + 14, paddingBottom: Math.max(bottomInset, 24) + 18, paddingHorizontal: gutter, alignItems: 'center' }]}>
        <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
          <Pressable accessibilityRole="button" onPress={goBackOrHome} style={s.backButton}><Text style={s.back}>‹  Kembali</Text></Pressable>
          {item ? <>
            {mediaUrl(item.poster || item.photo) ? <Image source={{ uri: mediaUrl(item.poster || item.photo) }} style={s.detailImage} /> : <View style={[s.detailImage, s.posterFallback]}><Text style={s.posterMark}>TIXORA LIVE</Text></View>}
            <Text style={s.eyebrow}>{isEventDetail ? (item.genre || 'KONSER PILIHAN') : (item.genre || 'ARTIS')}</Text><Text style={s.heading}>{item.title || item.name}</Text>
            <Text style={s.meta}>{isEventDetail ? `${dateLabel(item.event_date)} · ${item.location || ''}` : `${item.upcoming_event_count ?? item.upcomingEventsCount ?? 0} konser mendatang`}</Text>
            {!!item.description && <Text style={s.body}>{item.description}</Text>}
            {isEventDetail ? <><Text style={s.sectionTitle}>Kategori tiket</Text>{(item.ticket_categories || []).map((ticket: any) => <View key={ticket.id} style={s.ticketRow}><View style={{ flex: 1 }}><Text style={s.cardTitle}>{ticket.category_name}</Text><Text style={s.meta}>Sisa {ticket.remaining ?? '-'} tiket</Text></View><Text style={s.price}>{rupiah(ticket.price)}</Text></View>)}<Button title="Pilih tiket" onPress={() => router.push('/checkout' as never)} /></> : <><Text style={s.sectionTitle}>Konser mendatang</Text>{(item.events || []).map((event: ConcertEvent) => <EventCard key={event.id} event={event} />)}</>}
          </> : <Text style={s.meta}>Memuat detail...</Text>}
        </View>
      </ScrollView>
    </View>;
  }

  if (section === 'account') return <AccountScreen />;
  if (section === 'home') return <HomeDashboard events={events} artists={artists} loading={loading} error={error} onRetry={() => setReloadKey((key) => key + 1)} />;

  return <View style={[s.screen, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: topInset + 14, paddingBottom: Math.max(bottomInset, 20) + 18, paddingHorizontal: gutter, alignItems: 'center' }]}>
      <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <View style={s.topline}><View style={{ flex: 1 }}><Text style={s.brand}>TIXORA</Text><Text style={s.meta}>Temukan konser favoritmu</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Masuk" onPress={() => router.push('/login' as never)} style={s.avatar}><Text style={s.avatarText}>→</Text></Pressable></View>
        <Text style={s.sectionTitle}>{section === 'artists' ? 'Temukan artis' : 'Semua konser'}</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder={section === 'artists' ? 'Cari artis atau genre' : 'Cari konser, kota, atau artis'} placeholderTextColor="#68617a" style={s.search} />
        {loading && <ActivityIndicator color={C.purple} style={{ marginVertical: 24 }} />}
        {!!error && <View style={s.notice}><Text style={s.body}>{error}</Text><Button title="Coba lagi" onPress={() => router.replace(path as never)} secondary /></View>}
        {!loading && section === 'artists' ? <View style={s.artistGrid}>{filteredArtists.map((artist) => <ArtistCard key={artist.id} artist={artist} cardWidth={artistCardWidth} />)}</View> : null}
        {!loading && section !== 'artists' ? filteredEvents.map((event) => <EventCard key={event.id} event={event} />) : null}
        {!loading && !error && (section === 'artists' ? filteredArtists.length === 0 : filteredEvents.length === 0) && <Text style={s.meta}>Belum ada data yang cocok.</Text>}
      </View>
    </ScrollView>
  </View>;
}

function HomeDashboard({ events, artists, loading, error, onRetry }: { events: ConcertEvent[]; artists: Artist[]; loading: boolean; error: string; onRetry: () => void }) {
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const { insets, topInset, gutter, innerWidth, maxContentWidth, getColumns, getCardWidth } = useResponsiveLayout();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [genre, setGenre] = useState('all');
  const [dateFilter, setDateFilter] = useState<HomeDateFilter>('all');
  const [sortBy, setSortBy] = useState<HomeSort>('popular');

  const cities = useMemo(() => [...new Set(events.map(homeCity).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id')), [events]);
  const featuredEvents = useMemo(() => {
    const activeEvents = events.filter((event) => event.status === 'open');
    const featured = activeEvents.filter((event) => event.featured);
    return (featured.length ? featured : activeEvents).slice(0, 3);
  }, [events]);
  const filteredEvents = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const end = new Date(now);
    if (dateFilter === 'week') end.setDate(end.getDate() + 7);
    if (dateFilter === 'month') end.setMonth(end.getMonth() + 1);
    const search = query.trim().toLocaleLowerCase('id');

    return events.filter((event) => {
      const searchable = [
        event.title,
        event.description,
        event.location,
        event.venue,
        event.genre,
        getHomeGenreText(event, artists),
        ...(event.artist_names || []),
        ...(event.artists_list || []).map((artist) => artist.name),
      ].filter(Boolean).join(' ').toLocaleLowerCase('id');
      if (search && !searchable.includes(search)) return false;
      if (city !== 'all' && !homeCity(event).toLocaleLowerCase('id').includes(city.toLocaleLowerCase('id'))) return false;
      if (!matchesHomeGenre(event, genre, artists)) return false;
      if (dateFilter !== 'all') {
        const eventTime = new Date(event.event_date).getTime();
        if (!Number.isFinite(eventTime) || eventTime < now.getTime() || eventTime > end.getTime()) return false;
      }
      return true;
    }).sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      if (sortBy === 'date') return new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
      if (sortBy === 'price') {
        const priceA = a.min_price ?? Math.min(...(a.ticket_categories || []).map((ticket) => ticket.price), Number.POSITIVE_INFINITY);
        const priceB = b.min_price ?? Math.min(...(b.ticket_categories || []).map((ticket) => ticket.price), Number.POSITIVE_INFINITY);
        return priceA - priceB;
      }
      return events.indexOf(a) - events.indexOf(b);
    });
  }, [artists, city, dateFilter, events, genre, query, sortBy]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return [...filteredEvents]
      .filter((event) => event.status === 'open' && new Date(event.event_date).getTime() >= now.getTime())
      .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
      .slice(0, 4);
  }, [filteredEvents]);
  const featuredIds = new Set(featuredEvents.map((event) => event.id));
  const recommendations = events.filter((event) => !featuredIds.has(event.id)).slice(0, 4);
  const eventCols = getColumns('compactEvents');
  const eventCardWidth = getCardWidth(eventCols, 10);
  const miniFeatureCols = getColumns('options');
  const miniFeatureWidth = getCardWidth(Math.min(miniFeatureCols, 2), 10, Math.max(innerWidth - 40, 200));
  const serviceCols = getColumns('services');
  const serviceCardWidth = getCardWidth(serviceCols, 10, Math.max(innerWidth - 28, 200));

  return <View style={[homeS.screen, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={homeS.screen} contentContainerStyle={[homeS.page, { paddingTop: topInset + 10, paddingHorizontal: gutter, alignItems: 'center' }]} keyboardShouldPersistTaps="handled">
      <View style={[homeS.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <View style={homeS.topbar}>
          <View style={{ flex: 1 }}><Text style={homeS.brand}>TIXORA</Text><Text style={homeS.topbarCaption}>Temukan konser pilihanmu</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={authenticated ? 'Profil' : 'Masuk'} onPress={() => router.push(authenticated ? '/profile' as never : '/login' as never)} style={[homeS.topbarAction, authenticated && homeS.topbarProfileAction]}>
            {authenticated ? <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Path d="M20 21a8 8 0 0 0-16 0 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8" stroke="#5b21b6" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg> : <Text style={homeS.topbarActionText}>Masuk</Text>}
          </Pressable>
        </View>

        <View style={homeS.hero}>
          <ImageBackground source={require('@/assets/images/landing-background.png')} resizeMode="cover" style={homeS.heroImage} />
          <View style={homeS.heroShade} />
          <Text style={homeS.heroKicker}>PILIHAN KONSER TERKINI</Text>
          <Text style={homeS.heroTitle}>{isAuthenticated() ? 'Hai, Teman.' : 'Temukan konser'}<Text style={homeS.heroTitleAccent}>{'\n'}yang ingin kamu datangi.</Text></Text>
          <Text style={homeS.heroText}>Jelajahi panggung, artis, dan pengalaman live dari berbagai kota. Cari berdasarkan selera dan tentukan tiketmu.</Text>
          <View style={homeS.heroActions}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/explore' as never)} style={homeS.primaryAction}><Text style={homeS.primaryActionText}>Lihat semua konser</Text><Text style={homeS.actionArrow}>›</Text></Pressable>
            {isAuthenticated() ? <Pressable accessibilityRole="button" onPress={() => router.push('/tickets' as never)} style={homeS.secondaryAction}><Text style={homeS.secondaryActionText}>Tiket saya</Text></Pressable> : null}
          </View>
          <View style={homeS.heroTrust}><Text style={homeS.heroTrustText}>✓  Pilihan konser terkini</Text><Text style={homeS.heroTrustText}>✓  Info tiket dan venue</Text></View>
          {featuredEvents[0] ? <HomeFeatureCard event={featuredEvents[0]} artists={artists} primary /> : <View style={homeS.emptyFeature}><Text style={homeS.emptyFeatureText}>Konser unggulan akan tampil di sini.</Text></View>}
          {featuredEvents.length > 1 ? <View style={homeS.miniFeatureRow}>{featuredEvents.slice(1, 3).map((event) => <HomeFeatureCard key={event.id} event={event} artists={artists} cardWidth={miniFeatureWidth} />)}</View> : null}
        </View>

        <View style={homeS.filterPanel}>
          <View><Text style={homeS.panelEyebrow}>MULAI JELAJAHI</Text><Text style={homeS.panelTitle}>Cari konser favoritmu</Text></View>
          <TextInput value={query} onChangeText={setQuery} placeholder="Konser, artis, atau venue" placeholderTextColor="#68617a" style={homeS.searchInput} returnKeyType="search" />
          <HomeFilterGroup title="Kota">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={homeS.chipRow}>
              {[{ value: 'all', label: 'Semua kota' }, ...cities.map((value) => ({ value, label: value }))].map((item) => <HomeChip key={item.value} label={item.label} selected={city === item.value} onPress={() => setCity(item.value)} />)}
            </ScrollView>
          </HomeFilterGroup>
          <HomeFilterGroup title="Genre musik">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={homeS.chipRow}>
              <HomeChip label="Semua genre" selected={genre === 'all'} onPress={() => setGenre('all')} />
              {HOME_GENRES.map((item) => <HomeChip key={item.id} label={item.label} selected={genre === item.id} onPress={() => setGenre(item.id)} />)}
            </ScrollView>
          </HomeFilterGroup>
          <HomeFilterGroup title="Tanggal">
            <View style={homeS.optionRow}>{([{ id: 'all', label: 'Semua' }, { id: 'week', label: '7 hari' }, { id: 'month', label: '30 hari' }] as { id: HomeDateFilter; label: string }[]).map((item) => <HomeChip key={item.id} label={item.label} selected={dateFilter === item.id} onPress={() => setDateFilter(item.id)} />)}</View>
          </HomeFilterGroup>
          <HomeFilterGroup title="Urutkan">
            <View style={homeS.optionRow}>{([{ id: 'popular', label: 'Populer' }, { id: 'date', label: 'Tanggal' }, { id: 'price', label: 'Harga' }] as { id: HomeSort; label: string }[]).map((item) => <HomeChip key={item.id} label={item.label} selected={sortBy === item.id} onPress={() => setSortBy(item.id)} />)}</View>
          </HomeFilterGroup>
          {(query || city !== 'all' || genre !== 'all' || dateFilter !== 'all' || sortBy !== 'popular') ? <Pressable accessibilityRole="button" onPress={() => { setQuery(''); setCity('all'); setGenre('all'); setDateFilter('all'); setSortBy('popular'); }} style={homeS.resetButton}><Text style={homeS.resetText}>Reset filter</Text></Pressable> : null}
        </View>

        <View style={homeS.section}>
          <HomeSectionHeading eyebrow="PILIH SUASANA" title="Jelajahi berdasarkan genre" detail="Temukan panggung yang sesuai dengan musik favoritmu." />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={homeS.genreRail} nestedScrollEnabled>
            {HOME_GENRES.map((item) => {
              const count = events.filter((event) => matchesHomeGenre(event, item.id, artists)).length;
              const representative = events.find((event) => matchesHomeGenre(event, item.id, artists));
              const poster = mediaUrl(representative?.poster);
              return <Pressable accessibilityRole="button" key={item.id} onPress={() => setGenre(item.id)} style={[homeS.genreCard, genre === item.id && homeS.genreCardSelected]}>
                {poster ? <Image source={{ uri: poster }} style={homeS.genreImage} /> : null}
                <View style={homeS.genreShade} />
                <Text style={homeS.genreIcon}>♫</Text><Text style={homeS.genreTitle}>{item.label}</Text><Text style={homeS.genreCount}>{count} konser</Text>
              </Pressable>;
            })}
          </ScrollView>
        </View>

        <View style={homeS.section}>
          <HomeSectionHeading eyebrow="HASIL PENCARIAN" title="Konser sesuai pilihanmu" detail="Daftar diperbarui berdasarkan kata kunci dan filter." />
          <Text style={homeS.resultCount}>{filteredEvents.length} event ditemukan</Text>
          {loading ? <ActivityIndicator color={C.purple} style={homeS.loading} /> : null}
          {!loading && !!error ? <View style={homeS.errorCard}><Text style={homeS.errorText}>{error}</Text><Pressable accessibilityRole="button" onPress={onRetry}><Text style={homeS.moreGenresText}>Muat ulang</Text></Pressable></View> : null}
          {!loading && !error && filteredEvents.length === 0 ? <Text style={homeS.emptyText}>Belum ada konser yang cocok. Ubah filter atau coba lagi nanti.</Text> : null}
          {!loading ? <View style={s.homeEventGrid}>{filteredEvents.slice(0, 4).map((event) => <EventCard key={event.id} event={event} genreLabel={getHomeGenreLabel(event, artists)} compact cardWidth={eventCardWidth} />)}</View> : null}
          {filteredEvents.length > 4 ? <Pressable accessibilityRole="button" onPress={() => router.push('/explore' as never)} style={homeS.allEventsButton}><Text style={homeS.allEventsText}>Jelajahi seluruh jadwal  ›</Text></Pressable> : null}
        </View>

        <View style={homeS.section}>
          <HomeSectionHeading eyebrow="KURASI TIXORA" title="Konser unggulan" detail="Pilihan event yang sedang jadi sorotan." />
          {featuredEvents.length ? <View style={homeS.recommendationGrid}>{featuredEvents.map((event) => <HomeFeatureCard key={event.id} event={event} artists={artists} cardWidth={eventCardWidth} />)}</View> : <Text style={homeS.emptyText}>Belum ada konser unggulan.</Text>}
        </View>

        <View style={homeS.section}>
          <HomeSectionHeading eyebrow="JADWAL TERBARU" title="Konser yang akan datang" detail="Pilih jadwal yang paling cocok untukmu." />
          {upcomingEvents.length ? <View style={s.homeEventGrid}>{upcomingEvents.map((event) => <EventCard key={event.id} event={event} genreLabel={getHomeGenreLabel(event, artists)} compact cardWidth={eventCardWidth} />)}</View> : <Text style={homeS.emptyText}>Belum ada konser mendatang pada filter ini.</Text>}
          <Pressable accessibilityRole="button" onPress={() => router.push('/explore' as never)} style={homeS.allEventsButton}><Text style={homeS.allEventsText}>Jelajahi seluruh jadwal  ›</Text></Pressable>
        </View>

        <View style={homeS.section}>
          <HomeSectionHeading eyebrow="PILIHAN BERIKUTNYA" title="Mungkin kamu suka" detail="Rekomendasi event yang tersedia saat ini." />
          {recommendations.length ? <View style={homeS.recommendationGrid}>{recommendations.map((event) => <HomeFeatureCard key={event.id} event={event} artists={artists} cardWidth={eventCardWidth} />)}</View> : <Text style={homeS.emptyText}>Belum ada rekomendasi event.</Text>}
        </View>

        <View style={homeS.serviceGrid}>
          {[
            ['01', 'E-ticket digital', 'Akses tiket dari halaman akunmu.'],
            ['02', 'Pilihan kategori', 'Bandingkan jenis tiket yang tersedia.'],
            ['03', 'Pembayaran tercatat', 'Pantau status transaksi dan pesanan.'],
            ['04', 'Status real-time', 'Lihat pembaruan status tiketmu.'],
          ].map(([number, title, detail]) => <View key={number} style={[homeS.serviceCard, { width: serviceCardWidth }]}><Text style={homeS.serviceNumber}>{number}</Text><Text style={homeS.serviceTitle}>{title}</Text><Text style={homeS.serviceText}>{detail}</Text></View>)}
        </View>
        <View style={homeS.accountCard}>
          <View><Text style={homeS.accountTitle}>Kelola pengalaman konsermu</Text><Text style={homeS.accountText}>Pesanan dan tiket tersimpan di akunmu.</Text></View>
          {[['Pesanan', '/orders'], ['Tiket saya', '/tickets'], ['Profil', '/profile'], ['Masuk', '/login']].map(([label, href]) => <Pressable key={href} accessibilityRole="button" style={homeS.accountLink} onPress={() => router.push(href as never)}><Text style={homeS.accountLinkText}>{label}</Text><Text style={homeS.accountLinkArrow}>›</Text></Pressable>)}
        </View>
      </View>
    </ScrollView>
  </View>;
}

function HomeFeatureCard({ event, artists, primary = false, cardWidth }: { event: ConcertEvent; artists: Artist[]; primary?: boolean; cardWidth?: number }) {
  const poster = mediaUrl(event.poster);
  return <Pressable accessibilityRole="button" onPress={() => router.push(`/events/${event.slug || event.id}` as never)} style={[homeS.featureCard, primary ? homeS.primaryFeatureCard : homeS.miniFeatureCard, cardWidth ? { width: cardWidth } : null]}>
    {poster ? <ImageBackground source={{ uri: poster }} resizeMode="cover" style={homeS.featureImage} /> : null}
    <View style={homeS.featureShade} />
    <View style={homeS.featureCopy}>
      <Text style={homeS.featureGenre}>{getHomeGenreLabel(event, artists) || 'LIVE MUSIC'}</Text>
      <Text numberOfLines={2} style={[homeS.featureTitle, !primary && homeS.miniFeatureTitle]}>{event.title}</Text>
      <Text numberOfLines={1} style={homeS.featureMeta}>{dateLabel(event.event_date)} · {event.location || 'Lokasi menyusul'}</Text>
    </View>
  </Pressable>;
}

function HomeSectionHeading({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) {
  return <View style={homeS.sectionHeading}><Text style={homeS.sectionEyebrow}>{eyebrow}</Text><Text style={homeS.sectionTitle}>{title}</Text><Text style={homeS.sectionDetail}>{detail}</Text></View>;
}

function HomeFilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return <View style={homeS.filterGroup}><Text style={homeS.filterLabel}>{title}</Text>{children}</View>;
}

function HomeChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[homeS.chip, selected && homeS.chipSelected]}><Text style={[homeS.chipText, selected && homeS.chipTextSelected]}>{label}</Text></Pressable>;
}

function AccountScreen() {
  const { insets, topInset, bottomInset, gutter, maxContentWidth } = useResponsiveLayout();
  const items = [
    ['Masuk', '/login'], ['Buat akun', '/register'], ['Pesanan saya', '/orders'], ['Tiket saya', '/tickets'], ['Profil', '/profile'], ['Kebijakan pembayaran', '/scan-payment'], ['Dashboard admin', '/admin'], ['Kelola event', '/admin/events'], ['Kelola artis', '/admin/artists'], ['Kelola pesanan', '/admin/orders'], ['Kelola pengguna', '/admin/users'], ['Permintaan katalog', '/admin/requests'], ['Pemindaian tiket', '/admin/scan'],
  ];
  return <View style={[s.screen, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: topInset + 14, paddingBottom: Math.max(bottomInset, 20) + 18, paddingHorizontal: gutter, alignItems: 'center' }]}>
      <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <Text style={s.brand}>TIXORA</Text><Text style={s.heading}>Akun & layanan</Text><Text style={s.body}>Masuk untuk mengelola pesanan, tiket, dan profilmu.</Text>
        <Button title="Masuk" onPress={() => router.push('/login' as never)} />
        <Button title="Buat akun" onPress={() => router.push('/register' as never)} secondary />
        {items.slice(2).map(([title, href]) => <Pressable key={href} accessibilityRole="button" style={s.linkRow} onPress={() => router.push(href as never)}><Text style={s.body}>{title}</Text><Text style={s.meta}>›</Text></Pressable>)}
      </View>
    </ScrollView>
  </View>;
}

export function GenericPage({ title, subtitle }: { title?: string; subtitle?: string }) {
  const path = usePathname();
  const params = useLocalSearchParams<{ rest?: string[]; token?: string | string[]; redirect?: string | string[]; eventId?: string }>();
  const { insets, topInset, bottomInset, gutter, maxContentWidth, getColumns, getCardWidth } = useResponsiveLayout();
  const raw = (params.rest || []).join('/');
  const finalTitle = title || raw.split('/').filter(Boolean).map((v) => v.replace(/-/g, ' ')).join(' · ') || 'Layanan';
  const [selectedPayment, setSelectedPayment] = useState('Transfer bank');
  const isCheckout = path.includes('checkout');
  const checkoutPath = `/checkout${params.eventId ? `?eventId=${encodeURIComponent(params.eventId)}` : ''}`;
  useEffect(() => {
    if (isCheckout && !isAuthenticated()) {
      router.replace(`/login?redirect=${encodeURIComponent(checkoutPath)}` as never);
    }
  }, [checkoutPath, isCheckout]);
  const isAuth = path.includes('login') || path.includes('register') || path.includes('forgot-password');
  if (isAuth || path.includes('forgot-token')) return <AuthScreen path={path} token={params.token} redirect={params.redirect} />;
  if (isCheckout && !isAuthenticated()) return <View style={[s.screen, s.emptyCentered, { paddingTop: topInset, paddingBottom: bottomInset }]}><StatusBar style="dark" /><View style={s.empty}><Text style={s.cardTitle}>Mengalihkan ke halaman login...</Text></View></View>;

  const statCols = getColumns('options');
  const statWidth = getCardWidth(statCols, 10);

  return <View style={[s.screen, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: topInset + 14, paddingBottom: Math.max(bottomInset, 24) + 18, paddingHorizontal: gutter, alignItems: 'center' }]}>
      <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <Pressable accessibilityRole="button" onPress={goBackOrHome} style={s.backButton}><Text style={s.back}>‹  Kembali</Text></Pressable>
        <Text style={s.eyebrow}>TIXORA</Text><Text style={s.heading}>{finalTitle}</Text><Text style={s.body}>{subtitle || 'Kelola informasi dan aktivitas konser kamu.'}</Text>
        {path.includes('checkout') && <><Text style={s.sectionTitle}>Ringkasan pesanan</Text><View style={s.ticketRow}><Text style={s.body}>Tiket konser</Text><Text style={s.price}>Pilih dari detail konser</Text></View><Button title="Lanjut ke pembayaran" onPress={() => router.push('/payments/demo' as never)} /></>}
        {path.includes('payment') && <><Text style={s.sectionTitle}>Pilih metode pembayaran</Text>{['Transfer bank', 'QRIS', 'Unggah bukti pembayaran'].map((v) => <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: selectedPayment === v }} onPress={() => setSelectedPayment(v)} style={[s.linkRow, selectedPayment === v && s.linkRowSelected]}><Text style={s.body}>{v}</Text><Text style={s.meta}>{selectedPayment === v ? 'Dipilih' : '›'}</Text></Pressable>)}</>}
        {(path.includes('orders') || path.includes('tickets')) && <View style={s.empty}><Text style={s.cardTitle}>Belum ada {path.includes('orders') ? 'pesanan' : 'tiket'}</Text><Text style={s.meta}>Pesanan dan tiket kamu akan muncul di sini.</Text><Button title="Cari konser" onPress={() => router.replace('/explore' as never)} /></View>}
        {(path.includes('/admin') || path.includes('/profile')) && <View style={s.grid}>{(path.includes('/admin') ? ['Pendapatan', 'Pesanan', 'Tiket terjual', 'Total event'] : ['Nama lengkap', 'Email', 'Nomor telepon', 'Simpan profil']).map((v) => <View key={v} style={[s.stat, { width: statWidth }]}><Text style={s.meta}>{v}</Text><Text style={s.cardTitle}>{path.includes('/admin') ? '-' : 'Atur informasi'}</Text></View>)}</View>}
        {path.includes('/admin') && <View style={s.footerLinks}>{['Events', 'Artists', 'Orders', 'Users', 'Tickets', 'Requests', 'Scan'].map((v) => <Pressable key={v} accessibilityRole="button" style={s.linkRow} onPress={() => router.push(`/admin/${v.toLowerCase()}` as never)}><Text style={s.body}>Kelola {v}</Text><Text style={s.meta}>›</Text></Pressable>)}</View>}
        {!path.includes('checkout') && !path.includes('payment') && !path.includes('orders') && !path.includes('tickets') && !path.includes('/admin') && !path.includes('/profile') && <Button title="Buka katalog konser" onPress={() => router.replace('/explore' as never)} />}
      </View>
    </ScrollView>
  </View>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { paddingBottom: 42, gap: 14 },
  responsiveInner: { width: '100%', gap: 14 },
  emptyCentered: { justifyContent: 'center', padding: 20 },
  topline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  brand: { color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: 2 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: 'white', fontSize: 22 },
  sectionTitle: { marginTop: 12, color: C.ink, fontSize: 20, fontWeight: '800' },
  search: { minHeight: 50, borderRadius: 14, backgroundColor: 'white', borderColor: C.border, borderWidth: 1, paddingHorizontal: 15, fontSize: 15, color: C.ink },
  homeEventGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  eventCard: { backgroundColor: C.paper, borderRadius: 18, borderColor: C.border, borderWidth: 1, overflow: 'hidden', marginBottom: 2 },
  eventCardCompact: {},
  poster: { width: '100%', height: 190, backgroundColor: '#271d40' },
  posterCompact: { height: 118 },
  posterFallback: { alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: '#281c43' },
  posterMark: { color: '#d5c5ed', fontWeight: '800', letterSpacing: 3, fontSize: 11 },
  posterTitle: { color: 'white', fontWeight: '900', fontSize: 22, textAlign: 'center', marginTop: 10 },
  posterTitleCompact: { fontSize: 15, marginTop: 5 },
  cardBody: { padding: 15, gap: 6 },
  cardBodyCompact: { padding: 10, gap: 4 },
  eyebrow: { color: C.purple, fontSize: 10, letterSpacing: 1.2, fontWeight: '800', textTransform: 'uppercase' },
  eyebrowCompact: { fontSize: 9, letterSpacing: 0.6 },
  cardTitle: { color: C.ink, fontSize: 17, lineHeight: 22, fontWeight: '800' },
  cardTitleCompact: { fontSize: 13, lineHeight: 18 },
  meta: { color: C.muted, fontSize: 12, lineHeight: 18 },
  metaCompact: { fontSize: 11, lineHeight: 15 },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 },
  cardFootCompact: { flexDirection: 'column', alignItems: 'flex-start', gap: 5, marginTop: 3 },
  price: { color: '#071653', fontWeight: '900', fontSize: 14 },
  priceCompact: { fontSize: 12 },
  pill: { overflow: 'hidden', color: C.green, backgroundColor: '#e4f5ed', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, fontSize: 10, fontWeight: '800' },
  pillCompact: { paddingHorizontal: 8, paddingVertical: 4, fontSize: 10 },
  button: { backgroundColor: C.purple, minHeight: 48, paddingHorizontal: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 5 },
  buttonText: { color: 'white', fontWeight: '800', fontSize: 14 },
  secondaryButton: { backgroundColor: C.lavender },
  secondaryText: { color: C.purple },
  artistGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  artistCard: { padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.border },
  artistPhoto: { width: '100%', aspectRatio: 1, borderRadius: 14, backgroundColor: '#d9cdea', marginBottom: 10 },
  photoFallback: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 42, color: C.purple, fontWeight: '900' },
  detailImage: { width: '100%', height: 260, borderRadius: 22, backgroundColor: '#281c43' },
  heading: { color: C.ink, fontSize: 28, fontWeight: '900', lineHeight: 34, textTransform: 'capitalize' },
  body: { color: '#514b60', fontSize: 14, lineHeight: 22 },
  backButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  back: { color: C.purple, fontWeight: '800', fontSize: 15 },
  ticketRow: { backgroundColor: C.paper, borderRadius: 15, borderWidth: 1, borderColor: C.border, padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  footerLinks: { marginTop: 14 },
  linkRow: { minHeight: 54, paddingVertical: 12, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: C.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkRowSelected: { backgroundColor: '#ede9fe', borderRadius: 10, paddingHorizontal: 12 },
  empty: { backgroundColor: C.paper, padding: 20, borderRadius: 18, gap: 8, alignItems: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { padding: 14, borderRadius: 15, backgroundColor: C.paper, borderWidth: 1, borderColor: C.border, gap: 8 },
  notice: { padding: 14, borderRadius: 15, backgroundColor: C.paper, gap: 8 },
});
