import type { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";

/** Valor que representa "sin filtrar" en cualquiera de las facetas. */
export const FACET_ALL = "ALL";

export type FacetKey = "genre" | "decade" | "publisher";

export interface FacetFilters {
  genre: string;
  decade: string;
  publisher: string;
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

function trackFacetValues(track: AudioMetadata, key: FacetKey): string[] {
  if (key === "genre") return splitMultiValue(track.genre);
  if (key === "decade") {
    const decade = decadeOf(track.year);
    return decade ? [decade] : [];
  }
  return splitMultiValue(track.publisher);
}

/**
 * Comprueba si una pista pasa las facetas activas.
 * `skip` permite calcular los conteos de una faceta sin aplicarse a sí misma.
 */
export function matchesFacetFilters(
  track: AudioMetadata,
  filters: FacetFilters,
  skip?: FacetKey
): boolean {
  for (const key of ["genre", "decade", "publisher"] as const) {
    if (key === skip) continue;
    const selected = filters[key];
    if (selected === FACET_ALL) continue;
    if (!trackFacetValues(track, key).includes(selected)) return false;
  }
  return true;
}

/**
 * Conteos contextuales de una faceta: se calculan sobre las pistas que ya
 * cumplen las otras dos facetas, de modo que cada opción muestre cuántas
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
  if (key === "decade") {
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
