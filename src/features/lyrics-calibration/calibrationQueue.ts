import type { AudioMetadata } from "../../types";
import { isSamePath } from "../../lib/pathMatch";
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
    ? queue.findIndex((item) => isSamePath(item.path, input.currentPath))
    : -1;

  return { queue, startIndex: startIndex >= 0 ? startIndex : 0 };
}

/**
 * Ventana de la cola alrededor de la pista actual. Devuelve índices
 * `[start, end)` y nunca renderiza más de `radius * 2 + 1` entradas; cerca de
 * los extremos desplaza la ventana para mantener el tamaño.
 */
export function getQueueWindow(
  index: number,
  length: number,
  radius = 6
): { start: number; end: number } {
  if (length <= 0) return { start: 0, end: 0 };

  const safeIndex = Math.min(Math.max(index, 0), length - 1);
  const size = Math.min(length, radius * 2 + 1);
  const start = Math.min(Math.max(0, safeIndex - radius), length - size);
  return { start, end: start + size };
}

/** Avanza el índice de la cola sin salirse de los extremos. */
export function moveQueueIndex(index: number, length: number, delta: number): number {
  if (length <= 0) return -1;
  const next = index + delta;
  return Math.min(Math.max(next, 0), length - 1);
}
