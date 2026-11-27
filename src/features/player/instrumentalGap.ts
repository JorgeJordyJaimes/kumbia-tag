import { findActiveLineIndex, type LyricLine } from "../../services/lyricsService";

/** Piso del hueco instrumental, en segundos (8 s). */
export const MIN_GAP_SECONDS = 8;
/** Multiplicador de la mediana para considerar un hueco instrumental. */
export const GAP_MEDIAN_MULTIPLIER = 2.5;
/** Duración de la entrada de la nota, en segundos. */
export const NOTE_ENTRY_SECONDS = 0.3;
/** Tiempo que la última línea permanece activa antes de ceder el slot a la nota. */
export const NOTE_HOLD_SECONDS = 3.5;

export interface InstrumentalGap {
  /** Índice de la línea desde la que empieza el hueco. */
  lineIndex: number;
  since: number;
  until: number;
}

export interface InstrumentalTail {
  /** Índice de la última línea sincronizada. */
  lineIndex: number;
  since: number;
}

export interface InstrumentalAnalysis {
  gaps: InstrumentalGap[];
  tail: InstrumentalTail | null;
  threshold: number;
  lastTimedIndex: number;
  timedCount: number;
}

export type KaraokeDisplayState =
  | { kind: "active"; index: number }
  | { kind: "gap"; since: number; until: number }
  | { kind: "tail"; since: number };

export interface NoteAnimationParams {
  periodMs: number;
  amplitude: number;
}

export interface NoteVisual {
  opacity: number;
  scale: number;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Deriva los huecos instrumentales y la cola de un documento ya parseado.
 * No escribe nada ni modifica las líneas: solo lee sus tiempos.
 *
 * - `threshold = max(8 s, 2.5 × mediana de distancias entre inicios)`.
 * - Un hueco existe si la distancia entre dos inicios supera el umbral.
 * - La cola existe si `duración − inicio del último verso` supera el umbral.
 * - Las líneas sin tiempo (`time < 0`) no cuentan.
 * - Si el documento no está sincronizado o hay menos de dos versos con tiempo,
 *   no hay huecos ni cola.
 */
export function analyzeInstrumentalGaps(
  lines: LyricLine[],
  duration: number,
  synced: boolean
): InstrumentalAnalysis {
  const timed: Array<{ index: number; time: number }> = [];
  lines.forEach((line, index) => {
    if (typeof line.time === "number" && line.time >= 0) {
      timed.push({ index, time: line.time });
    }
  });

  const timedCount = timed.length;
  const lastTimedIndex = timedCount > 0 ? timed[timedCount - 1].index : -1;

  if (!synced || timedCount < 2) {
    return {
      gaps: [],
      tail: null,
      threshold: MIN_GAP_SECONDS,
      lastTimedIndex,
      timedCount,
    };
  }

  const distances: number[] = [];
  for (let i = 1; i < timedCount; i++) {
    distances.push(timed[i].time - timed[i - 1].time);
  }
  const threshold = Math.max(
    MIN_GAP_SECONDS,
    GAP_MEDIAN_MULTIPLIER * median(distances)
  );

  const gaps: InstrumentalGap[] = [];
  for (let i = 1; i < timedCount; i++) {
    const delta = timed[i].time - timed[i - 1].time;
    if (delta > threshold) {
      gaps.push({
        lineIndex: timed[i - 1].index,
        since: timed[i - 1].time,
        until: timed[i].time,
      });
    }
  }

  let tail: InstrumentalTail | null = null;
  if (duration > 0) {
    const last = timed[timedCount - 1];
    if (duration - last.time > threshold) {
      tail = { lineIndex: last.index, since: last.time };
    }
  }

  return { gaps, tail, threshold, lastTimedIndex, timedCount };
}

/**
 * Estado de pantalla para un índice activo ya calculado.
 * Es la misma lógica que usa el visor para no suscribirse al reloj.
 */
export function getDisplayStateForActiveIndex(
  activeIndex: number,
  analysis: InstrumentalAnalysis,
  synced: boolean
): KaraokeDisplayState {
  if (!synced || analysis.timedCount < 2 || activeIndex < 0) {
    return { kind: "active", index: activeIndex };
  }

  const gap = analysis.gaps.find((item) => item.lineIndex === activeIndex);
  if (gap) {
    return { kind: "gap", since: gap.since, until: gap.until };
  }

  if (analysis.tail && analysis.tail.lineIndex === activeIndex) {
    return { kind: "tail", since: analysis.tail.since };
  }

  return { kind: "active", index: activeIndex };
}

/**
 * Estado de pantalla para un instante `t` (segundos). Función pura:
 * el mismo `t` y el mismo documento producen siempre el mismo estado.
 */
export function getDisplayState(
  t: number,
  lines: LyricLine[],
  duration: number,
  synced: boolean
): KaraokeDisplayState {
  const analysis = analyzeInstrumentalGaps(lines, duration, synced);
  const activeIndex = findActiveLineIndex(lines, t);
  return getDisplayStateForActiveIndex(activeIndex, analysis, synced);
}

/**
 * Indica si la nota debe ocupar ya el slot activo. La última línea conserva
 * el foco durante `hold` segundos antes de cederlo, para que no se pierda la
 * frase final de la canción.
 */
export function isNoteVisible(
  t: number,
  state: KaraokeDisplayState,
  hold = NOTE_HOLD_SECONDS
): boolean {
  if (state.kind === "gap") {
    return t >= state.since + hold && t < state.until;
  }
  if (state.kind === "tail") {
    return t >= state.since + hold;
  }
  return false;
}

/**
 * Parámetros del latido. Sin BPM válido usa 4 s y amplitud 0.04.
 * Un BPM válido está entre 0 y 300.
 */
export function getNoteAnimationParams(
  bpm?: number | null
): NoteAnimationParams {
  const valid =
    typeof bpm === "number" && Number.isFinite(bpm) && bpm > 0 && bpm <= 300;
  return valid
    ? { periodMs: 60000 / bpm, amplitude: 0.06 }
    : { periodMs: 4000, amplitude: 0.04 };
}

const easeOutCubic = (progress: number) => 1 - Math.pow(1 - progress, 3);

/**
 * Escala y opacidad de la nota para un instante de la canción.
 * La entrada ocupa los primeros 300 ms desde `since`; después late con una
 * seno de período `60000 / BPM`. Es determinista: no usa el reloj del sistema.
 */
export function getNoteVisual(
  songTime: number,
  since: number,
  bpm?: number | null
): NoteVisual {
  const { periodMs, amplitude } = getNoteAnimationParams(bpm);
  const periodSeconds = periodMs / 1000;
  const elapsed = Math.max(0, songTime - since);

  const entryProgress = Math.min(1, elapsed / NOTE_ENTRY_SECONDS);
  const entryEase = easeOutCubic(entryProgress);
  const entryScale = 0.85 + 0.15 * entryEase;

  const phase = (elapsed % periodSeconds) / periodSeconds;
  const beat = 1 + amplitude * 0.5 * (1 - Math.cos(2 * Math.PI * phase));

  return {
    opacity: entryEase,
    scale: entryScale * beat,
  };
}
