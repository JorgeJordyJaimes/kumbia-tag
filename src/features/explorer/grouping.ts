import type { AudioMetadata } from "../../types";
import type { GroupByField } from "../../types/explorer";
import { splitMultiValue } from "../../lib/multiValue";

export type { GroupByField };

export type SortCriteria = "name" | "count" | "plays";

export interface ExplorerEntityLabels {
  contentTab: "Discografía" | "Contenido" | "Producciones";
  singular: string;
  plural: string;
}

const ENTITY_LABELS: Record<GroupByField, ExplorerEntityLabels> = {
  album_artist: {
    contentTab: "Discografía",
    singular: "Cantante",
    plural: "Cantantes",
  },
  artist: {
    contentTab: "Discografía",
    singular: "Grupo",
    plural: "Grupos",
  },
  album: {
    contentTab: "Contenido",
    singular: "Álbum",
    plural: "Álbumes",
  },
  genre: {
    contentTab: "Producciones",
    singular: "Género",
    plural: "Géneros",
  },
  year: {
    contentTab: "Producciones",
    singular: "Año",
    plural: "Años",
  },
  publisher: {
    contentTab: "Producciones",
    singular: "Sello",
    plural: "Sellos",
  },
  bpm: {
    contentTab: "Producciones",
    singular: "BPM",
    plural: "BPM",
  },
  key: {
    contentTab: "Producciones",
    singular: "Camelot",
    plural: "Camelot",
  },
  energy: {
    contentTab: "Producciones",
    singular: "Energía",
    plural: "Energías",
  },
};

export function getEntityLabels(kind: GroupByField): ExplorerEntityLabels {
  return ENTITY_LABELS[kind];
}

export type ReleaseFormat = "LP" | "Single" | "EP" | "Cassette" | "CD";

export const FORMAT_PRIORITY_ORDER: Record<ReleaseFormat, number> = {
  LP: 1,
  Single: 2,
  EP: 3,
  Cassette: 4,
  CD: 5,
};

export interface ReleaseContainer {
  id: string;
  isSingle: boolean;
  formatType?: ReleaseFormat;
  displayTitle: string;
  originalAlbumName?: string;
  groupName?: string;
  year?: number;
  publisher?: string;
  badgeText: string;
  tracks: AudioMetadata[];
  totalPlays: number;
  repTrack: AudioMetadata;
  discKey?: string;
  discTrackIndex?: number;
}

export function detectFormatType(
  rawAlbum: string,
  isSingle: boolean,
  badgeText: string,
  releaseFormat?: string
): ReleaseFormat {
  if (releaseFormat) {
    const rf = releaseFormat.trim().toUpperCase();
    if (rf === "45" || rf === "SINGLE" || rf === "SENCILLO") return "Single";
    if (rf === "LP") return "LP";
    if (rf === "EP") return "EP";
    if (rf === "CASSETTE" || rf === "CASSETE" || rf === "K7") return "Cassette";
    if (rf === "CD") return "CD";
  }

  const text = `${rawAlbum} ${badgeText}`.toLowerCase();
  if (/\b(cassette|casete|k7)\b/i.test(text)) return "Cassette";
  if (/\b(cd|compact\s*disc)\b/i.test(text)) return "CD";
  if (/\bep\b/i.test(text)) return "EP";
  if (isSingle || /\b(single|singles|45\s*rpm|45rpm|45\b|sencillo|lado\s*[ab])\b/i.test(text)) return "Single";
  return "LP";
}

export function getTrackParentFolder(filePath: string): string {
  const norm = filePath.replace(/\\/g, "/");
  const lastSlash = norm.lastIndexOf("/");
  return lastSlash !== -1 ? norm.substring(0, lastSlash) : norm;
}

export function cleanSideSuffix(text: string): string {
  if (!text) return "";
  return text
    // "Lado A", "Lado B", "Cara A", "Cara B", "Side A", "Side B", etc.
    .replace(/\s*[\(\[\-_/]?\s*(lado|side|cara)\s*[ab12][\)\]]?\s*/gi, " ")
    // "A1", "B1", "A2", "B2" al final o como token independiente
    .replace(/\s*[\(\[\-_/]?\s*[ab][12][\)\]]?\s*$/gi, " ")
    .replace(/\s*[\(\[\-_/]?\s*[ab][12][\)\]]?\s+/gi, " ")
    // "(A)", "(B)", "[A]", "[B]"
    .replace(/\s*[\(\[]\s*[ab]\s*[\)\]]\s*/gi, " ")
    // " - A", " - B", " / A", " / B" al final
    .replace(/\s*[\-_/]\s*[ab]$/gi, " ")
    // " A" o " B" al final tras espacio
    .replace(/\s+[ab]$/gi, " ")
    // Espacios múltiples a un solo espacio
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Detecta si el nombre del álbum comienza con un prefijo numérico de Single/45
 * (ej: "01", "02", "10", "20", "01 A1", "02 Lado A", "01 - Tema").
 * Excluye años de 4 dígitos (ej: 1980, 2005) y títulos de compilaciones/LPs (ej: "20 Años", "10 Éxitos").
 * Retorna el número formateado con padding de 2 dígitos (ej: "01", "02", "10").
 */
export function getSingleNumberPrefix(albumName?: string | null): string | null {
  if (!albumName) return null;
  const trimmed = albumName.trim();
  if (!trimmed) return null;

  // Si contiene palabras clave explícitas de LP / compilación con números, no es un single numérico
  const normalized = trimmed
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (
    /\b(anos|aniversario|exitos|volumen|vol\b|vol\.|canonazos|antologia|coleccion|disco\s+de\s+oro|grandes)\b/i.test(
      normalized
    )
  ) {
    return null;
  }

  // Coincide con 1 a 3 dígitos al inicio: "01", "02", "10", "01 A1", "01-A", "02 Lado A", etc.
  const match = trimmed.match(/^(\d{1,3})(?:[\s\-_\/.]+(.*)|([a-zA-Z].*)|$)/);
  if (!match) return null;

  const numStr = match[1];
  const numVal = parseInt(numStr, 10);

  // Descartar si parece un año
  if (numStr.length >= 4 || (numVal >= 1900 && numVal <= 2099)) {
    return null;
  }

  // Normalizar con padding mínimo de 2 dígitos ("1" -> "01", "01" -> "01", "10" -> "10")
  return numVal < 100 ? numVal.toString().padStart(2, "0") : numVal.toString();
}

export function isGenericSingleAlbum(albumName?: string | null): boolean {
  if (!albumName) return true;
  const trimmed = albumName.trim();
  if (!trimmed) return true;
  return /^(single|singles|45\s*rpm|45rpm|desconocido|sin\s*t[ií]tulo|in[eé]dito|in[eé]ditos)$/i.test(trimmed);
}

export function getTrackGroupValues(
  track: AudioMetadata,
  groupBy: GroupByField
): string[] {
  if (groupBy === "album_artist") return splitMultiValue(track.album_artist);
  if (groupBy === "artist") return splitMultiValue(track.artist);
  if (groupBy === "album") return track.album?.trim() ? [track.album.trim()] : [];
  if (groupBy === "genre") return splitMultiValue(track.genre);
  if (groupBy === "year") return track.year ? [String(track.year)] : [];
  if (groupBy === "publisher") return splitMultiValue(track.publisher);
  if (groupBy === "bpm") {
    return typeof track.bpm === "number" && Number.isFinite(track.bpm) && track.bpm > 0
      ? [track.bpm.toFixed(1)]
      : [];
  }
  if (groupBy === "key") {
    return track.initial_key?.trim() ? [track.initial_key.trim()] : [];
  }
  if (groupBy === "energy") {
    return track.energy_level &&
      track.energy_level >= 1 &&
      track.energy_level <= 10
      ? [String(track.energy_level)]
      : [];
  }
  return [];
}

/** Índice clave → pistas de la entidad, con bucket “(Sin especificar)”. */
export function buildAllTracksByKey(
  tracks: AudioMetadata[],
  kind: GroupByField
): Map<string, AudioMetadata[]> {
  const map = new Map<string, AudioMetadata[]>();
  for (const track of tracks) {
    const values = getTrackGroupValues(track, kind);
    const keys = values.length > 0 ? values : ["(Sin especificar)"];
    for (const key of keys) {
      const list = map.get(key);
      if (list) list.push(track);
      else map.set(key, [track]);
    }
  }
  return map;
}

/**
 * Alcance estable de una producción al agrupar pistas en discos.
 *
 * Al navegar por Grupo (`artist`), Cantante (`album_artist`) o Álbum (`album`)
 * la identidad de la entidad activa es suficiente y constante para todas sus
 * pistas. Incluir aquí el artista secundario de cada pista (p. ej. el
 * `album_artist` vocalista, que puede cambiar entre temas de un mismo LP) parte
 * un álbum en varias producciones incompletas. En facetas generales (género,
 * año, sello, BPM, Camelot, energía) sí se usa el grupo/artista de la pista
 * para no fusionar producciones homónimas de intérpretes distintos.
 */
export function getReleaseScope(
  entityKind: GroupByField,
  entityKey: string,
  secondaryGroup: string
): string {
  if (
    entityKind === "artist" ||
    entityKind === "album_artist" ||
    entityKind === "album"
  ) {
    return entityKey.trim().toLowerCase();
  }
  return secondaryGroup.trim().toLowerCase();
}

export interface ReleaseDiscKeyInput {
  rawAlbum: string;
  /** Grupo/artista secundario devuelto por `getTrackGroup`. */
  groupName: string;
  /** Clave de la entidad activa en el Explorador. */
  entityKey: string;
  entityKind: GroupByField;
  catalogNumber?: string;
  singleNumberPrefix?: string | null;
  isExplicitSingleFormat?: boolean;
  isGenericAlbum: boolean;
  folder: string;
  /** Nombre base sin lado físico para singles genéricos. */
  singleBaseName: string;
}

/** Clave de agrupación de una producción (LP, 45, single…). */
export function buildReleaseDiscKey(input: ReleaseDiscKeyInput): string {
  const scope = getReleaseScope(
    input.entityKind,
    input.entityKey,
    input.groupName
  );
  const catalog = input.catalogNumber?.trim();
  if (catalog) {
    return `cat:::${catalog.toLowerCase()}:::${scope}`;
  }
  const prefix = input.singleNumberPrefix?.trim();
  if (prefix) {
    return `sgl_num:::${prefix.toLowerCase()}:::${scope}`;
  }
  const cleanAlbum = cleanSideSuffix(input.rawAlbum);
  if (input.isExplicitSingleFormat) {
    if (cleanAlbum && !input.isGenericAlbum) {
      return `sgl_rf:::${cleanAlbum.toLowerCase()}:::${scope}`;
    }
    return `sgl:::${input.folder.toLowerCase()}:::${input.singleBaseName.toLowerCase()}:::${scope}`;
  }
  if (!input.isGenericAlbum) {
    return `alb:::${input.rawAlbum.toLowerCase()}:::${scope}`;
  }
  return `sgl:::${input.folder.toLowerCase()}:::${input.singleBaseName.toLowerCase()}:::${scope}`;
}

export function getTrackGroup(
  track: AudioMetadata,
  currentArtistKey: string,
  currentGroupBy: GroupByField
): string {
  const normKey = currentArtistKey.trim().toLowerCase();
  const artists = splitMultiValue(track.artist);
  const albumArtists = splitMultiValue(track.album_artist);

  const pickOther = (primary: string[], secondary: string[]): string => {
    const primaryOther = primary.find(
      (value) => value.toLowerCase() !== normKey
    );
    if (primaryOther) return primaryOther;
    const secondaryOther = secondary.find(
      (value) => value.toLowerCase() !== normKey
    );
    if (secondaryOther) return secondaryOther;
    return primary[0] || secondary[0] || "";
  };

  if (currentGroupBy === "album_artist") {
    // Si estamos agrupados por Cantante (album_artist), el grupo está en track.artist
    return pickOther(artists, albumArtists);
  }

  if (currentGroupBy === "artist") {
    // Si estamos agrupados por Grupo (artist), el cantante o grupo secundario
    return pickOther(albumArtists, artists);
  }

  return artists[0] || albumArtists[0] || "";
}
