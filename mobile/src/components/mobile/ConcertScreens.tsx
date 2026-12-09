import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { dateLabel, fetchArtistById, fetchArtists, fetchEventById, fetchEvents, isAuthenticated, mediaUrl, rupiah, timeLabel, type Artist, type ConcertEvent } from './api';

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
const C = { night: '#0b0917', nightSoft: '#100d20', purple: '#8b5cf6', lilac: '#c4b5fd', pale: '#f2effb', white: '#fffdfc', ink: '#171329', muted: '#656078', border: '#e5deed' };
const landingBackground = require('@/assets/images/landing-background.png');
const logo = require('@/assets/images/tixora-logo.png');
const GENRES = [
  { value: 'Pop', label: 'Pop' }, { value: 'Rock', label: 'Rock & Indie' }, { value: 'K-Pop', label: 'K-Pop' },
  { value: 'Hip-Hop & Rap', label: 'Hip-Hop & Rap' }, { value: 'R&B & Soul', label: 'R&B & Soul' }, { value: 'EDM', label: 'EDM & Electronic' },
  { value: 'Jazz', label: 'Jazz & Blues' }, { value: 'Metal', label: 'Metal & Punk' }, { value: 'Folk & Country', label: 'Folk & Country' },
  { value: 'Reggae', label: 'Reggae' }, { value: 'Classical', label: 'Klasik' }, { value: 'Dangdut', label: 'Dangdut' },
];
const TICKETS = [
  { name: 'Regular', price: 450000, perks: ['Akses area regular', 'E-ticket digital', 'Free standing'] },
  { name: 'Festival', price: 850000, perks: ['Akses festival floor', 'Fast lane entry', 'Exclusive wristband'] },
  { name: 'VIP', price: 1650000, perks: ['Zona dekat panggung', 'Dedicated entrance', 'Merchandise eksklusif'] },
  { name: 'VVIP', price: 2850000, perks: ['Premium viewing deck', 'Lounge & refreshments', 'Meet & greet session'] },
];
const REVIEWS = [
  { category: 'Pembelian tiket', quote: 'Alur pemesanan terasa simpel dan informasi kategori tiket mudah dipahami.' },
  { category: 'Pengalaman event', quote: 'Pilihan konsernya menarik. Detail tanggal dan lokasi membantu saat memilih acara.' },
  { category: 'E-ticket', quote: 'Tiket digital mudah ditemukan kembali saat dibutuhkan.' },
];

export default function ConcertScreens({ mode }: { mode?: Mode }) {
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
  const [selectedTicket, setSelectedTicket] = useState('Regular');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (isDetail) return;
    let active = true;
    setLoading(true);
    setError('');
    const wantsEvents = section !== 'artists';
  const wantsArtists = section === 'artists' || section === 'home';
    Promise.allSettled([wantsEvents ? fetchEvents() : Promise.resolve(null), wantsArtists ? fetchArtists() : Promise.resolve(null)]).then(([eventResult, artistResult]) => {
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
    const text = [event.title, event.location, event.venue, event.genre, ...(event.artist_names || [])].filter(Boolean).join(' ').toLocaleLowerCase('id');
    return text.includes(query.trim().toLocaleLowerCase('id')) && (selectedGenre === 'all' || matchesGenre(event, selectedGenre));
  }), [events, query, selectedGenre]);

  if (isDetail) return <ConcertDetail item={detail} isEvent={isEvent} loading={detailLoading} />;
  if (section === 'home') return <LandingHome events={events} artists={artists} event={selectedEvent} loading={loading} error={error} query={query} setQuery={setQuery} filteredEvents={filteredEvents} selectedGenre={selectedGenre} setSelectedGenre={setSelectedGenre} selectedTicket={selectedTicket} setSelectedTicket={setSelectedTicket} onRetry={() => setReload((value) => value + 1)} />;
  if (section === 'artists') return <ArtistCatalog artists={artists} loading={loading} query={query} setQuery={setQuery} error={error} onRetry={() => setReload((value) => value + 1)} />;
  return <EventCatalog events={filteredEvents} allEvents={events} loading={loading} error={error} query={query} setQuery={setQuery} selectedGenre={selectedGenre} setSelectedGenre={setSelectedGenre} onRetry={() => setReload((value) => value + 1)} />;
}

export function AccountScreen() {
  const groups = [
    { title: 'AKUN PENGGUNA', items: [['Pesanan saya', '/orders'], ['Tiket saya', '/tickets'], ['Profil', '/profile']] },
    { title: 'LAINNYA', items: [['Kebijakan pembayaran', '/scan-payment']] },
    { title: 'ADMINISTRATOR', items: [['Dashboard', '/admin'], ['Kelola event', '/admin/events'], ['Kelola artis', '/admin/artists'], ['Kelola pesanan', '/admin/orders'], ['Kelola pengguna', '/admin/users'], ['Permintaan katalog', '/admin/requests'], ['Pemindaian tiket', '/admin/scan']] },
  ];
  return <SafeAreaView style={s.safeLight} edges={['top']}><ScrollView style={s.screenLight} contentContainerStyle={s.accountPage}><TopBar light /><View style={s.accountIntro}><Text style={s.eyebrow}>TIXORA MEMBERSHIP</Text><Text style={s.accountTitle}>Akun & layanan</Text><Text style={s.bodyMuted}>Masuk untuk mengelola pesanan, tiket, dan informasi profil.</Text><View style={s.accountActions}><PrimaryButton title="Masuk" onPress={() => router.push('/login' as never)} /><Pressable style={s.accountSignup} onPress={() => router.push('/register' as never)}><Text style={s.accountSignupText}>Buat akun</Text></Pressable></View></View>{groups.map((group) => <View key={group.title} style={s.accountGroup}><Text style={s.accountGroupTitle}>{group.title}</Text><View style={s.accountGroupCard}>{group.items.map(([title, href]) => <Pressable key={href} onPress={() => router.push(href as never)} style={s.accountLink}><Text style={s.accountLinkText}>{title}</Text><InterfaceIcon name="chevron-right" color="#8b5cf6" size={18} /></Pressable>)}</View></View>)}<Text style={s.accountFootnote}>Tixora · Temukan momen musikmu.</Text></ScrollView></SafeAreaView>;
}

function LandingHome(props: {
  events: ConcertEvent[]; artists: Artist[]; event: ConcertEvent | null; loading: boolean; error: string; query: string;
  setQuery: (value: string) => void; filteredEvents: ConcertEvent[]; selectedGenre: string; setSelectedGenre: (value: string) => void;
  selectedTicket: string; setSelectedTicket: (value: string) => void; onRetry: () => void;
}) {
  const { events, artists, event, loading, error, query, setQuery, filteredEvents, selectedGenre, setSelectedGenre, selectedTicket, setSelectedTicket, onRetry } = props;
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const headerProgress = useRef(new Animated.Value(0)).current;
  const stageRotation = useRef(new Animated.Value(0)).current;
  const heroMotion = useRef(new Animated.Value(0)).current;
  const ticket = TICKETS.find((item) => item.name === selectedTicket) || TICKETS[0];
  useEffect(() => {
    const motion = Animated.loop(Animated.sequence([
      Animated.timing(heroMotion, { toValue: 1, duration: 12000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(heroMotion, { toValue: 0, duration: 12000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    motion.start();
    return () => motion.stop();
  }, [heroMotion]);
  useEffect(() => {
    const spin = Animated.loop(Animated.timing(stageRotation, { toValue: 1, duration: 18000, easing: Easing.linear, useNativeDriver: true }));
    spin.start();
    return () => spin.stop();
  }, [stageRotation]);
  return <SafeAreaView style={s.safeNight} edges={['top']}><ScrollView style={s.screenDark} contentContainerStyle={s.landingPage} keyboardShouldPersistTaps="handled" onScroll={(scroll) => { const scrolled = scroll.nativeEvent.contentOffset.y > 16; if (scrolled !== headerScrolled) { setHeaderScrolled(scrolled); Animated.timing(headerProgress, { toValue: scrolled ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); } }} scrollEventThrottle={16}>
    <View style={s.hero}>
      <Animated.View style={[s.heroImageMotion, { transform: [
        { scale: heroMotion.interpolate({ inputRange: [0, 1], outputRange: [1.06, 1.14] }) },
        { translateX: heroMotion.interpolate({ inputRange: [0, 1], outputRange: [5, -5] }) },
        { translateY: heroMotion.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
      ] }]}><Image source={landingBackground} style={s.heroImage} contentFit="cover" transition={200} /></Animated.View>
      <View pointerEvents="none" style={s.eventPosterShade} />
      <View style={s.heroContent}>
        <View style={s.heroTextGroup}>
          <Text style={s.heroTitle}>TIXORA</Text><Text style={s.heroAccent}>TEMUKAN{ '\n' }MOMEN{ '\n' }MUSIKMU</Text>
          {event && event.title.trim().toLocaleLowerCase('id') !== 'test' ? <Text style={s.featureEventTitle}>{event.title}</Text> : null}
          <Text style={s.heroCopy}>Temukan konser favorit, kenali lineup artis, dan pesan tiket resmi dengan mudah lewat Tixora. Pilih konsermu, amankan tiketnya, dan nikmati momen musik yang paling kamu tunggu.</Text>
        </View>
        <View style={s.heroActions}><PrimaryButton title="Pesan Tiket" onPress={() => event && openTicketFlow(`/events/${event.slug || event.id}`)} /><Pressable style={s.outlineButton} onPress={() => router.push('/artists' as never)}><Text style={s.outlineText}>Lihat lineup</Text><InterfaceIcon name="arrow-down" color="white" size={15} /></Pressable></View>
        <Text style={s.heroTrust}>Tiket resmi Tixora  <Text style={s.dot}>{'\u00B7'}</Text>  E-ticket instan  <Text style={s.dot}>{'\u00B7'}</Text>  Pembayaran aman</Text>
      </View>
    </View>

    <View style={s.landingSearch}>
      <View style={[s.searchBox, s.landingSearchBox]}>
        <SearchGlyph color="#6d28d9" />
        <TextInput value={query} onChangeText={setQuery} placeholder="Cari konser, artis, atau venue" placeholderTextColor="#9691a1" style={s.searchInput} returnKeyType="search" />
        <Pressable onPress={() => setQuery('')} accessibilityLabel="Hapus pencarian">
          <Text style={s.searchClear}>{query ? 'Hapus' : ''}</Text>
        </Pressable>
      </View>
    </View>

    <View style={s.lightSection}>
      <SectionHeader eyebrow="PILIH SUASANA" title="Jelajahi berdasarkan genre" description="Temukan konser yang cocok dengan musik favoritmu." />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.genreRail}>
        {GENRES.map((genre, index) => {
        const genreEvent = events.find((item) => matchesGenre(item, genre.value)) || events[index];
        const artwork = mediaUrl(genreEvent?.poster);
        const count = events.filter((item) => matchesGenre(item, genre.value)).length;
        return <Pressable key={genre.value} onPress={() => router.push(`/explore?genre=${encodeURIComponent(genre.value)}` as never)} style={s.genreCard}>
          {artwork ? <Image source={{ uri: artwork }} style={s.genreImage} contentFit="cover" transition={180} /> : null}<View style={s.genreShade} />
          <View style={s.genreIcon}><InterfaceIcon name="music" color="white" size={18} /></View><Text style={s.genreName}>{genre.label}</Text><Text style={s.genreCount}>{count} konser</Text>
        </Pressable>;
        })}
      </ScrollView>
    </View>

    <View style={s.eventSection}>
      <View style={s.eventSectionHead}><View style={s.eventSectionTitle}><Text style={s.eyebrow}>KONSER PILIHAN</Text><Text style={s.sectionHeading}>{selectedGenre === 'all' ? 'Event konser' : `Konser ${GENRES.find((item) => item.value === selectedGenre)?.label || selectedGenre}`}</Text><Text style={s.bodyMuted}>Pilih event dan amankan tiketmu.</Text></View><View style={s.eventHeaderActions}><Pressable onPress={() => setSelectedGenre('all')} style={[s.webGenreButton, selectedGenre === 'all' && s.webGenreButtonSelected]}><Text style={[s.filterText, selectedGenre === 'all' && s.filterTextSelected]}>Semua genre</Text></Pressable><Pressable onPress={() => router.push('/explore' as never)} style={s.sectionActionButton}><Text style={s.sectionAction}>Lihat semua</Text><InterfaceIcon name="arrow-right" color="#6d28d9" size={14} /></Pressable></View></View>
      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={onRetry} /> : <View style={[s.mobileEventList, s.mobileEventGrid]}>{filteredEvents.slice(0, 8).map((item) => <LandingEventCard key={item.id} event={item} compact />)}{filteredEvents.length === 0 ? <View style={s.mobileEventEmpty}><EmptyState /></View> : null}</View>}
    </View>

    <View style={s.experienceSection}><View style={s.experienceImage}><Image source={landingBackground} style={s.experiencePhoto} contentFit="cover" /><View style={s.experienceImageShade} /><View style={s.experienceImageCaption}><Text style={s.darkEyebrow}>MUSIC FOR EVERY MOMENT</Text><Text style={s.experienceImageTitle}>Musik yang terasa dekat, di setiap suasana.</Text></View></View><Text style={s.experienceEyebrow}>THE EXPERIENCE</Text><Text style={s.experienceHeading}>Lebih dari sekadar <Text style={s.experienceAccent}>live music.</Text></Text><Text style={s.experienceCopy}>Datang untuk musiknya. Pulang membawa cerita yang akan kamu ulang terus.</Text><View style={s.experienceHighlights}>{[['01', 'Energi panggung yang terasa langsung', 'Rasakan setiap chorus, riff, dan drop dalam pengalaman musik yang bisa dinikmati bersama.'], ['02', 'Penampilan berkesan dari para artis', 'Temukan konser dan lineup pilihan untuk berbagai suasana dan jenis acara.'], ['03', 'Cerita dan kenangan untuk dibawa pulang', 'Nikmati musik, suasana, dan momen yang membuat setiap acara terasa istimewa.']].map(([number, title, description]) => <View key={number} style={s.experienceHighlight}><Text style={s.featureNumber}>{number}</Text><View style={s.experienceHighlightText}><Text style={s.featureTitle}>{title}</Text><Text style={s.featureDescription}>{description}</Text></View></View>)}</View></View>

    <View style={s.ticketSection}><Text style={s.ticketEyebrow}>PILIH PENGALAMANMU</Text><Text style={s.ticketHeading}>Panggung &amp; harga tiket<Text style={s.ticketHeadingAccent}>.</Text></Text><Text style={s.ticketLead}>Ilustrasi area panggung dan contoh kategori tiket. Kategori serta harga aktual bisa berbeda pada setiap event.</Text><View style={s.stageDiagram}><Text style={s.stageEyebrow}>3D STAGE VIEW</Text><Text style={s.stageHint}>Ketuk zona panggung untuk memilih area</Text><Animated.View style={[s.stageSvgWrap, { transform: [{ perspective: 1100 }, { rotateX: '8deg' }, { rotateY: stageRotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}><StageIllustration selectedTicket={selectedTicket} onSelect={setSelectedTicket} /></Animated.View><Text style={s.stageCaption}>MODEL ILUSTRASI  {'\u00B7'}  TAMPILAN DAPAT BERBEDA TIAP EVENT</Text></View><View style={s.ticketInfoHead}><View><Text style={s.ticketInfoTitle}>Contoh kategori tiket</Text><Text style={s.ticketInfoSubtitle}>Pilih area ilustrasi untuk melihat fasilitas tiket.</Text></View><Text style={s.ticketIllustrationLabel}>ILUSTRASI</Text></View><View style={s.ticketSelector}>{TICKETS.map((item) => <Pressable key={item.name} onPress={() => setSelectedTicket(item.name)} style={[s.ticketTab, selectedTicket === item.name && s.ticketTabActive]}><Text style={[s.ticketTabLabel, selectedTicket === item.name && s.ticketTabLabelActive]}>{item.name}</Text><Text style={s.ticketInfoSubtitle}>{['Area reguler', 'Festival floor', 'Zona VIP', 'Zona premium'][TICKETS.indexOf(item)]}</Text></Pressable>)}</View><View style={s.ticketExample}><Text style={s.darkEyebrow}>CONTOH KATEGORI</Text><Text style={s.ticketName}>{ticket.name}</Text><Text style={s.ticketPrice}>{rupiah(ticket.price)}</Text><View style={s.ticketDivider} /><Text style={s.ticketSubheading}>LOKASI AREA</Text><Text style={s.ticketZoneLabel}>{['Area reguler di sisi kiri panggung', 'Festival floor, tepat di depan panggung', 'Zona VIP di sisi depan panggung', 'Zona premium, paling dekat dengan panggung'][TICKETS.findIndex((item) => item.name === selectedTicket)]}</Text><Text style={s.ticketSubheading}>YANG TERMASUK</Text>{ticket.perks.map((perk) => <View key={perk} style={s.ticketPerkRow}><InterfaceIcon name="check" color="#6d28d9" size={14} /><Text style={s.ticketPerk}>{perk}</Text></View>)}<PrimaryButton title="Lihat event" onPress={() => event && router.push(`/events/${event.slug || event.id}` as never)} /></View><Text style={s.ticketDisclaimer}>Kategori, fasilitas, dan harga di atas hanya contoh ilustrasi. Lihat detail event untuk informasi tiket sebenarnya.</Text></View>

    <View style={s.reviewSection}><Text style={s.darkEyebrow}>CERITA PENONTON</Text><Text style={s.reviewHeading}>Ulasan dari komunitas<Text style={s.reviewHeadingAccent}>.</Text></Text><Text style={s.reviewIntro}>Pengalaman penonton membantu orang lain menemukan acara yang tepat untuk mereka.</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.reviewRail}>{REVIEWS.map((review, index) => <View key={review.category} style={s.reviewCard}><View style={s.reviewCardTop}><View style={s.reviewStars}>{Array.from({ length: 5 }, (_, star) => <InterfaceIcon key={star} name="star" color="#fcd34d" size={13} />)}</View><Text style={s.reviewIndex}>0{index + 1}</Text></View><Text style={s.reviewQuote}>{'“'}{review.quote}{'”'}</Text><View style={s.reviewPerson}><View style={s.reviewAvatar}><Text style={s.reviewInitial}>{String.fromCharCode(65 + index)}</Text></View><View><Text style={s.reviewName}>Penonton Tixora</Text><Text style={s.reviewCategory}>{review.category}</Text></View></View></View>)}</ScrollView></View>
    <FooterMobile artists={artists} />
  </ScrollView><Animated.View pointerEvents="box-none" style={[s.landingHeader, { backgroundColor: headerProgress.interpolate({ inputRange: [0, 1], outputRange: ['rgba(242,239,251,0)', 'rgb(242,239,251)'] }), transform: [{ translateY: headerProgress.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }] }]}><TopBar light={headerScrolled} transparent={!headerScrolled} /></Animated.View></SafeAreaView>;
}

function EventCatalog({ events, allEvents, loading, error, query, setQuery, selectedGenre, setSelectedGenre, onRetry }: { events: ConcertEvent[]; allEvents: ConcertEvent[]; loading: boolean; error: string; query: string; setQuery: (value: string) => void; selectedGenre: string; setSelectedGenre: (value: string) => void; onRetry: () => void }) {
  const params = useLocalSearchParams<{ genre?: string }>();
  useEffect(() => { if (params.genre) setSelectedGenre(params.genre); }, [params.genre, setSelectedGenre]);
  return <SafeAreaView style={s.safeLight} edges={['top']}><ScrollView style={s.screenLight} contentContainerStyle={s.catalogPage} keyboardShouldPersistTaps="handled"><TopBar light /><SectionHeader eyebrow="PILIH KONSER" title="Event konser" description="Cari jadwal, artis, dan harga tiket." /><View style={s.searchBox}><SearchGlyph color="#6d28d9" /><TextInput value={query} onChangeText={setQuery} placeholder="Cari konser, artis, atau kota" placeholderTextColor="#9691a1" style={s.searchInput} /></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.genreFilters}><FilterChip title="Semua genre" selected={selectedGenre === 'all'} onPress={() => setSelectedGenre('all')} />{Array.from(new Set(allEvents.map((event) => event.genre).filter((genre): genre is string => Boolean(genre))).values()).map((genre) => <FilterChip key={genre} title={genre} selected={selectedGenre === genre} onPress={() => setSelectedGenre(selectedGenre === genre ? 'all' : genre)} />)}</ScrollView>{loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={onRetry} /> : <View style={s.mobileEventList}>{events.map((event) => <LandingEventCard key={event.id} event={event} />)}{events.length === 0 ? <EmptyState /> : null}</View>}</ScrollView></SafeAreaView>;
}

function ArtistCatalog({ artists, loading, query, setQuery, error, onRetry }: { artists: Artist[]; loading: boolean; query: string; setQuery: (value: string) => void; error: string; onRetry: () => void }) {
  const filtered = artists.filter((artist) => `${artist.name} ${artist.genre || ''}`.toLocaleLowerCase('id').includes(query.toLocaleLowerCase('id')));
  return <SafeAreaView style={s.safeLight} edges={['top']}><ScrollView style={s.screenLight} contentContainerStyle={s.catalogPage} keyboardShouldPersistTaps="handled"><TopBar light /><SectionHeader eyebrow="LINEUP TIXORA" title="Artis pilihan" description="Kenali musisi dan temukan jadwal panggung mereka." /><View style={s.searchBox}><SearchGlyph color="#6d28d9" /><TextInput value={query} onChangeText={setQuery} placeholder="Cari artis atau genre" placeholderTextColor="#9691a1" style={s.searchInput} /></View>{loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={onRetry} /> : <View style={s.artistGrid}>{filtered.map((artist) => <ArtistTile key={artist.id} artist={artist} grid />)}</View>}</ScrollView></SafeAreaView>;
}

function ConcertDetail({ item, isEvent, loading }: { item: ConcertEvent | Artist | null; isEvent: boolean; loading: boolean }) {
  if (loading) return <SafeAreaView style={s.safeLight} edges={['top']}><View style={s.loadingScreen}><ActivityIndicator color={C.purple} /><Text style={s.bodyMuted}>Memuat detail...</Text></View></SafeAreaView>;
  if (!item) return <SafeAreaView style={s.safeLight} edges={['top']}><View style={s.catalogPage}><TopBar light /><EmptyState title="Data tidak ditemukan" /></View></SafeAreaView>;
  const event = item as ConcertEvent;
  const artist = item as Artist;
  const image = mediaUrl(isEvent ? event.poster : artist.photo);
  return <SafeAreaView style={s.safeLight} edges={['top']}><ScrollView style={s.screenLight} contentContainerStyle={s.detailPage}><TopBar light /><Pressable onPress={goBackOrHome}><View style={s.backRow}><InterfaceIcon name="chevron-left" color="#6d28d9" size={16} /><Text style={s.backText}>Kembali</Text></View></Pressable>{image ? <Image source={{ uri: image }} style={s.detailPoster} contentFit="cover" /> : null}<Text style={s.eyebrow}>{isEvent ? event.genre || 'KONSER PILIHAN' : artist.genre || 'ARTIS'}</Text><Text style={s.detailTitle}>{isEvent ? event.title : artist.name}</Text><Text style={s.detailDescription}>{item.description || 'Info selengkapnya segera hadir.'}</Text>{isEvent ? <><View style={s.detailInfo}><Text style={s.detailInfoText}>{dateLabel(event.event_date)}{timeLabel(event.start_time || event.event_date) ? `  ${timeLabel(event.start_time || event.event_date)} WIB` : ''}</Text><Text style={s.detailInfoText}>{event.venue ? `${event.venue}, ` : ''}{event.location || 'Lokasi menyusul'}</Text><Text style={s.detailInfoText}>{event.status === 'closed' ? 'Penjualan tiket ditutup' : `${event.total_remaining ?? '-'} tiket tersedia`}</Text></View><Text style={s.sectionHeading}>Kategori tiket</Text>{event.ticket_categories?.map((ticket) => <View key={ticket.id} style={s.detailTicket}><View><Text style={s.detailTicketName}>{ticket.category_name}</Text><Text style={s.bodyMuted}>{ticket.remaining ?? '-'} tiket tersisa</Text></View><Text style={s.detailTicketPrice}>{rupiah(ticket.price)}</Text></View>)}<PrimaryButton title={event.status === 'closed' ? 'Penjualan ditutup' : 'Pesan tiket'} disabled={event.status === 'closed'} onPress={() => openTicketFlow(`/checkout?eventId=${event.id}`)} /></> : <><Text style={s.sectionHeading}>Jadwal konser</Text>{artist.events?.map((concert) => <LandingEventCard key={concert.id} event={concert} />)}</>}</ScrollView></SafeAreaView>;
}

function TopBar({ light = false, transparent = false }: { light?: boolean; transparent?: boolean }) {
  return <View style={[s.topBar, light && s.topBarLight, transparent && s.topBarTransparent]}><Pressable onPress={() => router.replace('/' as never)} accessibilityLabel="Tixora beranda"><Image source={logo} style={s.logo} contentFit="contain" /></Pressable><View style={s.topActions}><Pressable style={[s.authButton, transparent && !light && s.authButtonOnHero, light && s.authButtonLight]} onPress={() => router.push('/login' as never)}><Text style={[s.authButtonText, transparent && !light && s.authButtonTextOnHero, light && s.authButtonTextLight]}>Masuk</Text></Pressable><Pressable style={s.authButtonPrimary} onPress={() => router.push('/register' as never)}><Text style={s.authButtonPrimaryText}>Daftar</Text></Pressable></View></View>;
}

function SearchGlyph({ color }: { color: string }) { return <View style={s.searchIcon}><View style={[s.searchLens, { borderColor: color }]} /><View style={[s.searchHandle, { backgroundColor: color }]} /></View>; }

function LandingEventCard({ event, compact = false }: { event: ConcertEvent; compact?: boolean }) {
  const poster = mediaUrl(event.poster);
  const artistNames = event.artist_names?.join(', ') || event.artists_list?.map((artist) => artist.name).join(', ') || 'Live music';
  return <Pressable
    style={[s.eventCard, compact && s.eventCardCompact]}
    onPress={() => router.push(`/events/${event.slug || event.id}` as never)}
  >
    <View style={[s.eventPosterWrap, compact && s.eventPosterWrapCompact]}>
      {poster ? <Image source={{ uri: poster }} style={s.eventPoster} contentFit="cover" transition={180} /> : <View style={[s.eventPoster, s.posterFallback]}><Text style={s.posterFallbackTitle}>{event.title}</Text></View>}
      <View style={s.eventPosterShade} />
      <Text style={[s.posterStatus, compact && s.posterStatusCompact, event.status === 'closed' && s.posterStatusClosed]} numberOfLines={1}>
        {event.status === 'closed' ? 'PENJUALAN DITUTUP' : 'TIKET TERSEDIA'}
      </Text>
      <View style={s.posterCaption}>
        <Text style={s.posterArtist} numberOfLines={1}>{artistNames}</Text>
        <Text style={[s.posterEventTitle, compact && s.posterEventTitleCompact]} numberOfLines={2}>{event.title}</Text>
      </View>
    </View>
    <View style={[s.eventCardInfo, compact && s.eventCardInfoCompact]}>
      <Text style={[s.eventInfoLine, compact && s.eventInfoLineCompact]} numberOfLines={1}>{dateLabel(event.event_date)}</Text>
      <Text style={[s.eventInfoLine, compact && s.eventInfoLineCompact]} numberOfLines={1}>{event.venue || event.location || 'Lokasi menyusul'}</Text>
      <Text style={[s.eventInfoLine, compact && s.eventInfoLineCompact]} numberOfLines={1}>{`Mulai ${event.start_time || timeLabel(event.event_date)} WIB`}</Text>
      <View style={[s.eventCardFoot, compact && s.eventCardFootCompact]}>
        <View>
          <Text style={[s.priceLabel, compact && s.priceLabelCompact]}>HARGA MULAI</Text>
          <Text style={[s.eventPrice, compact && s.eventPriceCompact]}>{rupiah(event.min_price ?? event.ticket_categories?.[0]?.price)}</Text>
        </View>
        {event.genre ? <Text style={[s.eventGenre, compact && s.eventGenreCompact]} numberOfLines={1}>{event.genre}</Text> : null}
      </View>
    </View>
  </Pressable>;
}

function ArtistTile({ artist, grid = false }: { artist: Artist; grid?: boolean }) {
  const photo = mediaUrl(artist.photo);
  return <Pressable style={[s.artistTile, grid && s.artistTileGrid]} onPress={() => router.push(`/artists/${artist.slug || artist.id}` as never)}>{photo ? <Image source={{ uri: photo }} style={s.artistPhoto} contentFit="cover" transition={180} /> : <View style={[s.artistPhoto, s.artistPhotoFallback]}><Text style={s.artistInitial}>{artist.name.slice(0, 1)}</Text></View>}<Text style={s.artistTileName} numberOfLines={1}>{artist.name}</Text><Text style={s.artistTileGenre} numberOfLines={1}>{artist.genre || 'Live performance'}</Text></Pressable>;
}

function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) { return <View style={s.sectionHeader}><View style={{ flex: 1 }}><Text style={s.eyebrow}>{eyebrow}</Text><Text style={s.sectionHeading}>{title}</Text><Text style={s.bodyMuted}>{description}</Text></View></View>; }
function PrimaryButton({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) { return <Pressable disabled={disabled} onPress={onPress} style={[s.primaryButton, disabled && s.primaryDisabled]}><Text style={s.primaryText}>{title}</Text><InterfaceIcon name="arrow-right" color="#100d20" size={17} /></Pressable>; }
type InterfaceIconName = 'arrow-right' | 'arrow-down' | 'chevron-right' | 'chevron-left' | 'music' | 'star' | 'check';
function InterfaceIcon({ name, color, size = 16 }: { name: InterfaceIconName; color: string; size?: number }) {
  const paths: Record<InterfaceIconName, string> = {
    'arrow-right': 'M4 12h15m-6-6 6 6-6 6', 'arrow-down': 'M12 4v15m-6-6 6 6 6-6',
    'chevron-right': 'm9 18 6-6-6-6', 'chevron-left': 'm15 18-6-6 6-6',
    music: 'M9 18V5l12-2v13M9 9l12-2M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3m12-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3',
    star: 'm12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9Z',
    check: 'm5 12 4 4L19 6',
  };
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={paths[name]} fill={name === 'star' ? color : 'none'} stroke={color} strokeWidth={name === 'star' ? 1 : 2} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}
function FilterChip({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) { return <Pressable onPress={onPress} style={[s.filterChip, selected && s.filterSelected]}><Text style={[s.filterText, selected && s.filterTextSelected]}>{title}</Text></Pressable>; }
function LoadingState() { return <View style={s.loadingBox}><ActivityIndicator color={C.purple} /><Text style={s.bodyMuted}>Memuat katalog konser...</Text></View>; }
function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) { return <View style={s.emptyBox}><Text style={s.emptyTitle}>Katalog belum tersedia</Text><Text style={s.bodyMuted}>{message}</Text><Pressable style={s.retryButton} onPress={onRetry}><Text style={s.retryText}>Coba lagi</Text></Pressable></View>; }
function EmptyState({ title = 'Konser belum ditemukan' }: { title?: string }) { return <View style={s.emptyBox}><Text style={s.emptyTitle}>{title}</Text><Text style={s.bodyMuted}>Coba kata kunci atau genre yang berbeda.</Text></View>; }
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
  return <View style={s.footer}>
    {artists.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.footerArtistRail}>{artists.map((artist) => <Text key={artist.id} style={s.footerArtistName}>{artist.name}</Text>)}</ScrollView> : null}
    <View style={s.footerMain}><View style={s.footerBrandColumn}><Image source={logo} style={s.footerLogo} contentFit="contain" /><Text style={s.footerCopy}>Platform tiket konser resmi masa depan dengan barcode dinamis, visualisasi panggung interaktif, dan proteksi refund.</Text><View style={s.footerSocials}>{['Instagram', 'TikTok', 'Telegram', 'YouTube'].map((item) => <View key={item} style={s.footerSocial}><Text style={s.footerSocialText}>{item}</Text></View>)}</View></View>
      <View style={s.footerLinkColumns}><View style={s.footerColumn}><Text style={s.footerHeading}>DISCOVER</Text>{[['Jadwal konser', '/explore'], ['Artis & band', '/artists'], ['Konser terdekat', '/']].map(([label, href]) => <Pressable key={href} onPress={() => router.push(href as never)}><Text style={s.footerLink}>{label}</Text></Pressable>)}</View>
      <View style={s.footerColumn}><Text style={s.footerHeading}>ACCOUNT</Text>{[['Masuk', '/login'], ['Buat akun', '/register'], ['Pesanan saya', '/orders'], ['Tiket digital', '/tickets']].map(([label, href]) => <Pressable key={href} onPress={() => router.push(href as never)}><Text style={s.footerLink}>{label}</Text></Pressable>)}</View></View>
      <View style={s.footerColumn}><Text style={s.footerHeading}>LAYANAN PELANGGAN</Text><Text style={s.footerCopy}>WhatsApp: +62 811-9876-5432</Text><Text style={s.footerCopy}>tixora.co.id</Text><Text style={s.footerCopy}>Senayan City Tower, Lt. 18, Jakarta</Text><Text style={[s.footerHeading, s.paymentHeading]}>METODE PEMBAYARAN</Text><View style={s.paymentMethods}>{['QRIS', 'BCA VA', 'Mandiri VA', 'BNI VA', 'GoPay', 'OVO', 'Visa', 'Mastercard'].map((item) => <Text key={item} style={s.paymentMethod}>{item}</Text>)}</View></View></View>
    <View style={s.footerTrust}><Text style={s.footerCopy}>SSL 256-Bit Encrypted</Text><Text style={s.footerCopy}>PCI-DSS Level 1 Compliant</Text><Text style={s.footerCopy}>100% Verified Promotor Tickets</Text></View>
    <View style={s.footerBottom}><Text style={[s.footerCopy, s.footerCopyright]}>{'\u00A9'} 2026 Tixora. Seluruh hak cipta dilindungi.</Text><View style={s.footerBottomLinks}><Pressable onPress={() => router.push('/privacy' as never)}><Text style={[s.footerCopy, s.footerLegal]}>Kebijakan Privasi</Text></Pressable><Pressable onPress={() => router.push('/terms' as never)}><Text style={[s.footerCopy, s.footerLegal]}>Syarat & Ketentuan</Text></Pressable></View></View>
  </View>;
}

function matchesGenre(event: ConcertEvent, genre: string) {
  const value = `${event.genre || ''} ${(event.artist_names || []).join(' ')} ${(event.artists_list || []).map((artist) => artist.genre || '').join(' ')}`.toLocaleLowerCase('id');
  const search: Record<string, string[]> = { 'Rock': ['rock', 'indie'], 'K-Pop': ['k-pop', 'kpop', 'korean'], 'EDM': ['edm', 'electronic', 'dance'], 'Hip-Hop & Rap': ['hip-hop', 'hip hop', 'rap'], 'R&B & Soul': ['r&b', 'rnb', 'soul'], 'Jazz': ['jazz', 'blues'], 'Metal': ['metal', 'punk'], 'Folk & Country': ['folk', 'country'], 'Reggae': ['reggae', 'ska'], 'Classical': ['classical', 'klasik', 'orchestra'], 'Dangdut': ['dangdut'] };
  return (search[genre] || [genre.toLocaleLowerCase('id')]).some((term) => value.includes(term));
}

const s = StyleSheet.create({
  safeNight: { flex: 1, backgroundColor: C.night }, safeLight: { flex: 1, backgroundColor: C.pale }, screenDark: { flex: 1, backgroundColor: C.night }, screenLight: { flex: 1, backgroundColor: C.pale }, landingPage: { paddingBottom: 0, backgroundColor: C.night }, catalogPage: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 36, gap: 19 }, detailPage: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 36, gap: 15, backgroundColor: C.pale }, accountPage: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 36, gap: 19, backgroundColor: C.pale }, accountIntro: { paddingVertical: 14, gap: 8 }, accountTitle: { color: C.ink, fontSize: 28, fontWeight: '900', lineHeight: 34 }, accountActions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }, accountSignup: { minHeight: 44, paddingHorizontal: 17, borderRadius: 24, borderWidth: 1, borderColor: '#c4b5fd', justifyContent: 'center', backgroundColor: 'white' }, accountSignupText: { color: '#5b21b6', fontSize: 12, fontWeight: '900' }, accountGroup: { gap: 8 }, accountGroupTitle: { color: '#6d28d9', fontSize: 9, fontWeight: '900', letterSpacing: 1.6 }, accountGroupCard: { borderRadius: 15, backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', paddingHorizontal: 14 }, accountLink: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#f0ebf4' }, accountLinkText: { color: C.ink, fontSize: 12, fontWeight: '700' }, accountFootnote: { color: C.muted, fontSize: 10, textAlign: 'center', marginTop: 8 },
  landingHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 }, landingHeaderScrolled: { backgroundColor: C.pale }, topBar: { height: 56, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#dedbd9' }, topBarLight: { backgroundColor: C.pale }, topBarTransparent: { backgroundColor: 'transparent' }, logo: { width: 94, height: 46 }, topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 }, authButton: { minHeight: 36, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.94)', borderWidth: 1, borderColor: 'rgba(23,19,41,.12)', alignItems: 'center', justifyContent: 'center' }, authButtonOnHero: { backgroundColor: 'rgba(18,12,38,.24)', borderColor: 'rgba(255,255,255,.55)' }, authButtonLight: { backgroundColor: 'white', borderColor: C.border }, authButtonText: { color: C.ink, fontSize: 11, fontWeight: '800' }, authButtonTextOnHero: { color: 'white' }, authButtonTextLight: { color: C.ink }, authButtonPrimary: { minHeight: 36, paddingHorizontal: 15, borderRadius: 12, backgroundColor: C.lilac, alignItems: 'center', justifyContent: 'center', shadowColor: '#8b5cf6', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 }, authButtonPrimaryText: { color: C.ink, fontSize: 11, fontWeight: '900' }, topIconButton: { width: 40, height: 40, borderRadius: 22, backgroundColor: 'white', borderWidth: 1, borderColor: 'rgba(23,19,41,.08)', alignItems: 'center', justifyContent: 'center' }, topIconLight: { backgroundColor: 'white', borderColor: C.border }, bagIcon: { color: C.ink, fontSize: 17, fontWeight: '700' }, searchIcon: { width: 18, height: 18, position: 'relative' }, searchLens: { position: 'absolute', top: 1, left: 1, width: 12, height: 12, borderRadius: 7, borderWidth: 2 }, searchHandle: { position: 'absolute', width: 7, height: 2, right: 0, bottom: 2, borderRadius: 1, transform: [{ rotate: '45deg' }] }, userHead: { position: 'absolute', top: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' }, userShoulders: { position: 'absolute', bottom: 8, width: 16, height: 8, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: '#fff' },
  hero: { minHeight: 560, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 60, justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: '#0b0917' }, heroImageMotion: { ...StyleSheet.absoluteFill }, heroImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' }, heroContent: { gap: 10 }, heroTextGroup: { gap: 10, transform: [{ translateY: -48 }] }, heroTitle: { color: 'white', fontSize: 41, lineHeight: 42, fontWeight: '900', letterSpacing: -2.7 }, heroAccent: { color: '#c4a2ff', fontSize: 33, lineHeight: 34, fontWeight: '900', letterSpacing: -1.1 }, featureEventTitle: { color: '#ddd6fe', fontSize: 15, lineHeight: 20, fontWeight: '800', marginTop: 4 }, heroCopy: { color: '#ffffff', fontSize: 13, lineHeight: 20, fontWeight: '600', maxWidth: 350, marginTop: 14 }, heroActions: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 3 }, primaryButton: { minHeight: 44, paddingHorizontal: 16, borderRadius: 24, backgroundColor: '#c4b5fd', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, primaryText: { color: '#100d20', fontSize: 12, fontWeight: '900' }, primaryArrow: { color: '#100d20', fontSize: 17, fontWeight: '800' }, primaryDisabled: { opacity: .55 }, outlineButton: { minHeight: 44, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', backgroundColor: 'rgba(255,255,255,.04)', flexDirection: 'row', alignItems: 'center', gap: 9 }, outlineText: { color: 'white', fontSize: 11, fontWeight: '800' }, arrowText: { color: 'white', fontSize: 17 }, heroTrust: { color: 'rgba(255,255,255,.5)', fontSize: 9, fontWeight: '600', marginTop: 3 }, dot: { color: '#c4b5fd' },
  landingSearch: { paddingHorizontal: 20, paddingTop: 18, backgroundColor: C.pale }, landingSearchBox: { marginTop: 0, marginBottom: 0 },
  lightSection: { backgroundColor: '#f2effb', paddingHorizontal: 20, paddingTop: 26, paddingBottom: 46, gap: 16 }, sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 9, marginBottom: 0 }, eyebrow: { color: '#6d28d9', fontSize: 9, fontWeight: '900', letterSpacing: 1.8 }, sectionHeading: { color: C.ink, fontSize: 23, lineHeight: 27, fontWeight: '900', marginTop: 6 }, bodyMuted: { color: C.muted, fontSize: 11, lineHeight: 17, marginTop: 5 }, sectionActionButton: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingBottom: 3 }, sectionAction: { color: '#6d28d9', fontSize: 10, fontWeight: '900' }, genreRail: { flexDirection: 'row', gap: 10, paddingRight: 20 }, genreCard: { width: 142, height: 112, borderRadius: 14, backgroundColor: '#211634', padding: 10, justifyContent: 'flex-end', overflow: 'hidden' }, genreImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%', opacity: .65 }, genreShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(32,18,51,.48)' }, genreIcon: { position: 'absolute', top: 8, left: 8, width: 29, height: 29, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, genreName: { color: 'white', fontSize: 12, fontWeight: '900' }, genreCount: { color: 'rgba(255,255,255,.65)', fontSize: 8, marginTop: 2 },
  mobileEventGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }, mobileEventEmpty: { width: '100%' }, eventCardCompact: { width: '47%' }, eventPosterWrapCompact: { height: 140, padding: 10 }, posterStatusCompact: { top: 8, left: 8, maxWidth: '90%', paddingHorizontal: 7, paddingVertical: 4, fontSize: 7 }, posterEventTitleCompact: { fontSize: 13, lineHeight: 16 }, eventCardInfoCompact: { padding: 10, gap: 5 }, eventInfoLineCompact: { fontSize: 8 }, eventCardFootCompact: { marginTop: 4, paddingTop: 6, gap: 4 }, priceLabelCompact: { fontSize: 7 }, eventPriceCompact: { fontSize: 11 }, eventGenreCompact: { maxWidth: '55%', paddingHorizontal: 6, paddingVertical: 4, fontSize: 7 },
  eventSection: { paddingHorizontal: 20, paddingTop: 42, paddingBottom: 48, backgroundColor: C.white }, eventSectionHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, marginBottom: 20 }, eventSectionTitle: { flex: 1 }, eventHeaderActions: { alignItems: 'flex-end', gap: 9, paddingBottom: 2 }, webGenreButton: { borderRadius: 20, borderWidth: 1, borderColor: '#ddd4e9', backgroundColor: 'white', paddingHorizontal: 11, paddingVertical: 7 }, webGenreButtonSelected: { borderColor: '#ede9fe', backgroundColor: '#ede9fe' }, searchBox: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#e4deec', borderRadius: 12, backgroundColor: '#f8f6fb', paddingHorizontal: 12, marginTop: 5, marginBottom: 20 }, searchInput: { flex: 1, color: C.ink, fontSize: 12, paddingVertical: 10 }, searchClear: { color: '#6d28d9', fontSize: 10, fontWeight: '800' }, genreFilters: { gap: 7, paddingVertical: 1, paddingRight: 20 }, filterChip: { borderRadius: 20, borderWidth: 1, borderColor: '#ddd4e9', backgroundColor: 'white', paddingHorizontal: 12, paddingVertical: 8 }, filterSelected: { backgroundColor: '#ede9fe', borderColor: '#c4b5fd' }, filterText: { color: '#777087', fontSize: 9, fontWeight: '800' }, filterTextSelected: { color: '#5b21b6' }, mobileEventList: { gap: 14 }, eventCard: { borderRadius: 16, overflow: 'hidden', backgroundColor: 'white', borderWidth: 1, borderColor: '#e3deed' }, eventPosterWrap: { height: 225, backgroundColor: '#17112b', justifyContent: 'flex-end', padding: 15, overflow: 'hidden' }, eventPoster: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' }, posterFallback: { backgroundColor: '#211634', justifyContent: 'center', alignItems: 'center' }, posterFallbackTitle: { color: 'white', textAlign: 'center', fontSize: 18, fontWeight: '900' }, eventPosterShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,7,24,.4)' }, posterStatus: { position: 'absolute', top: 12, left: 12, overflow: 'hidden', backgroundColor: '#a7f3d0', color: '#064e3b', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5, fontSize: 8, letterSpacing: .6, fontWeight: '900' }, posterStatusClosed: { backgroundColor: '#e6e1eb', color: '#5f586d' }, posterCaption: { gap: 4 }, posterArtist: { color: 'rgba(255,255,255,.76)', fontSize: 9, fontWeight: '800', letterSpacing: 1.1 }, posterEventTitle: { color: 'white', fontSize: 19, lineHeight: 23, fontWeight: '900' }, eventCardInfo: { padding: 14, gap: 7 }, eventInfoLine: { color: '#625d73', fontSize: 10 }, eventCardFoot: { borderTopWidth: 1, borderTopColor: '#eee8f4', marginTop: 7, paddingTop: 10, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }, priceLabel: { color: '#777087', fontSize: 8, letterSpacing: 1.2, fontWeight: '900' }, eventPrice: { color: '#071653', fontSize: 14, fontWeight: '900', marginTop: 3 }, eventGenre: { overflow: 'hidden', color: '#624589', backgroundColor: '#f2ebfa', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, fontSize: 8, fontWeight: '800' }, allEventsButton: { alignSelf: 'center', borderRadius: 13, backgroundColor: '#6264b5', paddingHorizontal: 17, paddingVertical: 12, marginTop: 3 }, allEventsText: { color: 'white', fontSize: 10, fontWeight: '900' },
  experienceSection: { backgroundColor: C.night, paddingHorizontal: 20, paddingVertical: 32, gap: 16 }, darkEyebrow: { color: '#c4b5fd', fontSize: 9, fontWeight: '900', letterSpacing: 1.8 }, experienceImage: { height: 250, borderRadius: 20, overflow: 'hidden', backgroundColor: '#211b35' }, experiencePhoto: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' }, experienceImageShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(16,13,32,.42)' }, experienceImageCaption: { position: 'absolute', left: 16, right: 16, bottom: 16, gap: 6 }, experienceImageTitle: { color: 'white', fontSize: 20, lineHeight: 25, fontWeight: '900' }, experienceEyebrow: { color: '#c4b5fd', fontSize: 9, fontWeight: '900', letterSpacing: 1.8 }, experienceHeading: { color: 'white', fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -.8 }, experienceAccent: { color: '#c4b5fd' }, experienceCopy: { color: 'rgba(255,255,255,.55)', fontSize: 11, lineHeight: 18 }, experienceHighlights: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }, experienceHighlight: { flexDirection: 'row', gap: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.1)', paddingVertical: 14 }, experienceHighlightText: { flex: 1, gap: 2 }, featureNumber: { color: '#c4b5fd', fontSize: 10, fontWeight: '900', letterSpacing: 1.3 }, featureTitle: { color: 'white', fontSize: 13, lineHeight: 18, fontWeight: '900' }, featureDescription: { color: 'rgba(255,255,255,.5)', fontSize: 10, lineHeight: 16, marginTop: 3 },
  artistGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }, artistTile: { width: 142, backgroundColor: 'white', borderRadius: 15, padding: 9, borderWidth: 1, borderColor: '#e7e0ed' }, artistTileGrid: { width: '48.2%' }, artistPhoto: { width: '100%', aspectRatio: 1, borderRadius: 11, backgroundColor: '#d9cdea', marginBottom: 8 }, artistPhotoFallback: { alignItems: 'center', justifyContent: 'center' }, artistInitial: { color: '#6d28d9', fontSize: 38, fontWeight: '900' }, artistTileName: { color: C.ink, fontSize: 12, fontWeight: '900' }, artistTileGenre: { color: C.muted, fontSize: 9, marginTop: 3 },
  ticketSection: { backgroundColor: C.pale, paddingHorizontal: 20, paddingVertical: 32, gap: 10 }, ticketEyebrow: { color: '#6d28d9', fontSize: 9, fontWeight: '900', letterSpacing: 1.8 }, ticketHeading: { color: C.ink, fontSize: 25, lineHeight: 30, fontWeight: '900' }, ticketHeadingAccent: { color: '#7c3aed' }, ticketLead: { color: C.muted, fontSize: 10, lineHeight: 16, marginBottom: 6 }, stageDiagram: { height: 260, borderRadius: 20, backgroundColor: '#100d20', padding: 14, overflow: 'hidden', justifyContent: 'flex-end' }, stageEyebrow: { position: 'absolute', top: 14, left: 14, color: '#ddd6fe', fontSize: 8, fontWeight: '900', letterSpacing: 1.5 }, stageHint: { position: 'absolute', top: 29, left: 14, color: 'rgba(255,255,255,.55)', fontSize: 8 }, stageSvgWrap: { width: '100%', height: 178, marginBottom: 4 }, stageCaption: { alignSelf: 'center', color: 'rgba(255,255,255,.62)', fontSize: 7, fontWeight: '900', letterSpacing: 1.2 }, ticketInfoHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }, ticketInfoTitle: { color: C.ink, fontSize: 15, fontWeight: '900' }, ticketInfoSubtitle: { color: C.muted, fontSize: 9, marginTop: 4 }, ticketIllustrationLabel: { color: C.muted, fontSize: 8, fontWeight: '800', letterSpacing: 1 }, ticketSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, ticketTab: { width: '48%', minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: '#e5deed', backgroundColor: 'white', alignItems: 'flex-start', justifyContent: 'center', paddingHorizontal: 10 }, ticketTabActive: { backgroundColor: '#ede9fe', borderColor: '#c4b5fd' }, ticketTabLabel: { color: C.muted, fontSize: 10, fontWeight: '800' }, ticketTabLabelActive: { color: '#5b21b6' }, ticketExample: { backgroundColor: '#fffdfc', borderRadius: 16, borderWidth: 1, borderColor: '#e5deed', padding: 14, marginTop: 4 }, ticketName: { color: C.ink, fontSize: 19, fontWeight: '900', marginTop: 6 }, ticketPrice: { color: '#6d28d9', fontSize: 18, fontWeight: '900', marginTop: 3 }, ticketDivider: { height: 1, backgroundColor: '#eee8f4', marginVertical: 10 }, ticketSubheading: { color: C.muted, fontSize: 8, fontWeight: '900', letterSpacing: 1.2, marginBottom: 4 }, ticketZoneLabel: { color: '#5b21b6', fontSize: 10, fontWeight: '800', marginBottom: 11 }, ticketPerkRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 7 }, ticketPerk: { color: '#656078', fontSize: 10, flex: 1 }, ticketDisclaimer: { color: '#777087', fontSize: 9, lineHeight: 14, marginVertical: 8 },
  reviewSection: { backgroundColor: C.nightSoft, paddingHorizontal: 20, paddingTop: 32, paddingBottom: 28 }, reviewHeading: { color: 'white', fontSize: 22, lineHeight: 27, fontWeight: '900', marginTop: 6 }, reviewHeadingAccent: { color: '#c4b5fd' }, reviewIntro: { color: 'rgba(255,255,255,.55)', fontSize: 10, lineHeight: 16, marginTop: 10, marginBottom: 14 }, reviewRail: { flexDirection: 'row', gap: 10, paddingRight: 20 }, reviewCard: { width: 260, minHeight: 125, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.1)', backgroundColor: 'rgba(255,255,255,.04)' }, reviewCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, reviewIndex: { color: 'rgba(255,255,255,.35)', fontSize: 10, fontWeight: '700' }, reviewStars: { flexDirection: 'row', alignItems: 'center', gap: 2 }, reviewQuote: { color: 'rgba(255,255,255,.75)', fontSize: 11, lineHeight: 17, marginTop: 11 }, reviewPerson: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)', paddingTop: 8, marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 9 }, reviewAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#c4b5fd', alignItems: 'center', justifyContent: 'center' }, reviewInitial: { color: C.night, fontWeight: '900', fontSize: 11 }, reviewName: { color: 'white', fontSize: 10, fontWeight: '800' }, reviewCategory: { color: 'rgba(255,255,255,.45)', fontSize: 9, marginTop: 2 }, footer: { backgroundColor: '#071653', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 24, gap: 22, borderTopWidth: 1, borderTopColor: 'rgba(200,183,219,.2)' }, footerArtistRail: { gap: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(200,183,219,.1)' }, footerArtistName: { color: 'rgba(200,183,219,.7)', fontSize: 9, fontWeight: '800', letterSpacing: 1.3, textTransform: 'uppercase' }, footerMain: { gap: 28 }, footerBrandColumn: { gap: 10 }, footerLogo: { width: 112, height: 49 }, footerCopy: { color: 'rgba(200,183,219,.72)', fontSize: 10, lineHeight: 17 }, footerSocials: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 5 }, footerSocial: { borderWidth: 1, borderColor: 'rgba(200,183,219,.2)', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 }, footerSocialText: { color: '#c8b7db', fontSize: 8, fontWeight: '700' }, footerLinkColumns: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 }, footerColumn: { flex: 1, gap: 12 }, footerHeading: { color: '#fffdf2', fontSize: 10, fontWeight: '900', letterSpacing: 1.3 }, footerLink: { color: 'rgba(200,183,219,.78)', fontSize: 11, paddingVertical: 2 }, paymentHeading: { marginTop: 5 }, paymentMethods: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, paymentMethod: { color: '#fffdf2', backgroundColor: 'rgba(11,27,94,.5)', borderWidth: 1, borderColor: 'rgba(200,183,219,.2)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, fontSize: 8, fontWeight: '700' }, footerTrust: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, borderTopWidth: 1, borderTopColor: 'rgba(200,183,219,.1)', borderBottomWidth: 1, borderBottomColor: 'rgba(200,183,219,.1)', paddingVertical: 17 }, footerBottom: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }, footerCopyright: { flex: 1 }, footerBottomLinks: { flex: 1, alignItems: 'flex-end', gap: 5 }, footerLegal: { textAlign: 'right' },
  loadingBox: { minHeight: 120, alignItems: 'center', justifyContent: 'center', gap: 10 }, emptyBox: { backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', borderRadius: 16, padding: 18, gap: 7 }, emptyTitle: { color: C.ink, fontSize: 15, fontWeight: '900' }, retryButton: { alignSelf: 'flex-start', marginTop: 6, backgroundColor: '#ede9fe', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 9 }, retryText: { color: '#5b21b6', fontSize: 10, fontWeight: '900' },
  detailPoster: { width: '100%', height: 250, borderRadius: 17, backgroundColor: C.night }, backRow: { flexDirection: 'row', alignItems: 'center', gap: 3 }, backText: { color: '#6d28d9', fontWeight: '900', fontSize: 12, paddingVertical: 6 }, detailTitle: { color: C.ink, fontSize: 27, lineHeight: 32, fontWeight: '900' }, detailDescription: { color: C.muted, fontSize: 12, lineHeight: 19 }, detailInfo: { borderRadius: 14, backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', padding: 14, gap: 10 }, detailInfoText: { color: C.ink, fontSize: 11, lineHeight: 17 }, detailTicket: { backgroundColor: 'white', borderWidth: 1, borderColor: '#e5deed', borderRadius: 13, padding: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, detailTicketName: { color: C.ink, fontSize: 13, fontWeight: '900' }, detailTicketPrice: { color: '#071653', fontSize: 13, fontWeight: '900' }, loadingScreen: { flex: 1, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center', gap: 10 },
});

