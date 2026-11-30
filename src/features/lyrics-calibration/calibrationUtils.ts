import type { LyricLine, LyricLineKind, LyricsResult } from "../../services/lyricsService";
import { isAnchorLine } from "../../services/lyricsService";
import { formatTimeMmSsCc } from "../../lib/timeFormat";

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
    return lyrics.lines.map((line) => ({
      ...line,
      time: -1,
      endTime: undefined,
    }));
  }

  // El LRC representa el fin de una línea como un ancla de tiempo sin texto.
  // El estudio lo pliega en `endTime` para que cada fila tenga su inicio y su
  // final juntos; al guardar se vuelve a escribir el ancla.
  const result: LyricLine[] = [];
  for (const line of lyrics.lines) {
    if (isAnchorLine(line) && result.length > 0) {
      const previous = result[result.length - 1];
      if (!isAnchorLine(previous) && previous.time >= 0 && line.time >= previous.time) {
        previous.endTime = line.time;
        continue;
      }
    }
    result.push({ ...line });
  }
  return result;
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

/**
 * Inserta un marcador (♪ pasaje o ♫ nota) inmediatamente debajo de la línea
 * indicada, sin reordenar ni sobrescribir el resto de la letra.
 */
export function insertMarkerAfter(
  lines: LyricLine[],
  index: number,
  kind: Extract<LyricLineKind, "instrumental" | "note">,
  time: number
): LyricLine[] {
  const next = cloneLines(lines);
  next.splice(index + 1, 0, {
    time: roundToHundredths(Math.max(0, time)),
    text: kind === "instrumental" ? "♪" : "♫",
    kind,
    isStanzaStart: false,
  });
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
  if (target.endTime !== undefined && target.endTime < target.time) {
    target.endTime = undefined;
  }
  return next;
}

/**
 * Marca el final de una línea. Solo tiene sentido si la línea ya tiene un
 * inicio; un final anterior al inicio se rechaza para no corromper el LRC.
 */
export function stampEndLine(
  lines: LyricLine[],
  index: number,
  time: number
): LyricLine[] {
  const next = cloneLines(lines);
  const target = next[index];
  if (!target || target.time < 0 || !Number.isFinite(time) || time < target.time) {
    return next;
  }

  target.endTime = roundToHundredths(Math.max(target.time, time));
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
  if (target.endTime !== undefined && target.endTime < target.time) {
    target.endTime = undefined;
  }
  return next;
}

/** Devuelve la línea a "sin marcar": borra inicio y final. */
export function clearLineTime(lines: LyricLine[], index: number): LyricLine[] {
  const next = cloneLines(lines);
  const target = next[index];
  if (!target) return next;

  target.time = -1;
  target.endTime = undefined;
  return next;
}

/** Borra todas las marcas de inicio y final, conservando texto y estructura. */
export function clearAllLineTimes(lines: LyricLine[]): LyricLine[] {
  return lines.map((line) => ({
    ...line,
    time: -1,
    endTime: undefined,
  }));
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
  return formatTimeMmSsCc(time);
}
