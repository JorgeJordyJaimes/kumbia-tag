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

export interface AlbumCoverStat {
  key: string;
  album: string;
  group: string;
  total: number;
  withCover: number;
  withoutCover: number;
  /** Porcentaje entero de pistas del álbum que tienen imagen (0–100). */
  coverPercent: number;
  /** Formato explícito (`release_format`) si las pistas identificadas coinciden. */
  format?: string;
}

export interface CoverFormatStat {
  format: string;
  completed: number;
  pending: number;
  total: number;
  completionPercent: number;
}

export interface LibraryMetadataStats {
  total: number;
  /** Pistas con letra en toda la biblioteca (sin exclusiones; para filtros). */
  allWithLyrics: number;
  /** Pistas sin letra en toda la biblioteca (sin exclusiones; para filtros). */
  allWithoutLyrics: number;
  /** Pistas evaluadas para las estadísticas de letras (sin géneros excluidos). */
  lyricsTotal: number;
  /** Pistas descartadas de las estadísticas de letras por su género principal. */
  excludedLyricsTracks: number;
  withLyrics: number;
  withoutLyrics: number;
  withCover: number;
  withoutCover: number;
  /** Géneros con menor proporción de pistas con letra; excluye los que están al 100 %. */
  genresWithLeastLyrics: GenreLyricsStat[];
  /** Estadísticas de letras de todos los géneros evaluados (sin géneros excluidos). */
  genreLyricsStats: GenreLyricsStat[];
  /** Grupos con más pistas sin imagen; excluye los que no tienen ninguna pendiente. */
  groupsWithMostMissingCover: GroupCoverStat[];
  /** Estadísticas de portada de todos los grupos. */
  groupCoverStats: GroupCoverStat[];
  /** Estadísticas de portada por álbum (una entrada por álbum, sin duplicar pistas). */
  albumCoverStats: AlbumCoverStat[];
  /** Desglose por formato explícito de publicación (solo álbumes identificados). */
  formatCoverage: CoverFormatStat[];
}

export const NO_GENRE_LABEL = "Sin género";
export const NO_GROUP_LABEL = "Sin grupo";

/** Géneros que no participan en ningún cálculo de completitud de letras. */
export const LYRICS_EXCLUDED_GENRES = [
  "Balada",
  "Baion",
  "Pandilla",
  "Rock",
  "Bolero",
  "Instrumental",
] as const;

/** Orden preferente de los formatos en el desglose de portadas. */
export const RELEASE_FORMAT_ORDER = [
  "LP",
  "45",
  "EP",
  "Mini LP",
  "Cassette",
  "CD",
] as const;

function normalizeText(value: string): string {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const EXCLUDED_LYRICS_GENRE_KEYS = new Set(
  LYRICS_EXCLUDED_GENRES.map((genre) => normalizeText(genre))
);

/** Indica si un género está excluido de las estadísticas de letras. */
export function isLyricsExcludedGenre(genre?: string | null): boolean {
  if (!genre) return false;
  return EXCLUDED_LYRICS_GENRE_KEYS.has(normalizeText(genre));
}

/**
 * Género principal de una pista: el primer valor del campo multivalor.
 * Se usa para clasificar cada pista una sola vez en las estadísticas de letras.
 */
export function getPrimaryGenre(track: AudioMetadata): string {
  const genres = splitMultiValue(track.genre);
  return genres.length > 0 ? genres[0] : NO_GENRE_LABEL;
}

/**
 * Normaliza el metadato explícito `release_format` a una categoría visible.
 * No infiere formatos: un valor vacío devuelve `null`.
 */
export function normalizeReleaseFormat(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const compact = normalizeText(trimmed)
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  if (compact === "lp") return "LP";
  if (compact === "mini lp" || compact === "minilp") return "Mini LP";
  if (
    compact === "45" ||
    compact === "single" ||
    compact === "sencillo" ||
    compact === "45 rpm" ||
    compact === "45rpm"
  ) {
    return "45";
  }
  if (compact === "ep") return "EP";
  if (
    compact === "cassete" ||
    compact === "cassette" ||
    compact === "casete" ||
    compact === "k7"
  ) {
    return "Cassette";
  }
  if (compact === "cd") return "CD";
  return trimmed.toUpperCase();
}

/** Misma regla que el filtro «Con letra» de la biblioteca. */
export function trackHasLyricsMetadata(track: AudioMetadata): boolean {
  return Boolean(track.has_lyrics || (track.lyrics && track.lyrics.trim().length > 0));
}

/** Misma regla que el filtro «Con carátula» de la biblioteca. */
export function trackHasCoverMetadata(track: AudioMetadata): boolean {
  return Boolean(track.has_cover || track.cover_base64);
}

function getSingleNumberPrefix(albumName?: string | null): string | null {
  if (!albumName) return null;
  const trimmed = albumName.trim();
  if (!trimmed) return null;
  const normalized = normalizeText(trimmed);
  if (
    /\b(anos|aniversario|exitos|volumen|vol|vol\.|canonazos|antologia|coleccion|disco\s+de\s+oro|grandes)\b/i.test(
      normalized
    )
  ) {
    return null;
  }
  const match = trimmed.match(/^(\d{1,3})(?:[\s\-_/.]+(.*)|([a-zA-Z].*)|$)/);
  if (!match) return null;
  const numStr = match[1];
  const numVal = parseInt(numStr, 10);
  if (numStr.length >= 4 || (numVal >= 1900 && numVal <= 2099)) return null;
  return numVal < 100 ? numVal.toString().padStart(2, "0") : numVal.toString();
}

function isGenericSingleAlbum(albumName?: string | null): boolean {
  if (!albumName) return true;
  const trimmed = albumName.trim();
  if (!trimmed) return true;
  return /^(single|singles|45\s*rpm|45rpm|desconocido|sin\s*t[ií]tulo|in[eé]dito|in[eé]ditos)$/i.test(
    trimmed
  );
}

function getParentFolder(filePath: string): string {
  const norm = (filePath || "").replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/");
  return idx > -1 ? norm.slice(0, idx) : norm;
}

/**
 * Identidad de álbum para las estadísticas: agrupa las pistas de una misma
 * producción (álbum o single 45) sin confundir lados A/B ni pistas sueltas
 * de la misma carpeta. No infiere el formato; solo agrupa por nombre/artista.
 */
function getAlbumUnit(track: AudioMetadata): { key: string; album: string; group: string } {
  const rawAlbum = track.album?.trim() ?? "";
  const artists = splitMultiValue(track.artist);
  const albumArtists = splitMultiValue(track.album_artist);
  const group = artists[0] || albumArtists[0] || NO_GROUP_LABEL;
  const folder = getParentFolder(track.path);
  const folderName = folder.split("/").filter(Boolean).pop() || "Sin carpeta";
  const generic = isGenericSingleAlbum(rawAlbum);
  // La identidad del álbum no depende del formato de cada pista: así las
  // pistas de un mismo álbum con metadatos de formato incompletos o
  // contradictorios siguen agrupadas una sola vez.
  const singlePrefix = generic ? null : getSingleNumberPrefix(rawAlbum);
  const groupKey = normalizeText(group) || "sin grupo";

  let key: string;
  if (singlePrefix) {
    key = `sglnum|${singlePrefix}|${groupKey}`;
  } else if (!generic) {
    key = `alb|${normalizeText(rawAlbum)}|${groupKey}`;
  } else {
    key = `folder|${normalizeText(folder)}|${groupKey}`;
  }

  const looksLikeSideCode = /^0?\d{1,3}(?:\s*[-_/]?\s*[ab][12]?)?$/i.test(rawAlbum.trim());
  let album: string;
  if (singlePrefix && looksLikeSideCode) {
    album = singlePrefix;
  } else if (rawAlbum && !generic) {
    album = rawAlbum;
  } else {
    album = folderName;
  }

  return { key, album, group };
}

/**
 * Resumen de cobertura de letras e imágenes de la biblioteca cargada.
 *
 * Letras:
 * - Cada pista pertenece a su género principal (primer valor de `;`), sin
 *   duplicar una misma pista en varios géneros.
 * - Los géneros de `LYRICS_EXCLUDED_GENRES` quedan fuera del numerador,
 *   denominador y listas de letras.
 * - `genresWithLeastLyrics` ordena de menor a mayor porcentaje y excluye los
 *   géneros completos; `genreLyricsStats` contiene todos los géneros evaluados.
 *
 * Imágenes:
 * - Las pistas y grupos usan la misma regla de cobertura que los filtros.
 * - Los álbumes se agrupan por producción y se cuentan una sola vez; el
 *   desglose por formato usa únicamente el metadato explícito `release_format`
 *   sin inferir formatos cuando falta o cuando hay valores contradictorios.
 */
export function buildLibraryMetadataStats(
  tracks: readonly AudioMetadata[],
  limit = 5
): LibraryMetadataStats {
  let withCover = 0;
  let allWithLyrics = 0;
  let lyricsTotal = 0;
  let excludedLyricsTracks = 0;
  let withLyrics = 0;

  const genreCounts = new Map<string, { total: number; withLyrics: number }>();
  const groupCounts = new Map<string, { total: number; withCover: number }>();
  const albumAccumulators = new Map<
    string,
    {
      key: string;
      album: string;
      group: string;
      tracks: number;
      withCover: number;
      formats: Set<string>;
    }
  >();

  for (const track of tracks) {
    const hasLyrics = trackHasLyricsMetadata(track);
    const hasCover = trackHasCoverMetadata(track);

    if (hasLyrics) allWithLyrics++;
    if (hasCover) withCover++;

    // Letras: género principal, exclusión de géneros sin letra y conteo único por pista
    const primaryGenre = getPrimaryGenre(track);
    if (isLyricsExcludedGenre(primaryGenre)) {
      excludedLyricsTracks++;
    } else {
      lyricsTotal++;
      if (hasLyrics) withLyrics++;
      const entry = genreCounts.get(primaryGenre) ?? { total: 0, withLyrics: 0 };
      entry.total++;
      if (hasLyrics) entry.withLyrics++;
      genreCounts.set(primaryGenre, entry);
    }

    // Imágenes por grupo (misma regla que el resumen rápido existente)
    const groups = splitMultiValue(track.artist);
    const groupValues = groups.length > 0 ? groups : [NO_GROUP_LABEL];
    for (const group of groupValues) {
      const entry = groupCounts.get(group) ?? { total: 0, withCover: 0 };
      entry.total++;
      if (hasCover) entry.withCover++;
      groupCounts.set(group, entry);
    }

    // Imágenes por álbum (una entrada por producción, sin duplicar pistas)
    const unit = getAlbumUnit(track);
    const albumEntry = albumAccumulators.get(unit.key) ?? {
      key: unit.key,
      album: unit.album,
      group: unit.group,
      tracks: 0,
      withCover: 0,
      formats: new Set<string>(),
    };
    albumEntry.tracks++;
    if (hasCover) albumEntry.withCover++;
    const explicitFormat = normalizeReleaseFormat(track.release_format);
    if (explicitFormat) albumEntry.formats.add(explicitFormat);
    albumAccumulators.set(unit.key, albumEntry);
  }

  const maxItems = Math.max(0, Math.floor(limit));

  const genreLyricsStats: GenreLyricsStat[] = Array.from(
    genreCounts,
    ([genre, counts]) => {
      const withoutLyrics = counts.total - counts.withLyrics;
      return {
        genre,
        total: counts.total,
        withLyrics: counts.withLyrics,
        withoutLyrics,
        lyricsPercent:
          counts.total > 0
            ? Math.round((counts.withLyrics / counts.total) * 100)
            : 0,
      };
    }
  ).sort((a, b) => a.genre.localeCompare(b.genre, "es"));

  const genresWithLeastLyrics = [...genreLyricsStats]
    .filter((entry) => entry.withoutLyrics > 0)
    .sort((a, b) => {
      const ratioA = a.withLyrics / a.total;
      const ratioB = b.withLyrics / b.total;
      if (ratioA !== ratioB) return ratioA - ratioB;
      if (a.withoutLyrics !== b.withoutLyrics)
        return b.withoutLyrics - a.withoutLyrics;
      if (a.total !== b.total) return b.total - a.total;
      return a.genre.localeCompare(b.genre, "es");
    })
    .slice(0, maxItems);

  const groupCoverStats: GroupCoverStat[] = Array.from(
    groupCounts,
    ([group, counts]) => {
      const withoutCover = counts.total - counts.withCover;
      return {
        group,
        total: counts.total,
        withCover: counts.withCover,
        withoutCover,
        coverPercent:
          counts.total > 0
            ? Math.round((counts.withCover / counts.total) * 100)
            : 0,
      };
    }
  ).sort((a, b) => a.group.localeCompare(b.group, "es"));

  const groupsWithMostMissingCover = [...groupCoverStats]
    .filter((entry) => entry.withoutCover > 0)
    .sort((a, b) => {
      if (a.withoutCover !== b.withoutCover)
        return b.withoutCover - a.withoutCover;
      const missingRatioA = a.withoutCover / a.total;
      const missingRatioB = b.withoutCover / b.total;
      if (missingRatioA !== missingRatioB)
        return missingRatioB - missingRatioA;
      if (a.total !== b.total) return b.total - a.total;
      return a.group.localeCompare(b.group, "es");
    })
    .slice(0, maxItems);

  const albumCoverStats: AlbumCoverStat[] = Array.from(
    albumAccumulators.values(),
    (entry) => {
      const withoutCover = entry.tracks - entry.withCover;
      const format =
        entry.formats.size === 1 ? Array.from(entry.formats)[0] : undefined;
      return {
        key: entry.key,
        album: entry.album,
        group: entry.group,
        total: entry.tracks,
        withCover: entry.withCover,
        withoutCover,
        coverPercent:
          entry.tracks > 0
            ? Math.round((entry.withCover / entry.tracks) * 100)
            : 0,
        ...(format ? { format } : {}),
      };
    }
  ).sort(
    (a, b) =>
      a.album.localeCompare(b.album, "es") ||
      a.group.localeCompare(b.group, "es")
  );

  const formatMap = new Map<string, { completed: number; pending: number }>();
  for (const album of albumCoverStats) {
    if (!album.format) continue;
    const entry = formatMap.get(album.format) ?? { completed: 0, pending: 0 };
    if (album.withoutCover === 0) entry.completed++;
    else entry.pending++;
    formatMap.set(album.format, entry);
  }

  const standardOrder = new Map<string, number>(
    RELEASE_FORMAT_ORDER.map((format, index) => [format, index])
  );
  const formatCoverage: CoverFormatStat[] = Array.from(
    formatMap,
    ([format, counts]) => {
      const total = counts.completed + counts.pending;
      return {
        format,
        completed: counts.completed,
        pending: counts.pending,
        total,
        completionPercent:
          total > 0 ? Math.round((counts.completed / total) * 100) : 0,
      };
    }
  ).sort((a, b) => {
    const rankA = standardOrder.get(a.format);
    const rankB = standardOrder.get(b.format);
    if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
    if (rankA !== undefined) return -1;
    if (rankB !== undefined) return 1;
    return a.format.localeCompare(b.format, "es");
  });

  return {
    total: tracks.length,
    allWithLyrics,
    allWithoutLyrics: tracks.length - allWithLyrics,
    lyricsTotal,
    excludedLyricsTracks,
    withLyrics,
    withoutLyrics: lyricsTotal - withLyrics,
    withCover,
    withoutCover: tracks.length - withCover,
    genresWithLeastLyrics,
    genreLyricsStats,
    groupsWithMostMissingCover,
    groupCoverStats,
    albumCoverStats,
    formatCoverage,
  };
}
