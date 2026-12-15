import type { Artist, Event } from "./types";

type GenreArtist = Pick<Artist, "name" | "genre">;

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

  return (GENRE_TERMS[genre] ?? [genre.toLocaleLowerCase("id")]).some((term) => value.includes(term));
}
