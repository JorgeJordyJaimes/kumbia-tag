import type { AudioMetadata, MetadataUpdate } from "../../types";

export interface CopiedTrackSnapshot {
  metadata: AudioMetadata;
  coverBase64: string | null;
}

export interface TagPasteOptions {
  includeBasic: boolean;
  includeDj: boolean;
  includeCover: boolean;
  includeLyrics: boolean;
  includePhonographic: boolean;
  clearEmptyFields: boolean;
}

export const DEFAULT_TAG_PASTE_OPTIONS: TagPasteOptions = {
  includeBasic: true,
  includeDj: true,
  includeCover: true,
  includeLyrics: true,
  includePhonographic: true,
  clearEmptyFields: true,
};

export type ClipboardSortMode = "table" | "filename" | "track_number";

const naturalCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

/**
 * Ordena una lista de pistas según el criterio seleccionado para el emparejamiento 1 a 1.
 */
export function sortItemsForClipboard<T>(
  items: T[],
  getMeta: (item: T) => AudioMetadata,
  mode: ClipboardSortMode,
  tableOrderPaths?: string[]
): T[] {
  const copy = [...items];

  if (mode === "table" && tableOrderPaths && tableOrderPaths.length > 0) {
    const orderIndex = new Map<string, number>();
    tableOrderPaths.forEach((p, idx) => orderIndex.set(p, idx));
    return copy.sort((a, b) => {
      const idxA = orderIndex.get(getMeta(a).path) ?? Number.MAX_SAFE_INTEGER;
      const idxB = orderIndex.get(getMeta(b).path) ?? Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;
      return naturalCollator.compare(getMeta(a).filename, getMeta(b).filename);
    });
  }

  if (mode === "track_number") {
    return copy.sort((a, b) => {
      const ma = getMeta(a);
      const mb = getMeta(b);
      const numA = ma.track_number ?? Number.MAX_SAFE_INTEGER;
      const numB = mb.track_number ?? Number.MAX_SAFE_INTEGER;
      if (numA !== numB) return numA - numB;
      return naturalCollator.compare(ma.filename, mb.filename);
    });
  }

  return copy.sort((a, b) =>
    naturalCollator.compare(getMeta(a).filename, getMeta(b).filename)
  );
}

/**
 * Mueve un elemento de una posición a otra dentro de una lista inmutable.
 */
export function reorderItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= items.length ||
    toIndex < 0 ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Construye el `MetadataUpdate` completo para pegar las etiquetas de una pista origen
 * sobre una pista destino (por ejemplo MP3 -> FLAC/WAV) preservando el orden 1 a 1.
 */
export function buildPasteUpdateForPair(
  source: CopiedTrackSnapshot,
  targetPath: string,
  options: TagPasteOptions
): MetadataUpdate {
  const src = source.metadata;
  const clear = options.clearEmptyFields;
  const update: MetadataUpdate = { path: targetPath };

  if (options.includeBasic) {
    const strOrClear = (val?: string) => (val !== undefined && val !== "" ? val : clear ? "" : undefined);
    const numOrClear = (val?: number) => (val !== undefined && val > 0 ? val : clear ? 0 : undefined);

    assignIfDefined(update, "title", strOrClear(src.title));
    assignIfDefined(update, "artist", strOrClear(src.artist));
    assignIfDefined(update, "album", strOrClear(src.album));
    assignIfDefined(update, "album_artist", strOrClear(src.album_artist));
    assignIfDefined(update, "year", numOrClear(src.year));
    assignIfDefined(update, "genre", strOrClear(src.genre));
    assignIfDefined(update, "track_number", numOrClear(src.track_number));
    assignIfDefined(update, "total_tracks", numOrClear(src.total_tracks));
    assignIfDefined(update, "disc_number", numOrClear(src.disc_number));
    assignIfDefined(update, "total_discs", numOrClear(src.total_discs));
    assignIfDefined(update, "comment", strOrClear(src.comment));
    assignIfDefined(update, "catalog_number", strOrClear(src.catalog_number));
    assignIfDefined(update, "composer", strOrClear(src.composer));
    assignIfDefined(update, "conductor", strOrClear(src.conductor));
    assignIfDefined(update, "publisher", strOrClear(src.publisher));
  }

  if (options.includeDj) {
    if (src.bpm !== undefined && src.bpm > 0) {
      update.bpm = src.bpm;
    } else if (clear) {
      update.bpm = 0;
    }

    if (src.initial_key !== undefined && src.initial_key.trim() !== "") {
      update.initial_key = src.initial_key;
    } else if (clear) {
      update.initial_key = "";
    }

    if (src.energy_level !== undefined && src.energy_level > 0) {
      update.energy_level = src.energy_level;
    } else if (clear) {
      update.energy_level = 0;
    }
  }

  if (options.includeCover) {
    if (source.coverBase64) {
      update.cover_bytes_base64 = source.coverBase64;
    } else if (clear) {
      update.cover_bytes_base64 = "REMOVE";
    }
  }

  if (options.includeLyrics) {
    if (src.lyrics !== undefined && src.lyrics.trim() !== "") {
      update.lyrics = src.lyrics;
    } else if (clear) {
      update.lyrics = "";
    }
  }

  if (options.includePhonographic) {
    const strOrClear = (val?: string) => (val !== undefined && val !== "" ? val : clear ? "" : undefined);
    const boolOrClear = (val?: boolean) => (val !== undefined ? val : clear ? false : undefined);

    assignIfDefined(update, "release_format", strOrClear(src.release_format));
    assignIfDefined(update, "physical_side", strOrClear(src.physical_side));
    assignIfDefined(update, "vocal_lead", strOrClear(src.vocal_lead));
    assignIfDefined(update, "real_composer", strOrClear(src.real_composer));
    assignIfDefined(update, "support_credit", strOrClear(src.support_credit));
    assignIfDefined(update, "is_compilation", boolOrClear(src.is_compilation));
    assignIfDefined(update, "is_various_artists", boolOrClear(src.is_various_artists));
    assignIfDefined(update, "is_split_release", boolOrClear(src.is_split_release));
    assignIfDefined(update, "is_reissue", boolOrClear(src.is_reissue));
    assignIfDefined(update, "original_release_catalog", strOrClear(src.original_release_catalog));
    assignIfDefined(update, "is_medley", boolOrClear(src.is_medley));
    assignIfDefined(update, "is_45_only", boolOrClear(src.is_45_only));
    assignIfDefined(update, "is_included_in_lp", boolOrClear(src.is_included_in_lp));
    assignIfDefined(update, "is_extracted_from_lp", boolOrClear(src.is_extracted_from_lp));
    assignIfDefined(update, "related_lp_catalog", strOrClear(src.related_lp_catalog));
    assignIfDefined(update, "is_unreleased_recording", boolOrClear(src.is_unreleased_recording));
    assignIfDefined(update, "origin_45_catalog", strOrClear(src.origin_45_catalog));
    assignIfDefined(update, "agent_notes", strOrClear(src.agent_notes));
  }

  return update;
}

function assignIfDefined<K extends keyof MetadataUpdate>(
  target: MetadataUpdate,
  key: K,
  val: MetadataUpdate[K] | undefined
) {
  if (val !== undefined) {
    target[key] = val;
  }
}

/**
 * Empareja en orden las pistas origen y destino hasta el mínimo común de ambas listas.
 */
export function buildBatchPasteUpdates(
  sources: CopiedTrackSnapshot[],
  targets: AudioMetadata[],
  options: TagPasteOptions
): MetadataUpdate[] {
  const pairCount = Math.min(sources.length, targets.length);
  const updates: MetadataUpdate[] = [];
  for (let i = 0; i < pairCount; i++) {
    updates.push(buildPasteUpdateForPair(sources[i], targets[i].path, options));
  }
  return updates;
}
