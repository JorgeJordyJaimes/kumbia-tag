import type { LyricLine, LyricsResult } from "../../services/lyricsService";

/** Tiempo centesimal: redondea a dos decimales para no arrastrar ruido binario. */
function roundToHundredths(time: number): number {
  return Math.round(time * 100) / 100;
}

function cloneLines(lines: LyricLine[]): LyricLine[] {
  return lines.map((line) => ({ ...line }));
}

/**
 * Prepara las líneas de la sesión. Una letra plana (`synced: false`) llega con
 * tiempos sintéticos de `parseLrc`; el estudio los descarta para no presentar
 * como sincronizado algo que no lo está.
 */
export function loadCalibrationLines(lyrics: LyricsResult | null): LyricLine[] {
  if (!lyrics) return [];
  if (lyrics.synced === false) {
    return lyrics.lines.map((line) => ({ ...line, time: -1 }));
  }
  return cloneLines(lyrics.lines);
}

/** Cambia solo el texto de la línea indicada; tiempo, tipo y estrofa se conservan. */
export function updateLineText(
  lines: LyricLine[],
  index: number,
  text: string
): LyricLine[] {
  return lines.map((line, i) => (i === index ? { ...line, text } : { ...line }));
}

/** Añade una línea vacía justo después de `index`, sin tocar los tiempos ajenos. */
export function insertLineAfter(lines: LyricLine[], index: number): LyricLine[] {
  const next = cloneLines(lines);
  next.splice(index + 1, 0, { time: -1, text: "" });
  return next;
}

/** Elimina la línea indicada; el resto conserva su tiempo. */
export function removeLineAt(lines: LyricLine[], index: number): LyricLine[] {
  return lines.filter((_, i) => i !== index).map((line) => ({ ...line }));
}

/**
 * Marca el tiempo de una línea con resolución de centésimas. Con
 * `overwrite: false` (Enter al escribir) nunca pisa un tiempo ya existente.
 */
export function stampLine(
  lines: LyricLine[],
  index: number,
  time: number,
  overwrite: boolean
): LyricLine[] {
  const next = cloneLines(lines);
  const target = next[index];
  if (!target) return next;
  if (!overwrite && target.time >= 0) return next;

  target.time = roundToHundredths(Math.max(0, time));
  return next;
}

/**
 * Suma `delta` segundos al tiempo de la línea. Si la línea no tiene tiempo, usa
 * `fallbackTime` (el tiempo actual del transporte) cuando se proporciona; sin
 * él, la línea sigue sin marcar.
 */
export function nudgeLine(
  lines: LyricLine[],
  index: number,
  delta: number,
  fallbackTime?: number
): LyricLine[] {
  const next = cloneLines(lines);
  const target = next[index];
  if (!target) return next;

  let base = target.time;
  if (base < 0) {
    if (fallbackTime === undefined || fallbackTime < 0) return next;
    base = fallbackTime;
  }

  target.time = roundToHundredths(Math.max(0, base + delta));
  return next;
}

/** Devuelve la línea a "sin marcar" (`time: -1`). */
export function clearLineTime(lines: LyricLine[], index: number): LyricLine[] {
  const next = cloneLines(lines);
  const target = next[index];
  if (!target) return next;

  target.time = -1;
  return next;
}

/** Primer índice sin marcar después de `from`, o `-1` si ya no queda ninguno. */
export function getNextUnmarkedIndex(lines: LyricLine[], from: number): number {
  for (let i = from + 1; i < lines.length; i++) {
    if (lines[i].time < 0) return i;
  }
  return -1;
}

/** Chip de tiempo del estudio: `MM:SS.cc`, o `--:--.--` si la línea no tiene tiempo. */
export function formatCalibrationTimestamp(time: number): string {
  if (time < 0) return "--:--.--";

  const total = Math.max(0, time);
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  const hundredths = Math.floor((total % 1) * 100);

  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(minutes)}:${pad(seconds)}.${pad(hundredths)}`;
}
