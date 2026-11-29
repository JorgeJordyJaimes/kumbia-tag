import type { AudioMetadata } from "../../types";
import type { CalibrationQueueItem } from "./types";

interface BuildCalibrationQueueInput {
  tracks: AudioMetadata[];
  visiblePaths?: string[];
  selectedPaths?: Set<string>;
  currentPath?: string;
}

/** Elige la lista de rutas: selección, luego visibles, luego toda la biblioteca. */
function pickPaths(input: BuildCalibrationQueueInput): string[] {
  const selected = input.selectedPaths ? Array.from(input.selectedPaths) : [];
  if (selected.length > 0) return selected;

  const visible = input.visiblePaths ?? [];
  if (visible.length > 0) return visible;

  return input.tracks.map((track) => track.path);
}

/** Construye la cola del estudio sin cargar letras ni tocar el disco. */
export function buildCalibrationQueue(input: BuildCalibrationQueueInput): {
  queue: CalibrationQueueItem[];
  startIndex: number;
} {
  const byPath = new Map(input.tracks.map((track) => [track.path, track]));

  const queue = pickPaths(input)
    .map((path) => byPath.get(path))
    .filter((track): track is AudioMetadata => Boolean(track))
    .map((track) => ({
      path: track.path,
      title: track.title || track.filename,
      artist: track.album_artist || track.artist || "",
      hasLyrics: Boolean(track.has_lyrics || track.lyrics?.trim()),
      durationSecs: track.duration_secs || 0,
    }));

  const startIndex = input.currentPath
    ? queue.findIndex((item) => item.path === input.currentPath)
    : -1;

  return { queue, startIndex: startIndex >= 0 ? startIndex : 0 };
}

/** Avanza el índice de la cola sin salirse de los extremos. */
export function moveQueueIndex(index: number, length: number, delta: number): number {
  if (length <= 0) return -1;
  const next = index + delta;
  return Math.min(Math.max(next, 0), length - 1);
}
