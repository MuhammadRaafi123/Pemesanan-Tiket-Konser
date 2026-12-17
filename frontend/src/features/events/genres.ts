import type { Artist, Event } from "./types";

type GenreArtist = Pick<Artist, "name" | "genre">;

export const GENRES = [
  { id: "pop", label: "Pop", tone: "from-fuchsia-950/90" },
  { id: "rock", label: "Rock & Indie", tone: "from-slate-950/90" },
  { id: "kpop", label: "K-Pop", tone: "from-violet-950/90" },
  { id: "hiphop", label: "Hip-Hop & Rap", tone: "from-rose-950/90" },
  { id: "rnb", label: "R&B & Soul", tone: "from-pink-950/90" },
  { id: "edm", label: "EDM & Electronic", tone: "from-indigo-950/90" },
  { id: "jazz", label: "Jazz & Blues", tone: "from-amber-950/90" },
  { id: "metal", label: "Metal & Punk", tone: "from-zinc-950/90" },
  { id: "folk", label: "Folk & Country", tone: "from-orange-950/90" },
  { id: "reggae", label: "Reggae", tone: "from-emerald-950/90" },
  { id: "classical", label: "Klasik", tone: "from-blue-950/90" },
  { id: "dangdut", label: "Dangdut", tone: "from-yellow-950/90" },
  { id: "festival", label: "Festival", tone: "from-teal-950/90" },
] as const;

export function getEventGenreOptions(events: Event[], artists: GenreArtist[] = []) {
  const labels = [...new Map(
    events
      .flatMap((event) => [
        event.genre ?? "",
        event.artists?.genre ?? "",
        ...(event.artists_list?.map((artist) => artist.genre ?? "") ?? []),
        ...(event.performances?.map((performance) => performance.artist?.genre ?? "") ?? []),
      ].flatMap((value) => value.split("/").map((genre) => genre.trim())))
      .concat(artists.flatMap((artist) => (artist.genre ?? "").split("/").map((genre) => genre.trim())))
      .filter(Boolean)
      .map((genre) => [genre.toLocaleLowerCase("id"), genre]),
  ).values()];

  if (!labels.length) return GENRES;

  return labels.map((label) => ({
    id: label,
    label,
    tone: GENRES.find((genre) => matchesGenreValue(label, genre.id))?.tone ?? "from-slate-950/90",
  }));
}

const GENRE_TERMS: Record<string, string[]> = {
  pop: ["pop"],
  rock: ["rock", "indie"],
  kpop: ["k-pop", "kpop", "korean"],
  hiphop: ["hip-hop", "hip hop", "hiphop", "rap"],
  rnb: ["r&b", "rnb", "rhythm and blues", "soul"],
  edm: ["edm", "electronic", "dance"],
  jazz: ["jazz", "blues"],
  metal: ["metal", "punk", "hardcore"],
  folk: ["folk", "country", "bluegrass"],
  reggae: ["reggae", "ska", "dancehall"],
  classical: ["classical", "klasik", "orchestra", "orchestral"],
  dangdut: ["dangdut"],
  festival: ["festival"],
};

export function matchesGenreValue(value: string, genre: string): boolean {
  const normalized = value.toLocaleLowerCase("id");
  return (GENRE_TERMS[genre] ?? [genre.toLocaleLowerCase("id")]).some((term) => normalized.includes(term));
}

function normalizeArtistName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("id");
}

function getCatalogGenres(event: Event, artists: GenreArtist[]): string[] {
  const eventArtistNames = new Set([
    event.artists?.name,
    ...(event.artist_names ?? []),
    ...(event.artists_list?.map((artist) => artist.name) ?? []),
    ...(event.performances?.map((performance) => performance.artist?.name ?? "") ?? []),
  ].filter((name): name is string => Boolean(name)).map(normalizeArtistName));

  return artists
    .filter((artist) => eventArtistNames.has(normalizeArtistName(artist.name)))
    .map((artist) => artist.genre?.trim() ?? "")
    .filter(Boolean);
}

export function getEventGenreLabel(event: Event, artists: GenreArtist[] = []): string {
  if (event.genre?.trim()) return event.genre.trim();

  const genres = [
    event.artists?.genre,
    ...(event.artists_list?.map((artist) => artist.genre) ?? []),
    ...getCatalogGenres(event, artists),
  ].filter((genre): genre is string => Boolean(genre?.trim()));
  const uniqueGenres = [...new Map(genres.map((genre) => [genre.trim().toLocaleLowerCase("id"), genre.trim()])).values()];

  if (uniqueGenres.length) return uniqueGenres.join(" / ");
  return /festival/i.test(event.title) ? "Festival" : "";
}

export function matchesEventGenre(event: Event, genre: string, artists: GenreArtist[] = []): boolean {
  if (genre === "all") return true;

  const value = [
    event.genre ?? "",
    event.title,
    event.artists?.genre ?? "",
    ...(event.artists_list?.map((artist) => artist.genre ?? "") ?? []),
    ...getCatalogGenres(event, artists),
  ].join(" ").toLocaleLowerCase("id");

  return matchesGenreValue(value, genre);
}
