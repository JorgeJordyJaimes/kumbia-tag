import type { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";
import type { GroupByField } from "./grouping";

export type StatDimension =
  | "genre"
  | "singer"
  | "group"
  | "year"
  | "publisher";

export type StatMetric = "plays" | "uniqueTracks";

const ALL_STAT_DIMENSIONS: StatDimension[] = [
  "genre",
  "singer",
  "group",
  "year",
  "publisher",
];

const HIDDEN_DIMENSION: Record<GroupByField, StatDimension | null> = {
  album_artist: "singer",
  artist: "group",
  album: null,
  genre: "genre",
  year: "year",
  publisher: "publisher",
  bpm: null,
  key: null,
  energy: null,
};

/** Dimensiones de estadística que tienen sentido para el filtro activo. */
export function getEntityDimensions(kind: GroupByField): StatDimension[] {
  const hidden = HIDDEN_DIMENSION[kind];
  return hidden
    ? ALL_STAT_DIMENSIONS.filter((dimension) => dimension !== hidden)
    : [...ALL_STAT_DIMENSIONS];
}

export interface CategoryStat {
  name: string;
  plays: number;
  uniqueTracks: number;
}

export interface LibraryTotals {
  plays: number;
  uniqueTracks: number;
}

type PlayStats = Record<string, { playCount: number } | undefined>;

/** Valores de una pista para una dimensión; `;` separa valores múltiples. */
export function getStatValues(
  track: AudioMetadata,
  dimension: StatDimension
): string[] {
  if (dimension === "genre") return splitMultiValue(track.genre);
  if (dimension === "singer") return splitMultiValue(track.album_artist);
  if (dimension === "group") return splitMultiValue(track.artist);
  if (dimension === "publisher") return splitMultiValue(track.publisher);
  return track.year ? [String(track.year)] : [];
}

/**
 * Agrega reproducciones y pistas únicas por categoría.
 *
 * Solo se consideran pistas con al menos una reproducción registrada. Una
 * pista con varios valores (`Cumbia; Chicha`, `A; B`) suma su reproducción a
 * cada categoría, igual que en los filtros y agrupaciones del Explorador.
 */
export function buildCategoryStats(
  tracks: AudioMetadata[],
  trackStats: PlayStats,
  dimension: StatDimension
): CategoryStat[] {
  const map = new Map<string, CategoryStat>();

  for (const track of tracks) {
    const plays = trackStats[track.path]?.playCount || 0;
    if (plays <= 0) continue;

    for (const name of getStatValues(track, dimension)) {
      const current = map.get(name) || {
        name,
        plays: 0,
        uniqueTracks: 0,
      };
      current.plays += plays;
      current.uniqueTracks += 1;
      map.set(name, current);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      b.plays - a.plays ||
      b.uniqueTracks - a.uniqueTracks ||
      a.name.localeCompare(b.name, undefined, { numeric: true })
  );
}

/** Totales de la biblioteca a partir de las reproducciones registradas. */
export function getLibraryTotals(
  tracks: AudioMetadata[],
  trackStats: PlayStats
): LibraryTotals {
  let plays = 0;
  let uniqueTracks = 0;

  for (const track of tracks) {
    const count = trackStats[track.path]?.playCount || 0;
    if (count > 0) {
      plays += count;
      uniqueTracks += 1;
    }
  }

  return { plays, uniqueTracks };
}
