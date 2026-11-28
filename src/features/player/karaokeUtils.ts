export type KaraokeStageMode = "normal" | "edit" | "tap_record";

/**
 * Formatea segundos como `MM:SS.cc` para la edición fina de timestamps.
 */
export function formatMmSsCc(totalSec: number): string {
  if (totalSec < 0 || isNaN(totalSec)) return "--:--.--";
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((totalSec % 1) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

/**
 * Formatea segundos como `MM:SS` para cabeceras de estrofa y pasajes.
 */
export function formatArchiveTimestamp(totalSec: number): string {
  if (totalSec < 0 || isNaN(totalSec)) return "--:--";
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface InstrumentalTimelineState {
  progress: number;
  barScale: number;
  remaining: number;
  showCountdown: boolean;
  filledDots: number;
  countdownLabel: number;
  remainingLabel: string;
}

/** Escala de la barra instrumental: 1 = llena, 0 = vacía. */
export function getInstrumentalBarScale(
  time: number,
  startTime: number,
  endTime: number
): number {
  const duration = endTime - startTime;
  if (duration <= 0) return 1;
  const progress = Math.min(1, Math.max(0, (time - startTime) / duration));
  return 1 - progress;
}

/**
 * Estado visual del pasaje instrumental: barra, cuenta de entrada y puntos.
 * La cuenta solo aparece en los últimos 3 s y si el pasaje dura al menos 4 s.
 */
export function getInstrumentalTimelineState(
  currentTime: number,
  startTime: number,
  endTime: number,
  countdownSeconds = 3
): InstrumentalTimelineState {
  const duration = endTime - startTime;
  const progress = duration > 0
    ? Math.min(1, Math.max(0, (currentTime - startTime) / duration))
    : 0;
  const remaining = Math.max(0, endTime - currentTime);
  const showCountdown =
    duration >= 4 &&
    remaining > 0 &&
    remaining <= countdownSeconds;
  // Los puntos y la etiqueta comparten el mismo reloj (segundos restantes
  // redondeados hacia arriba) para que drenen juntos, sin desfases.
  const countdownLabel = Math.max(1, Math.ceil(remaining));
  const filledDots = Math.min(3, countdownLabel);

  return {
    progress,
    barScale: 1 - progress,
    remaining,
    showCountdown,
    filledDots,
    countdownLabel,
    remainingLabel: `${Math.max(0, Math.ceil(remaining))} s`,
  };
}

/** Tope del barrido cuando la línea no tiene un fin cercano. */
export const MAX_WIPE_SECONDS = 10;

export interface WipeSegment {
  text: string;
  /** Índice del primer carácter del segmento en el texto original. */
  start: number;
  /** Índice exclusivo del último carácter del segmento. */
  end: number;
  isSpace: boolean;
}

/**
 * Divide el texto en palabras y espacios, conservando su posición original.
 * Permite pintar una línea partida en varias filas en orden de lectura.
 */
export function splitWipeSegments(text: string): WipeSegment[] {
  const segments: WipeSegment[] = [];
  const pattern = /\S+|\s+/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const segment = match[0];
    segments.push({
      text: segment,
      start: match.index,
      end: match.index + segment.length,
      isSpace: /^\s+$/.test(segment),
    });
  }
  return segments;
}

/**
 * Progreso del barrido entre el inicio y el fin efectivo del verso, en `0..1`.
 * Sin fin válido, o con un silencio más largo que `MAX_WIPE_SECONDS`, se usa
 * el tope para que el borde no se arrastre por el pasaje instrumental.
 */
export function getWipeProgress(
  time: number,
  start: number,
  end?: number | null
): number {
  if (start < 0) return 0;
  const cappedEnd =
    end != null && end > start
      ? Math.min(end, start + MAX_WIPE_SECONDS)
      : start + MAX_WIPE_SECONDS;
  const span = cappedEnd - start;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (time - start) / span));
}

/** Fracción pintada de una palabra para el progreso global del verso. */
export function getSegmentFill(
  progress: number,
  segment: Pick<WipeSegment, "start" | "end" | "isSpace">,
  totalLength: number
): number {
  if (
    segment.isSpace ||
    segment.end <= segment.start ||
    totalLength <= 0
  ) {
    return 0;
  }
  const painted = progress * totalLength;
  return Math.min(
    1,
    Math.max(0, (painted - segment.start) / (segment.end - segment.start))
  );
}
