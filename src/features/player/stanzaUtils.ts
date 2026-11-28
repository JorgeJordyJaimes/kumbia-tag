import {
  isAnchorLine,
  isInstrumentalLine,
  isNoteLine,
  type LyricLine,
} from "../../services/lyricsService";

export interface Stanza {
  /** Índice 0-based dentro de la canción. */
  index: number;
  lines: LyricLine[];
  startLineIndex: number;
  endLineIndex: number;
  /** Primer tiempo válido de la estrofa, o -1 si no tiene tiempos. */
  startTime: number;
  /** Inicio de la siguiente estrofa, o null si es la última. */
  endTime: number | null;
  isInstrumental: boolean;
  hasExplicitStart: boolean;
}

export interface StanzaGrouping {
  stanzas: Stanza[];
  /** Mapa línea → índice de estrofa. Longitud igual a `lines`. */
  lineToStanza: number[];
}

export interface StanzaGroupingOptions {
  maxStanzaLines?: number;
  gapMultiplier?: number;
  minGapSeconds?: number;
}

const MAX_STANZA_LINES = 6;
const GAP_MULTIPLIER = 2.5;
const MIN_GAP_SECONDS = 5.0;

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function hasExplicitStanzaStarts(lines: LyricLine[]): boolean {
  return lines.some(
    (line) =>
      line.isStanzaStart === true &&
      !isAnchorLine(line) &&
      !isNoteLine(line)
  );
}

/**
 * Divide una estrofa demasiado larga por su mayor hueco interno.
 * Solo cuentan como contenido los versos e instrumentales; las anclas y las
 * notas no consumen el tope de 6 líneas.
 */
function splitLongGroup(
  group: number[],
  lines: LyricLine[],
  output: number[][],
  maxStanzaLines: number
): void {
  const content = group
    .map((lineIndex, position) => ({ lineIndex, position }))
    .filter(({ lineIndex }) => {
      const line = lines[lineIndex];
      return !isAnchorLine(line) && !isNoteLine(line);
    });

  if (content.length <= maxStanzaLines) {
    output.push(group);
    return;
  }

  let bestGap = -1;
  let bestSplit = -1;

  // No partir en un hueco que deje una sola línea a un lado: el corte debe
  // repartir el contenido en dos bloques con al menos dos versos cada uno.
  for (let i = 2; i <= content.length - 2; i++) {
    const prev = lines[content[i - 1].lineIndex];
    const next = lines[content[i].lineIndex];
    if (prev.time >= 0 && next.time >= 0) {
      const gap = next.time - prev.time;
      if (gap > bestGap) {
        bestGap = gap;
        bestSplit = content[i].position;
      }
    }
  }

  const fallbackSplit = content[Math.ceil(content.length / 2)].position;
  const splitAt =
    bestGap >= MIN_GAP_SECONDS &&
    bestSplit > 0 &&
    bestSplit < group.length
      ? bestSplit
      : fallbackSplit;

  if (!splitAt || splitAt <= 0 || splitAt >= group.length) {
    output.push(group);
    return;
  }

  splitLongGroup(group.slice(0, splitAt), lines, output, maxStanzaLines);
  splitLongGroup(group.slice(splitAt), lines, output, maxStanzaLines);
}

/**
 * Agrupa las líneas de una letra en estrofas.
 *
 * Reglas:
 * 1. Si hay `isStanzaStart` explícito, se respeta.
 * 2. Si no, se corta en huecos mayores que `max(gapMultiplier × mediana, minGapSeconds)`.
 * 3. Toda línea `♪` forma su propia estrofa instrumental.
 * 4. Las estrofas se limitan a `maxStanzaLines` líneas, cortando por el mayor hueco interno.
 * 5. Las líneas sin tiempo (`time < 0`) pertenecen a la estrofa anterior.
 * 6. Sin sincronización, se agrupa por cortes explícitos o en bloques de `maxStanzaLines`.
 */
export function groupStanzas(
  lines: LyricLine[],
  synced = true,
  options: StanzaGroupingOptions = {}
): StanzaGrouping {
  if (!lines || lines.length === 0) {
    return { stanzas: [], lineToStanza: [] };
  }

  const maxStanzaLines = options.maxStanzaLines ?? MAX_STANZA_LINES;
  const gapMultiplier = options.gapMultiplier ?? GAP_MULTIPLIER;
  const minGapSeconds = options.minGapSeconds ?? MIN_GAP_SECONDS;

  const explicit = hasExplicitStanzaStarts(lines);
  const groups: number[][] = [];
  let current: number[] = [];

  const pushCurrent = () => {
    if (current.length > 0) {
      groups.push(current);
      current = [];
    }
  };

  // Calcular el umbral de pausa solo cuando hace falta la heurística.
  const gaps: number[] = [];
  if (synced && !explicit) {
    let previousTimedIndex = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time < 0) continue;
      if (isAnchorLine(lines[i]) || isNoteLine(lines[i])) continue;
      if (previousTimedIndex >= 0) {
        const gap = lines[i].time - lines[previousTimedIndex].time;
        if (gap > 0) gaps.push(gap);
      }
      previousTimedIndex = i;
    }
  }
  const threshold = Math.max(gapMultiplier * median(gaps), minGapSeconds);

  let lastTimedTime = -1;
  let instrumentalOpen = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Las anclas de tiempo se conservan en el grupo para no romper los
    // índices, pero no cuentan como contenido ni disparan cortes.
    if (isAnchorLine(line)) {
      current.push(i);
      continue;
    }

    // Cada pasaje instrumental es su propio bloque. Las líneas sin tiempo
    // que lo siguen se quedan dentro del pasaje hasta que entra una línea cantada.
    if (isInstrumentalLine(line)) {
      pushCurrent();
      current.push(i);
      instrumentalOpen = true;
      if (line.time >= 0) lastTimedTime = line.time;
      continue;
    }

    if (instrumentalOpen) {
      if (line.time < 0) {
        current.push(i);
        continue;
      }
      pushCurrent();
      instrumentalOpen = false;
    }

    const contentCount = current.filter((index) => {
      const currentLine = lines[index];
      return !isAnchorLine(currentLine) && !isNoteLine(currentLine);
    }).length;

    const explicitCut =
      explicit &&
      line.isStanzaStart === true &&
      !isNoteLine(line) &&
      current.length > 0;
    const chunkCut = !synced && !explicit && contentCount >= maxStanzaLines;
    const gapCut =
      synced &&
      !explicit &&
      !isNoteLine(line) &&
      !isInstrumentalLine(line) &&
      line.time >= 0 &&
      lastTimedTime >= 0 &&
      line.time - lastTimedTime > threshold &&
      current.length > 0;

    if (explicitCut || chunkCut || gapCut) {
      pushCurrent();
    }

    current.push(i);
    if (line.time >= 0) lastTimedTime = line.time;
  }
  pushCurrent();

  const splitGroups: number[][] = [];
  for (const group of groups) {
    splitLongGroup(group, lines, splitGroups, maxStanzaLines);
  }

  const lineToStanza: number[] = new Array(lines.length).fill(-1);
  const stanzas: Stanza[] = splitGroups.map((group, stanzaIndex) => {
    group.forEach((lineIndex) => {
      lineToStanza[lineIndex] = stanzaIndex;
    });

    const startLineIndex = group[0];
    const endLineIndex = group[group.length - 1];
    const firstTimed = group
      .map((i) => lines[i])
      .find((line) => line.time >= 0);
    const startTime = firstTimed ? firstTimed.time : -1;

    return {
      index: stanzaIndex,
      lines: group.map((i) => lines[i]),
      startLineIndex,
      endLineIndex,
      startTime,
      endTime: null,
      isInstrumental: group.some((i) => isInstrumentalLine(lines[i])),
      hasExplicitStart:
        !isAnchorLine(lines[startLineIndex]) &&
        !isNoteLine(lines[startLineIndex]) &&
        lines[startLineIndex]?.isStanzaStart === true,
    };
  });

  for (let i = 0; i < stanzas.length; i++) {
    const next = stanzas[i + 1];
    stanzas[i].endTime =
      next && next.startTime > stanzas[i].startTime
        ? next.startTime
        : null;
  }

  return { stanzas, lineToStanza };
}

/** Devuelve la estrofa activa para un índice de línea, o -1. */
export function getStanzaIndexForLine(
  grouping: StanzaGrouping,
  lineIndex: number
): number {
  if (lineIndex < 0 || lineIndex >= grouping.lineToStanza.length) return -1;
  return grouping.lineToStanza[lineIndex];
}
