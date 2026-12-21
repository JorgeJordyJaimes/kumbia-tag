import type { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";
import type { GroupByField } from "../../types/explorer";

/** Criterios de agrupación que describen el contexto musical de una pista. */
export type TrackContextField = "album" | "artist" | "album_artist";

export interface TrackContextOption {
  field: TrackContextField;
  label: "Álbum" | "Grupo" | "Cantante";
  value: string;
}

/**
 * Contextos navegables de una pista, en orden de cercanía: Álbum → Grupo →
 * Cantante. Los valores usan la misma convención que `getTrackGroupValues`
 * (el primer valor si el campo trae varios separados por `;`).
 */
export function getTrackContextOptions(
  track: AudioMetadata | null | undefined
): TrackContextOption[] {
  if (!track) return [];

  const options: TrackContextOption[] = [];

  const album = track.album?.trim();
  if (album) options.push({ field: "album", label: "Álbum", value: album });

  const group = splitMultiValue(track.artist)[0];
  if (group) options.push({ field: "artist", label: "Grupo", value: group });

  const singer = splitMultiValue(track.album_artist)[0];
  if (singer) {
    options.push({ field: "album_artist", label: "Cantante", value: singer });
  }

  return options;
}

/** Contexto por defecto al entrar desde una pista: su álbum si existe. */
export function getDefaultTrackContext(
  track: AudioMetadata | null | undefined
): TrackContextOption | null {
  return getTrackContextOptions(track)[0] ?? null;
}

/** `true` si el Explorador ya está mostrando ese contexto exacto. */
export function isTrackContextActive(
  option: TrackContextOption,
  groupBy: GroupByField,
  activeEntityKey: string | null | undefined,
  isGenreCollection = false
): boolean {
  if (isGenreCollection) return false;
  return groupBy === option.field && activeEntityKey === option.value;
}
