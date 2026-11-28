import type { LyricLine } from "../../services/lyricsService";
import {
  isAnchorLine,
  isInstrumentalLine,
  isNoteLine,
} from "../../services/lyricsService";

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

/** Tope de reserva cuando un verso no tiene fin ni duración de pista. */
export const MAX_WIPE_SECONDS = 10;

/** Separación entre el fin automático y el inicio de la siguiente línea. */
export const LINE_END_MARGIN = 0.02;

export type LineEndSource = "manual" | "auto" | "duration" | "fallback" | "none";

export interface LineEndInfo {
  /** Inicio de la siguiente línea con tiempo, sin margen. */
  next: number | null;
  /** Fin efectivo del barrido. */
  end: number | null;
  source: LineEndSource;
}

/**
 * Convierte `MM:SS.cc`, `MM:SS,cc` o segundos a segundos. Devuelve `-1` si el
 * texto no es un tiempo válido.
 */
export function parseTimestampInput(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return -1;

  const parts = trimmed.split(":");
  if (parts.length === 2) {
    const mins = parseFloat(parts[0]);
    const secs = parseFloat(parts[1].replace(",", "."));
    if (!isNaN(mins) && !isNaN(secs)) {
      return parseFloat((mins * 60 + secs).toFixed(2));
    }
    return -1;
  }
  if (parts.length > 2) return -1;

  const secs = parseFloat(trimmed.replace(",", "."));
  return !isNaN(secs) ? parseFloat(secs.toFixed(2)) : -1;
}

/**
 * Índice del ancla que cierra un verso: la primera línea sin texto que lo
 * sigue antes de la siguiente línea con contenido. Devuelve `-1` si no hay.
 */
export function findEndAnchorIndex(
  lines: LyricLine[],
  lineIndex: number
): number {
  const line = lines[lineIndex];
  if (!line || line.time < 0) return -1;

  for (let index = lineIndex + 1; index < lines.length; index++) {
    const candidate = lines[index];
    if (!isAnchorLine(candidate)) break;
    if (candidate.time > line.time) return index;
  }
  return -1;
}

/**
 * Elige el verso al que se le fija el fin: primero el que suena y, si no hay,
 * el seleccionado. Ignora anclas, notas, pasajes y líneas sin tiempo.
 */
export function resolveEndTarget(
  lines: LyricLine[],
  activeIndex: number,
  selectedIndex: number | null
): number {
  for (const index of [activeIndex, selectedIndex]) {
    if (index == null || index < 0 || index >= lines.length) continue;
    const line = lines[index];
    if (!line || line.time < 0) continue;
    if (isAnchorLine(line) || isNoteLine(line) || isInstrumentalLine(line)) {
      continue;
    }
    return index;
  }
  return -1;
}

/**
 * Resuelve el fin del barrido de cada línea:
 * 1. ancla manual entre el verso y la siguiente línea;
 * 2. siguiente línea − `LINE_END_MARGIN`;
 * 3. duración de la pista para el último verso;
 * 4. `MAX_WIPE_SECONDS` como reserva.
 */
export function getLineEndInfos(
  lines: LyricLine[],
  duration?: number | null
): LineEndInfo[] {
  return lines.map((line, index) => {
    const empty: LineEndInfo = { next: null, end: null, source: "none" };
    if (!line || line.time < 0 || isAnchorLine(line)) return empty;

    let next: number | null = null;
    for (let cursor = index + 1; cursor < lines.length; cursor++) {
      const candidate = lines[cursor];
      if (isAnchorLine(candidate)) continue;
      if (candidate.time > line.time) {
        next = candidate.time;
        break;
      }
    }

    const anchorIndex = findEndAnchorIndex(lines, index);
    if (anchorIndex >= 0) {
      return { next, end: lines[anchorIndex].time, source: "manual" };
    }
    if (next != null) {
      return {
        next,
        end: Math.max(line.time + 0.01, next - LINE_END_MARGIN),
        source: "auto",
      };
    }
    if (duration != null && duration > line.time) {
      return { next, end: duration, source: "duration" };
    }
    return { next, end: line.time + MAX_WIPE_SECONDS, source: "fallback" };
  });
}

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
 * Si no hay fin válido se usa `MAX_WIPE_SECONDS` como reserva.
 */
export function getWipeProgress(
  time: number,
  start: number,
  end?: number | null
): number {
  if (start < 0) return 0;
  const effectiveEnd =
    end != null && end > start ? end : start + MAX_WIPE_SECONDS;
  const span = effectiveEnd - start;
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
