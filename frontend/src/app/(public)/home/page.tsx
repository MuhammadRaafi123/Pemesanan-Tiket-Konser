"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownUp,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  Music2,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { Loading } from "@/components/shared/Loading";
import { fetchEvents } from "@/features/events/api";
import type { Event } from "@/features/events/types";
import { getEventGenreOptions, matchesEventGenre } from "@/features/events/genres";
import { formatCurrency, formatEventDate, formatEventTime } from "@/lib/format";
import { resolveMediaUrl, shouldBypassImageOptimization } from "@/lib/media";
import { useAuthStore } from "@/stores/authStore";

type DateFilter = "all" | "week" | "month";
type SortOption = "popular" | "date" | "price";

const HOME_EVENTS_CACHE_KEY = "tixora:home-events:v1";
const HOME_EVENTS_CACHE_TTL = 60 * 1000;

const fallbackTickets = [
  { name: "Regular", price: 450000, perks: ["Akses area regular", "E-ticket digital", "Free standing"] },
  { name: "Festival", price: 850000, perks: ["Akses festival floor", "Fast lane entry", "Exclusive wristband"] },
  { name: "VIP", price: 1650000, perks: ["Zona dekat panggung", "Dedicated entrance", "Merchandise eksklusif"] },
  { name: "VVIP", price: 2850000, perks: ["Premium viewing deck", "Lounge & refreshments", "Meet & greet session"] },
];

function getTicketZone(name: string, index: number) {
  const normalized = name.toLowerCase();
  if (/vvip|diamond|soundcheck|meet/.test(normalized)) return { index: 3, label: "Zona premium, paling dekat dengan panggung" };
  if (/vip|platinum|gold/.test(normalized)) return { index: 2, label: "Zona VIP di sisi depan panggung" };
  if (/festival|pit|standing/.test(normalized)) return { index: 1, label: "Festival floor, tepat di depan panggung" };
  if (/regular|reguler|tribune|tribun|silver/.test(normalized)) return { index: 0, label: "Area reguler di sisi kiri panggung" };
  const zones = [
    "Area reguler di sisi kiri panggung",
    "Festival floor, tepat di depan panggung",
    "Zona VIP di sisi depan panggung",
    "Zona premium, paling dekat dengan panggung",
  ];
  return { index: index % zones.length, label: zones[index % zones.length] };
}

function isEventList(value: unknown): value is Event[] {
  return Array.isArray(value) && value.every((event: unknown) =>
    typeof event === "object" &&
    event !== null &&
    "id" in event &&
    "title" in event &&
    typeof event.title === "string" &&
    "event_date" in event &&
    typeof event.event_date === "string" &&
    "status" in event &&
    (event.status === "open" || event.status === "closed"),
  );
}

function readCachedHomeEvents(): Event[] | undefined {
  if (typeof window === "undefined") return undefined;

  try {
    const serialized = window.sessionStorage.getItem(HOME_EVENTS_CACHE_KEY);
    if (!serialized) return undefined;

    const cached: unknown = JSON.parse(serialized);
    if (
      typeof cached !== "object" ||
      cached === null ||
      !("cachedAt" in cached) ||
      typeof cached.cachedAt !== "number" ||
      Date.now() - cached.cachedAt > HOME_EVENTS_CACHE_TTL ||
      !("events" in cached) ||
      !isEventList(cached.events)
    ) {
      window.sessionStorage.removeItem(HOME_EVENTS_CACHE_KEY);
      return undefined;
    }

    return cached.events;
  } catch (error) {
    console.warn("Unable to read the home event cache.", error);
    return undefined;
  }
}

function writeCachedHomeEvents(events: Event[]) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      HOME_EVENTS_CACHE_KEY,
      JSON.stringify({ cachedAt: Date.now(), events }),
    );
  } catch (error) {
    console.warn("Unable to save the home event cache.", error);
  }
}

async function fetchHomeEvents(): Promise<Event[]> {
  const cachedEvents = readCachedHomeEvents();
  if (cachedEvents) return cachedEvents;

  const events = await fetchEvents({ limit: 100, sort: "popular" });
  writeCachedHomeEvents(events);
  return events;
}

function getLowestPrice(event: Event): number | null {
  if (event.ticket_categories?.length) {
    return Math.min(...event.ticket_categories.map((category) => category.price));
  }
  return event.min_price ?? null;
}

function getCity(event: Event): string {
  return event.location_detail?.city || event.location?.split(",")[0]?.trim() || "";
}

function matchesGenre(event: Event, genre: string): boolean {
  return matchesEventGenre(event, genre);
}

function eventHref(event: Event, isMember: boolean): string {
  return `${isMember ? "/home/events" : "/events"}/${event.id}`;
}

function DiscoveryCard({ event, isMember }: { event: Event; isMember: boolean }) {
  const poster = resolveMediaUrl(event.poster || "");
  const price = getLowestPrice(event);
  const artistNames = event.artist_names?.join(", ") || event.artists_list?.map((artist) => artist.name).join(", ") || event.artists?.name || "Live music";

  return (
    <Link
      href={eventHref(event, isMember)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3deed] bg-[#fffdfc] transition duration-300 hover:-translate-y-1 hover:border-[#aa8fd0] hover:shadow-[0_22px_50px_-35px_rgba(19,12,50,.45)]"
    >
      <div className="relative aspect-[1.55] overflow-hidden bg-[#17112b]">
        {poster ? (
          <Image src={poster} alt={event.title} fill unoptimized={shouldBypassImageOptimization(event.poster)} sizes="(max-width: 768px) 90vw, 32vw" className="object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(192,132,252,.5),transparent_35%),linear-gradient(135deg,#17112b,#43306c)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0820]/90 via-transparent to-[#0b0820]/10" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {event.featured ? <span className="rounded-full border border-white/20 bg-[#140d2c]/75 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#eadfff] backdrop-blur">Pilihan</span> : null}
          {event.status === "open" ? <span className="rounded-full bg-emerald-300/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-950">Tiket tersedia</span> : <span className="rounded-full bg-white/85 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-700">Penjualan Ditutup</span>}
        </div>
        {event.total_remaining != null ? <span className="absolute right-3 top-3 rounded-full bg-[#140d2c]/75 px-2.5 py-1 text-[9px] font-semibold text-white backdrop-blur">Sisa {event.total_remaining}</span> : null}
        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <p className="line-clamp-2 text-[10px] font-semibold uppercase tracking-[.14em] text-white/75">{artistNames}</p>
            <h3 className="mt-1 line-clamp-2 text-lg font-extrabold leading-tight">{event.title}</h3>
          </div>
          <span className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 transition group-hover:bg-white group-hover:text-[#21113b]">
            <ChevronRight className="h-4 w-4" />
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2 text-xs text-[#625d73]">
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#7959a6]" />
          <span>{formatEventDate(event.event_date, { day: "numeric", month: "short", year: "numeric" })}</span>
          <span className="text-[#cbc5d3]">·</span>
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#7959a6]" />
          <span className="truncate">{event.location}</span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[#625d73]">
          <Clock className="h-3.5 w-3.5 shrink-0 text-[#7959a6]" />
          <span>Mulai {event.start_time || formatEventTime(event.event_date)} WIB</span>
        </div>
        {event.setlist?.length ? (
          <p className="mt-2 line-clamp-2 text-[10px] leading-4 text-[#777087]">
            <span className="font-bold text-[#624589]">Setlist: </span>
            {event.setlist.slice(0, 2).map((song) => "song" in song ? song.song.title : song.title).join(", ")}
            {event.setlist.length > 2 ? ` +${event.setlist.length - 2} lagu` : ""}
          </p>
        ) : null}
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#eee8f4] pt-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[.14em] text-[#777087]">Harga mulai</p>
            <p className="mt-0.5 text-sm font-extrabold text-[#071653]">{price == null ? "Cek detail" : formatCurrency(price)}</p>
          </div>
          <div className="text-right">
            {event.genre ? <span className="rounded-lg border border-[#e4d9f0] bg-[#f2ebfa] px-2.5 py-1.5 text-[9px] font-bold text-[#624589]">{event.genre}</span> : null}
            {event.ticket_categories?.length ? <p className="mt-2 text-[9px] font-medium text-[#777087]">{event.ticket_categories.length} kategori tiket</p> : null}
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const user = useAuthStore((state) => state.user);
  const {
    data: events = [],
    isPending: loading,
    error: eventsError,
    refetch: refetchEvents,
  } = useQuery({
    queryKey: ["home-events"],
    queryFn: fetchHomeEvents,
    staleTime: HOME_EVENTS_CACHE_TTL,
  });
  const error = eventsError && events.length === 0
    ? "Konser belum dapat dimuat. Coba muat ulang."
    : "";
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const [genre, setGenre] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("popular");
  const [upcomingWindow, setUpcomingWindow] = useState<DateFilter>("week");
  const [selectedTicketName, setSelectedTicketName] = useState<string | null>(null);


  const tickets = fallbackTickets;
  const selectedTicket = tickets.find((ticket) => ticket.name === selectedTicketName) || tickets[0];
  const selectedTicketIndex = Math.max(0, tickets.findIndex((ticket) => ticket.name === selectedTicket?.name));
  const selectedZone = selectedTicket ? getTicketZone(selectedTicket.name, selectedTicketIndex) : getTicketZone("Regular", 0);

  const genreOptions = useMemo(() => getEventGenreOptions(events), [events]);
  const cities = useMemo(() => [...new Set(events.map(getCity).filter(Boolean))].sort((a, b) => a.localeCompare(b, "id")), [events]);
  const genreSummaries = useMemo(
    () => genreOptions.map((item, index) => {
      const matchingEvents = events.filter((event) => matchesGenre(event, item.id));
      const imageEvent = matchingEvents[0] || events[index];
      return {
        genre: item,
        count: matchingEvents.length,
        image: resolveMediaUrl(imageEvent?.poster || ""),
      };
    }),
    [events, genreOptions],
  );
  const featuredEvents = useMemo(() => {
    const activeEvents = events.filter((event) => event.status === "open");
    const featured = activeEvents.filter((event) => event.featured);
    return (featured.length ? featured : activeEvents).slice(0, 3);
  }, [events]);

  const filteredEvents = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const end = new Date(now);
    if (dateFilter === "week") end.setDate(end.getDate() + 7);
    if (dateFilter === "month") end.setMonth(end.getMonth() + 1);
    const search = query.trim().toLocaleLowerCase("id");

    return events.filter((event) => {
      const searchable = [
        event.title,
        ...(event.artist_names || []),
        ...(event.artists_list?.map((artist) => artist.name) || []),
        event.artists?.name,
        event.venue,
        event.location,
        event.location_detail?.city,
        event.location_detail?.name,
        event.genre,
        ...(event.artists_list?.map((artist) => artist.genre) || []),
      ]
        .filter(Boolean).join(" ").toLocaleLowerCase("id");
      if (search && !searchable.includes(search)) return false;
      if (city !== "all" && getCity(event) !== city) return false;
      if (!matchesGenre(event, genre)) return false;
      const eventDate = new Date(event.event_date);
      eventDate.setHours(0, 0, 0, 0);
      if (dateFilter !== "all" && (eventDate < now || eventDate > end)) return false;
      return true;
    }).sort((a, b) => {
      const aActive = a.status === "open";
      const bActive = b.status === "open";
      if (aActive !== bActive) return aActive ? -1 : 1;
      if (sortBy === "date") return new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
      if (sortBy === "price") return (getLowestPrice(a) ?? Number.MAX_SAFE_INTEGER) - (getLowestPrice(b) ?? Number.MAX_SAFE_INTEGER);
      return events.indexOf(a) - events.indexOf(b);
    });
  }, [city, dateFilter, events, genre, query, sortBy]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const end = new Date(now);
    if (upcomingWindow === "week") end.setDate(end.getDate() + 7);
    else if (upcomingWindow === "month") end.setMonth(end.getMonth() + 1);
    return [...filteredEvents]
      .filter((event) => event.status === "open" && new Date(event.event_date) >= now && (upcomingWindow === "all" || new Date(event.event_date) <= end))
      .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
      .slice(0, 4);
  }, [filteredEvents, upcomingWindow]);

  const featureEvent = featuredEvents[0];
  const recommendations = useMemo(
    () => events.filter((event) => !event.featured && event.id !== featureEvent?.id).slice(0, 4),
    [events, featureEvent?.id],
  );
  const retryLoadingEvents = () => {
    void refetchEvents();
  };

  const showFilteredResults = () => {
    window.requestAnimationFrame(() => {
      document.getElementById("filtered-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const applyGenre = (value: string) => {
    setGenre(value);
    showFilteredResults();
  };

  return (
    <div className="min-h-screen bg-[#f5f2f8] text-[#071653] selection:bg-[#d6c4ef] selection:text-[#21123a]">
      <Navbar />
      <main className="pb-20 pt-16 sm:pt-16">
        <section className="relative isolate overflow-hidden bg-[#071331] text-white">
          <Image src="/backround.png" alt="" fill priority sizes="100vw" className="home-header-drift -z-20 object-cover object-[center_42%] opacity-85" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071331]/90 via-[#17102d]/52 to-[#17102d]/10" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071331]/45 via-transparent to-[#071331]/10" />
          <div aria-hidden="true" className="absolute -right-20 top-0 -z-10 h-[28rem] w-[45rem] rounded-full bg-[#8b5cf6]/15 blur-[110px]" />
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[.88fr_1.12fr] lg:gap-12 lg:py-16">

            <div>
              <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
                {user ? <>Hai, {user.name.split(" ")[0] || "Teman"}.<br /></> : <>Temukan konser<br /></>}
                <span className="font-display font-normal text-[#d9c8e8]">yang ingin kamu datangi.</span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-white/70">
                Jelajahi panggung, artis, dan pengalaman live dari berbagai kota. Cari berdasarkan selera dan tentukan tiketmu.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href="#event-results" className="inline-flex items-center gap-2 rounded-xl bg-[#c8b7db] px-4 py-3 text-xs font-extrabold text-[#071653] transition hover:bg-[#e6dcef]">
                  Lihat semua konser <ArrowRight className="h-4 w-4" />
                </a>
                {user ? (
                  <Link href="/tickets" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/10">
                    <Ticket className="h-4 w-4" /> Tiket saya
                  </Link>
                ) : null}
              </div>
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-semibold text-white/55">
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#c9aae9]" />Pilihan konser terkini</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#c9aae9]" />Info tiket dan venue</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1.35fr_.85fr]">
              {featureEvent ? (
                <FeaturePoster event={featureEvent} isMember={Boolean(user)} />
              ) : (
                <div className="flex min-h-[320px] items-center justify-center rounded-3xl border border-white/10 bg-white/5 p-8 text-center text-sm text-white/60">Konser unggulan akan tampil di sini.</div>
              )}
              <div className="grid gap-3 sm:grid-cols-1">
                {featuredEvents.slice(1, 3).map((event) => <MiniFeature key={event.id} event={event} isMember={Boolean(user)} />)}
                {!featuredEvents.length ? <div className="hidden rounded-3xl border border-white/10 bg-white/5 sm:block" /> : null}
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto mt-8 max-w-7xl px-5 sm:px-8">
          <section aria-label="Pencarian konser" className="rounded-2xl border border-[#e6e0ed] bg-[#fffdfc] p-4 shadow-[0_24px_60px_-36px_rgba(26,15,52,.35)] sm:p-5">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
              <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[#e4deec] bg-[#f8f6fb] px-3.5 focus-within:border-[#6264b5] focus-within:ring-4 focus-within:ring-[#6264b5]/15">
                <Search className="h-4 w-4 shrink-0 text-[#6264b5]" />
                <span className="sr-only">Cari konser atau artis</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} onBlur={showFilteredResults} placeholder="Konser, artis, atau venue" className="min-w-0 flex-1 bg-transparent text-xs font-medium outline-none placeholder:text-[#9691a1]" />
                {query ? <button type="button" aria-label="Hapus pencarian" onClick={() => { setQuery(""); showFilteredResults(); }}><X className="h-4 w-4 text-[#898396]" /></button> : null}
              </label>
              <label className="flex min-h-12 items-center gap-2.5 rounded-xl border border-[#e4deec] bg-[#f8f6fb] px-3.5 text-xs">
                <MapPin className="h-4 w-4 shrink-0 text-[#6264b5]" /><span className="sr-only">Pilih kota</span>
                <select value={city} onChange={(event) => { setCity(event.target.value); showFilteredResults(); }} className="w-full bg-transparent font-semibold outline-none">
                  <option value="all">Semua kota</option>{cities.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="flex min-h-12 items-center gap-2.5 rounded-xl border border-[#e4deec] bg-[#f8f6fb] px-3.5 text-xs">
                <Music2 className="h-4 w-4 shrink-0 text-[#6264b5]" /><span className="sr-only">Pilih genre</span>
                <select value={genre} onChange={(event) => { setGenre(event.target.value); showFilteredResults(); }} className="w-full bg-transparent font-semibold outline-none">
                  <option value="all">Semua genre</option>{genreOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <label className="flex min-h-12 items-center gap-2.5 rounded-xl border border-[#e4deec] bg-[#f8f6fb] px-3.5 text-xs">
                <CalendarDays className="h-4 w-4 shrink-0 text-[#6264b5]" /><span className="sr-only">Filter tanggal</span>
                <select value={dateFilter} onChange={(event) => { setDateFilter(event.target.value as DateFilter); showFilteredResults(); }} className="w-full bg-transparent font-semibold outline-none">
                  <option value="all">Semua tanggal</option><option value="week">7 hari ke depan</option><option value="month">30 hari ke depan</option>
                </select>
              </label>
              <label className="flex min-h-12 items-center gap-2.5 rounded-xl border border-[#e4deec] bg-[#f8f6fb] px-3.5 text-xs">
                <ArrowDownUp className="h-4 w-4 shrink-0 text-[#6264b5]" /><span className="sr-only">Urutkan konser</span>
                <select value={sortBy} onChange={(event) => { setSortBy(event.target.value as SortOption); showFilteredResults(); }} className="w-full bg-transparent font-semibold outline-none">
                  <option value="popular">Populer</option><option value="date">Tanggal terdekat</option><option value="price">Harga terendah</option>
                </select>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-[#858091]">Genre cepat</span>
              {genreOptions.map((item) => (
                <button key={item.id} type="button" onClick={() => { setGenre(genre === item.id ? "all" : item.id); showFilteredResults(); }} className={`rounded-full px-3 py-1.5 text-[10px] font-bold transition ${genre === item.id ? "bg-[#071653] text-white" : "bg-[#efebf5] text-[#5c5570] hover:bg-[#e4dced]"}`}>
                  {item.label}
                </button>
              ))}
              <span className="ml-auto text-[10px] font-semibold text-[#898396]">{filteredEvents.length} event ditemukan</span>
            </div>
          </section>
        </div>

        <section className="mx-auto mt-14 max-w-7xl px-5 sm:px-8">
          <SectionTitle eyebrow="Pilih suasana" title="Jelajahi berdasarkan genre" detail="Temukan panggung yang sesuai dengan musik favoritmu." />
          <div className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {genreSummaries.map(({ genre: item, count, image }) => {
              return (
                <button key={item.id} type="button" onClick={() => applyGenre(item.id)} className="group relative isolate min-h-32 w-[42vw] shrink-0 snap-start overflow-hidden rounded-2xl bg-[#211634] text-left text-white transition hover:-translate-y-1 hover:shadow-xl sm:min-h-40 sm:w-52 lg:w-48">
                  {image ? <Image src={image} alt="" fill unoptimized={shouldBypassImageOptimization(image)} sizes="(max-width: 768px) 45vw, 16vw" className="-z-20 object-cover opacity-65 transition duration-700 group-hover:scale-110" /> : null}
                  <span className={`absolute inset-0 -z-10 bg-gradient-to-br ${item.tone} via-[#1d1530]/55 to-transparent`} />
                  <span className="absolute bottom-3 left-3 right-3">
                    <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur"><Music2 className="h-4 w-4" /></span>
                    <span className="block text-sm font-extrabold">{item.label}</span>
                    <span className="mt-0.5 block text-[9px] font-medium text-white/65">{count} konser</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section id="filtered-results" className="mx-auto mt-8 max-w-7xl scroll-mt-24 px-5 sm:px-8">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow="Hasil pencarian" title="Konser sesuai pilihanmu" detail="Daftar ini diperbarui berdasarkan kata kunci dan filter yang dipilih." />
            <span className="shrink-0 text-xs font-semibold text-[#777087]">{filteredEvents.length} event</span>
          </div>
          {loading ? <div className="mt-5 flex min-h-48 items-center justify-center rounded-2xl bg-white"><Loading message="Memuat konser..." /></div> : error ? <InlineError message={error} onRetry={retryLoadingEvents} /> : filteredEvents.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{filteredEvents.map((event) => <DiscoveryCard key={event.id} event={event} isMember={Boolean(user)} />)}</div>
          ) : <EmptyEvents />}
        </section>

        <section className="mx-auto mt-16 max-w-7xl px-5 sm:px-8">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow="Kurasi Tixora" title="Konser unggulan" detail="Pilihan event yang sedang jadi sorotan." />
            <Link href={user ? "/home/events" : "/events"} className="mb-1 hidden items-center gap-1 text-xs font-bold text-[#71518f] hover:text-[#291941] sm:inline-flex">Semua konser <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          {loading ? <div className="mt-5 flex min-h-48 items-center justify-center rounded-2xl bg-white"><Loading message="Memuat konser pilihan..." /></div> : error ? <InlineError message={error} onRetry={retryLoadingEvents} /> : featuredEvents.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{featuredEvents.map((event) => <DiscoveryCard key={event.id} event={event} isMember={Boolean(user)} />)}</div>
          ) : <EmptyEvents />}
        </section>

        <section id="event-results" className="mx-auto mt-16 max-w-7xl scroll-mt-28 px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle eyebrow="Jadwal terbaru" title="Konser yang akan datang" detail="Saring jadwal menurut waktu, lokasi, genre, atau harga." />
            <div className="flex rounded-xl border border-[#e1d9e9] bg-[#fffdfc] p-1">
              {(["week", "month", "all"] as DateFilter[]).map((period) => (
                <button key={period} type="button" onClick={() => setUpcomingWindow(period)} className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${upcomingWindow === period ? "bg-[#071653] text-white" : "text-[#655e75] hover:text-[#071653]"}`}>
                  {period === "week" ? "Minggu ini" : period === "month" ? "Bulan ini" : "Semua"}
                </button>
              ))}
            </div>
          </div>
          {loading ? <div className="mt-5 flex min-h-48 items-center justify-center rounded-2xl bg-white"><Loading message="Memuat jadwal..." /></div> : error ? <InlineError message={error} onRetry={retryLoadingEvents} /> : upcomingEvents.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{upcomingEvents.map((event) => <DiscoveryCard key={event.id} event={event} isMember={Boolean(user)} />)}</div>
          ) : <p className="mt-5 rounded-2xl border border-dashed border-[#d6cde1] bg-white p-8 text-center text-sm text-[#777083]">Belum ada konser pada periode ini. Coba lihat semua jadwal.</p>}
          <div className="mt-5 text-center"><Link href={user ? "/home/events" : "/events"} className="inline-flex items-center gap-2 rounded-xl border border-[#6264b5] bg-gradient-to-r from-[#6264b5] to-[#51539f] px-5 py-3 text-xs font-extrabold text-white shadow-[0_10px_24px_-12px_rgba(81,83,159,.75)] transition hover:-translate-y-0.5 hover:from-[#7072c7] hover:to-[#6264b5] hover:shadow-[0_14px_28px_-12px_rgba(81,83,159,.85)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6264b5]">Jelajahi seluruh jadwal <ArrowRight className="h-4 w-4" /></Link></div>
        </section>

        <section className="mx-auto mt-16 max-w-7xl px-5 sm:px-8">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle eyebrow="Pilihan berikutnya" title="Mungkin kamu suka" detail="Rekomendasi dari event yang tersedia saat ini." />
          </div>
          {loading ? <div className="mt-5 flex min-h-48 items-center justify-center rounded-2xl bg-white"><Loading message="Menyiapkan rekomendasi..." /></div> : error ? <InlineError message={error} onRetry={retryLoadingEvents} /> : recommendations.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{recommendations.map((event) => <DiscoveryCard key={event.id} event={event} isMember={Boolean(user)} />)}</div>
          ) : <EmptyEvents />}
        </section>

        <section id="ticket-zones" className="bg-[#f2effb] px-5 py-16 text-[#171329] sm:px-10 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
            <div><p className="text-xs font-bold uppercase tracking-[.24em] text-violet-700">Pilih pengalamanmu</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Panggung &amp; harga tiket<span className="text-violet-600">.</span></h2></div>
            <p className="max-w-sm text-sm leading-6 text-[#656078]">Ilustrasi area panggung dan contoh kategori tiket. Kategori serta harga aktual bisa berbeda pada setiap event.</p>
          </div>
          <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-12">
            <div className="relative flex min-h-[390px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-[#e4e1e8] bg-[radial-gradient(ellipse_at_50%_30%,#ffffff,#eeedf1_72%)] p-5 sm:min-h-[470px] sm:p-8">
              <div aria-hidden className="absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,.9),transparent_70%)]" />
              <div className="absolute left-5 top-5 z-10"><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#645d70]">3D stage view</p><p className="mt-1 text-[9px] text-[#777180]">Animasi 360 derajat; arahkan kursor untuk jeda</p></div>
              <div className="stage-3d-scene relative mt-8 flex h-[280px] w-full max-w-[480px] items-center justify-center sm:h-[320px]" role="img" aria-label="Ilustrasi panggung konser isometrik dengan layar, rig lampu, dan area penonton">
                <div className="stage-3d-turn w-full">
                  <svg viewBox="0 0 680 440" className="h-auto w-full overflow-visible drop-shadow-[0_28px_28px_rgba(0,0,0,.5)]" aria-hidden="true">
                    <defs>
                      <linearGradient id="stageFloor" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#47365d"/><stop offset=".55" stopColor="#251b34"/><stop offset="1" stopColor="#110d1c"/></linearGradient>
                      <linearGradient id="stageDeck" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#725493"/><stop offset="1" stopColor="#21172e"/></linearGradient>
                      <linearGradient id="stageScreen" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#efdcff"/><stop offset=".45" stopColor="#a35dff"/><stop offset="1" stopColor="#3a1f62"/></linearGradient>
                      <linearGradient id="stageBeam" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d8c1ff" stopOpacity=".5"/><stop offset="1" stopColor="#a78bfa" stopOpacity="0"/></linearGradient>
                      <filter id="stageGlow"><feGaussianBlur stdDeviation="8" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                    </defs>
                    <g opacity=".7"><path d="m213 116-91 168h46l75-148Z" fill="url(#stageBeam)"/><path d="m467 116 91 168h-46l-75-148Z" fill="url(#stageBeam)"/><path d="m291 117-37 160h44l26-157Z" fill="url(#stageBeam)"/><path d="m389 117 37 160h-44l-26-157Z" fill="url(#stageBeam)"/></g>
                    <path d="m94 293 246-117 246 117-246 120Z" fill="url(#stageFloor)" stroke="#9272ba" strokeOpacity=".6" strokeWidth="2"/>
                    <path d="m112 294 102-49 71 34-102 51Z" fill="#fbbf24" fillOpacity={selectedZone.index === 0 ? ".78" : ".12"} stroke="#fcd34d" strokeOpacity={selectedZone.index === 0 ? ".95" : ".25"} strokeWidth="2"/>
                    <path d="m218 350 122-59 122 59-122 59Z" fill="#e879f9" fillOpacity={selectedZone.index === 1 ? ".72" : ".12"} stroke="#f0abfc" strokeOpacity={selectedZone.index === 1 ? ".95" : ".25"} strokeWidth="2"/>
                    <path d="m395 279 71-34 102 49-71 36Z" fill="#a78bfa" fillOpacity={selectedZone.index === 2 ? ".78" : ".12"} stroke="#c4b5fd" strokeOpacity={selectedZone.index === 2 ? ".95" : ".25"} strokeWidth="2"/>
                    <path d="m273 286 67-33 67 33-67 34Z" fill="#38bdf8" fillOpacity={selectedZone.index === 3 ? ".82" : ".12"} stroke="#7dd3fc" strokeOpacity={selectedZone.index === 3 ? ".95" : ".25"} strokeWidth="2"/>
                    <path d="m94 293 246 120v20L94 313Z" fill="#17111f" stroke="#57436e" strokeWidth="2"/><path d="m340 413 246-120v20L340 433Z" fill="#100c18" stroke="#49365f" strokeWidth="2"/>
                    <path d="m171 274 169-81 169 81-169 82Z" fill="#362746" stroke="#b89bdb" strokeOpacity=".8" strokeWidth="2"/>
                    <path d="m171 274 169 82v19l-169-82Z" fill="url(#stageDeck)"/><path d="m340 356 169-82v19l-169 82Z" fill="#30223f"/>
                    <path d="m265 273 75-35 75 35-75 37Z" fill="#71538c" stroke="#cbb2eb" strokeWidth="2"/><path d="m265 273 75 37v10l-75-37Z" fill="#3c2a50"/><path d="m340 310 75-37v10l-75 37Z" fill="#281d37"/>
                    <path d="m202 150 138-66 138 66v11H202Z" fill="#322443" stroke="#c6a7e8" strokeWidth="4"/><path d="m211 145 129-61 129 61" fill="none" stroke="#e2d0f8" strokeWidth="5"/>
                    <path d="m213 152v118m25-130v142m254-130v118m-25-130v142" fill="none" stroke="#a88dc6" strokeWidth="7"/>
                    <path d="m223 166 117-56 117 56-117 56Z" fill="url(#stageScreen)" stroke="#f0ddff" strokeWidth="3"/><path d="m242 165 98-47 98 47-98 47Z" fill="none" stroke="#f5eaff" strokeOpacity=".55" strokeWidth="2"/>
                    <path d="m193 157 294 0m-268 12 242 0" stroke="#e8d8ff" strokeOpacity=".8" strokeWidth="3"/>
                    <g fill="#f5e8ff" filter="url(#stageGlow)"><circle cx="225" cy="153" r="5"/><circle cx="277" cy="128" r="5"/><circle cx="340" cy="98" r="6"/><circle cx="403" cy="128" r="5"/><circle cx="455" cy="153" r="5"/></g>
                    <g><path d="m172 218 33-16 0 77-33 16Z" fill="#181220" stroke="#a88dc6" strokeWidth="2"/><path d="m177 228 23-11v17l-23 11Zm0 27 23-11v17l-23 11Z" fill="#9874bd"/><path d="m475 202 33 16v77l-33-16Z" fill="#100d16" stroke="#a88dc6" strokeWidth="2"/><path d="m480 217 23 11v17l-23-11Zm0 27 23 11v17l-23-11Z" fill="#9874bd"/></g>
                    <path d="m276 345 22 11v18l-22-11Zm128 0-22 11v18l22-11Z" fill="#ddd0ec" stroke="#8d72aa" strokeWidth="2"/>
                    <g fill="#d8c1ff" opacity=".8"><circle cx="148" cy="306" r="4"/><circle cx="174" cy="318" r="4"/><circle cx="200" cy="331" r="4"/><circle cx="226" cy="344" r="4"/><circle cx="252" cy="357" r="4"/><circle cx="532" cy="306" r="4"/><circle cx="506" cy="318" r="4"/><circle cx="480" cy="331" r="4"/><circle cx="454" cy="344" r="4"/><circle cx="428" cy="357" r="4"/></g>
                  </svg>
                </div>
              </div>
              <div className="relative mt-1 w-full max-w-[480px] border-t border-[#d9d6df] pt-3">
                <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#645d70]">Pilih kategori area</p>
                <div className="grid grid-cols-2 gap-2">
                  {tickets.map((ticket, index) => <button key={ticket.name} type="button" aria-pressed={selectedTicket?.name === ticket.name} onClick={() => setSelectedTicketName(ticket.name)} className={`flex min-w-0 items-start gap-2 border-b px-2.5 py-2 text-left transition ${selectedTicket?.name === ticket.name ? "border-violet-400 text-[#30223f]" : "border-[#d9d6df] text-[#625d6b] hover:border-violet-300 hover:text-[#30223f]"}`}>
                    <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-sm ${getTicketZone(ticket.name, index).index === 0 ? "bg-amber-300" : getTicketZone(ticket.name, index).index === 1 ? "bg-fuchsia-300" : getTicketZone(ticket.name, index).index === 2 ? "bg-violet-300" : "bg-sky-300"}`} />
                    <span className="min-w-0"><span className="block truncate text-[10px] font-bold text-[#30223f]">{ticket.name}</span><span className="mt-0.5 block line-clamp-2 text-[9px] leading-4 text-[#777180]">{getTicketZone(ticket.name, index).label}</span></span>
                  </button>)}
                </div>
              </div>
              <p className="relative mt-1 text-center text-[10px] font-bold uppercase tracking-[.2em] text-[#777180]">Model ilustrasi · Tampilan dapat berbeda tiap event</p>
            </div>
            <div>
              <div className="mb-4 flex items-center justify-between gap-4"><div><h3 className="text-xl font-extrabold">Contoh kategori tiket</h3><p className="mt-1 text-xs text-[#777087]">Pilih area ilustrasi untuk melihat contoh fasilitas tiket.</p></div><span className="max-w-[40%] text-right text-[10px] font-semibold uppercase tracking-widest text-[#777087]">Ilustrasi</span></div>
              {selectedTicket ? <article className="py-1">
                <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-violet-700">Contoh kategori</p><h4 className="mt-1 text-2xl font-black text-[#171329]">{selectedTicket.name}</h4><p className="mt-2 text-2xl font-black text-violet-800">{formatCurrency(selectedTicket.price)}</p></div><Link href={user ? "/home/events" : "/events"} className="inline-flex items-center gap-2 rounded-full bg-violet-700 px-4 py-2.5 text-[10px] font-extrabold text-white transition hover:bg-violet-600">Lihat event <ArrowRight className="h-3.5 w-3.5"/></Link></div>
                <div className="mt-5 pt-4"><p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#777087]">Lokasi area</p><p className="mb-4 text-xs font-semibold text-violet-800">{selectedZone.label}</p><p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-[#777087]">Yang termasuk</p>{selectedTicket.perks?.length ? <ul className="space-y-2.5">{selectedTicket.perks.map((perk) => <li key={perk} className="flex items-start gap-2.5 text-xs leading-5 text-[#656078]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"/>{perk}</li>)}</ul> : <p className="text-xs text-[#656078]">Detail fasilitas kategori ini tersedia di halaman event.</p>}</div>
              </article> : null}
              <p className="mt-4 text-[10px] leading-5 text-[#777087]">Kategori, fasilitas, dan harga di atas hanya contoh ilustrasi. Lihat detail event untuk informasi tiket sebenarnya.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-5 sm:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.24em] text-violet-700">Pengalaman Tixora</p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-[#171329] sm:text-3xl">Semua kebutuhan konser, lebih mudah.</h2>
            <p className="mt-2 text-sm leading-6 text-[#656078]">Dari memilih tiket sampai tiba di venue, semua informasi penting konser tersimpan rapi dalam satu akun.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <PlatformFeature icon={Zap} title="E-ticket digital" text="Temukan tiket digital kapan saja dari halaman akunmu. Siapkan kode tiket saat tiba di venue untuk proses masuk yang praktis." />
            <PlatformFeature icon={Ticket} title="Pilihan kategori" text="Lihat kategori, harga, dan fasilitas yang tersedia. Pilih area konser yang paling sesuai dengan rencana dan anggaranmu." />
            <PlatformFeature icon={ShieldCheck} title="Pembayaran tercatat" text="Periksa ringkasan pesanan dan status pembayaran dalam satu tempat. Informasi transaksi mudah ditemukan kembali." />
            <PlatformFeature icon={Check} title="Status real-time" text="Pantau pembaruan pesanan dan tiket melalui akunmu, dari pembayaran hingga tiket siap digunakan." />
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-7xl px-5 sm:px-8">
          <div className="relative isolate overflow-hidden rounded-3xl bg-[#171329] px-6 py-8 text-white sm:px-10 sm:py-10">
            <div aria-hidden="true" className="absolute -right-12 -top-28 -z-10 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
            <div aria-hidden="true" className="absolute -bottom-36 right-1/4 -z-10 h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
            <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <p className="text-[10px] font-bold uppercase tracking-[.24em] text-violet-200">{user ? "Ruang konsermu" : "Mulai dari sini"}</p>
                <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{user ? "Semua tiket konsermu, dalam satu tempat." : "Konser berikutnya dimulai di sini."}</h2>
                <p className="mt-2 max-w-lg text-xs leading-6 text-white/65">{user ? "Lihat pesanan, cek status pembayaran, dan temukan tiket digitalmu kapan saja." : "Buat akun untuk menyimpan pesanan dan mengakses tiket digital dengan mudah."}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {user ? <><Link href="/orders" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-xs font-bold text-white transition hover:border-white/40 hover:bg-white/10">Lihat pesanan <ArrowRight className="h-4 w-4" /></Link><Link href="/tickets" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-[#211634] transition hover:bg-violet-100">Tiket saya <Ticket className="h-4 w-4" /></Link></> : <Link href="/register" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-[#211634] transition hover:bg-violet-100">Buat akun <ArrowRight className="h-4 w-4" /></Link>}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}

function FeaturePoster({ event, isMember }: { event: Event; isMember: boolean }) {
  const poster = resolveMediaUrl(event.poster || "");
  return (
    <Link href={eventHref(event, isMember)} className="group relative isolate min-h-[330px] overflow-hidden rounded-3xl border border-white/15 bg-[#25193b] sm:min-h-[400px]">
      {poster ? <Image src={poster} alt={event.title} fill unoptimized={shouldBypassImageOptimization(event.poster)} sizes="(max-width: 1024px) 90vw, 40vw" priority className="-z-20 object-cover transition duration-700 group-hover:scale-105" /> : null}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0a0716]/95 via-[#0a0716]/15 to-[#0a0716]/15" />
      <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-[#170f2b]/65 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.16em] text-white backdrop-blur"></div>
      <div className="absolute inset-x-5 bottom-5 text-white sm:inset-x-6 sm:bottom-6">
        <p className="line-clamp-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#ddc9f4]">{event.artist_names?.join(", ") || event.artists_list?.map((artist) => artist.name).join(", ") || event.artists?.name || event.genre || "Live music"}</p>
        <h2 className="mt-2 max-w-lg text-2xl font-extrabold leading-tight sm:text-3xl">{event.title}</h2>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-medium text-white/80">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{formatEventDate(event.event_date, { day: "numeric", month: "short", year: "numeric" })}</span>
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{event.location}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />Mulai {event.start_time || formatEventTime(event.event_date)} WIB</span>
        </div>
        <span className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2.5 text-[10px] font-extrabold text-[#21123a] transition group-hover:bg-[#e6d9f5]">Lihat konser <ArrowRight className="h-3.5 w-3.5" /></span>
      </div>
    </Link>
  );
}

function MiniFeature({ event, isMember }: { event: Event; isMember: boolean }) {
  const poster = resolveMediaUrl(event.poster || "");
  return (
    <Link href={eventHref(event, isMember)} className="group relative isolate flex min-h-40 overflow-hidden rounded-2xl border border-white/15 bg-[#241937] sm:min-h-0">
      {poster ? <Image src={poster} alt={event.title} fill unoptimized={shouldBypassImageOptimization(event.poster)} sizes="(max-width: 640px) 45vw, 20vw" className="-z-20 object-cover transition duration-700 group-hover:scale-105" /> : null}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0a0716]/90 via-[#0a0716]/25 to-transparent" />
      <div className="mt-auto p-4 text-white">
        <p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#ddc9f4]">{event.genre || "Live music"}</p>
        <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-tight">{event.title}</h3>
        <p className="mt-2 line-clamp-2 text-[9px] text-white/70">{event.artist_names?.join(", ") || event.artists_list?.map((artist) => artist.name).join(", ") || event.artists?.name || "Live music"}</p>
        <p className="mt-1 text-[9px] text-white/70">{formatEventDate(event.event_date, { day: "numeric", month: "short" })} · {event.start_time || formatEventTime(event.event_date)} WIB · {getCity(event)}</p>
      </div>
    </Link>
  );
}

function SectionTitle({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) {
  return <div><p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#6264b5]">{eyebrow}</p><h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#071653] sm:text-3xl">{title}</h2><p className="mt-1.5 text-xs leading-5 text-[#625d73]">{detail}</p></div>;
}

function PlatformFeature({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return <article className="group flex h-full items-start gap-3 rounded-2xl border border-[#ded7e8] p-4 transition-colors hover:border-violet-300"><span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-800 transition-colors group-hover:bg-violet-200"><Icon className="h-4 w-4" /></span><div><h3 className="text-sm font-extrabold text-[#211634]">{title}</h3><p className="mt-1.5 text-xs leading-6 text-[#656078]">{text}</p></div></article>;
}

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950"><p>{message}</p><button type="button" onClick={onRetry} className="font-bold underline underline-offset-2">Muat ulang</button></div>;
}

function EmptyEvents() {
  return <p className="mt-5 rounded-2xl border border-dashed border-[#d7cde2] bg-white p-8 text-center text-sm text-[#797286]">Belum ada konser yang cocok. Ubah filter atau coba lagi nanti.</p>;
}
