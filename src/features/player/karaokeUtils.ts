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
