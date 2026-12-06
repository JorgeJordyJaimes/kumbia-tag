import type { AudioMetadata } from "../../types";
import { ipc } from "../../lib/ipc";
import {
  parseLrc,
  parseLrcNative,
  type LyricsResult,
} from "../../services/lyricsService";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { isSamePath } from "../../lib/pathMatch";
import { buildCalibrationQueue } from "./calibrationQueue";
import { focusCalibrationWindowIfOpen } from "./calibrationWindow";
import { loadCalibrationLines } from "./calibrationUtils";
import type {
  CalibrationMode,
  CalibrationQueueItem,
  CalibrationSession,
} from "./types";

export interface OpenCalibrationOptions {
  tracks: AudioMetadata[];
  visiblePaths?: string[];
  selectedPaths?: Set<string>;
  currentPath?: string;
  initialLyrics?: string;
  track?: AudioMetadata;
  mode?: CalibrationMode;
}

/**
 * Elige el modo al abrir el estudio según la letra disponible: sin letra se
 * escribe texto, con letra plana se marcan tiempos y con letra ya sincronizada
 * se ajusta al milímetro.
 */
export function chooseCalibrationMode(lyrics: LyricsResult | null): CalibrationMode {
  if (!lyrics || lyrics.lines.length === 0) return "text";
  if (lyrics.synced === false) return "sync";
  return "fine";
}

/** Lee la letra guardada en las etiquetas del archivo; `null` si no tiene o falla el IPC. */
async function readTrackLyrics(path: string): Promise<string | null> {
  try {
    const metas = await ipc.tags.readTracksMetadata([path]);
    const lyrics = metas?.[0]?.lyrics;
    return lyrics && lyrics.trim() ? lyrics : null;
  } catch {
    return null;
  }
}

/**
 * Resuelve la letra de la pista: el texto que trae el punto de entrada (aunque
 * esté sin guardar en disco), la etiqueta ya leída en memoria, o una lectura
 * bajo demanda del archivo.
 */
async function resolveLyrics(
  track: AudioMetadata,
  initialLyrics?: string
): Promise<LyricsResult | null> {
  if (initialLyrics !== undefined) {
    return parseLrc(initialLyrics, track.duration_secs);
  }
  if (track.lyrics) {
    return parseLrcNative(track.lyrics, track.duration_secs);
  }

  const stored = await readTrackLyrics(track.path);
  return stored ? parseLrcNative(stored, track.duration_secs) : null;
}

function createSession(
  queue: CalibrationQueueItem[],
  index: number,
  track: AudioMetadata,
  lyrics: LyricsResult | null,
  mode: CalibrationMode
): CalibrationSession {
  return {
    queue,
    index,
    track,
    lines: loadCalibrationLines(lyrics),
    mode,
    activeLineIndex: -1,
    playback: { currentTime: 0, rate: 1, loop: null },
  };
}

/**
 * Garantiza que la pista actual esté en la cola. Si viene del reproductor pero
 * quedó fuera de las pistas visibles (filtro activo), se antepone para que el
 * índice de la sesión apunte a la misma pista que suena y la cola no muestre
 * otra resaltada.
 */
export function ensureCurrentTrackInQueue(
  queue: CalibrationQueueItem[],
  startIndex: number,
  track?: AudioMetadata | null,
  currentPath?: string
): { queue: CalibrationQueueItem[]; startIndex: number } {
  if (!track) return { queue, startIndex };

  const currentTrackPath = currentPath ?? track.path;
  const alreadyQueued = queue.some(
    (item) => isSamePath(item.path, track.path) || isSamePath(item.path, currentTrackPath)
  );
  if (alreadyQueued) return { queue, startIndex };

  const entry: CalibrationQueueItem = {
    path: track.path,
    title: track.title || track.filename,
    artist: track.album_artist || track.artist || "",
    hasLyrics: Boolean(track.has_lyrics || track.lyrics?.trim()),
    durationSecs: track.duration_secs || 0,
  };

  return { queue: [entry, ...queue], startIndex: 0 };
}

/**
 * Abre el estudio desde un punto de entrada (editor, reproductor o escenario).
 * Construye la cola, resuelve la pista y su letra, pausa el reproductor
 * principal y crea la sesión. Sin pistas no hay nada que abrir.
 */
export async function openCalibration(opts: OpenCalibrationOptions): Promise<void> {
  // Si la ventana independiente ya está abierta, se enfoca en lugar de abrir
  // una segunda sesión integrada en paralelo.
  if (await focusCalibrationWindowIfOpen()) return;

  const built = buildCalibrationQueue(opts);
  if (built.queue.length === 0) return;

  const track =
    opts.track ??
    opts.tracks.find((item) => isSamePath(item.path, built.queue[built.startIndex].path));
  if (!track) return;

  const { queue, startIndex } = ensureCurrentTrackInQueue(
    built.queue,
    built.startIndex,
    track,
    opts.currentPath
  );

  const lyrics = await resolveLyrics(track, opts.initialLyrics);
  const session = createSession(
    queue,
    startIndex,
    track,
    lyrics,
    opts.mode ?? chooseCalibrationMode(lyrics)
  );

  // El estudio usa su propio audio: el reproductor principal se detiene antes
  // de abrir para que no suenen dos pistas a la vez.
  usePlayerStore.getState().pause();
  useLyricsCalibrationStore.getState().open(session);
}

/**
 * Carga una entrada de la cola dentro del estudio abierto. Lee la metadata y la
 * letra bajo demanda; si la pista ya no existe, conserva la sesión actual.
 */
export async function loadCalibrationEntry(
  queue: CalibrationQueueItem[],
  index: number,
  mode?: CalibrationMode
): Promise<void> {
  const item = queue[index];
  if (!item) return;

  let track: AudioMetadata | null = null;
  try {
    const metas = await ipc.tags.readTracksMetadata([item.path]);
    track = metas?.[0] ?? null;
  } catch {
    track = null;
  }
  if (!track) return;

  const lyrics =
    track.lyrics && track.lyrics.trim()
      ? await parseLrcNative(track.lyrics, track.duration_secs)
      : null;
  const session = createSession(
    queue,
    index,
    track,
    lyrics,
    mode ?? chooseCalibrationMode(lyrics)
  );

  const store = useLyricsCalibrationStore.getState();
  if (store.isOpen) {
    store.replaceSession(session);
  } else {
    store.open(session);
  }
}
