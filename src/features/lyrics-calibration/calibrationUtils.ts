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
 * Marca el final de una línea. Puede marcarse sin inicio (flujo «solo
 * finales»); si la línea ya tiene inicio, un final anterior a él se rechaza
 * para no corromper el LRC.
 */
export function stampEndLine(
  lines: LyricLine[],
  index: number,
  time: number
): LyricLine[] {
  const next = cloneLines(lines);
  const target = next[index];
  if (!target || !Number.isFinite(time) || time < 0) {
    return next;
  }
  if (target.time >= 0 && time < target.time) {
    return next;
  }

  target.endTime = roundToHundredths(Math.max(0, time));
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

/** Separación por defecto entre el final de una línea y el inicio derivado. */
export const CLOSE_GAPS_STEP = 0.02;

/**
 * Hueco máximo que se cierra estirando el final de la línea anterior. Un hueco
 * mayor se considera una pausa o un pasaje intencional y no se toca.
 */
export const CLOSE_GAPS_MAX = 1;

/** Un extremo que `planCloseGaps` va a reescribir. */
export interface CloseGapsChange {
  /** Índice de la línea afectada. */
  index: number;
  target: "start" | "end";
  /** Valor anterior; `-1` si el extremo no estaba marcado. */
  from: number;
  /** Valor nuevo en segundos. */
  to: number;
}

/** Resultado de planificar el cierre de huecos, sin aplicar nada todavía. */
export interface CloseGapsPlan {
  lines: LyricLine[];
  changes: CloseGapsChange[];
  /** Líneas con inicio propio separadas por un hueco grande: no se tocan. */
  largeGaps: number[];
  /** Líneas que seguirían con final pero sin inicio tras aplicar el plan. */
  unresolved: number[];
}

/**
 * Deriva inicios desde los finales y cierra huecos pequeños.
 *
 * - Si la primera línea tiene final pero no inicio, su inicio pasa a `0`.
 * - Si una línea no tiene inicio y la anterior sí tiene final, recibe
 *   `final anterior + 20 ms` (flujo «solo finales»).
 * - Si una línea ya tiene inicio y deja un hueco de hasta 1 s, el final de la
 *   anterior se estira hasta `inicio − 20 ms` para que el karaoke no se congele.
 * - Los huecos mayores, los finales anteriores al final previo y las líneas sin
 *   final se dejan intactos y se informan.
 */
export function planCloseGaps(lines: LyricLine[]): CloseGapsPlan {
  const next = cloneLines(lines);
  const changes: CloseGapsChange[] = [];
  const largeGaps: number[] = [];

  // Las anclas no son contenido: se pliegan al cargar y no deben entrar en la
  // cadena de finales/inicios.
  const content = next
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => !isAnchorLine(line));

  const first = content[0];
  if (
    first &&
    first.line.time < 0 &&
    first.line.endTime !== undefined &&
    first.line.endTime > 0
  ) {
    first.line.time = 0;
    changes.push({ index: first.index, target: "start", from: -1, to: 0 });
  }

  for (let i = 0; i < content.length - 1; i++) {
    const current = content[i];
    const following = content[i + 1];
    const a = current.line;
    const b = following.line;
    if (a.endTime === undefined) continue;

    if (b.time < 0) {
      // Un final que no supera el final anterior no permite derivar un inicio
      // válido; se deja para que el usuario lo revise.
      if (b.endTime !== undefined && b.endTime <= a.endTime) continue;
      const to = roundToHundredths(a.endTime + CLOSE_GAPS_STEP);
      if (b.endTime !== undefined && to >= b.endTime) continue;

      b.time = to;
      changes.push({ index: following.index, target: "start", from: -1, to });
      continue;
    }

    const gap = roundToHundredths(b.time - a.endTime);
    if (gap <= CLOSE_GAPS_STEP) continue;
    if (gap > CLOSE_GAPS_MAX) {
      largeGaps.push(following.index);
      continue;
    }

    // Solo se estira un final que pertenece a una línea con inicio válido.
    if (a.time < 0) continue;
    const to = roundToHundredths(b.time - CLOSE_GAPS_STEP);
    if (to <= a.time) continue;

    const from = a.endTime;
    a.endTime = to;
    changes.push({ index: current.index, target: "end", from, to });
  }

  const unresolved = next
    .map((line, index) => ({ line, index }))
    .filter(
      ({ line }) =>
        !isAnchorLine(line) && line.time < 0 && line.endTime !== undefined
    )
    .map(({ index }) => index);

  return { lines: next, changes, largeGaps, unresolved };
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
