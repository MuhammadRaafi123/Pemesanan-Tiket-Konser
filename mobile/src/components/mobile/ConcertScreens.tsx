import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { router, useFocusEffect, useLocalSearchParams, usePathname } from 'expo-router';
import { apiGet, dateLabel, fetchArtistById, fetchArtists, fetchEventById, fetchEvents, getAuthUser, isAuthRestored, isAuthenticated, mediaUrl, rupiah, setAuthSession, subscribeAuth, timeLabel, type Artist, type ConcertEvent } from './api';
import { addCartItem, getCartItems } from './cart';
import { useResponsiveLayout } from './useResponsiveLayout';

function goBackOrHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/' as never);
}

function openTicketFlow(destination: string) {
  if (isAuthenticated()) {
    router.push(destination as never);
    return;
  }

  router.push(`/login?redirect=${encodeURIComponent(destination)}` as never);
}

type Mode = 'home' | 'events' | 'artists';
type EventSort = 'recommended' | 'lowest' | 'highest' | 'date';
type ArtistSort = 'popular' | 'az' | 'za' | 'events';
const C = { night: '#0b0917', nightSoft: '#100d20', purple: '#8b5cf6', lilac: '#c4b5fd', pale: '#f2effb', white: '#fffdfc', ink: '#171329', muted: '#656078', border: '#e5deed' };
const landingBackground = require('@/assets/images/landing-background.png');
const logo = require('@/assets/images/tixora-logo.png');
const GENRES = [
  { id: 'pop', label: 'Pop' }, { id: 'rock', label: 'Rock & Indie' }, { id: 'kpop', label: 'K-Pop' },
  { id: 'hiphop', label: 'Hip-Hop & Rap' }, { id: 'rnb', label: 'R&B & Soul' }, { id: 'edm', label: 'EDM & Electronic' },
  { id: 'jazz', label: 'Jazz & Blues' }, { id: 'metal', label: 'Metal & Punk' }, { id: 'folk', label: 'Folk & Country' },
  { id: 'reggae', label: 'Reggae' }, { id: 'classical', label: 'Klasik' }, { id: 'dangdut', label: 'Dangdut' },
  { id: 'festival', label: 'Festival' },
];
const EVENT_GENRE_TERMS: Record<string, string[]> = {
  pop: ['pop'],
  rock: ['rock', 'indie'],
  kpop: ['k-pop', 'kpop', 'korean'],
  hiphop: ['hip-hop', 'hip hop', 'hiphop', 'rap'],
  rnb: ['r&b', 'rnb', 'rhythm and blues', 'soul'],
  edm: ['edm', 'electronic', 'dance'],
  jazz: ['jazz', 'blues'],
  metal: ['metal', 'punk', 'hardcore'],
  folk: ['folk', 'country', 'bluegrass'],
  reggae: ['reggae', 'ska', 'dancehall'],
  classical: ['classical', 'klasik', 'orchestra', 'orchestral'],
  dangdut: ['dangdut'],
  festival: ['festival'],
};
const CITIES = ['Jakarta', 'Bandung', 'Surabaya', 'Bali', 'Yogyakarta', 'Semarang'];
const EVENT_SORTS: { value: EventSort; label: string }[] = [
  { value: 'recommended', label: 'Rekomendasi' },
  { value: 'lowest', label: 'Harga terendah' },
  { value: 'highest', label: 'Harga tertinggi' },
  { value: 'date', label: 'Jadwal terdekat' },
];
const ARTIST_GENRES = [
  { id: 'all', label: 'Semua Genre' },
  { id: 'pop', label: 'Pop' },
  { id: 'rock', label: 'Rock & Indie' },
  { id: 'kpop', label: 'K-Pop' },
  { id: 'hiphop', label: 'Hip-Hop & Rap' },
  { id: 'rnb', label: 'R&B & Soul' },
  { id: 'edm', label: 'EDM & Electronic' },
  { id: 'jazz', label: 'Jazz & Blues' },
  { id: 'metal', label: 'Metal & Punk' },
  { id: 'folk', label: 'Folk & Country' },
  { id: 'reggae', label: 'Reggae' },
  { id: 'classical', label: 'Klasik' },
  { id: 'dangdut', label: 'Dangdut' },
];
const ARTIST_SORTS: { value: ArtistSort; label: string }[] = [
  { value: 'popular', label: 'Paling populer' },
  { value: 'az', label: 'Nama: A - Z' },
  { value: 'za', label: 'Nama: Z - A' },
  { value: 'events', label: 'Konser terbanyak' },
];
const ARTIST_GENRE_TERMS: Record<string, string[]> = {
  pop: ['pop'],
  rock: ['rock', 'indie'],
  kpop: ['k-pop', 'kpop', 'korean'],
  hiphop: ['hip-hop', 'hip hop', 'hiphop', 'rap'],
  rnb: ['r&b', 'rnb', 'rhythm and blues', 'soul'],
  edm: ['edm', 'electronic', 'dance'],
  jazz: ['jazz', 'blues'],
  metal: ['metal', 'punk', 'hardcore'],
  folk: ['folk', 'country', 'bluegrass'],
  reggae: ['reggae', 'ska', 'dancehall'],
  classical: ['classical', 'klasik', 'orchestra', 'orchestral'],
  dangdut: ['dangdut'],
};
const TICKETS = [
  { name: 'Regular', price: 450000, perks: ['Akses area regular', 'E-ticket digital', 'Free standing'] },
  { name: 'Festival', price: 850000, perks: ['Akses festival floor', 'Fast lane entry', 'Exclusive wristband'] },
  { name: 'VIP', price: 1650000, perks: ['Zona dekat panggung', 'Dedicated entrance', 'Merchandise eksklusif'] },
  { name: 'VVIP', price: 2850000, perks: ['Premium viewing deck', 'Lounge & refreshments', 'Meet & greet session'] },
];

export default function ConcertScreens({ mode }: { mode?: Mode }) {
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const pathname = usePathname();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEvent = pathname.startsWith('/events/') && Boolean(id);
  const isArtist = pathname.startsWith('/artists/') && Boolean(id);
  const isDetail = isEvent || isArtist;
  const section = mode || (isArtist ? 'artists' : 'events');
  const [events, setEvents] = useState<ConcertEvent[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [detail, setDetail] = useState<ConcertEvent | Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [selectedCity, setSelectedCity] = useState('all');
  const [eventSort, setEventSort] = useState<EventSort>('recommended');
  const [selectedTicket, setSelectedTicket] = useState('Regular');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (isDetail) return;
    let active = true;
    setLoading(true);
    setError('');
    const wantsEvents = section !== 'artists';
    Promise.allSettled([wantsEvents ? fetchEvents() : Promise.resolve(null), fetchArtists()]).then(([eventResult, artistResult]) => {
      if (!active) return;
      if (eventResult.status === 'fulfilled' && eventResult.value) setEvents(eventResult.value);
      if (artistResult.status === 'fulfilled' && artistResult.value) setArtists(artistResult.value);
      if (eventResult.status === 'rejected' || artistResult.status === 'rejected') {
        const failure = eventResult.status === 'rejected' ? eventResult.reason : artistResult.status === 'rejected' ? artistResult.reason : null;
        setError(failure instanceof Error ? failure.message : 'Katalog belum dapat dimuat. Periksa alamat API dan coba lagi.');
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [isDetail, section, reload]);

  useEffect(() => {
    if (!isDetail || !id) return;
    let active = true;
    setDetail(null);
    setDetailLoading(true);
    (isArtist ? fetchArtistById(id) : fetchEventById(id)).then((value) => {
      if (!active) return;
      setDetail(value);
      setDetailLoading(false);
    }).catch(() => {
      if (!active) return;
      setDetail(null);
      setDetailLoading(false);
    });
    return () => { active = false; };
  }, [isDetail, isArtist, id]);

  const selectedEvent = useMemo(() => events.find((event) => event.status === 'open' && new Date(event.event_date).getTime() >= Date.now()) || events.find((event) => event.status === 'open') || events[0] || null, [events]);
  const filteredEvents = useMemo(() => events.filter((event) => {
    const text = [
      event.title, event.description, event.location, event.venue, event.genre,
      event.artists?.name, event.artists?.genre,
      ...(event.artist_names || []),
      ...(event.artists_list || []).flatMap((artist) => [artist.name, artist.genre]),
      ...(event.ticket_categories || []).map((category) => category.category_name),
      ...(event.highlights || []),
    ].filter(Boolean).join(' ').toLocaleLowerCase('id');
    return text.includes(query.trim().toLocaleLowerCase('id')) && (selectedGenre === 'all' || matchesGenre(event, selectedGenre, artists));
  }), [artists, events, query, selectedGenre]);

  if (isDetail) return <ConcertDetail item={detail} isEvent={isEvent} loading={detailLoading} />;
  if (section === 'home') return <LandingHome events={events} artists={artists} event={selectedEvent} loading={loading} error={error} query={query} setQuery={setQuery} filteredEvents={filteredEvents} selectedGenre={selectedGenre} setSelectedGenre={setSelectedGenre} selectedTicket={selectedTicket} setSelectedTicket={setSelectedTicket} onRetry={() => setReload((value) => value + 1)} />;
  if (section === 'artists') return <ArtistCatalog artists={artists} loading={loading} query={query} setQuery={setQuery} error={error} authenticated={authenticated} onRetry={() => setReload((value) => value + 1)} />;
  return <EventCatalog events={filteredEvents} allEvents={events} loading={loading} error={error} query={query} setQuery={setQuery} selectedGenre={selectedGenre} setSelectedGenre={setSelectedGenre} selectedCity={selectedCity} setSelectedCity={setSelectedCity} sortBy={eventSort} setSortBy={setEventSort} authenticated={authenticated} onRetry={() => setReload((value) => value + 1)} />;
}

export function AccountScreen() {
  const { topInset, insets, gutter, maxContentWidth } = useResponsiveLayout();
  const authRestored = useSyncExternalStore(subscribeAuth, isAuthRestored, () => false);
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const user = useSyncExternalStore(subscribeAuth, getAuthUser, () => null);
  const [logoutError, setLogoutError] = useState('');
  const logout = async () => {
    setLogoutError('');
    try {
      await setAuthSession(null, null);
      router.replace('/' as never);
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Gagal keluar dari akun. Coba lagi.');
    }
  };
  return <View style={[s.safeLight, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={s.screenLight} contentContainerStyle={[s.accountPage, { paddingTop: topInset + 72, paddingHorizontal: gutter, alignItems: 'center' }]}>
      <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <View style={s.accountIntro}>
          <Text style={s.eyebrow}>{authenticated ? `AKUN ${user?.role?.toUpperCase() || ''}` : 'TIXORA MEMBERSHIP'}</Text>
          <Text style={s.accountTitle}>{authenticated ? user?.name || 'Akun aktif' : 'Akun & layanan'}</Text>
          <Text style={s.bodyMuted}>{!authRestored ? 'Memulihkan sesi akun...' : authenticated ? user?.email || 'Kamu sudah masuk.' : 'Masuk untuk mengelola akun dan melanjutkan pemesanan tiket.'}</Text>
          {!authRestored ? null : authenticated ? (
            <PrimaryButton title="Keluar dari akun" onPress={logout} />
          ) : (
            <View style={s.accountActions}>
              <PrimaryButton title="Masuk" onPress={() => router.push('/login' as never)} />
              <Pressable accessibilityRole="button" style={s.accountSignup} onPress={() => router.push('/register' as never)}>
                <Text style={s.accountSignupText}>Buat akun</Text>
              </Pressable>
            </View>
          )}
          {logoutError ? <Text accessibilityRole="alert" style={s.bodyMuted}>{logoutError}</Text> : null}
        </View>
        <Text style={s.accountFootnote}>Tixora · Temukan momen musikmu.</Text>
      </View>
    </ScrollView>
    <View pointerEvents="box-none" style={[s.catalogNavbar, { paddingTop: topInset, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <TopBar light />
    </View>
  </View>;
}

type LandingHeaderHandle = { setScrolled: (next: boolean) => void };

const LandingHeader = forwardRef<LandingHeaderHandle, {
  scrollY: Animated.Value;
  topInset: number;
  leftInset: number;
  rightInset: number;
}>(function LandingHeader({ scrollY, topInset, leftInset, rightInset }, ref) {
  const [scrolled, setScrolled] = useState(false);

  useImperativeHandle(ref, () => ({ setScrolled }), []);

  const backdropOpacity = scrollY.interpolate({
    inputRange: [0, 28],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return <View
    pointerEvents="box-none"
    style={[
      s.landingHeader,
      {
        paddingTop: topInset,
        paddingLeft: leftInset,
        paddingRight: rightInset,
      },
    ]}
  >
    <StatusBar style={scrolled ? 'dark' : 'light'} />
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        s.landingHeaderBackdrop,
        { opacity: backdropOpacity },
      ]}
    />
    <TopBar light={scrolled} transparent />
  </View>;
});

function LandingHome(props: {
  events: ConcertEvent[]; artists: Artist[]; event: ConcertEvent | null; loading: boolean; error: string; query: string;
  setQuery: (value: string) => void; filteredEvents: ConcertEvent[]; selectedGenre: string; setSelectedGenre: (value: string) => void;
  selectedTicket: string; setSelectedTicket: (value: string) => void; onRetry: () => void;
}) {
  const { events, artists, event, loading, error, query, setQuery, filteredEvents, selectedGenre, setSelectedGenre, selectedTicket, setSelectedTicket, onRetry } = props;
  const { height, insets, topInset, gutter, isNarrow, isTablet, isDesktop, maxContentWidth, getColumns, getCardWidth } = useResponsiveLayout();
  const [scrollY] = useState(() => new Animated.Value(0));
  const headerRef = useRef<LandingHeaderHandle>(null);
  const scrolledRef = useRef(false);
  const ticket = TICKETS.find((item) => item.name === selectedTicket) || TICKETS[0];

  const syncScrolled = (y: number) => {
    const next = y > 16;
    if (next !== scrolledRef.current) {
      scrolledRef.current = next;
      headerRef.current?.setScrolled(next);
    }
  };

  const handleScroll = useMemo(
    () => Animated.event(
      [{ nativeEvent: { contentOffset: { y: scrollY } } }],
      {
        useNativeDriver: true,
        listener: (scrollEvent: NativeSyntheticEvent<NativeScrollEvent>) => {
          syncScrolled(scrollEvent.nativeEvent.contentOffset.y);
        },
      },
    ),
    [scrollY],
  );

  const eventCols = getColumns('compactEvents');
  const eventCardWidth = getCardWidth(eventCols, 12);
  const ticketCols = getColumns('options');
  const ticketTabWidth = getCardWidth(ticketCols, 8);
  const heroMinHeight = Math.min(Math.max(height * 0.58, 420), 560);
  const genreCardWidth = isNarrow ? 136 : isTablet || isDesktop ? 168 : 148;
  const isWide = isTablet || isDesktop;

  return <View style={[s.safeNight, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <Animated.ScrollView
      style={s.screenDark}
      contentContainerStyle={s.landingPage}
      keyboardShouldPersistTaps="handled"
      onScroll={handleScroll}
      onScrollEndDrag={(scrollEvent) => syncScrolled(scrollEvent.nativeEvent.contentOffset.y)}
      onMomentumScrollEnd={(scrollEvent) => syncScrolled(scrollEvent.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
    >
      <View style={[s.hero, { minHeight: heroMinHeight, paddingTop: topInset + (isNarrow ? 68 : 78), paddingBottom: isNarrow ? 34 : 48, paddingHorizontal: gutter }]}>
        <View style={s.heroImageMotion}>
          <Image source={landingBackground} style={s.heroImage} contentFit="cover" transition={200} />
        </View>
        <View pointerEvents="none" style={s.eventPosterShade} />
        <View style={[s.heroContent, maxContentWidth ? { maxWidth: maxContentWidth, alignSelf: 'center', width: '100%' } : null]}>
          <View style={s.heroTextGroup}>
            <Text style={[s.heroTitle, isNarrow && s.heroTitleNarrow, isWide && s.heroTitleWide]}>TIXORA</Text>
            <Text style={[s.heroAccent, isNarrow && s.heroAccentNarrow, isWide && s.heroAccentWide]}>TEMUKAN{'\n'}MOMEN{'\n'}MUSIKMU</Text>
            {event && event.title.trim().toLocaleLowerCase('id') !== 'test' ? <Text style={s.featureEventTitle}>{event.title}</Text> : null}
            <Text style={[s.heroCopy, isNarrow && s.heroCopyNarrow, isWide && s.heroCopyWide]}>Temukan konser favorit, kenali lineup artis, dan pesan tiket resmi dengan mudah lewat Tixora. Pilih konsermu, amankan tiketnya, dan nikmati momen musik yang paling kamu tunggu.</Text>
          </View>
          <View style={s.heroActions}>
            <PrimaryButton title="Pesan Tiket" onPress={() => event ? openTicketFlow(`/events/${event.slug || event.id}`) : router.push('/explore' as never)} />
            <Pressable accessibilityRole="button" style={s.outlineButton} onPress={() => router.push('/artists' as never)}>
              <Text style={s.outlineText}>Lihat lineup</Text>
              <InterfaceIcon name="arrow-down" color="white" size={15} />
            </Pressable>
          </View>
          <Text style={s.heroTrust}>Tiket resmi Tixora  <Text style={s.dot}>{'\u00B7'}</Text>  E-ticket instan  <Text style={s.dot}>{'\u00B7'}</Text>  Pembayaran aman</Text>
        </View>
      </View>

      <View style={[s.landingSearch, { paddingHorizontal: gutter, alignItems: 'center' }]}>
        <View style={[s.searchBox, s.landingSearchBox, maxContentWidth ? { maxWidth: maxContentWidth, width: '100%' } : { width: '100%' }]}>
          <SearchGlyph color="#6d28d9" />
          <TextInput value={query} onChangeText={setQuery} placeholder="Cari konser, artis, atau venue" placeholderTextColor="#756e87" style={s.searchInput} returnKeyType="search" />
          {query ? <Pressable accessibilityRole="button" onPress={() => setQuery('')} accessibilityLabel="Hapus pencarian" style={s.searchClearButton}>
            <Text style={s.searchClear}>Hapus</Text>
          </Pressable> : null}
        </View>
      </View>

      <View style={[s.lightSection, { paddingHorizontal: gutter, alignItems: 'center' }]}>
        <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
          <SectionHeader eyebrow="PILIH SUASANA" title="Jelajahi berdasarkan genre" description="Temukan konser yang cocok dengan musik favoritmu." />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.genreRail, { paddingRight: gutter }]}>
            {GENRES.map((genre, index) => {
              const genreEvent = events.find((item) => matchesGenre(item, genre.id, artists)) || events[index];
              const artwork = mediaUrl(genreEvent?.poster);
              const count = events.filter((item) => matchesGenre(item, genre.id, artists)).length;
              return <Pressable key={genre.id} accessibilityRole="button" onPress={() => router.push(`/explore?genre=${encodeURIComponent(genre.id)}` as never)} style={[s.genreCard, { width: genreCardWidth }]}>
                {artwork ? <Image source={{ uri: artwork }} style={s.genreImage} contentFit="cover" transition={180} /> : null}
                <View style={s.genreShade} />
                <View style={s.genreIcon}><InterfaceIcon name="music" color="white" size={18} /></View>
                <Text style={s.genreName}>{genre.label}</Text>
                <Text style={s.genreCount}>{count} konser</Text>
              </Pressable>;
            })}
          </ScrollView>
        </View>
      </View>

      <View style={[s.eventSection, { paddingHorizontal: gutter, alignItems: 'center' }]}>
        <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
          <View style={s.eventSectionHead}>
            <View style={s.eventSectionTitle}>
              <Text style={s.eyebrow}>KONSER PILIHAN</Text>
              <Text style={[s.sectionHeading, s.homeEventHeading]}>{selectedGenre === 'all' ? 'Event konser' : `Konser ${GENRES.find((item) => item.id === selectedGenre)?.label || selectedGenre}`}</Text>
              <Text style={[s.bodyMuted, s.homeEventDescription]}>Pilih event dan amankan tiketmu.</Text>
            </View>
            <View style={s.eventHeaderActions}>
              <Pressable accessibilityRole="button" onPress={() => setSelectedGenre('all')} style={[s.webGenreButton, selectedGenre === 'all' && s.webGenreButtonSelected]}>
                <Text style={[s.filterText, selectedGenre === 'all' && s.filterTextSelected]}>Semua Genre</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push('/explore' as never)} style={s.sectionActionButton}>
                <Text style={s.sectionAction}>Lihat semua</Text>
                <InterfaceIcon name="arrow-right" color="#6d28d9" size={14} />
              </Pressable>
            </View>
          </View>
          {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={onRetry} /> : <View style={s.mobileEventGrid}>
            {filteredEvents.slice(0, 4).map((item) => <LandingEventCard key={item.id} event={item} compact cardWidth={eventCardWidth} />)}
            {filteredEvents.length === 0 ? <View style={s.mobileEventEmpty}><EmptyState /></View> : null}
          </View>}
        </View>
      </View>

      <View style={[s.experienceSection, { paddingHorizontal: gutter, alignItems: 'center' }]}>
        <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
          <View style={[s.experienceSplit, isWide && s.experienceSplitWide]}>
            <View style={[s.experienceImage, isWide && s.experienceImageWide]}>
              <Image source={landingBackground} style={s.experiencePhoto} contentFit="cover" />
              <View style={s.experienceImageShade} />
              <View style={s.experienceImageCaption}>
                <Text style={s.darkEyebrow}>MUSIC FOR EVERY MOMENT</Text>
                <Text style={s.experienceImageTitle}>Musik yang terasa dekat, di setiap suasana.</Text>
              </View>
            </View>
            <View style={isWide ? s.experienceCopyCol : undefined}>
              <Text style={s.experienceEyebrow}>THE EXPERIENCE</Text>
              <Text style={s.experienceHeading}>Lebih dari sekadar <Text style={s.experienceAccent}>live music.</Text></Text>
              <Text style={s.experienceCopy}>Datang untuk musiknya. Pulang membawa cerita yang akan kamu ulang terus.</Text>
              <View style={s.experienceHighlights}>
                {[['01', 'Energi panggung yang terasa langsung', 'Rasakan setiap chorus, riff, dan drop dalam pengalaman musik yang bisa dinikmati bersama.'], ['02', 'Penampilan berkesan dari para artis', 'Temukan konser dan lineup pilihan untuk berbagai suasana dan jenis acara.'], ['03', 'Cerita dan kenangan untuk dibawa pulang', 'Nikmati musik, suasana, dan momen yang membuat setiap acara terasa istimewa.']].map(([number, title, description]) => (
                  <View key={number} style={s.experienceHighlight}>
                    <Text style={s.featureNumber}>{number}</Text>
                    <View style={s.experienceHighlightText}>
                      <Text style={s.featureTitle}>{title}</Text>
                      <Text style={s.featureDescription}>{description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>
      </View>

      <View style={[s.ticketSection, { paddingHorizontal: gutter, alignItems: 'center' }]}>
        <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
          <Text style={s.ticketEyebrow}>PILIH PENGALAMANMU</Text>
          <Text style={s.ticketHeading}>Panggung &amp; harga tiket<Text style={s.ticketHeadingAccent}>.</Text></Text>
          <Text style={s.ticketLead}>Ilustrasi area panggung dan contoh kategori tiket. Kategori serta harga aktual bisa berbeda pada setiap event.</Text>
          <View style={[s.stageDiagram, isWide && s.stageDiagramWide]}>
            <Text style={s.stageEyebrow}>STAGE VIEW</Text>
            <Text style={s.stageHint}>Ketuk zona panggung untuk memilih area</Text>
            <View style={s.stageSvgWrap}>
              <StageIllustration selectedTicket={selectedTicket} onSelect={setSelectedTicket} />
            </View>
            <Text style={s.stageCaption}>MODEL ILUSTRASI  {'\u00B7'}  TAMPILAN DAPAT BERBEDA TIAP EVENT</Text>
          </View>
          <View style={s.ticketInfoHead}>
            <View style={{ flex: 1 }}>
              <Text style={s.ticketInfoTitle}>Contoh kategori tiket</Text>
              <Text style={s.ticketInfoSubtitle}>Pilih area ilustrasi untuk melihat fasilitas tiket.</Text>
            </View>
            <Text style={s.ticketIllustrationLabel}>ILUSTRASI</Text>
          </View>
          <View style={s.ticketSelector}>
            {TICKETS.map((item, idx) => (
              <Pressable key={item.name} accessibilityRole="button" onPress={() => setSelectedTicket(item.name)} style={[s.ticketTab, { width: ticketTabWidth }, selectedTicket === item.name && s.ticketTabActive]}>
                <Text style={[s.ticketTabLabel, selectedTicket === item.name && s.ticketTabLabelActive]}>{item.name}</Text>
                <Text style={s.ticketInfoSubtitle}>{['Area reguler', 'Festival floor', 'Zona VIP', 'Zona premium'][idx]}</Text>
              </Pressable>
            ))}
          </View>
          <View style={s.ticketExample}>
            <Text style={s.eyebrow}>CONTOH KATEGORI</Text>
            <Text style={s.ticketName}>{ticket.name}</Text>
            <Text style={s.ticketPrice}>{rupiah(ticket.price)}</Text>
            <View style={s.ticketDivider} />
            <Text style={s.ticketSubheading}>LOKASI AREA</Text>
            <Text style={s.ticketZoneLabel}>{['Area reguler di sisi kiri panggung', 'Festival floor, tepat di depan panggung', 'Zona VIP di sisi depan panggung', 'Zona premium, paling dekat dengan panggung'][TICKETS.findIndex((item) => item.name === selectedTicket)]}</Text>
            <Text style={s.ticketSubheading}>YANG TERMASUK</Text>
            {ticket.perks.map((perk) => <View key={perk} style={s.ticketPerkRow}><InterfaceIcon name="check" color="#6d28d9" size={14} /><Text style={s.ticketPerk}>{perk}</Text></View>)}
            <PrimaryButton title="Lihat event" onPress={() => router.push((event ? `/events/${event.slug || event.id}` : '/explore') as never)} />
          </View>
          <Text style={s.ticketDisclaimer}>Kategori, fasilitas, dan harga di atas hanya contoh ilustrasi. Lihat detail event untuk informasi tiket sebenarnya.</Text>
        </View>
      </View>

      <FooterMobile artists={artists} />
    </Animated.ScrollView>
    <LandingHeader
      ref={headerRef}
      scrollY={scrollY}
      topInset={topInset}
      leftInset={insets.left}
      rightInset={insets.right}
    />
  </View>;
}

function EventCatalog({ events, allEvents, loading, error, query, setQuery, selectedGenre, setSelectedGenre, selectedCity, setSelectedCity, sortBy, setSortBy, authenticated, onRetry }: {
  events: ConcertEvent[];
  allEvents: ConcertEvent[];
  loading: boolean;
  error: string;
  query: string;
  setQuery: (value: string) => void;
  selectedGenre: string;
  setSelectedGenre: (value: string) => void;
  selectedCity: string;
  setSelectedCity: (value: string) => void;
  sortBy: EventSort;
  setSortBy: (value: EventSort) => void;
  authenticated: boolean;
  onRetry: () => void;
}) {
  const params = useLocalSearchParams<{ genre?: string }>();
  useEffect(() => { if (params.genre) setSelectedGenre(params.genre); }, [params.genre, setSelectedGenre]);
  const filteredByCity = events.filter((event) => selectedCity === 'all' || (event.location || '').toLocaleLowerCase('id').includes(selectedCity.toLocaleLowerCase('id')));
  const visibleEvents = [...filteredByCity].sort((a, b) => {
    const aUpcoming = a.status === 'open';
    const bUpcoming = b.status === 'open';
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
    if (sortBy === 'date') return new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
    if (sortBy === 'lowest' || sortBy === 'highest') {
      const aPrices = a.ticket_categories?.map((ticket) => ticket.price) || [];
      const bPrices = b.ticket_categories?.map((ticket) => ticket.price) || [];
      const aPrice = aPrices.length ? (sortBy === 'lowest' ? Math.min(...aPrices) : Math.max(...aPrices)) : (a.min_price ?? (sortBy === 'lowest' ? Number.POSITIVE_INFINITY : 0));
      const bPrice = bPrices.length ? (sortBy === 'lowest' ? Math.min(...bPrices) : Math.max(...bPrices)) : (b.min_price ?? (sortBy === 'lowest' ? Number.POSITIVE_INFINITY : 0));
      return sortBy === 'lowest' ? aPrice - bPrice : bPrice - aPrice;
    }
    return 0;
  });
  const prices = allEvents.flatMap((event) => event.ticket_categories?.map((ticket) => ticket.price) || (event.min_price ? [event.min_price] : []));
  const lowestPrice = prices.length ? Math.min(...prices) : null;
  const hasFilters = Boolean(query || selectedGenre !== 'all' || selectedCity !== 'all' || sortBy !== 'recommended');
  const resetFilters = () => {
    setQuery('');
    setSelectedGenre('all');
    setSelectedCity('all');
    setSortBy('recommended');
  };

  const { insets, topInset, gutter, maxContentWidth, getColumns, getCardWidth } = useResponsiveLayout();
  const sortCols = getColumns('options');
  const sortWidth = getCardWidth(sortCols, 8, Math.max((maxContentWidth ?? 1000) - gutter * 2 - 30, 220));
  const eventCols = getColumns('compactEvents');
  const eventCardWidth = getCardWidth(eventCols, 12);

  return <View style={[s.safeLight, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={s.screenLight} contentContainerStyle={[s.catalogPage, { paddingTop: topInset + 72, paddingHorizontal: gutter, alignItems: 'center' }]} keyboardShouldPersistTaps="handled">
      <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <View style={s.catalogIntro}>
          <Text style={s.eyebrow}>{authenticated ? 'TIXORA MEMBER · JADWAL KONSER' : 'JADWAL LIVE · INDONESIA'}</Text>
          <Text style={s.catalogTitle}>{authenticated ? <>Pilih konser <Text style={s.catalogTitleAccent}>berikutnya.</Text></> : <>Temukan konser <Text style={s.catalogTitleAccent}>yang ingin kamu kenang.</Text></>}</Text>
          <Text style={s.bodyMuted}>{authenticated ? 'Cari event, lalu pantau pesanan dan tiketmu dari menu Pesanan.' : 'Jelajahi konser dari berbagai kota, temukan artis favorit, dan pilih pengalaman musik berikutnya.'}</Text>
          <View style={s.artistIntroActions}>
            {authenticated ? <>
              <Pressable accessibilityRole="button" onPress={() => router.push('/orders' as never)} style={s.artistScheduleButton}><Text style={s.artistScheduleText}>Pesanan saya</Text><InterfaceIcon name="arrow-right" color="white" size={14} /></Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push('/tickets' as never)} style={s.catalogSecondaryAction}><Text style={s.catalogSecondaryActionText}>Tiket saya</Text></Pressable>
            </> : <Pressable accessibilityRole="button" onPress={() => router.push('/login?redirect=%2Fexplore' as never)} style={s.artistScheduleButton}><Text style={s.artistScheduleText}>Masuk untuk pesan tiket</Text><InterfaceIcon name="arrow-right" color="white" size={14} /></Pressable>}
          </View>
        </View>
        <View style={s.catalogFilters}>
          <View style={s.catalogFilterHeader}>
            <View style={s.catalogFilterHeaderText}>
              <Text style={s.catalogFilterTitle}>Saring pilihanmu</Text>
              <Text style={s.catalogFilterSubtitle}>Atur kota, genre, dan urutan event.</Text>
            </View>
            {hasFilters ? <Pressable accessibilityRole="button" onPress={resetFilters} style={s.resetFiltersButton}><Text style={s.resetFiltersText}>Reset</Text></Pressable> : null}
          </View>
          <View style={[s.searchBox, s.catalogSearchBox]}>
            <SearchGlyph color="#6d28d9" />
            <TextInput value={query} onChangeText={setQuery} placeholder="Cari konser, artis, kota, atau venue..." placeholderTextColor="#756e87" style={s.searchInput} returnKeyType="search" />
            {query ? <Pressable accessibilityRole="button" onPress={() => setQuery('')} accessibilityLabel="Hapus pencarian" style={s.searchClearButton}><Text style={s.searchClear}>Hapus</Text></Pressable> : null}
          </View>
          <View style={s.filterGroup}>
            <View style={s.filterGroupHeading}>
              <View style={s.filterGroupIcon}><InterfaceIcon name="map-pin" color="#6264b5" size={15} /></View>
              <View><Text style={s.filterGroupLabel}>Kota</Text><Text style={s.filterGroupHint}>Pilih lokasi konser</Text></View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.catalogChipRail}>
              <CatalogFilterChip title="Semua kota" selected={selectedCity === 'all'} onPress={() => setSelectedCity('all')} />
              {CITIES.map((city) => <CatalogFilterChip key={city} title={city} selected={selectedCity === city} onPress={() => setSelectedCity(selectedCity === city ? 'all' : city)} />)}
            </ScrollView>
          </View>
          <View style={s.filterGroup}>
            <View style={s.filterGroupHeading}>
              <View style={s.filterGroupIcon}><InterfaceIcon name="music" color="#6264b5" size={15} /></View>
              <View><Text style={s.filterGroupLabel}>Genre musik</Text><Text style={s.filterGroupHint}>Pilih suasana favoritmu</Text></View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.catalogChipRail}>
              <CatalogFilterChip title="Semua Genre" selected={selectedGenre === 'all'} onPress={() => setSelectedGenre('all')} />
              {GENRES.map((genre) => <CatalogFilterChip key={genre.id} title={genre.label} selected={selectedGenre === genre.id} onPress={() => setSelectedGenre(selectedGenre === genre.id ? 'all' : genre.id)} />)}
            </ScrollView>
          </View>
          <View style={s.filterGroup}>
            <View style={s.filterGroupHeading}>
              <View style={s.filterGroupIcon}><InterfaceIcon name="sort" color="#6264b5" size={15} /></View>
              <View><Text style={s.filterGroupLabel}>Urutkan event</Text><Text style={s.filterGroupHint}>Tampilkan yang paling sesuai</Text></View>
            </View>
            <View style={s.sortOptionGrid}>
              {EVENT_SORTS.map((option) => {
                const selected = sortBy === option.value;
                return <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSortBy(option.value)} style={[s.sortOption, { width: Math.min(sortWidth, getCardWidth(sortCols, 8)) }, selected && s.sortOptionSelected]}>
                  <Text style={[s.sortOptionText, selected && s.sortOptionTextSelected]} numberOfLines={1}>{option.label}</Text>
                  {selected ? <InterfaceIcon name="check" color="#6264b5" size={13} /> : null}
                </Pressable>;
              })}
            </View>
          </View>
        </View>
        {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={onRetry} /> : <>
          <View style={s.catalogResults}>
            <View style={s.catalogResultCount}><Text style={s.catalogResultCountText}>{visibleEvents.length}</Text></View>
            <Text style={s.catalogResultCopy}>konser sesuai pencarian dan filter</Text>
            {lowestPrice !== null ? <Text style={s.catalogLowestPrice}>Mulai {rupiah(lowestPrice)}</Text> : null}
          </View>
          <View style={s.catalogEventGrid}>
            {visibleEvents.map((event) => <LandingEventCard key={event.id} event={event} compact catalog cardWidth={eventCardWidth} />)}
            {visibleEvents.length === 0 ? <View style={s.mobileEventEmpty}><EmptyState title="Tidak ada konser yang cocok" description="Coba ubah kata kunci, kota, genre, atau urutan untuk melihat konser lain." /></View> : null}
          </View>
        </>}
      </View>
    </ScrollView>
    <View pointerEvents="box-none" style={[s.catalogNavbar, { paddingTop: topInset, paddingLeft: insets.left, paddingRight: insets.right }]}><TopBar light /></View>
  </View>;
}

function ArtistCatalog({ artists, loading, query, setQuery, error, authenticated, onRetry }: { artists: Artist[]; loading: boolean; query: string; setQuery: (value: string) => void; error: string; authenticated: boolean; onRetry: () => void }) {
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [sortBy, setSortBy] = useState<ArtistSort>('popular');
  const normalizedQuery = query.trim().toLocaleLowerCase('id');
  const filtered = artists.filter((artist) => {
    const searchableText = [artist.name, artist.genre, artist.description, artist.country].filter(Boolean).join(' ').toLocaleLowerCase('id');
    return searchableText.includes(normalizedQuery) && (selectedGenre === 'all' || matchesArtistGenre(artist, selectedGenre));
  }).sort((a, b) => {
    if (sortBy === 'az') return a.name.localeCompare(b.name, 'id');
    if (sortBy === 'za') return b.name.localeCompare(a.name, 'id');
    if (sortBy === 'events') return (b.upcomingEventsCount ?? b.events?.length ?? 0) - (a.upcomingEventsCount ?? a.events?.length ?? 0);
    return (a.popularity_rank ?? Number.MAX_SAFE_INTEGER) - (b.popularity_rank ?? Number.MAX_SAFE_INTEGER);
  });
  const genreCount = new Set(artists.map((artist) => artist.genre).filter(Boolean)).size;
  const hasFilters = Boolean(query || selectedGenre !== 'all' || sortBy !== 'popular');
  const resetFilters = () => {
    setQuery('');
    setSelectedGenre('all');
    setSortBy('popular');
  };

  const { insets, topInset, gutter, innerWidth, maxContentWidth, getColumns, getCardWidth } = useResponsiveLayout();
  const sortCols = getColumns('options');
  const sortWidth = getCardWidth(sortCols, 8, Math.max(innerWidth - 30, 220));
  const artistCols = getColumns('artists');
  const artistWidth = getCardWidth(artistCols, 12);

  return <View style={[s.safeLight, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={s.screenLight} contentContainerStyle={[s.catalogPage, { paddingTop: topInset + 72, paddingHorizontal: gutter, alignItems: 'center' }]} keyboardShouldPersistTaps="handled">
      <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <View style={s.artistIntro}>
          <Text style={s.eyebrow}>{authenticated ? 'TIXORA MEMBER · ARTIS & MUSISI' : 'ARTIS & MUSISI'}</Text>
          <Text style={s.artistIntroTitle}>{authenticated ? <>Kenali artis yang mengisi <Text style={s.catalogTitleAccent}>konser berikutnya.</Text></> : <>Temukan suara baru dan kenali <Text style={s.catalogTitleAccent}>musisi favoritmu.</Text></>}</Text>
          <Text style={s.bodyMuted}>{authenticated ? 'Jelajahi profil dan genre, lalu temukan jadwal konser dari artis pilihanmu.' : 'Jelajahi profil, genre, dan perjalanan para musisi. Temukan artis yang cocok dengan seleramu.'}</Text>
          {!loading && artists.length > 0 ? <View style={s.artistStats}>
            <View style={s.artistStat}><InterfaceIcon name="music" color="#6264b5" size={14} /><Text style={s.artistStatText}><Text style={s.artistStatValue}>{artists.length}</Text> artis terdaftar</Text></View>
            <View style={s.artistStat}><InterfaceIcon name="star" color="#6264b5" size={14} /><Text style={s.artistStatText}><Text style={s.artistStatValue}>{genreCount}</Text> genre musik</Text></View>
          </View> : null}
          <View style={s.artistIntroActions}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/explore' as never)} style={s.artistScheduleButton}><Text style={s.artistScheduleText}>Lihat jadwal konser</Text><InterfaceIcon name="arrow-right" color="white" size={14} /></Pressable>
            {authenticated ? <Pressable accessibilityRole="button" onPress={() => router.push('/orders' as never)} style={s.catalogSecondaryAction}><Text style={s.catalogSecondaryActionText}>Pesanan saya</Text></Pressable> : <Pressable accessibilityRole="button" onPress={() => router.push('/login?redirect=%2Fartists' as never)} style={s.catalogSecondaryAction}><Text style={s.catalogSecondaryActionText}>Masuk</Text></Pressable>}
          </View>
        </View>
        <View style={s.artistFilters}>
          <View style={s.artistFilterHeader}>
            <View style={s.catalogFilterHeaderText}><Text style={s.catalogFilterTitle}>Jelajahi musisi</Text><Text style={s.catalogFilterSubtitle}>Cari, pilih genre, dan urutkan artis.</Text></View>
            {hasFilters ? <Pressable accessibilityRole="button" onPress={resetFilters} style={s.resetFiltersButton}><Text style={s.resetFiltersText}>Reset</Text></Pressable> : null}
          </View>
          <View style={[s.searchBox, s.catalogSearchBox]}>
            <SearchGlyph color="#6d28d9" />
            <TextInput value={query} onChangeText={setQuery} placeholder="Cari nama artis, genre, atau asal..." placeholderTextColor="#756e87" style={s.searchInput} returnKeyType="search" />
            {query ? <Pressable accessibilityRole="button" onPress={() => setQuery('')} accessibilityLabel="Hapus pencarian" style={s.searchClearButton}><Text style={s.searchClear}>Hapus</Text></Pressable> : null}
          </View>
          <View style={s.filterGroup}>
            <View style={s.filterGroupHeading}>
              <View style={s.filterGroupIcon}><InterfaceIcon name="music" color="#6264b5" size={15} /></View>
              <View><Text style={s.filterGroupLabel}>Genre musik</Text><Text style={s.filterGroupHint}>Pilih kategori favoritmu</Text></View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.catalogChipRail}>
              {ARTIST_GENRES.map((genre) => <CatalogFilterChip key={genre.id} title={genre.label} selected={selectedGenre === genre.id} onPress={() => setSelectedGenre(genre.id)} />)}
            </ScrollView>
          </View>
          <View style={s.filterGroup}>
            <View style={s.filterGroupHeading}>
              <View style={s.filterGroupIcon}><InterfaceIcon name="sort" color="#6264b5" size={15} /></View>
              <View><Text style={s.filterGroupLabel}>Urutkan artis</Text><Text style={s.filterGroupHint}>Pilih urutan tampilan</Text></View>
            </View>
            <View style={s.sortOptionGrid}>
              {ARTIST_SORTS.map((option) => {
                const selected = sortBy === option.value;
                return <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSortBy(option.value)} style={[s.sortOption, { width: sortWidth }, selected && s.sortOptionSelected]}>
                  <Text style={[s.sortOptionText, selected && s.sortOptionTextSelected]} numberOfLines={1}>{option.label}</Text>
                  {selected ? <InterfaceIcon name="check" color="#6264b5" size={13} /> : null}
                </Pressable>;
              })}
            </View>
          </View>
        </View>
        {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={onRetry} /> : <>
          <View style={s.catalogResults}>
            <View style={s.catalogResultCount}><Text style={s.catalogResultCountText}>{filtered.length}</Text></View>
            <Text style={s.catalogResultCopy}>artis sesuai pencarian dan filter</Text>
          </View>
          <View style={s.artistGrid}>
            {filtered.map((artist) => <ArtistTile key={artist.id} artist={artist} grid cardWidth={artistWidth} />)}
            {filtered.length === 0 ? <View style={s.mobileEventEmpty}><EmptyState title="Artis tidak ditemukan" description="Coba ubah kata kunci atau genre, atau reset filter untuk melihat semua artis." /></View> : null}
          </View>
        </>}
      </View>
    </ScrollView>
    <View pointerEvents="box-none" style={[s.catalogNavbar, { paddingTop: topInset, paddingLeft: insets.left, paddingRight: insets.right }]}><TopBar light /></View>
  </View>;
}

function ConcertDetail({ item, isEvent, loading }: { item: ConcertEvent | Artist | null; isEvent: boolean; loading: boolean }) {
  const { insets, topInset, bottomInset, gutter, isNarrow, isTablet, isDesktop, maxContentWidth } = useResponsiveLayout();
  const posterHeight = isTablet || isDesktop ? 340 : isNarrow ? 200 : 250;
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [activeTicketCategory, setActiveTicketCategory] = useState<string | null>(null);
  const [bookedSeats, setBookedSeats] = useState<string[] | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const selectedSeatsRef = useRef<string[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [seatError, setSeatError] = useState('');
  const eventId = item?.id;

  const loadSeatAvailability = useCallback((categoryId: string) => {
    let active = true;
    setLoadingSeats(true);
    apiGet<string[]>(`/events/${encodeURIComponent(String(eventId))}/seats?categoryId=${encodeURIComponent(categoryId)}`)
      .then((result) => {
        if (!active) return;
        const refreshedBookedSeats = result || [];
        const bookedSeatSet = new Set(refreshedBookedSeats);
        const previousSelection = selectedSeatsRef.current;
        const availableSelection = previousSelection.filter((seat) => !bookedSeatSet.has(seat));
        setBookedSeats(refreshedBookedSeats);
        if (availableSelection.length !== previousSelection.length) {
          selectedSeatsRef.current = availableSelection;
          setSelectedSeats(availableSelection);
          setSeatError('Kursi yang dipilih sudah tidak tersedia. Pilih kursi lain.');
        }
      })
      .catch((requestError) => {
        if (!active) return;
        setBookedSeats(null);
        setSeatError(requestError instanceof Error ? requestError.message : 'Gagal memuat kursi. Coba lagi.');
      })
      .finally(() => {
        if (active) setLoadingSeats(false);
      });
    return () => { active = false; };
  }, [eventId]);

  useFocusEffect(useCallback(() => {
    if (!isEvent || !eventId || !activeTicketCategory) return undefined;
    return loadSeatAvailability(activeTicketCategory);
  }, [activeTicketCategory, eventId, isEvent, loadSeatAvailability]));

  if (loading) return <View style={[s.safeLight, { paddingTop: topInset, paddingBottom: bottomInset, paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <View style={s.loadingScreen}><ActivityIndicator color={C.purple} /><Text style={s.bodyMuted}>Memuat detail...</Text></View>
  </View>;
  if (!item) return <View style={[s.safeLight, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <View style={[s.catalogPage, { paddingTop: topInset + 72, paddingHorizontal: gutter }]}><EmptyState title="Data tidak ditemukan" /></View>
    <View pointerEvents="box-none" style={[s.catalogNavbar, { paddingTop: topInset, paddingLeft: insets.left, paddingRight: insets.right }]}><TopBar light /></View>
  </View>;
  const event = item as ConcertEvent;
  const artist = item as Artist;
  const image = mediaUrl(isEvent ? event.poster : artist.photo);
  const handleTicketAction = async (ticket: NonNullable<ConcertEvent['ticket_categories']>[number]) => {
    const categoryId = String(ticket.id);
    const qty = quantities[categoryId] || 1;
    if (activeTicketCategory !== categoryId) {
      setActiveTicketCategory(categoryId);
      setBookedSeats(null);
      selectedSeatsRef.current = [];
      setSelectedSeats([]);
      setSeatError('');
      setLoadingSeats(true);
      return;
    }
    if (loadingSeats) return;
    if (bookedSeats === null) {
      setSeatError('');
      loadSeatAvailability(categoryId);
      return;
    }
    if (selectedSeats.length !== qty) {
      setSeatError(`Pilih tepat ${qty} nomor kursi terlebih dahulu.`);
      return;
    }

    addCartItem({ ticketCategoryId: ticket.id, categoryName: ticket.category_name, price: Number(ticket.price), eventId: event.id, eventTitle: event.title, eventDate: event.event_date, eventLocation: event.location || 'Lokasi menyusul', eventPoster: event.poster }, qty, selectedSeats);
    openTicketFlow('/checkout');
  };
  return <View style={[s.safeLight, { paddingLeft: insets.left, paddingRight: insets.right }]}>
    <StatusBar style="dark" />
    <ScrollView style={s.screenLight} contentContainerStyle={[s.detailPage, { paddingTop: topInset + 72, paddingBottom: Math.max(bottomInset, 24) + 16, paddingHorizontal: gutter, alignItems: 'center' }]}>
      <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
        <Pressable accessibilityRole="button" onPress={goBackOrHome} style={s.backButtonTouch}>
          <View style={s.backRow}><InterfaceIcon name="chevron-left" color="#6d28d9" size={16} /><Text style={s.backText}>Kembali</Text></View>
        </Pressable>
        {image ? <Image source={{ uri: image }} style={[s.detailPoster, { height: posterHeight }]} contentFit="cover" /> : null}
        <Text style={s.eyebrow}>{isEvent ? event.genre || 'KONSER PILIHAN' : artist.genre || 'ARTIS'}</Text>
        <Text style={s.detailTitle}>{isEvent ? event.title : artist.name}</Text>
        <Text style={s.detailDescription}>{item.description || 'Info selengkapnya segera hadir.'}</Text>
        {isEvent ? <>
          <View style={s.detailInfo}>
            <Text style={s.detailInfoText}>{dateLabel(event.event_date)}{timeLabel(event.start_time || event.event_date) ? `  ${timeLabel(event.start_time || event.event_date)} WIB` : ''}</Text>
            <Text style={s.detailInfoText}>{event.venue ? `${event.venue}, ` : ''}{event.location || 'Lokasi menyusul'}</Text>
            <Text style={s.detailInfoText}>{event.status === 'closed' ? 'Penjualan tiket ditutup' : `${event.total_remaining ?? '-'} tiket tersedia`}</Text>
          </View>
          <Text style={s.sectionHeading}>Kategori tiket</Text>
          {event.ticket_categories?.map((ticket) => {
            const available = Number(ticket.remaining ?? 0);
            const qty = quantities[String(ticket.id)] || 1;
            const categoryId = String(ticket.id);
            const isActiveCategory = activeTicketCategory === categoryId;
            const unavailableSeats = bookedSeats || [];
            const cartSeats = getCartItems().find((cartItem) => String(cartItem.ticketCategoryId) === categoryId)?.seatNumbers || [];
            const quota = Math.max(0, Number(ticket.quota ?? ticket.remaining ?? 0));
            const seatPrefix = ticket.category_name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
            const disabled = event.status !== 'open' || available < 1;
            const resetSelectionForActiveCategory = () => {
              if (activeTicketCategory === categoryId) {
                selectedSeatsRef.current = [];
                setSelectedSeats([]);
                setSeatError('');
              }
            };
            return <View key={ticket.id} style={[s.detailTicket, s.detailTicketStack]}>
              <View style={s.detailTicketInfo}>
                <View style={{ flex: 1 }}>
                  <Text style={s.detailTicketName}>{ticket.category_name}</Text>
                  <Text style={s.bodyMuted}>{disabled ? event.status === 'closed' ? 'Penjualan ditutup' : 'Tiket habis' : `${available} tiket tersisa`}</Text>
                </View>
                <Text style={s.detailTicketPrice}>{rupiah(ticket.price)}</Text>
              </View>
              <View style={s.ticketBuyRow}>
                <View style={s.quantityControl}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Kurangi jumlah ${ticket.category_name}`} disabled={disabled || qty <= 1} onPress={() => { setQuantities((prev) => ({ ...prev, [categoryId]: Math.max(1, qty - 1) })); resetSelectionForActiveCategory(); }} style={[s.quantityButton, (disabled || qty <= 1) && s.quantityDisabled]}><Text style={s.quantityButtonText}>−</Text></Pressable>
                  <Text accessibilityLabel={`${qty} tiket`} style={s.quantityValue}>{qty}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Tambah jumlah ${ticket.category_name}`} disabled={disabled || qty >= Math.min(4, available)} onPress={() => { setQuantities((prev) => ({ ...prev, [categoryId]: Math.min(4, available, qty + 1) })); resetSelectionForActiveCategory(); }} style={[s.quantityButton, (disabled || qty >= Math.min(4, available)) && s.quantityDisabled]}><Text style={s.quantityButtonText}>+</Text></Pressable>
                </View>
                <Pressable accessibilityRole="button" disabled={disabled || loadingSeats} onPress={() => void handleTicketAction(ticket)} style={[s.addTicketButton, (disabled || loadingSeats) && s.quantityDisabled]}><Text style={s.addTicketText}>{disabled ? 'Tidak tersedia' : isActiveCategory ? loadingSeats ? 'Memuat kursi...' : bookedSeats === null ? 'Coba lagi' : 'Lanjutkan' : 'Pilih tiket'}</Text></Pressable>
              </View>
              {isActiveCategory ? <View style={s.seatPicker}>
                <Text style={s.seatPickerTitle}>Pilih {qty} kursi · {selectedSeats.length} dipilih</Text>
                {loadingSeats ? <Text style={s.bodyMuted}>Memuat kursi tersedia...</Text> : bookedSeats !== null ? <View style={s.seatGrid}>
                  {Array.from({ length: quota }, (_, index) => `${seatPrefix}-${String(index + 1).padStart(3, '0')}`).map((seat) => {
                    const unavailable = unavailableSeats.includes(seat) || cartSeats.includes(seat);
                    const selected = selectedSeats.includes(seat);
                    const atLimit = selectedSeats.length >= qty;
                    return <Pressable key={seat} accessibilityRole="button" accessibilityLabel={`Kursi ${seat}${unavailable ? ', tidak tersedia' : selected ? ', dipilih' : ''}`} accessibilityState={{ selected, disabled: unavailable || (!selected && atLimit) }} disabled={unavailable || (!selected && atLimit)} onPress={() => { const next = selected ? selectedSeatsRef.current.filter((value) => value !== seat) : [...selectedSeatsRef.current, seat]; selectedSeatsRef.current = next; setSelectedSeats(next); setSeatError(''); }} style={[s.seatChip, unavailable && s.seatChipUnavailable, selected && s.seatChipSelected, !selected && atLimit && s.seatChipDisabled]}><Text style={[s.seatChipText, unavailable && s.seatChipTextUnavailable, selected && s.seatChipTextSelected]}>{seat}</Text></Pressable>;
                  })}
                </View> : null}
                {seatError ? <Text accessibilityRole="alert" style={s.seatPickerError}>{seatError}</Text> : null}
              </View> : null}
            </View>;
          })}
        </> : <>
          <Text style={s.sectionHeading}>Jadwal konser</Text>
          {artist.events?.length ? artist.events.map((concert) => <LandingEventCard key={concert.id} event={concert} />) : <EmptyState title="Belum ada jadwal konser" description="Jadwal konser untuk artis ini akan tampil di sini." />}
        </>}
      </View>
    </ScrollView>
    <View pointerEvents="box-none" style={[s.catalogNavbar, { paddingTop: topInset, paddingLeft: insets.left, paddingRight: insets.right }]}><TopBar light /></View>
  </View>;
}

function TopBar({ light = false, transparent = false }: { light?: boolean; transparent?: boolean }) {
  const authenticated = useSyncExternalStore(subscribeAuth, isAuthenticated, () => false);
  const { gutter, isNarrow, maxContentWidth } = useResponsiveLayout();
  return <View style={[s.topBar, light && s.topBarLight, transparent && s.topBarTransparent, { paddingHorizontal: gutter }]}>
    <View style={[s.topBarInner, maxContentWidth ? { maxWidth: maxContentWidth } : null]}>
      <Pressable accessibilityRole="button" onPress={() => router.replace('/' as never)} accessibilityLabel="Tixora beranda" style={s.logoButton}>
        <Image source={logo} style={[s.logo, isNarrow && s.logoNarrow]} contentFit="contain" />
      </Pressable>
      <View style={s.topActions}>{authenticated ? <Pressable accessibilityRole="button" accessibilityLabel="Profil" style={[s.topIconButton, light && s.topIconLight]} onPress={() => router.push('/profile' as never)}><InterfaceIcon name="user" color="#171329" size={19} /></Pressable> : <>
        <Pressable accessibilityRole="button" style={[s.authButton, isNarrow && s.authButtonNarrow, transparent && !light && s.authButtonOnHero, light && s.authButtonLight]} onPress={() => router.push('/login' as never)}><Text style={[s.authButtonText, transparent && !light && s.authButtonTextOnHero, light && s.authButtonTextLight]}>Masuk</Text></Pressable>
        <Pressable accessibilityRole="button" style={[s.authButtonPrimary, isNarrow && s.authButtonNarrow]} onPress={() => router.push('/register' as never)}><Text style={s.authButtonPrimaryText}>Daftar</Text></Pressable>
      </>}</View>
    </View>
  </View>;
}

function SearchGlyph({ color }: { color: string }) { return <View style={s.searchIcon}><View style={[s.searchLens, { borderColor: color }]} /><View style={[s.searchHandle, { backgroundColor: color }]} /></View>; }

function LandingEventCard({ event, compact = false, catalog = false, featured = false, cardWidth }: { event: ConcertEvent; compact?: boolean; catalog?: boolean; featured?: boolean; cardWidth?: number }) {
  const poster = mediaUrl(event.poster);
  const artistNames = event.artist_names?.join(', ') || event.artists_list?.map((artist) => artist.name).join(', ') || 'Live music';
  const prices = event.ticket_categories?.map((ticket) => ticket.price) || [];
  const lowestPrice = prices.length ? Math.min(...prices) : event.min_price;
  const ticketCategories = event.ticket_categories || [];
  return <Pressable
    accessibilityRole="button"
    style={[s.eventCard, compact && s.eventCardCompact, catalog && compactCardCatalogStyles.card, featured && s.landingFeatureCard, cardWidth ? { width: cardWidth } : null]}
    onPress={() => router.push(`/events/${event.slug || event.id}` as never)}
  >
    <View style={[s.eventPosterWrap, compact && s.eventPosterWrapCompact, catalog && compactCardCatalogStyles.poster, featured && s.landingFeaturePoster, !compact && s.eventPosterCatalog]}>
      {poster ? <Image source={{ uri: poster }} style={s.eventPoster} contentFit="cover" transition={180} /> : <View style={[s.eventPoster, s.posterFallback]}><Text style={s.posterFallbackTitle}>{event.title}</Text></View>}
      <View style={s.eventPosterShade} />
      <Text style={[s.posterStatus, compact && s.posterStatusCompact, catalog && compactCardCatalogStyles.status, event.status === 'closed' && s.posterStatusClosed]} numberOfLines={1}>
        {event.status === 'closed' ? 'PENJUALAN DITUTUP' : 'TIKET TERSEDIA'}
      </Text>
      {!compact && event.featured ? <View style={s.posterFeatured}><InterfaceIcon name="star" color="#6264b5" size={11} /><Text style={s.posterFeaturedText}>PILIHAN</Text></View> : null}
      {!compact && event.total_remaining != null ? <Text style={s.posterRemaining}>Sisa {event.total_remaining} tiket</Text> : null}
      {compact ? <View style={s.posterCaption}>
        <Text style={s.posterArtist} numberOfLines={1}>{artistNames}</Text>
        <Text style={[s.posterEventTitle, s.posterEventTitleCompact, catalog && compactCardCatalogStyles.title]} numberOfLines={2}>{event.title}</Text>
      </View> : <View style={s.posterMeta}>
        <Text style={s.posterMetaText} numberOfLines={1}>{dateLabel(event.event_date)}</Text>
        <Text style={s.posterMetaText} numberOfLines={1}>{event.location || 'Lokasi menyusul'}</Text>
      </View>}
    </View>
    {compact ? <View style={[s.eventCardInfo, s.eventCardInfoCompact, catalog && compactCardCatalogStyles.info]}>
      <Text style={[s.eventInfoLineCompact, catalog && compactCardCatalogStyles.infoLine]} numberOfLines={1}>{dateLabel(event.event_date)}</Text>
      <Text style={[s.eventInfoLineCompact, catalog && compactCardCatalogStyles.infoLine]} numberOfLines={1}>{event.venue || event.location || 'Lokasi menyusul'}</Text>
      <Text style={[s.eventInfoLineCompact, catalog && compactCardCatalogStyles.infoLine]} numberOfLines={1}>{`Mulai ${event.start_time || timeLabel(event.event_date)} WIB`}</Text>
      <View style={[s.eventCardFoot, s.eventCardFootCompact, catalog && compactCardCatalogStyles.foot]}>
        <View>
          <Text style={[s.priceLabelCompact, catalog && compactCardCatalogStyles.priceLabel]}>HARGA MULAI</Text>
          <Text style={[s.eventPriceCompact, catalog && compactCardCatalogStyles.price]}>{rupiah(lowestPrice)}</Text>
        </View>
        {event.genre ? <Text style={[s.eventGenreCompact, catalog && compactCardCatalogStyles.genre]} numberOfLines={1}>{event.genre}</Text> : null}
      </View>
    </View> : <View style={s.eventCardInfo}>
      <View style={s.eventCardArtistRow}>
        <Text style={s.eventArtistName} numberOfLines={1}>{artistNames}</Text>
        {event.genre ? <Text style={s.eventGenre} numberOfLines={1}>{event.genre}</Text> : null}
      </View>
      <Text style={s.eventCatalogTitle} numberOfLines={2}>{event.title}</Text>
      <Text style={s.eventInfoLine} numberOfLines={1}>{event.venue || event.location || 'Lokasi menyusul'}</Text>
      <Text style={s.eventInfoLine} numberOfLines={1}>{`Mulai ${event.start_time || timeLabel(event.event_date)} WIB`}</Text>
      {ticketCategories.length ? <View style={s.ticketCategoryRail}>
        {ticketCategories.slice(0, 3).map((ticket) => <Text key={ticket.id} style={s.ticketCategoryChip} numberOfLines={1}>{ticket.category_name}</Text>)}
        {ticketCategories.length > 3 ? <Text style={s.ticketCategoryChip}>+{ticketCategories.length - 3}</Text> : null}
      </View> : null}
      <View style={s.eventCardFoot}>
        <View>
          <Text style={s.priceLabel}>HARGA MULAI</Text>
          <Text style={s.eventPrice}>{rupiah(lowestPrice)}</Text>
        </View>
        <View style={s.buyTicketButton}><Text style={s.buyTicketText}>Beli Tiket</Text><InterfaceIcon name="chevron-right" color="white" size={14} /></View>
      </View>
    </View>}
  </Pressable>;
}

function ArtistTile({ artist, grid = false, cardWidth }: { artist: Artist; grid?: boolean; cardWidth?: number }) {
  const photo = mediaUrl(artist.photo);
  const concertCount = artist.upcomingEventsCount ?? artist.events?.length ?? 0;
  return <Pressable accessibilityRole="button" style={[s.artistTile, grid && s.artistTileGrid, cardWidth ? { width: cardWidth } : null]} onPress={() => router.push(`/artists/${artist.slug || artist.id}` as never)}>
    <View style={s.artistAvatarWrap}>
      {photo ? <Image source={{ uri: photo }} style={s.artistPhoto} contentFit="cover" transition={180} /> : <View style={[s.artistPhoto, s.artistPhotoFallback]}><Text style={s.artistInitial}>{artist.name.slice(0, 1)}</Text></View>}
    </View>
    <Text style={s.artistTileGenre} numberOfLines={1}>{artist.genre || 'Musisi'}</Text>
    <Text style={s.artistTileName} numberOfLines={2}>{artist.name}</Text>
    <Text style={s.artistDescription} numberOfLines={2}>{artist.description || 'Kenali profil dan temukan jadwal panggung berikutnya.'}</Text>
    <View style={s.artistCardStats}>
      <View style={s.artistCardStat}>
        <Text style={s.artistCardStatLabel}>ASAL</Text>
        <Text style={s.artistCardStatValue} numberOfLines={1}>{artist.monthlyListeners || artist.country || '-'}</Text>
      </View>
      <View style={s.artistCardStatDivider} />
      <View style={s.artistCardStat}>
        <Text style={s.artistCardStatLabel}>KONSER</Text>
        <Text style={s.artistCardStatValue}>{concertCount}</Text>
      </View>
    </View>
    <View style={s.artistCardLink}><Text style={s.artistCardLinkText}>Lihat jadwal</Text><InterfaceIcon name="arrow-right" color="#6264b5" size={14} /></View>
  </Pressable>;
}

function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) { return <View style={s.sectionHeader}><View style={{ flex: 1 }}><Text style={s.eyebrow}>{eyebrow}</Text><Text style={s.sectionHeading}>{title}</Text><Text style={s.bodyMuted}>{description}</Text></View></View>; }
function PrimaryButton({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.primaryButton, disabled && s.primaryDisabled]}><Text style={s.primaryText}>{title}</Text><InterfaceIcon name="arrow-right" color="#100d20" size={17} /></Pressable>; }
type InterfaceIconName = 'arrow-right' | 'arrow-down' | 'chevron-right' | 'chevron-left' | 'music' | 'star' | 'check' | 'map-pin' | 'sort' | 'user';
function InterfaceIcon({ name, color, size = 16 }: { name: InterfaceIconName; color: string; size?: number }) {
  const paths: Record<InterfaceIconName, string> = {
    'arrow-right': 'M4 12h15m-6-6 6 6-6 6', 'arrow-down': 'M12 4v15m-6-6 6 6 6-6',
    'chevron-right': 'm9 18 6-6-6-6', 'chevron-left': 'm15 18-6-6 6-6',
    music: 'M9 18V5l12-2v13M9 9l12-2M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3m12-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3',
    star: 'm12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9Z',
    check: 'm5 12 4 4L19 6',
    'map-pin': 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    sort: 'M4 7h16M7 12h10m-7 5h4',
    user: 'M20 21a8 8 0 0 0-16 0 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  };
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={paths[name]} fill={name === 'star' ? color : 'none'} stroke={color} strokeWidth={name === 'star' ? 1 : 2} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}
function CatalogFilterChip({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[s.catalogFilterChip, selected && s.catalogFilterChipSelected]}>
    <Text style={[s.catalogFilterChipText, selected && s.catalogFilterChipTextSelected]}>{title}</Text>
    {selected ? <InterfaceIcon name="check" color="white" size={12} /> : null}
  </Pressable>;
}
function LoadingState() { return <View style={s.loadingBox}><ActivityIndicator color={C.purple} /><Text style={s.bodyMuted}>Memuat katalog konser...</Text></View>; }
function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) { return <View style={s.emptyBox}><Text style={s.emptyTitle}>Katalog belum tersedia</Text><Text style={s.bodyMuted}>{message}</Text><Pressable accessibilityRole="button" style={s.retryButton} onPress={onRetry}><Text style={s.retryText}>Coba lagi</Text></Pressable></View>; }
function EmptyState({ title = 'Konser belum ditemukan', description = 'Coba kata kunci atau genre yang berbeda.' }: { title?: string; description?: string }) { return <View style={s.emptyBox}><Text style={s.emptyTitle}>{title}</Text><Text style={s.bodyMuted}>{description}</Text></View>; }
function StageIllustration({ selectedTicket, onSelect }: { selectedTicket: string; onSelect: (name: string) => void }) {
  const selectedZone = TICKETS.findIndex((ticket) => ticket.name === selectedTicket);
  const zoneProps = (index: number, color: string) => ({
    fill: color,
    fillOpacity: selectedZone === index ? 0.78 : 0.12,
    stroke: color,
    strokeOpacity: selectedZone === index ? 0.95 : 0.25,
    strokeWidth: 2,
    ...(Platform.OS === 'web' ? {} : { onPress: () => onSelect(TICKETS[index].name) }),
    accessibilityLabel: `${TICKETS[index].name} ticket zone`,
  });

  return <Svg viewBox="0 0 680 440" preserveAspectRatio="xMidYMid meet" width="100%" height="100%">
    <Defs>
      <LinearGradient id="stageFloorGradient" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#47365d"/><Stop offset="0.55" stopColor="#251b34"/><Stop offset="1" stopColor="#110d1c"/></LinearGradient>
      <LinearGradient id="stageDeckGradient" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#725493"/><Stop offset="1" stopColor="#21172e"/></LinearGradient>
      <LinearGradient id="stageScreenGradient" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#efdcff"/><Stop offset="0.45" stopColor="#a35dff"/><Stop offset="1" stopColor="#3a1f62"/></LinearGradient>
      <LinearGradient id="stageBeamGradient" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#d8c1ff" stopOpacity="0.5"/><Stop offset="1" stopColor="#a78bfa" stopOpacity="0"/></LinearGradient>
    </Defs>
    <G opacity={0.7}>
      <Path d="m213 116-91 168h46l75-148Z" fill="url(#stageBeamGradient)"/><Path d="m467 116 91 168h-46l-75-148Z" fill="url(#stageBeamGradient)"/>
      <Path d="m291 117-37 160h44l26-157Z" fill="url(#stageBeamGradient)"/><Path d="m389 117 37 160h-44l-26-157Z" fill="url(#stageBeamGradient)"/>
    </G>
    <Path d="m94 293 246-117 246 117-246 120Z" fill="url(#stageFloorGradient)" stroke="#9272ba" strokeOpacity={0.6} strokeWidth={2}/>
    <Path d="m112 294 102-49 71 34-102 51Z" {...zoneProps(0, '#fbbf24')}/>
    <Path d="m218 350 122-59 122 59-122 59Z" {...zoneProps(1, '#e879f9')}/>
    <Path d="m395 279 71-34 102 49-71 36Z" {...zoneProps(2, '#a78bfa')}/>
    <Path d="m273 286 67-33 67 33-67 34Z" {...zoneProps(3, '#38bdf8')}/>
    <Path d="m94 293 246 120v20L94 313Z" fill="#17111f" stroke="#57436e" strokeWidth={2}/><Path d="m340 413 246-120v20L340 433Z" fill="#100c18" stroke="#49365f" strokeWidth={2}/>
    <Path d="m171 274 169-81 169 81-169 82Z" fill="#362746" stroke="#b89bdb" strokeOpacity={0.8} strokeWidth={2}/>
    <Path d="m171 274 169 82v19l-169-82Z" fill="url(#stageDeckGradient)"/><Path d="m340 356 169-82v19l-169 82Z" fill="#30223f"/>
    <Path d="m265 273 75-35 75 35-75 37Z" fill="#71538c" stroke="#cbb2eb" strokeWidth={2}/><Path d="m265 273 75 37v10l-75-37Z" fill="#3c2a50"/><Path d="m340 310 75-37v10l-75 37Z" fill="#281d37"/>
    <Path d="m202 150 138-66 138 66v11H202Z" fill="#322443" stroke="#c6a7e8" strokeWidth={4}/><Path d="m211 145 129-61 129 61" fill="none" stroke="#e2d0f8" strokeWidth={5}/>
    <Path d="m213 152v118m25-130v142m254-130v118m-25-130v142" fill="none" stroke="#a88dc6" strokeWidth={7}/>
    <Path d="m223 166 117-56 117 56-117 56Z" fill="url(#stageScreenGradient)" stroke="#f0ddff" strokeWidth={3}/><Path d="m242 165 98-47 98 47-98 47Z" fill="none" stroke="#f5eaff" strokeOpacity={0.55} strokeWidth={2}/>
    <Path d="m193 157 294 0m-268 12 242 0" stroke="#e8d8ff" strokeOpacity={0.8} strokeWidth={3}/>

    <G><Path d="m172 218 33-16 0 77-33 16Z" fill="#181220" stroke="#a88dc6" strokeWidth={2}/><Path d="m177 228 23-11v17l-23 11Zm0 27 23-11v17l-23 11Z" fill="#9874bd"/><Path d="m475 202 33 16v77l-33-16Z" fill="#100d16" stroke="#a88dc6" strokeWidth={2}/><Path d="m480 217 23 11v17l-23-11Zm0 27 23 11v17l-23-11Z" fill="#9874bd"/></G>
    <Path d="m276 345 22 11v18l-22-11Zm128 0-22 11v18l22-11Z" fill="#ddd0ec" stroke="#8d72aa" strokeWidth={2}/>
  </Svg>;
}

function FooterMobile({ artists = [] }: { artists?: Artist[] }) {
  const { gutter, isNarrow, isTablet, isDesktop, maxContentWidth } = useResponsiveLayout();
  const isWide = isTablet || isDesktop;

  return <View style={[s.footer, { paddingHorizontal: gutter, alignItems: 'center' }]}>
    <View style={[s.responsiveInner, maxContentWidth ? { maxWidth: maxContentWidth } : null, { gap: 22 }]}>
      {artists.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.footerArtistRail}>{artists.map((artist) => <Text key={artist.id} style={s.footerArtistName}>{artist.name}</Text>)}</ScrollView> : null}
      <View style={[s.footerMain, isWide && s.footerMainWide]}>
        <View style={[s.footerBrandColumn, isWide && s.footerBrandColumnWide]}>
          <Image source={logo} style={s.footerLogo} contentFit="contain" />
          <Text style={s.footerCopy}>Platform pemesanan tiket konser dengan e-ticket digital, pilihan kategori tiket, dan jadwal lineup artis.</Text>
        </View>
        <View style={[s.footerLinkColumns, isNarrow && s.footerLinkColumnsNarrow]}>
          <View style={s.footerColumn}>
            <Text style={s.footerHeading}>DISCOVER</Text>
            {[['Jadwal konser', '/explore'], ['Artis & band', '/artists'], ['Konser terdekat', '/']].map(([label, href]) => (
              <Pressable key={href} accessibilityRole="link" onPress={() => router.push(href as never)} style={s.footerLinkButton}>
                <Text style={s.footerLink}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={s.footerColumn}>
            <Text style={s.footerHeading}>ACCOUNT</Text>
            {[['Masuk', '/login'], ['Buat akun', '/register'], ['Pesanan saya', '/orders'], ['Tiket digital', '/tickets']].map(([label, href]) => (
              <Pressable key={href} accessibilityRole="link" onPress={() => router.push(href as never)} style={s.footerLinkButton}>
                <Text style={s.footerLink}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={s.footerColumn}>
          <Text style={s.footerHeading}>KONTAK & PEMBAYARAN</Text>
          <Text style={s.footerCopy}>tixora.co.id</Text>
          <Text style={s.footerCopy}>Jakarta, Indonesia</Text>
          <Text style={[s.footerHeading, s.paymentHeading]}>METODE PEMBAYARAN</Text>
          <View style={s.paymentMethods}>{['QRIS', 'BCA VA', 'Mandiri VA', 'BNI VA', 'GoPay', 'OVO', 'Visa', 'Mastercard'].map((item) => <Text key={item} style={s.paymentMethod}>{item}</Text>)}</View>
        </View>
      </View>
      <View style={s.footerTrust}>
        <Text style={s.footerCopy}>E-ticket digital dengan kode QR · Dukungan pembayaran QRIS dan Virtual Account</Text>
      </View>
      <View style={[s.footerBottom, isNarrow && s.footerBottomNarrow]}>
        <Text style={[s.footerCopy, s.footerCopyright]}>{'\u00A9'} 2026 Tixora. Seluruh hak cipta dilindungi.</Text>
        <View style={[s.footerBottomLinks, isNarrow && s.footerBottomLinksNarrow]}>
          <Pressable accessibilityRole="link" onPress={() => router.push('/privacy' as never)} style={s.footerLinkButton}>
            <Text style={[s.footerCopy, isNarrow ? undefined : s.footerLegal]}>Kebijakan Privasi</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => router.push('/terms' as never)} style={s.footerLinkButton}>
            <Text style={[s.footerCopy, isNarrow ? undefined : s.footerLegal]}>Syarat & Ketentuan</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </View>;
}

function normalizeArtistName(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id');
}

function matchesGenre(event: ConcertEvent, genre: string, artists: Artist[] = []) {
  const eventArtistNames = new Set([
    event.artists?.name,
    ...(event.artist_names || []),
    ...(event.artists_list || []).map((artist) => artist.name),
  ].filter((name): name is string => Boolean(name)).map(normalizeArtistName));
  const catalogGenres = artists
    .filter((artist) => eventArtistNames.has(normalizeArtistName(artist.name)))
    .map((artist) => artist.genre || '');
  const value = [
    event.genre || '',
    event.title,
    event.artists?.genre || '',
    ...(event.artists_list || []).map((artist) => artist.genre || ''),
    ...catalogGenres,
  ].join(' ').toLocaleLowerCase('id');
  return (EVENT_GENRE_TERMS[genre] || [genre.toLocaleLowerCase('id')]).some((term) => value.includes(term));
}

function matchesArtistGenre(artist: Artist, genreId: string) {
  const genre = (artist.genre || '').toLocaleLowerCase('id');
  return (ARTIST_GENRE_TERMS[genreId] || [genreId]).some((term) => genre.includes(term));
}

const s = StyleSheet.create({
  safeNight: { flex: 1, backgroundColor: C.night },
  safeLight: { flex: 1, backgroundColor: C.pale },
  screenDark: { flex: 1, backgroundColor: C.night },
  screenLight: { flex: 1, backgroundColor: C.pale },
  responsiveInner: { width: '100%', gap: 16 },
  landingPage: { paddingBottom: 0, backgroundColor: C.night },
  catalogPage: { paddingBottom: 36, gap: 19 },
  detailPage: { paddingBottom: 36, gap: 15, backgroundColor: C.pale },
  accountPage: { paddingBottom: 36, gap: 19, backgroundColor: C.pale },
  accountIntro: { paddingVertical: 8, gap: 8 },
  accountTitle: { color: C.ink, fontSize: 28, fontWeight: '900', lineHeight: 34 },
  accountActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 8 },
  accountSignup: { minHeight: 44, paddingHorizontal: 18, borderRadius: 24, borderWidth: 1, borderColor: '#c4b5fd', justifyContent: 'center', backgroundColor: 'white' },
  accountSignupText: { color: '#5b21b6', fontSize: 13, fontWeight: '900' },
  accountGroup: { gap: 8 },
  accountGroupTitle: { color: '#5b21b6', fontSize: 11, fontWeight: '900', letterSpacing: 1.4 },
  accountGroupCard: { borderRadius: 15, backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', paddingHorizontal: 14 },
  accountLink: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#f0ebf4' },
  accountLinkText: { color: C.ink, fontSize: 13, fontWeight: '700' },
  accountFootnote: { color: C.muted, fontSize: 11, textAlign: 'center', marginTop: 8 },

  landingHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 },
  landingHeaderBackdrop: { backgroundColor: C.pale, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e5deed' },
  topBar: { minHeight: 56, paddingVertical: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#dedbd9' },
  topBarInner: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  topBarLight: { backgroundColor: C.pale },
  topBarTransparent: { backgroundColor: 'transparent' },
  logoButton: { minHeight: 44, justifyContent: 'center' },
  logo: { width: 94, height: 42 },
  logoNarrow: { width: 78, height: 36 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  authButton: { minHeight: 44, paddingHorizontal: 15, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.94)', borderWidth: 1, borderColor: 'rgba(23,19,41,.12)', alignItems: 'center', justifyContent: 'center' },
  authButtonNarrow: { paddingHorizontal: 12 },
  authButtonOnHero: { backgroundColor: 'rgba(18,12,38,.52)', borderColor: 'rgba(255,255,255,.65)' },
  authButtonLight: { backgroundColor: 'white', borderColor: C.border },
  authButtonText: { color: C.ink, fontSize: 12, fontWeight: '800' },
  authButtonTextOnHero: { color: 'white' },
  authButtonTextLight: { color: C.ink },
  authButtonPrimary: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.lilac, alignItems: 'center', justifyContent: 'center', shadowColor: '#8b5cf6', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  authButtonPrimaryText: { color: C.ink, fontSize: 12, fontWeight: '900' },
  topIconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'white', borderWidth: 1, borderColor: 'rgba(23,19,41,.08)', alignItems: 'center', justifyContent: 'center' },
  topIconLight: { backgroundColor: 'white', borderColor: C.border },

  searchIcon: { width: 18, height: 18, position: 'relative' },
  searchLens: { position: 'absolute', top: 1, left: 1, width: 12, height: 12, borderRadius: 7, borderWidth: 2 },
  searchHandle: { position: 'absolute', width: 7, height: 2, right: 0, bottom: 2, borderRadius: 1, transform: [{ rotate: '45deg' }] },

  hero: { justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: '#0b0917' },
  heroImageMotion: { ...StyleSheet.absoluteFill },
  heroImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  heroContent: { gap: 14 },
  heroTextGroup: { gap: 8 },
  heroTitle: { color: 'white', fontSize: 38, lineHeight: 42, fontWeight: '900', letterSpacing: -1.8 },
  heroTitleNarrow: { fontSize: 32, lineHeight: 36, letterSpacing: -1.2 },
  heroTitleWide: { fontSize: 48, lineHeight: 52, letterSpacing: -2 },
  heroAccent: { color: '#d4c0ff', fontSize: 31, lineHeight: 35, fontWeight: '900', letterSpacing: -0.9 },
  heroAccentNarrow: { fontSize: 26, lineHeight: 30, letterSpacing: -0.6 },
  heroAccentWide: { fontSize: 40, lineHeight: 44, letterSpacing: -1.1 },
  featureEventTitle: { color: '#e9dfff', fontSize: 15, lineHeight: 21, fontWeight: '800', marginTop: 4 },
  heroCopy: { color: '#f3effb', fontSize: 13, lineHeight: 20, fontWeight: '600', maxWidth: 420, marginTop: 6 },
  heroCopyNarrow: { fontSize: 12, lineHeight: 19 },
  heroCopyWide: { fontSize: 15, lineHeight: 23, maxWidth: 560 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 },
  primaryButton: { minHeight: 46, paddingHorizontal: 18, borderRadius: 24, backgroundColor: '#c4b5fd', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { color: '#100d20', fontSize: 13, fontWeight: '900' },
  primaryDisabled: { opacity: .55 },
  outlineButton: { minHeight: 46, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,.55)', backgroundColor: 'rgba(18,12,38,.45)', flexDirection: 'row', alignItems: 'center', gap: 9 },
  outlineText: { color: 'white', fontSize: 12, fontWeight: '800' },
  heroTrust: { color: 'rgba(255,255,255,.84)', fontSize: 11, lineHeight: 17, fontWeight: '600', marginTop: 2 },
  dot: { color: '#d4c0ff' },

  landingSearch: { paddingTop: 18, backgroundColor: C.pale },
  landingSearchBox: { marginTop: 0, marginBottom: 0 },
  lightSection: { backgroundColor: '#f2effb', paddingTop: 26, paddingBottom: 36, gap: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 9, marginBottom: 0 },
  eyebrow: { color: '#5b21b6', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  sectionHeading: { color: C.ink, fontSize: 23, lineHeight: 28, fontWeight: '900', marginTop: 6 },
  bodyMuted: { color: '#56506a', fontSize: 12, lineHeight: 18, marginTop: 5 },
  sectionActionButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6 },
  sectionAction: { color: '#5b21b6', fontSize: 12, fontWeight: '900' },
  genreRail: { flexDirection: 'row', gap: 10 },
  genreCard: { width: 148, height: 118, borderRadius: 14, backgroundColor: '#211634', padding: 12, justifyContent: 'flex-end', overflow: 'hidden' },
  genreImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%', opacity: .65 },
  genreShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(26,14,44,.52)' },
  genreIcon: { position: 'absolute', top: 10, left: 10, width: 30, height: 30, backgroundColor: 'rgba(255,255,255,.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,.26)', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  genreName: { color: 'white', fontSize: 13, fontWeight: '900' },
  genreCount: { color: 'rgba(255,255,255,.85)', fontSize: 10, marginTop: 2 },

  catalogIntro: { padding: 18, borderRadius: 18, borderWidth: 1, borderColor: '#e8e5ef', backgroundColor: 'white', gap: 4 },
  catalogTitle: { color: '#071653', fontSize: 24, lineHeight: 30, fontWeight: '900', marginTop: 6 },
  catalogTitleAccent: { color: '#5557a8' },
  catalogNavbar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, backgroundColor: C.pale, borderBottomWidth: 1, borderBottomColor: '#e8e5ef', shadowColor: '#201536', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  catalogFilters: { padding: 15, gap: 13, borderRadius: 22, borderWidth: 1, borderColor: '#e6e0ef', backgroundColor: 'white', shadowColor: '#39285c', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  catalogFilterHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  catalogFilterHeaderText: { flex: 1, minWidth: 0, gap: 2 },
  catalogFilterTitle: { color: '#171329', fontSize: 15, fontWeight: '900' },
  catalogFilterSubtitle: { color: '#59536d', fontSize: 11, lineHeight: 16 },
  catalogSearchBox: { marginTop: 0, marginBottom: 0 },
  filterGroup: { gap: 9, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f0edf5' },
  filterGroupHeading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  filterGroupIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0ebff' },
  filterGroupLabel: { color: '#242039', fontSize: 12, fontWeight: '900' },
  filterGroupHint: { color: '#5d5771', fontSize: 11, marginTop: 2 },
  catalogChipRail: { flexDirection: 'row', gap: 8, paddingRight: 15 },
  catalogFilterChip: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 12, borderWidth: 1, borderColor: '#e8e3ee', backgroundColor: '#fff', paddingHorizontal: 14 },
  catalogFilterChipSelected: { borderColor: '#5b21b6', backgroundColor: '#5b21b6' },
  catalogFilterChipText: { color: '#49445c', fontSize: 12, fontWeight: '800' },
  catalogFilterChipTextSelected: { color: 'white' },
  sortOptionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sortOption: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, borderRadius: 11, borderWidth: 1, borderColor: '#e8e3ee', backgroundColor: '#faf9fc', paddingHorizontal: 12 },
  sortOptionSelected: { borderColor: '#6264b5', backgroundColor: '#f0effb' },
  sortOptionText: { flex: 1, color: '#49445c', fontSize: 11, fontWeight: '700' },
  sortOptionTextSelected: { color: '#3b3d86', fontWeight: '900' },
  resetFiltersButton: { minHeight: 44, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: '#dcd5e8', backgroundColor: '#f8f6fb', paddingHorizontal: 14 },
  resetFiltersText: { color: '#5557a8', fontSize: 12, fontWeight: '800' },
  catalogResults: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#e8e5ef' },
  catalogResultCount: { minWidth: 32, height: 32, borderRadius: 9, backgroundColor: '#eeebf4', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  catalogResultCountText: { color: '#4d4f9b', fontSize: 13, fontWeight: '900' },
  catalogResultCopy: { flex: 1, minWidth: 140, color: '#4f556e', fontSize: 12, lineHeight: 17 },
  catalogLowestPrice: { color: '#236342', fontSize: 11, fontWeight: '800' },

  mobileEventGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  catalogEventGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  mobileEventEmpty: { width: '100%' },
  eventCardCompact: { borderRadius: 14 },
  landingFeatureCard: { width: '100%' },
  eventPosterWrapCompact: { height: 124, padding: 10 },
  landingFeaturePoster: { height: 148 },
  posterStatusCompact: { top: 8, left: 8, maxWidth: '90%', paddingHorizontal: 8, paddingVertical: 4, fontSize: 9 },
  posterEventTitleCompact: { fontSize: 13, lineHeight: 17 },
  eventCardInfoCompact: { padding: 10, gap: 4 },
  eventInfoLineCompact: { color: '#544f66', fontSize: 11, lineHeight: 15 },
  eventCardFootCompact: { marginTop: 4, paddingTop: 6, gap: 4, flexWrap: 'wrap' },
  priceLabelCompact: { color: '#5b556e', fontSize: 9, letterSpacing: 0.8, fontWeight: '900' },
  eventPriceCompact: { color: '#071653', fontSize: 12, fontWeight: '900', marginTop: 2 },
  eventGenreCompact: { overflow: 'hidden', color: '#5b21b6', backgroundColor: '#f2ebfa', borderRadius: 8, maxWidth: '100%', paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, fontWeight: '800' },

  eventPosterCatalog: { height: 188, padding: 12 },
  posterFeatured: { position: 'absolute', top: 38, left: 10, flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 12, backgroundColor: '#fffdf2', paddingHorizontal: 8, paddingVertical: 5 },
  posterFeaturedText: { color: '#5557a8', fontSize: 10, fontWeight: '900' },
  posterRemaining: { position: 'absolute', top: 10, right: 10, overflow: 'hidden', borderRadius: 12, backgroundColor: 'rgba(7,22,83,.84)', color: 'white', paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: '800' },
  posterMeta: { position: 'absolute', bottom: 11, left: 12, right: 12, gap: 5 },
  posterMetaText: { alignSelf: 'flex-start', maxWidth: '100%', overflow: 'hidden', borderRadius: 7, backgroundColor: 'rgba(7,22,83,.84)', color: 'white', paddingHorizontal: 9, paddingVertical: 5, fontSize: 11, fontWeight: '700' },
  eventCardArtistRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  eventArtistName: { flex: 1, minWidth: 0, color: '#5557a8', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  eventCatalogTitle: { color: '#071653', fontSize: 17, lineHeight: 22, fontWeight: '900', marginTop: -2 },
  ticketCategoryRail: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 1 },
  ticketCategoryChip: { maxWidth: '75%', overflow: 'hidden', borderRadius: 6, borderWidth: 1, borderColor: '#e8e5ef', backgroundColor: '#f7f4fa', color: '#4f556e', paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, fontWeight: '700' },
  buyTicketButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 9, backgroundColor: '#5b21b6', paddingHorizontal: 12, paddingVertical: 9 },
  buyTicketText: { color: 'white', fontSize: 11, fontWeight: '800' },

  eventSection: { paddingTop: 32, paddingBottom: 40, backgroundColor: C.white },
  eventSectionHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, marginBottom: 4 },
  homeEventHeading: { fontSize: 21, lineHeight: 26, marginTop: 4 },
  homeEventDescription: { fontSize: 12, lineHeight: 17 },
  eventSectionTitle: { flexGrow: 1, flexShrink: 1, minWidth: 180 },
  eventHeaderActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  webGenreButton: { minHeight: 44, justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: '#ddd4e9', backgroundColor: 'white', paddingHorizontal: 14 },
  webGenreButtonSelected: { borderColor: '#c4b5fd', backgroundColor: '#ede9fe' },
  searchBox: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#dcd5e8', borderRadius: 12, backgroundColor: '#f8f6fb', paddingHorizontal: 12, marginTop: 5, marginBottom: 20 },
  searchInput: { flex: 1, minWidth: 0, color: C.ink, fontSize: 13, paddingVertical: 10 },
  searchClearButton: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  searchClear: { color: '#5b21b6', fontSize: 12, fontWeight: '800' },
  filterText: { color: '#56506a', fontSize: 11, fontWeight: '800' },
  filterTextSelected: { color: '#5b21b6' },
  eventCard: { borderRadius: 16, overflow: 'hidden', backgroundColor: 'white', borderWidth: 1, borderColor: '#e3deed' },
  eventPosterWrap: { height: 225, backgroundColor: '#17112b', justifyContent: 'flex-end', padding: 15, overflow: 'hidden' },
  eventPoster: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  posterFallback: { backgroundColor: '#211634', justifyContent: 'center', alignItems: 'center' },
  posterFallbackTitle: { color: 'white', textAlign: 'center', fontSize: 18, fontWeight: '900' },
  eventPosterShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,7,24,.45)' },
  posterStatus: { position: 'absolute', top: 12, left: 12, overflow: 'hidden', backgroundColor: '#a7f3d0', color: '#064e3b', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, letterSpacing: .5, fontWeight: '900' },
  posterStatusClosed: { backgroundColor: '#e6e1eb', color: '#453e52' },
  posterCaption: { gap: 4 },
  posterArtist: { color: 'rgba(255,255,255,.88)', fontSize: 10, fontWeight: '800', letterSpacing: 0.9 },
  posterEventTitle: { color: 'white', fontSize: 19, lineHeight: 23, fontWeight: '900' },
  eventCardInfo: { padding: 14, gap: 7 },
  eventInfoLine: { color: '#544f66', fontSize: 12 },
  eventCardFoot: { borderTopWidth: 1, borderTopColor: '#eee8f4', marginTop: 7, paddingTop: 10, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 },
  priceLabel: { color: '#5b556e', fontSize: 9, letterSpacing: 1, fontWeight: '900' },
  eventPrice: { color: '#071653', fontSize: 14, fontWeight: '900', marginTop: 3 },
  eventGenre: { overflow: 'hidden', color: '#5b21b6', backgroundColor: '#f2ebfa', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, fontSize: 10, fontWeight: '800' },

  experienceSection: { backgroundColor: C.night, paddingVertical: 34 },
  experienceSplit: { gap: 18 },
  experienceSplitWide: { flexDirection: 'row', alignItems: 'center', gap: 28 },
  experienceCopyCol: { flex: 1, gap: 12 },
  darkEyebrow: { color: '#d4c0ff', fontSize: 10, fontWeight: '900', letterSpacing: 1.6 },
  experienceImage: { height: 240, borderRadius: 20, overflow: 'hidden', backgroundColor: '#211b35' },
  experienceImageWide: { flex: 1, height: 340 },
  experiencePhoto: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  experienceImageShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(16,13,32,.48)' },
  experienceImageCaption: { position: 'absolute', left: 16, right: 16, bottom: 16, gap: 6 },
  experienceImageTitle: { color: 'white', fontSize: 20, lineHeight: 25, fontWeight: '900' },
  experienceEyebrow: { color: '#d4c0ff', fontSize: 10, fontWeight: '900', letterSpacing: 1.6 },
  experienceHeading: { color: 'white', fontSize: 27, lineHeight: 33, fontWeight: '900', letterSpacing: -.7, marginTop: 4 },
  experienceAccent: { color: '#d4c0ff' },
  experienceCopy: { color: '#dcd5eb', fontSize: 13, lineHeight: 20, marginTop: 6 },
  experienceHighlights: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)', marginTop: 8 },
  experienceHighlight: { flexDirection: 'row', gap: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.14)', paddingVertical: 14 },
  experienceHighlightText: { flex: 1, minWidth: 0, gap: 3 },
  featureNumber: { color: '#d4c0ff', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  featureTitle: { color: 'white', fontSize: 14, lineHeight: 19, fontWeight: '900' },
  featureDescription: { color: '#d4cce5', fontSize: 12, lineHeight: 18, marginTop: 2 },

  artistIntro: { padding: 18, borderRadius: 18, borderWidth: 1, borderColor: '#e8e5ef', backgroundColor: 'white', gap: 8 },
  artistIntroTitle: { color: '#071653', fontSize: 23, lineHeight: 29, fontWeight: '900', marginTop: 4 },
  artistStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  artistStat: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, borderWidth: 1, borderColor: '#e8e5ef', backgroundColor: '#faf9fc', paddingHorizontal: 11, paddingVertical: 7 },
  artistStatText: { color: '#4f556e', fontSize: 11 },
  artistStatValue: { color: '#071653', fontWeight: '900' },
  artistIntroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  artistScheduleButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 11, backgroundColor: '#5b21b6', paddingHorizontal: 14 },
  artistScheduleText: { color: 'white', fontSize: 12, fontWeight: '900' },
  catalogSecondaryAction: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: 1, borderColor: '#dcd5e8', backgroundColor: 'white', paddingHorizontal: 14 },
  catalogSecondaryActionText: { color: '#5b21b6', fontSize: 12, fontWeight: '900' },
  artistFilters: { padding: 15, gap: 13, borderRadius: 22, borderWidth: 1, borderColor: '#e6e0ef', backgroundColor: 'white', shadowColor: '#39285c', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  artistFilterHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  artistGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  artistTile: { alignItems: 'center', backgroundColor: '#fffdf2', borderRadius: 16, padding: 13, borderWidth: 1, borderColor: '#e7e0ed', gap: 7 },
  artistTileGrid: { minHeight: 295 },
  artistAvatarWrap: { width: 78, height: 78, borderRadius: 39, padding: 3, borderWidth: 1, borderColor: '#e8e5ef', backgroundColor: '#f7f4fa' },
  artistPhoto: { width: '100%', height: '100%', borderRadius: 36, backgroundColor: '#d9cdea' },
  artistPhotoFallback: { alignItems: 'center', justifyContent: 'center' },
  artistInitial: { color: '#5b21b6', fontSize: 32, fontWeight: '900' },
  artistTileName: { color: '#071653', fontSize: 15, lineHeight: 20, fontWeight: '900', textAlign: 'center' },
  artistTileGenre: { overflow: 'hidden', maxWidth: '100%', borderRadius: 12, backgroundColor: '#f0ebff', color: '#4d4f9b', paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  artistDescription: { minHeight: 34, color: '#525870', fontSize: 11, lineHeight: 16, textAlign: 'center' },
  artistCardStats: { width: '100%', flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#eeecf2', paddingTop: 9, marginTop: 2 },
  artistCardStat: { flex: 1, alignItems: 'center', gap: 3 },
  artistCardStatLabel: { color: '#525870', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  artistCardStatValue: { color: '#071653', fontSize: 11, fontWeight: '900' },
  artistCardStatDivider: { width: 1, height: 27, backgroundColor: '#e8e5ef' },
  artistCardLink: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 'auto', paddingTop: 6 },
  artistCardLinkText: { color: '#5557a8', fontSize: 12, fontWeight: '900' },

  ticketSection: { backgroundColor: C.pale, paddingVertical: 32 },
  ticketEyebrow: { color: '#5b21b6', fontSize: 10, fontWeight: '900', letterSpacing: 1.6 },
  ticketHeading: { color: C.ink, fontSize: 25, lineHeight: 30, fontWeight: '900' },
  ticketHeadingAccent: { color: '#6d28d9' },
  ticketLead: { color: C.muted, fontSize: 12, lineHeight: 18, marginBottom: 4 },
  stageDiagram: { minHeight: 240, borderRadius: 20, backgroundColor: '#100d20', padding: 14, overflow: 'hidden', justifyContent: 'space-between', gap: 8 },
  stageDiagramWide: { minHeight: 300, padding: 20 },
  stageEyebrow: { color: '#ddd6fe', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  stageHint: { color: '#dcd5eb', fontSize: 11 },
  stageSvgWrap: { width: '100%', aspectRatio: 680 / 440, maxHeight: 220, alignSelf: 'center' },
  stageCaption: { alignSelf: 'center', color: '#dcd5eb', fontSize: 10, fontWeight: '800', letterSpacing: 0.9, textAlign: 'center' },
  ticketInfoHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  ticketInfoTitle: { color: C.ink, fontSize: 16, fontWeight: '900' },
  ticketInfoSubtitle: { color: C.muted, fontSize: 11, marginTop: 3 },
  ticketIllustrationLabel: { color: C.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  ticketSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ticketTab: { minHeight: 52, borderRadius: 10, borderWidth: 1, borderColor: '#e5deed', backgroundColor: 'white', alignItems: 'flex-start', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  ticketTabActive: { backgroundColor: '#ede9fe', borderColor: '#c4b5fd' },
  ticketTabLabel: { color: C.muted, fontSize: 12, fontWeight: '800' },
  ticketTabLabelActive: { color: '#5b21b6' },
  ticketExample: { backgroundColor: '#fffdfc', borderRadius: 16, borderWidth: 1, borderColor: '#e5deed', padding: 16, marginTop: 4 },
  ticketName: { color: C.ink, fontSize: 20, fontWeight: '900', marginTop: 6 },
  ticketPrice: { color: '#5b21b6', fontSize: 19, fontWeight: '900', marginTop: 3 },
  ticketDivider: { height: 1, backgroundColor: '#eee8f4', marginVertical: 10 },
  ticketSubheading: { color: C.muted, fontSize: 10, fontWeight: '900', letterSpacing: 1.1, marginBottom: 4 },
  ticketZoneLabel: { color: '#5b21b6', fontSize: 12, fontWeight: '800', marginBottom: 11 },
  ticketPerkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 7 },
  ticketPerk: { color: '#4d4760', fontSize: 12, flex: 1 },
  ticketDisclaimer: { color: '#59536d', fontSize: 11, lineHeight: 16, marginVertical: 6 },

  footer: { backgroundColor: '#071653', paddingTop: 24, paddingBottom: 28, borderTopWidth: 1, borderTopColor: 'rgba(200,183,219,.24)' },
  footerArtistRail: { gap: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(200,183,219,.16)' },
  footerArtistName: { color: '#dfd6ee', fontSize: 11, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  footerMain: { gap: 24 },
  footerMainWide: { flexDirection: 'row', justifyContent: 'space-between', gap: 28 },
  footerBrandColumn: { gap: 10 },
  footerBrandColumnWide: { flex: 1.1 },
  footerLogo: { width: 112, height: 49 },
  footerCopy: { color: '#dfd6ee', fontSize: 12, lineHeight: 18 },
  footerLinkColumns: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, flex: 1 },
  footerLinkColumnsNarrow: { flexDirection: 'column', gap: 20 },
  footerColumn: { flex: 1, gap: 6 },
  footerHeading: { color: '#fffdf2', fontSize: 11, fontWeight: '900', letterSpacing: 1.2, marginBottom: 4 },
  footerLinkButton: { minHeight: 44, justifyContent: 'center' },
  footerLink: { color: '#e9e2f5', fontSize: 12 },
  paymentHeading: { marginTop: 8 },
  paymentMethods: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  paymentMethod: { color: '#fffdf2', backgroundColor: 'rgba(11,27,94,.6)', borderWidth: 1, borderColor: 'rgba(200,183,219,.28)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5, fontSize: 10, fontWeight: '700' },
  footerTrust: { borderTopWidth: 1, borderTopColor: 'rgba(200,183,219,.18)', borderBottomWidth: 1, borderBottomColor: 'rgba(200,183,219,.18)', paddingVertical: 14, alignItems: 'center' },
  footerBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  footerBottomNarrow: { flexDirection: 'column', alignItems: 'flex-start', gap: 6 },
  footerCopyright: { flex: 1 },
  footerBottomLinks: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  footerBottomLinksNarrow: { flexDirection: 'column', alignItems: 'flex-start', gap: 0 },
  footerLegal: { textAlign: 'right' },

  loadingBox: { minHeight: 120, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyBox: { backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', borderRadius: 16, padding: 18, gap: 7 },
  emptyTitle: { color: C.ink, fontSize: 16, fontWeight: '900' },
  retryButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 6, backgroundColor: '#ede9fe', borderRadius: 10, paddingHorizontal: 14 },
  retryText: { color: '#5b21b6', fontSize: 12, fontWeight: '900' },
  detailPoster: { width: '100%', height: 250, borderRadius: 17, backgroundColor: C.night },
  backButtonTouch: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  backText: { color: '#5b21b6', fontWeight: '900', fontSize: 13 },
  detailTitle: { color: C.ink, fontSize: 27, lineHeight: 33, fontWeight: '900' },
  detailDescription: { color: C.muted, fontSize: 13, lineHeight: 20 },
  detailInfo: { borderRadius: 14, backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', padding: 14, gap: 10 },
  detailInfoText: { color: C.ink, fontSize: 13, lineHeight: 19 },
  detailTicket: { backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', borderRadius: 13, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  detailTicketStack: { alignItems: 'stretch', flexDirection: 'column', gap: 12 },
  detailTicketInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  ticketBuyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  seatPicker: { borderTopWidth: 1, borderTopColor: '#eee8f4', paddingTop: 12, gap: 9 },
  seatPickerTitle: { color: '#211a39', fontSize: 12, fontWeight: '900' },
  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  seatChip: { minHeight: 40, minWidth: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#e5deed', backgroundColor: 'white', paddingHorizontal: 8 },
  seatChipUnavailable: { borderColor: '#e7e4eb', backgroundColor: '#f2f0f5' },
  seatChipSelected: { borderColor: '#7048e8', backgroundColor: '#7048e8' },
  seatChipDisabled: { opacity: 0.45 },
  seatChipText: { color: '#56506a', fontSize: 10, fontWeight: '800' },
  seatChipTextUnavailable: { color: '#aaa5b3', textDecorationLine: 'line-through' },
  seatChipTextSelected: { color: 'white' },
  seatPickerError: { color: '#c2413b', fontSize: 11, lineHeight: 16, fontWeight: '700' },
  quantityControl: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5deed', borderRadius: 12, padding: 3, gap: 5 },
  quantityButton: { width: 44, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0ebff' },
  quantityDisabled: { opacity: 0.45 },
  quantityButtonText: { color: '#5b21b6', fontSize: 19, fontWeight: '800' },
  quantityValue: { minWidth: 24, textAlign: 'center', color: '#211a39', fontSize: 13, fontWeight: '800' },
  addTicketButton: { minHeight: 44, paddingHorizontal: 15, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#7048e8' },
  addTicketText: { color: 'white', fontSize: 12, fontWeight: '800' },
  detailTicketName: { color: C.ink, fontSize: 14, fontWeight: '900' },
  detailTicketPrice: { color: '#071653', fontSize: 14, fontWeight: '900' },
  loadingScreen: { flex: 1, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', gap: 10 },
});

const compactCardCatalogStyles = StyleSheet.create({
  card: { borderRadius: 16 },
  poster: { height: 146, padding: 10 },
  status: { paddingHorizontal: 8, fontSize: 9 },
  title: { fontSize: 14, lineHeight: 18 },
  info: { padding: 11, gap: 5 },
  infoLine: { fontSize: 11, lineHeight: 15 },
  foot: { marginTop: 4, paddingTop: 6, gap: 4 },
  priceLabel: { fontSize: 9 },
  price: { fontSize: 12 },
  genre: { paddingHorizontal: 7, paddingVertical: 4, fontSize: 10 },
});

