"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  LoaderCircle,
  MapPin,
  Music2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import api from "@/lib/axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/shared/ToastProvider";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatEventDate } from "@/lib/format";
import { resolveMediaUrl } from "@/lib/media";
import type { Event } from "@/features/events/types";
import { GENRES, matchesGenreValue } from "@/features/events/genres";
import { adminQueryDefaults, adminQueryKeys, fetchAdminArtistsList, fetchAdminEventList } from "@/features/admin/queries";
import { useAuthStore } from "@/stores/authStore";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { fetchLocations } from "@/features/locations/api";

type EventStatusFilter = "all" | "open" | "closed";
type PerformanceFormValue = {
  key: number;
  artistId: string;
  startTime: string;
  endTime: string;
};
type SetlistFormValue = {
  key: number;
  title: string;
  artistName: string;
  note: string;
};

const field =
  "h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 text-sm text-[#f5f0e5] outline-none transition placeholder:text-white/30 focus:border-[#c9a85e]";
const inputFile =
  "block w-full text-xs text-white/50 file:mr-3 file:rounded-lg file:border-0 file:bg-[#c9a85e]/15 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#dfc786]";

function localDateTimeValue(value: string) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value || "00";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

function jakartaDateTimeIso(value: string) {
  const parsed = new Date(`${value}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Tanggal & waktu event tidak valid.");
  }
  return parsed.toISOString();
}

export default function AdminEventsPage() {
  const { success, error } = useToast();
  const isStaff = useAuthStore((state) => state.user?.role === "staff");
  const queryClient = useQueryClient();
  const eventsQuery = useQuery({
    ...adminQueryDefaults,
    queryKey: adminQueryKeys.events,
    queryFn: fetchAdminEventList,
  });
  const artistsQuery = useQuery({
    ...adminQueryDefaults,
    queryKey: adminQueryKeys.artists,
    queryFn: fetchAdminArtistsList,
  });
  const locationsQuery = useQuery({
    ...adminQueryDefaults,
    queryKey: ["admin", "event-location-suggestions"],
    queryFn: () => fetchLocations({ limit: 100, sort: "name" }),
  });
  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);
  const artists = useMemo(() => artistsQuery.data ?? [], [artistsQuery.data]);
  const loading = eventsQuery.isPending || artistsQuery.isPending;
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventStatusFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [eventEdit, setEventEdit] = useState<Event | null>(null);
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);

  const performanceKey = useRef(1);
  const setlistKey = useRef(1);
  const createPerformanceRow = () => ({
    key: performanceKey.current++,
    artistId: "",
    startTime: "",
    endTime: "",
  });
  const [performances, setPerformances] = useState<PerformanceFormValue[]>([
    { key: 0, artistId: "", startTime: "", endTime: "" },
  ]);
  const [setlist, setSetlist] = useState<SetlistFormValue[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [customGenres, setCustomGenres] = useState<string[]>([]);
  const [newGenreCategory, setNewGenreCategory] = useState("");
  const genreOptions = useMemo(() => {
    const categories = [
      ...GENRES.map((item) => item.label),
      ...events.flatMap((event) => (event.genre ?? "").split("/").map((item) => item.trim())),
      ...customGenres,
    ].filter(Boolean);
    return [...new Map(categories.map((category) => [category.toLocaleLowerCase("id"), category])).values()];
  }, [customGenres, events]);
  const [location, setLocation] = useState("");
  const [address, setAddress] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [status, setStatus] = useState<"open" | "closed">("open");
  const [poster, setPoster] = useState<File | null>(null);

  useEffect(() => {
    if (eventsQuery.error) {
      error(getApiErrorMessage(eventsQuery.error, "Data event tidak dapat dimuat."));
    }
    if (artistsQuery.error) {
      error(getApiErrorMessage(artistsQuery.error, "Data artis tidak dapat dimuat."));
    }
  }, [artistsQuery.error, error, eventsQuery.error]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id");
    return events.filter((event) => {
      const matchesStatus = statusFilter === "all" || event.status === statusFilter;
      const matchesSearch =
        !query ||
        [
          event.title,
          event.location,
          event.artists?.name,
          ...(event.performances ?? []).map((performance) => performance.artist?.name),
        ]
          .filter(Boolean)
          .some((value) => value!.toLocaleLowerCase("id").includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [events, search, statusFilter]);

  const resetForm = () => {
    setEventEdit(null);
    setPerformances([createPerformanceRow()]);
    setSetlist([]);
    setTitle("");
    setDescription("");
    setGenre("");
    setCustomGenres([]);
    setNewGenreCategory("");
    setLocation("");
    setAddress("");
    setEventDate("");
    setStatus("open");
    setPoster(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (event: Event) => {
    setEventEdit(event);
    const savedPerformances = [...(event.performances ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((performance) => ({
        ...createPerformanceRow(),
        artistId: String(performance.artist_id),
        startTime: performance.start_time?.slice(0, 5) ?? "",
        endTime: performance.end_time?.slice(0, 5) ?? "",
      }));
    setPerformances(
      savedPerformances.length > 0
        ? savedPerformances
        : event.artists
          ? [{
              ...createPerformanceRow(),
              artistId: String(event.artists.id),
            }]
          : [createPerformanceRow()],
    );
    setSetlist((event.setlist ?? []).map((entry) => ({
      key: setlistKey.current++,
      title: "song" in entry ? entry.song.title : entry.title,
      artistName: "song" in entry ? entry.artist?.name ?? "" : entry.artist_name ?? "",
      note: entry.note ?? "",
    })));
    setTitle(event.title);
    setDescription(event.description);
    const lineupGenres = savedPerformances
      .map((performance) => artists.find((artist) => String(artist.id) === performance.artistId)?.genre?.trim())
      .filter((value): value is string => Boolean(value));
    setGenre(event.genre?.trim() || [...new Map(lineupGenres.map((value) => [value.toLocaleLowerCase("id"), value])).values()].join(" / "));
    const savedGenres = (event.genre || [...new Map(lineupGenres.map((value) => [value.toLocaleLowerCase("id"), value])).values()].join(" / "))
      .split("/").map((value) => value.trim()).filter(Boolean);
    setCustomGenres(savedGenres.filter((value) => !GENRES.some((item) => matchesGenreValue(value, item.id))));
    setNewGenreCategory("");
    setLocation(event.location);
    setAddress(event.address || event.location_detail?.address || "");
    setEventDate(localDateTimeValue(event.event_date));
    setStatus(event.status);
    setPoster(null);
    setDialogOpen(true);
  };

  const updatePerformance = (
    index: number,
    values: Partial<Omit<PerformanceFormValue, "key">>,
  ) => {
    setPerformances((current) =>
      current.map((performance, currentIndex) =>
        currentIndex === index ? { ...performance, ...values } : performance,
      ),
    );
    if (values.artistId !== undefined) {
      setGenre((currentGenre) => {
        const nextPerformances = performances.map((performance, currentIndex) =>
          currentIndex === index ? { ...performance, ...values } : performance,
        );
        const lineupGenres = nextPerformances
          .map((performance) => artists.find((artist) => String(artist.id) === performance.artistId)?.genre?.trim())
          .filter((value): value is string => Boolean(value));
        return [...new Map(lineupGenres.map((value) => [value.toLocaleLowerCase("id"), value])).values()].join(" / ") || currentGenre;
      });
    }
  };

  const addPerformance = () => {
    setPerformances((current) => [...current, createPerformanceRow()]);
  };

  const addSetlistSong = () => {
    setSetlist((current) => [...current, { key: setlistKey.current++, title: "", artistName: "", note: "" }]);
  };

  const submitEvent = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    if (performances.some((performance) => !performance.artistId)) {
      error("Pilih artis untuk setiap penampilan.");
      return;
    }

    if (performances.some((performance) => performance.endTime && !performance.startTime)) {
      error("Isi jam mulai jika jam selesai penampilan ditentukan.");
      return;
    }

    if (performances.some(
      (performance) => performance.endTime && performance.endTime <= performance.startTime,
    )) {
      error("Jam selesai setiap penampilan harus setelah jam mulai.");
      return;
    }

    setSaving(true);
    try {
      const body = new FormData();
      body.append("title", title.trim());
      body.append("description", description.trim());
      body.append("genre", genre.trim());
      body.append("location", location.trim());
      body.append("address", address.trim());
      body.append("event_date", jakartaDateTimeIso(eventDate));
      body.append("status", status);
      body.append(
        "performances",
        JSON.stringify(
          performances.map((performance, sortOrder) => ({
            artist_id: Number(performance.artistId),
            start_time: performance.startTime || null,
            end_time: performance.endTime || null,
            sort_order: sortOrder,
          })),
        ),
      );
      body.append(
        "setlist",
        JSON.stringify(
          setlist
            .filter((song) => song.title.trim())
            .map((song, order) => ({
              order: order + 1,
              title: song.title.trim(),
              artist_name: song.artistName.trim() || null,
              note: song.note.trim() || null,
            }))
        ),
      );
      if (poster) body.append("poster", poster);

      if (eventEdit) {
        await api.put(`/events/${eventEdit.id}`, body);
        success("Event berhasil diperbarui.");
      } else if (isStaff) {
        await api.post("/catalog-requests/events", body);
        success("Permintaan event sudah dikirim ke admin.");
      } else {
        await api.post("/events", body);
        success("Event berhasil ditambahkan.");
      }

      setDialogOpen(false);
      resetForm();
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.root });
    } catch (err) {
      error(getApiErrorMessage(err, "Event gagal disimpan."));
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteEvent = async () => {
    if (!eventToDelete) return;
    setSaving(true);
    try {
      await api.delete(`/events/${eventToDelete.id}`);
      success("Event berhasil dihapus.");
      setEventToDelete(null);
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.root });
    } catch (err) {
      error(getApiErrorMessage(err, "Event gagal dihapus."));
    } finally {
      setSaving(false);
    }
  };

  const openCount = events.filter((event) => event.status === "open").length;
  const closedCount = events.length - openCount;

  return (
    <div className="min-h-full px-5 py-8 text-[#f5f0e5] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-[rgba(201,168,94,0.12)] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-400">
              Admin · Manajemen event
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Kelola Event
            </h1>
            <p className="mt-1 text-sm text-[#817a6a]">
              {isStaff ? "Ajukan event baru untuk ditinjau admin sebelum masuk ke katalog." : "Buat dan atur informasi konser yang tersedia untuk pelanggan."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void queryClient.invalidateQueries({ queryKey: adminQueryKeys.root })}
              disabled={eventsQuery.isFetching || artistsQuery.isFetching}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[rgba(201,168,94,0.2)] bg-white/[0.03] px-3.5 text-xs font-semibold text-[#c9a85e] transition hover:bg-[#c9a85e]/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${eventsQuery.isFetching || artistsQuery.isFetching ? "animate-spin" : ""}`} />
              Muat ulang
            </button>
            <button
              type="button"
              onClick={openCreateDialog}
              disabled={artists.length === 0}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#c9a85e] px-4 text-xs font-bold text-[#17140d] transition hover:bg-[#dfc786] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {isStaff ? "Ajukan event" : "Tambah event"}
            </button>
          </div>
        </header>

        {artists.length === 0 && !loading && (
          <p className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-xs leading-5 text-amber-200/80">
            Tambahkan artis terlebih dahulu di{" "}
            <Link className="font-semibold underline underline-offset-2" href="/admin/artists">
              halaman Artis
            </Link>{" "}
            sebelum membuat event.
          </p>
        )}

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            { label: "Total event", value: events.length, icon: CalendarDays },
            { label: "Penjualan buka", value: openCount, icon: Ticket },
            { label: "Penjualan tutup", value: closedCount, icon: Music2 },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center justify-between rounded-2xl border border-[rgba(201,168,94,0.13)] bg-[#141410] p-4"
            >
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#817a6a]">
                  {label}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9a85e]/20 bg-[#c9a85e]/10 text-[#c9a85e]">
                <Icon className="h-4 w-4" />
              </span>
            </div>
          ))}
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[rgba(201,168,94,0.13)] bg-[#141410]">
          <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#817a6a]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama event, artis, atau lokasi..."
                aria-label="Cari event"
                className={`${field} pl-9`}
              />
            </div>
            <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-black/20 p-1">
              {(
                [
                  ["all", "Semua"],
                  ["open", "Buka"],
                  ["closed", "Tutup"],
                ] as const
              ).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setStatusFilter(value)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    statusFilter === value
                      ? "bg-[#c9a85e]/15 text-[#dfc786]"
                      : "text-[#817a6a] hover:text-[#f5f0e5]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#817a6a]">
              <LoaderCircle className="h-5 w-5 animate-spin text-[#c9a85e]" />
              Memuat data event...
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c9a85e]/20 bg-[#c9a85e]/10 text-[#c9a85e]">
                <Music2 className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-semibold">
                {events.length === 0 ? "Belum ada event" : "Event tidak ditemukan"}
              </h2>
              <p className="mt-1 max-w-sm text-xs leading-5 text-[#817a6a]">
                {events.length === 0
                  ? "Tambahkan event pertama untuk mulai mengelola jadwal konser."
                  : "Ubah kata kunci pencarian atau filter status untuk melihat event."}
              </p>
              {events.length === 0 && artists.length > 0 && (
                <button
                  type="button"
                  onClick={openCreateDialog}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#c9a85e] px-4 py-2.5 text-xs font-bold text-[#17140d] transition hover:bg-[#dfc786]"
                >
                  <Plus className="h-4 w-4" />
                  {isStaff ? "Ajukan event" : "Tambah event"}
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#817a6a]">
                      <th className="px-5 py-3">Event</th>
                      <th className="px-4 py-3">Artis & lokasi</th>
                      <th className="px-4 py-3">Jadwal</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredEvents.map((event) => (
                      <tr key={event.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {event.poster ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={resolveMediaUrl(event.poster)}
                                alt=""
                                className="h-14 w-11 rounded-lg border border-white/10 object-cover"
                              />
                            ) : (
                              <span className="flex h-14 w-11 items-center justify-center rounded-lg border border-white/10 bg-black/20 text-[#c9a85e]/60">
                                <Music2 className="h-4 w-4" />
                              </span>
                            )}
                            <span className="max-w-[260px]">
                              <span className="block truncate text-sm font-semibold text-[#f5f0e5]">
                                {event.title}
                              </span>
                              <span className="mt-1 block truncate text-[11px] text-[#817a6a]">
                                {event.description}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {event.performances?.length ? (
                            <div className="space-y-1">
                              {event.performances
                                .slice()
                                .sort((a, b) => a.sort_order - b.sort_order)
                                .map((performance) => (
                                  <p
                                    key={performance.id ?? `${event.id}-${performance.artist_id}`}
                                    className="text-xs font-medium text-[#d8d1c1]"
                                  >
                                    {performance.artist?.name ?? "Artis tidak tersedia"}
                                    {performance.start_time && (
                                      <span className="ml-1 text-[10px] text-[#c9a85e]">
                                        {performance.start_time.slice(0, 5)}
                                        {performance.end_time
                                          ? `–${performance.end_time.slice(0, 5)}`
                                          : ""}
                                      </span>
                                    )}
                                  </p>
                                ))}
                            </div>
                          ) : (
                            <p className="text-xs font-medium text-[#d8d1c1]">
                              {event.artists?.name ?? "Artis tidak tersedia"}
                            </p>
                          )}
                          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#817a6a]">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="max-w-44 truncate">{event.location}</span>
                          </p>
                          <div className="mt-2 border-t border-white/[0.06] pt-2">
                            <p className="text-[10px] font-semibold text-[#aaa69b]">
                              {event.setlist?.length ? `Setlist · ${event.setlist.length} lagu` : "Setlist belum diisi"}
                            </p>
                            {event.setlist?.length ? (
                              <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-[#817a6a]">
                                {event.setlist.slice(0, 3).map((song) => "song" in song ? song.song.title : song.title).join(", ")}
                                {event.setlist.length > 3 ? `, +${event.setlist.length - 3} lagu lainnya` : ""}
                              </p>
                            ) : (
                              <p className="mt-1 text-[10px] text-[#817a6a]">Belum ada setlist</p>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-xs text-[#d8d1c1]">
                          {formatEventDate(event.event_date, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                              event.status === "open"
                                ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
                                : "border-white/10 bg-white/[0.04] text-[#aaa69b]"
                            }`}
                          >
                            {event.status === "open" ? "Penjualan buka" : "Penjualan tutup"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          {!isStaff && <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEditDialog(event)}
                              aria-label={`Edit ${event.title}`}
                              className="rounded-lg p-2 text-[#817a6a] transition hover:bg-[#c9a85e]/10 hover:text-[#dfc786]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEventToDelete(event)}
                              disabled={saving}
                              aria-label={`Hapus ${event.title}`}
                              className="rounded-lg p-2 text-[#817a6a] transition hover:bg-rose-400/10 hover:text-rose-300 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-white/[0.06] md:hidden">
                {filteredEvents.map((event) => (
                  <article key={event.id} className="flex gap-3 p-4">
                    {event.poster ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveMediaUrl(event.poster)}
                        alt=""
                        className="h-24 w-16 shrink-0 rounded-xl border border-white/10 object-cover"
                      />
                    ) : (
                      <span className="flex h-24 w-16 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/20 text-[#c9a85e]/60">
                        <Music2 className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="line-clamp-2 text-sm font-semibold">{event.title}</h2>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-1 text-[9px] font-semibold ${
                            event.status === "open"
                              ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
                              : "border-white/10 bg-white/[0.04] text-[#aaa69b]"
                          }`}
                        >
                          {event.status === "open" ? "Buka" : "Tutup"}
                        </span>
                      </div>
                      {event.performances?.length ? (
                        <div className="mt-1 space-y-0.5">
                          {event.performances
                            .slice()
                            .sort((a, b) => a.sort_order - b.sort_order)
                            .map((performance) => (
                              <p
                                key={performance.id ?? `${event.id}-${performance.artist_id}`}
                                className="truncate text-xs text-[#c9a85e]"
                              >
                                {performance.artist?.name ?? "Artis tidak tersedia"}
                                {performance.start_time
                                  ? ` · ${performance.start_time.slice(0, 5)}${performance.end_time ? `–${performance.end_time.slice(0, 5)}` : ""}`
                                  : ""}
                              </p>
                            ))}
                        </div>
                      ) : (
                        <p className="mt-1 truncate text-xs text-[#c9a85e]">
                          {event.artists?.name ?? "Artis tidak tersedia"}
                        </p>
                      )}
                      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#817a6a]">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </p>
                      <div className="mt-2 rounded-lg border border-white/[0.06] bg-black/10 px-2.5 py-2">
                        <p className="text-[10px] font-semibold text-[#aaa69b]">
                          {event.setlist?.length ? `Setlist · ${event.setlist.length} lagu` : "Setlist belum diisi"}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-[#817a6a]">
                          {event.setlist?.length
                            ? `${event.setlist.slice(0, 3).map((song) => "song" in song ? song.song.title : song.title).join(", ")}${event.setlist.length > 3 ? `, +${event.setlist.length - 3} lagu lainnya` : ""}`
                            : "Belum ada setlist"}
                        </p>
                      </div>
                      <p className="mt-1 text-[11px] text-[#817a6a]">
                        {formatEventDate(event.event_date, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      {!isStaff && <div className="mt-2 flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEditDialog(event)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-[#dfc786] hover:bg-[#c9a85e]/10"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setEventToDelete(event)}
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium text-rose-300 hover:bg-rose-400/10 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Hapus
                        </button>
                      </div>}
                    </div>
                  </article>
                ))}
              </div>
              <p className="border-t border-white/[0.06] px-5 py-3 text-[11px] text-[#817a6a]">
                Menampilkan {filteredEvents.length} dari {events.length} event
              </p>
            </>
          )}
        </section>
      </div>

      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setDialogOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-dialog-title"
            className="relative my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[rgba(201,168,94,0.2)] bg-[#141410] p-5 shadow-2xl sm:p-7"
          >
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
              aria-label="Tutup form"
              className="absolute right-4 top-4 rounded-lg p-2 text-[#817a6a] transition hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c9a85e]/70">
              Informasi konser
            </p>
            <h2 id="event-dialog-title" className="mt-1 text-xl font-bold">
              {eventEdit ? "Edit event" : isStaff ? "Ajukan event baru" : "Tambah event"}
            </h2>
            <p className="mt-1 pr-8 text-xs leading-5 text-[#817a6a]">
              {isStaff ? "Lengkapi detail event. Admin akan meninjau sebelum event ditambahkan." : "Lengkapi detail event. Poster menerima format JPG, PNG, atau WEBP hingga 5 MB."}
            </p>

            <form onSubmit={submitEvent} className="mt-5 space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#d8d1c1]">
                    Lineup artis & jadwal tampil
                  </span>
                  <button
                    type="button"
                    onClick={addPerformance}
                    disabled={performances.length >= artists.length}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#c9a85e]/20 px-2.5 text-[11px] font-semibold text-[#dfc786] transition hover:bg-[#c9a85e]/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah artis
                  </button>
                </div>
                {performances.map((performance, index) => {
                  const alreadySelected = new Set(
                    performances
                      .filter((_, selectedIndex) => selectedIndex !== index)
                      .map((item) => item.artistId),
                  );

                  return (
                    <div
                      key={performance.key}
                      className="rounded-xl border border-white/[0.08] bg-black/20 p-3.5"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#aaa69b]">
                          Penampilan {index + 1}
                        </span>
                        {performances.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPerformances((current) =>
                                current.filter((item) => item.key !== performance.key),
                              )
                            }
                            aria-label={`Hapus penampilan ${index + 1}`}
                            className="rounded-lg p-1.5 text-[#817a6a] transition hover:bg-rose-400/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium text-[#d8d1c1]">Artis</span>
                        <select
                          required
                          value={performance.artistId}
                          onChange={(event) =>
                            updatePerformance(index, { artistId: event.target.value })
                          }
                          className={field}
                        >
                          <option value="">Pilih artis</option>
                          {artists
                            .filter((artist) =>
                              !alreadySelected.has(String(artist.id)) ||
                              String(artist.id) === performance.artistId,
                            )
                            .map((artist) => (
                              <option key={artist.id} value={artist.id}>
                                {artist.name}
                              </option>
                            ))}
                        </select>
                      </label>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="block space-y-1.5">
                          <span className="text-xs font-medium text-[#d8d1c1]">
                            Jam mulai <span className="font-normal text-[#817a6a]">(opsional)</span>
                          </span>
                          <input
                            type="time"
                            value={performance.startTime}
                            onChange={(event) =>
                              updatePerformance(index, { startTime: event.target.value })
                            }
                            className={field}
                          />
                        </label>
                        <label className="block space-y-1.5">
                          <span className="text-xs font-medium text-[#d8d1c1]">
                            Jam selesai <span className="font-normal text-[#817a6a]">(opsional)</span>
                          </span>
                          <input
                            type="time"
                            min={performance.startTime || undefined}
                            value={performance.endTime}
                            onChange={(event) =>
                              updatePerformance(index, { endTime: event.target.value })
                            }
                            className={field}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
                <p className="text-[10px] leading-5 text-[#817a6a]">
                  Tambahkan satu penampilan untuk setiap artis. Jam mengikuti waktu lokal event.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-white/[0.08] bg-black/20 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#d8d1c1]">Setlist lagu</p>
                    <p className="mt-1 text-[10px] text-[#817a6a]">Opsional. Lagu yang diisi akan tampil di detail event.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addSetlistSong}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#c9a85e]/20 px-2.5 text-[11px] font-semibold text-[#dfc786] transition hover:bg-[#c9a85e]/10"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah lagu
                  </button>
                </div>
                {setlist.length ? (
                  <div className="space-y-2">
                    {setlist.map((song, index) => (
                      <div key={song.key} className="grid gap-2 rounded-lg border border-white/[0.06] p-2.5 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                        <input
                          value={song.title}
                          onChange={(event) => setSetlist((current) => current.map((item) => item.key === song.key ? { ...item, title: event.target.value } : item))}
                          placeholder={`Judul lagu ${index + 1}`}
                          aria-label={`Judul lagu ${index + 1}`}
                          className={field}
                        />
                        <input
                          value={song.artistName}
                          onChange={(event) => setSetlist((current) => current.map((item) => item.key === song.key ? { ...item, artistName: event.target.value } : item))}
                          placeholder="Nama artis (opsional)"
                          aria-label={`Artis lagu ${index + 1}`}
                          className={field}
                        />
                        <input
                          value={song.note}
                          onChange={(event) => setSetlist((current) => current.map((item) => item.key === song.key ? { ...item, note: event.target.value } : item))}
                          placeholder="Catatan (opsional)"
                          aria-label={`Catatan lagu ${index + 1}`}
                          className={field}
                        />
                        <button
                          type="button"
                          onClick={() => setSetlist((current) => current.filter((item) => item.key !== song.key))}
                          aria-label={`Hapus lagu ${index + 1}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#817a6a] transition hover:bg-rose-400/10 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8d1c1]">Nama event</span>
                <input
                  required
                  minLength={3}
                  maxLength={255}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Contoh: Tur Konser 2026"
                  className={field}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8d1c1]">Lokasi</span>
                  <input
                    required
                    minLength={3}
                    maxLength={255}
                    value={location}
                    list="event-venue-suggestions"
                    onChange={(event) => {
                      const nextLocation = event.target.value;
                      setLocation(nextLocation);
                      const selectedVenue = locationsQuery.data?.find((venue) => venue.name === nextLocation);
                      if (selectedVenue?.address) setAddress(selectedVenue.address);
                    }}
                    placeholder="Ketik nama venue, GOR, stadion, atau kota"
                    className={field}
                  />
                  <datalist id="event-venue-suggestions">
                    {(locationsQuery.data ?? []).map((venue) => (
                      <option key={venue.id} value={venue.name} label={`${venue.city}, ${venue.province} — ${venue.address ?? "alamat belum tersedia"}`} />
                    ))}
                  </datalist>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8d1c1]">Alamat venue</span>
                  <input
                    maxLength={500}
                    value={address}
                    list="event-address-suggestions"
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Pilih venue atau ketik alamat lengkap"
                    className={field}
                  />
                  <datalist id="event-address-suggestions">
                    {(locationsQuery.data ?? []).filter((venue) => venue.address).map((venue) => (
                      <option key={venue.id} value={venue.address} label={`${venue.name} — ${venue.city}`} />
                    ))}
                  </datalist>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8d1c1]">Tanggal & waktu</span>
                  <input
                    required
                    type="datetime-local"
                    value={eventDate}
                    onChange={(event) => setEventDate(event.target.value)}
                    className={field}
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8d1c1]">Genre event</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {genreOptions.map((label) => {
                    const checked = genre.split("/").map((item) => item.trim().toLocaleLowerCase("id")).includes(label.toLocaleLowerCase("id"));
                    return (
                      <label key={label} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-[11px] font-medium transition ${checked ? "border-[#c9a85e]/50 bg-[#c9a85e]/10 text-[#dfc786]" : "border-white/[0.08] text-[#aaa69b] hover:bg-white/[0.04]"}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setGenre((current) => {
                            const selected = current.split("/").map((item) => item.trim()).filter(Boolean);
                            const next = selected.some((item) => item.toLocaleLowerCase("id") === label.toLocaleLowerCase("id"))
                              ? selected.filter((item) => item.toLocaleLowerCase("id") !== label.toLocaleLowerCase("id"))
                              : [...selected, label];
                            return next.join(" / ");
                          })}
                          className="accent-[#c9a85e]"
                        />
                        {label}
                      </label>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    value={newGenreCategory}
                    onChange={(event) => setNewGenreCategory(event.target.value)}
                    maxLength={50}
                    placeholder="Nama kategori baru"
                    className={`${field} h-10 flex-1 text-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const category = newGenreCategory.trim();
                      if (!category) return;
                      const exists = genreOptions.some((item) => item.toLocaleLowerCase("id") === category.toLocaleLowerCase("id"));
                      if (exists) return;
                      setCustomGenres((current) => [...current, category]);
                      setGenre((current) => [...current.split("/").map((item) => item.trim()).filter(Boolean), category].join(" / "));
                      setNewGenreCategory("");
                    }}
                    disabled={!newGenreCategory.trim()}
                    className="h-10 shrink-0 rounded-xl border border-[#c9a85e]/30 px-3 text-xs font-semibold text-[#dfc786] transition hover:bg-[#c9a85e]/10 disabled:opacity-40"
                  >
                    Tambah kategori
                  </button>
                </div>
                <span className="block text-[10px] leading-5 text-[#817a6a]">Pilih satu atau beberapa kategori. Pilihan awal mengikuti genre artis lineup.</span>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#d8d1c1]">Deskripsi</span>
                <textarea
                  required
                  minLength={10}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={4}
                  placeholder="Ceritakan informasi dan detail event..."
                  className={`${field} h-auto resize-y py-3`}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#d8d1c1]">
                    Poster {eventEdit ? "(opsional untuk mengganti)" : "(opsional)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setPoster(event.target.files?.[0] ?? null)}
                    className={`${inputFile} min-h-11 w-full rounded-xl border border-white/10 bg-[#11110f] px-3 py-2`}
                  />
                  <span className="block text-[10px] leading-5 text-[#817a6a]">
                    JPG, PNG, atau WEBP, maksimal 5 MB.
                  </span>
                </label>
                {eventEdit && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#d8d1c1]">Status penjualan</span>
                    <select
                      value={status}
                      onChange={(event) =>
                        setStatus(event.target.value as "open" | "closed")
                      }
                      className={field}
                    >
                      <option value="open">Buka</option>
                      <option value="closed">Tutup</option>
                    </select>
                  </label>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-white/[0.07] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  disabled={saving}
                  className="h-10 rounded-xl border border-white/10 px-4 text-xs font-semibold text-[#aaa69b] transition hover:bg-white/[0.04] disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || artists.length === 0}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#c9a85e] px-5 text-xs font-bold text-[#17140d] transition hover:bg-[#dfc786] disabled:opacity-50"
                >
                  {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {eventEdit ? "Simpan perubahan" : isStaff ? "Kirim permintaan" : "Buat event"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(eventToDelete)}
        onOpenChange={(open) => {
          if (!open && !saving) setEventToDelete(null);
        }}
        title="Hapus event?"
        description={
          eventToDelete
            ? `Event "${eventToDelete.title}" akan dihapus. Kategori tiket terkait juga dapat terhapus.`
            : ""
        }
        confirmLabel="Hapus event"
        onConfirm={() => void confirmDeleteEvent()}
        isLoading={saving}
      />
    </div>
  );
}
