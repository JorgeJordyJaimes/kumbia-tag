import type { AudioMetadata } from "../types";
import { splitMultiValue } from "./multiValue";

export interface GenreLyricsStat {
  genre: string;
  total: number;
  withLyrics: number;
  withoutLyrics: number;
  /** Porcentaje entero de pistas del género que tienen letra (0–100). */
  lyricsPercent: number;
}

export interface GroupCoverStat {
  group: string;
  total: number;
  withCover: number;
  withoutCover: number;
  /** Porcentaje entero de pistas del grupo que tienen imagen (0–100). */
  coverPercent: number;
}

export interface LibraryMetadataStats {
  total: number;
  withLyrics: number;
  withoutLyrics: number;
  withCover: number;
  withoutCover: number;
  /** Géneros con menor proporción de pistas con letra; excluye los que están al 100 %. */
  genresWithLeastLyrics: GenreLyricsStat[];
  /** Grupos con más pistas sin imagen; excluye los que no tienen ninguna pendiente. */
  groupsWithMostMissingCover: GroupCoverStat[];
}

export const NO_GENRE_LABEL = "Sin género";
export const NO_GROUP_LABEL = "Sin grupo";

/** Misma regla que el filtro «Con letra» de la biblioteca. */
export function trackHasLyricsMetadata(track: AudioMetadata): boolean {
  return Boolean(track.has_lyrics || (track.lyrics && track.lyrics.trim().length > 0));
}

/** Misma regla que el filtro «Con carátula» de la biblioteca. */
export function trackHasCoverMetadata(track: AudioMetadata): boolean {
  return Boolean(track.has_cover || track.cover_base64);
}

/**
 * Resumen de cobertura de letras e imágenes de la biblioteca cargada.
 *
 * - Las letras se agrupan por género (`;` separa multivalor) y se ordenan de
 *   menor a mayor porcentaje de pistas con letra.
 * - Las imágenes se agrupan por grupo (`artist`) y se ordenan de mayor a menor
 *   cantidad de pistas sin imagen.
 * - Las pistas sin género o sin grupo se agrupan bajo «Sin género» / «Sin grupo».
 * - `limit` acota cada lista (por defecto 5 elementos).
 */
export function buildLibraryMetadataStats(
  tracks: readonly AudioMetadata[],
  limit = 5
): LibraryMetadataStats {
  let withLyrics = 0;
  let withCover = 0;

  const genreCounts = new Map<string, { total: number; withLyrics: number }>();
  const groupCounts = new Map<string, { total: number; withCover: number }>();

  for (const track of tracks) {
    const hasLyrics = trackHasLyricsMetadata(track);
    const hasCover = trackHasCoverMetadata(track);

    if (hasLyrics) withLyrics++;
    if (hasCover) withCover++;

    const genres = splitMultiValue(track.genre);
    const genreValues = genres.length > 0 ? genres : [NO_GENRE_LABEL];
    for (const genre of genreValues) {
      const entry = genreCounts.get(genre) ?? { total: 0, withLyrics: 0 };
      entry.total++;
      if (hasLyrics) entry.withLyrics++;
      genreCounts.set(genre, entry);
    }

    const groups = splitMultiValue(track.artist);
    const groupValues = groups.length > 0 ? groups : [NO_GROUP_LABEL];
    for (const group of groupValues) {
      const entry = groupCounts.get(group) ?? { total: 0, withCover: 0 };
      entry.total++;
      if (hasCover) entry.withCover++;
      groupCounts.set(group, entry);
    }
  }

  const maxItems = Math.max(0, Math.floor(limit));

  const genresWithLeastLyrics = Array.from(genreCounts, ([genre, counts]) => {
    const withoutLyrics = counts.total - counts.withLyrics;
    return {
      genre,
      total: counts.total,
      withLyrics: counts.withLyrics,
      withoutLyrics,
      lyricsPercent:
        counts.total > 0 ? Math.round((counts.withLyrics / counts.total) * 100) : 0,
    };
  })
    .filter((entry) => entry.withoutLyrics > 0)
    .sort((a, b) => {
      const ratioA = a.withLyrics / a.total;
      const ratioB = b.withLyrics / b.total;
      if (ratioA !== ratioB) return ratioA - ratioB;
      if (a.withoutLyrics !== b.withoutLyrics) return b.withoutLyrics - a.withoutLyrics;
      if (a.total !== b.total) return b.total - a.total;
      return a.genre.localeCompare(b.genre, "es");
    })
    .slice(0, maxItems);

  const groupsWithMostMissingCover = Array.from(groupCounts, ([group, counts]) => {
    const withoutCover = counts.total - counts.withCover;
    return {
      group,
      total: counts.total,
      withCover: counts.withCover,
      withoutCover,
      coverPercent:
        counts.total > 0 ? Math.round((counts.withCover / counts.total) * 100) : 0,
    };
  })
    .filter((entry) => entry.withoutCover > 0)
    .sort((a, b) => {
      if (a.withoutCover !== b.withoutCover) return b.withoutCover - a.withoutCover;
      const missingRatioA = a.withoutCover / a.total;
      const missingRatioB = b.withoutCover / b.total;
      if (missingRatioA !== missingRatioB) return missingRatioB - missingRatioA;
      if (a.total !== b.total) return b.total - a.total;
      return a.group.localeCompare(b.group, "es");
    })
    .slice(0, maxItems);

  return {
    total: tracks.length,
    withLyrics,
    withoutLyrics: tracks.length - withLyrics,
    withCover,
    withoutCover: tracks.length - withCover,
    genresWithLeastLyrics,
    groupsWithMostMissingCover,
  };
}
