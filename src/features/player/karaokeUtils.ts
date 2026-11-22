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
