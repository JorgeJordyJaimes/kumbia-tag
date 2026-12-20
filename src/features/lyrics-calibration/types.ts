import type { AudioMetadata } from "../../types";
import type { LyricLine } from "../../services/lyricsService";

/** Modo de trabajo del estudio: escribir letra, marcar tiempos o ajuste fino. */
export type CalibrationMode = "text" | "sync" | "fine";

/** Dónde vive el estudio: incrustado en la ventana principal o en ventana propia. */
export type CalibrationHost = "integrated" | "window";

/** Entrada de la cola de calibración: una pista y si ya tiene letra. */
export interface CalibrationQueueItem {
  path: string;
  title: string;
  artist: string;
  hasLyrics: boolean;
  durationSecs?: number;
}

/** Estado de reproducción del transporte del estudio. */
export interface CalibrationPlaybackState {
  currentTime: number;
  rate: number;
  loop: { start: number; end: number } | null;
}

/** Todo lo que compone la sesión abierta en el estudio. */
export interface CalibrationSession {
  queue: CalibrationQueueItem[];
  index: number;
  track: AudioMetadata;
  lines: LyricLine[];
  mode: CalibrationMode;
  activeLineIndex: number;
  playback: CalibrationPlaybackState;
}

/** Contrato que el workspace usa para reproducir sin conocer el motor de audio. */
export interface CalibrationTransport {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  play(): void;
  pause(): void;
  seek(time: number): void;
  setRate?(rate: number): void;
  /** Detiene la reproducción y vuelve al inicio de la pista. */
  stop?(): void;
  /** Ajusta el volumen del audio del estudio (0 a 1). */
  setVolume?(volume: number): void;
}
