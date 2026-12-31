import type { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";
import { formatRatingValue, ratingToHalfUnits } from "../../lib/rating";

/** Valor que representa "sin filtrar" en cualquiera de las facetas. */
export const FACET_ALL = "ALL";

export type FacetKey =
  | "genre"
  | "group"
  | "album"
  | "decade"
  | "publisher"
  | "rating"
  | "year";

export const FACET_FILTER_KEYS = [
  "genre",
  "group",
  "album",
  "decade",
  "publisher",
  "rating",
] as const;

export type FacetFilterKey = (typeof FACET_FILTER_KEYS)[number];

export interface FacetFilters {
  genre: string;
  /** Grupo / banda (`artist`). `undefined` o `ALL` = sin filtro. */
  group?: string;
  /** Álbum (`album`). `undefined` o `ALL` = sin filtro. */
  album?: string;
  decade: string;
  publisher: string;
  /** `ALL`, `favorites` (4★ o más), `5`, `4.5`, `4` … `0.5` o `unrated`. */
  rating: string;
  /** Límite inferior de año (inclusive); `null`/`undefined` = sin límite. */
  yearMin?: number | null;
  /** Límite superior de año (inclusive); `null`/`undefined` = sin límite. */
  yearMax?: number | null;
}

/** Orden fijo de las opciones de calificación en el selector del Explorador. */
export const RATING_FILTER_ORDER = [
  "favorites",
  "5",
  "4.5",
  "4",
  "3.5",
  "3",
  "2.5",
  "2",
  "1.5",
  "1",
  "0.5",
  "unrated",
] as const;

/** Etiquetas visibles de cada filtro de calificación. */
export const RATING_FILTER_LABELS: Record<string, string> = {
  favorites: "Favoritas (4★ o más)",
  "5": "5 estrellas",
  "4.5": "4 estrellas y media",
  "4": "4 estrellas",
  "3.5": "3 estrellas y media",
  "3": "3 estrellas",
  "2.5": "2 estrellas y media",
  "2": "2 estrellas",
  "1.5": "1 estrella y media",
  "1": "1 estrella",
  "0.5": "Media estrella",
  unrated: "Sin clasificación",
};

/** Opciones de calificación a las que pertenece una pista (pasos de 0.5). */
export function ratingFilterValues(rating?: number | null): string[] {
  const units = ratingToHalfUnits(rating);
  if (units <= 0) return ["unrated"];
  const values = [formatRatingValue(rating)];
  if (units >= 8) values.push("favorites");
  return values;
}

export interface FacetCount {
  name: string;
  count: number;
}

/**
 * Década canónica de una pista: `1973 -> "1970s"`.
 * Años ausentes, no finitos o anteriores a 1900 no forman faceta.
 */
export function decadeOf(year?: number | null): string | null {
  if (typeof year !== "number" || !Number.isFinite(year) || year < 1900) {
    return null;
  }
  const start = Math.floor(year / 10) * 10;
  return `${start}s`;
}

/** Año válido para el filtro por año/intervalo (entero razonable de grabación). */
export function isUsableYear(year?: number | null): year is number {
  return (
    typeof year === "number" &&
    Number.isFinite(year) &&
    year >= 1000 &&
    year <= 2999
  );
}

/** Extremos de años disponibles en la biblioteca; `null` si no hay años válidos. */
export function getYearBounds(
  tracks: readonly AudioMetadata[]
): { min: number; max: number } | null {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const track of tracks) {
    if (!isUsableYear(track.year)) continue;
    const year = Math.trunc(track.year);
    if (year < min) min = year;
    if (year > max) max = year;
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  return { min, max };
}

/**
 * Comprueba si un año cae dentro del intervalo activo.
 * Sin límites activos, cualquier pista (incluso sin año) pasa el filtro.
 * Con algún límite activo, las pistas sin año válido quedan fuera.
 */
export function matchesYearRange(
  year?: number | null,
  yearMin?: number | null,
  yearMax?: number | null
): boolean {
  const hasMin =
    typeof yearMin === "number" && Number.isFinite(yearMin);
  const hasMax =
    typeof yearMax === "number" && Number.isFinite(yearMax);
  if (!hasMin && !hasMax) return true;
  if (!isUsableYear(year)) return false;
  if (hasMin && year < (yearMin as number)) return false;
  if (hasMax && year > (yearMax as number)) return false;
  return true;
}

/**
 * Texto compacto del intervalo de años para la UI.
 * `1968–1974`, `Año 1972` o `Todos los años (1968–2024)`.
 */
export function formatYearRangeLabel(
  yearMin?: number | null,
  yearMax?: number | null,
  bounds?: { min: number; max: number } | null
): string {
  const hasMin = typeof yearMin === "number" && Number.isFinite(yearMin);
  const hasMax = typeof yearMax === "number" && Number.isFinite(yearMax);
  if (!hasMin && !hasMax) {
    return bounds
      ? `Todos los años (${bounds.min}–${bounds.max})`
      : "Todos los años";
  }
  const from = hasMin ? Math.trunc(yearMin as number) : bounds?.min;
  const to = hasMax ? Math.trunc(yearMax as number) : bounds?.max;
  if (from != null && to != null) {
    return from === to ? `Año ${from}` : `${from}–${to}`;
  }
  if (from != null) return `Desde ${from}`;
  if (to != null) return `Hasta ${to}`;
  return "Todos los años";
}

function trackFacetValues(track: AudioMetadata, key: FacetKey): string[] {
  if (key === "genre") return splitMultiValue(track.genre);
  if (key === "group") return splitMultiValue(track.artist);
  if (key === "album") {
    return track.album?.trim() ? [track.album.trim()] : [];
  }
  if (key === "decade") {
    const decade = decadeOf(track.year);
    return decade ? [decade] : [];
  }
  if (key === "rating") return ratingFilterValues(track.rating);
  if (key === "year") {
    return isUsableYear(track.year) ? [String(Math.trunc(track.year))] : [];
  }
  return splitMultiValue(track.publisher);
}

/**
 * Comprueba si una pista pasa las facetas activas (incluido el intervalo de
 * años). `skip` permite calcular los conteos de una faceta sin aplicarse a sí
 * misma.
 */
export function matchesFacetFilters(
  track: AudioMetadata,
  filters: FacetFilters,
  skip?: FacetKey
): boolean {
  if (skip !== "year" && !matchesYearRange(track.year, filters.yearMin, filters.yearMax)) {
    return false;
  }
  for (const key of FACET_FILTER_KEYS) {
    if (key === skip) continue;
    const selected = filters[key] ?? FACET_ALL;
    if (selected === FACET_ALL) continue;
    if (!trackFacetValues(track, key).includes(selected)) return false;
  }
  return true;
}

/**
 * Conteos contextuales de una faceta: se calculan sobre las pistas que ya
 * cumplen las otras facetas activas, de modo que cada opción muestre cuántas
 * pistas quedarían si se eligiera.
 */
export function buildFacetCounts(
  tracks: AudioMetadata[],
  filters: FacetFilters,
  key: FacetKey
): FacetCount[] {
  const counts = new Map<string, number>();

  for (const track of tracks) {
    if (!matchesFacetFilters(track, filters, key)) continue;
    for (const value of trackFacetValues(track, key)) {
      counts.set(value, (counts.get(value) || 0) + 1);
    }
  }

  const list = Array.from(counts, ([name, count]) => ({ name, count }));
  if (key === "decade" || key === "year") {
    list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  } else {
    list.sort(
      (a, b) =>
        b.count - a.count ||
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );
  }
  return list;
}

/**
 * Mantiene visible la opción activa aunque las otras facetas la hayan dejado
 * en cero, para que el `<select>` no quede en blanco.
 */
export function withActiveFacet(counts: FacetCount[], active: string): FacetCount[] {
  if (active === FACET_ALL || counts.some((item) => item.name === active)) {
    return counts;
  }
  return [{ name: active, count: 0 }, ...counts];
}
