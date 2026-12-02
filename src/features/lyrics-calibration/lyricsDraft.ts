import {
  classifyLyricText,
  type LyricLine,
  type LyricLineKind,
} from "../../services/lyricsService";

/** Índice de línea (0-based) en el que cae una posición del cursor. */
export function lineIndexAt(text: string, position: number): number {
  const end = Math.max(0, Math.min(position, text.length));
  let line = 0;
  for (let i = 0; i < end; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

/** Tipo de una línea a partir de su texto, conservando el ancla si ya lo era. */
export function lyricKindForText(
  text: string,
  previous?: LyricLine
): LyricLineKind | undefined {
  const trimmed = text.trim();
  if (trimmed === "♪") return "instrumental";
  if (trimmed === "♫") return "note";
  if (!trimmed) return previous?.kind === "anchor" ? "anchor" : undefined;
  if (previous?.kind === "anchor") return "lyric";
  return classifyLyricText(text);
}

function newLine(text: string): LyricLine {
  const kind = lyricKindForText(text);
  return kind ? { time: -1, text, kind } : { time: -1, text };
}

/**
 * Cambia solo el texto de una línea. Si el texto no cambió devuelve la misma
 * referencia para que las filas memoizadas no se repinten sin necesidad.
 */
function replaceText(line: LyricLine, text: string): LyricLine {
  if (line.text === text) return line;

  const next: LyricLine = { ...line, text };
  const kind = lyricKindForText(text, line);
  if (kind) next.kind = kind;
  else delete next.kind;
  return next;
}

/** Empareja líneas iguales conservando el orden (subsecuencia común más larga). */
function lcsMatches(a: string[], b: string[]): Array<[number, number]> {
  const n = a.length;
  const m = b.length;
  if (n === 0 || m === 0) return [];

  // Una letra normal no llega a este tamaño. Si lo hiciera, el emparejamiento
  // por índice del bloque genérico evita reservar una matriz desproporcionada.
  if (n * m > 1_000_000) return [];

  const width = m + 1;
  const dp = new Uint32Array((n + 1) * width);

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * width + j] =
        a[i] === b[j]
          ? dp[(i + 1) * width + j + 1] + 1
          : Math.max(dp[(i + 1) * width + j], dp[i * width + j + 1]);
    }
  }

  const matches: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      matches.push([i, j]);
      i++;
      j++;
    } else if (dp[(i + 1) * width + j] >= dp[i * width + j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return matches;
}

/**
 * Une las líneas antiguas con el texto completo del editor.
 *
 * - Si el número de líneas no cambia, conserva los metadatos por índice: editar
 *   el texto de una línea nunca pierde sus timestamps.
 * - Si solo se añaden o quitan líneas al final, usa el camino rápido.
 * - Si se inserta una línea en medio, empareja las líneas iguales y conserva
 *   los metadatos de las líneas que se reemplazan en el mismo bloque.
 */
export function mergeLyricsText(lines: LyricLine[], text: string): LyricLine[] {
  const newTexts = text === "" ? [] : text.split("\n");

  if (lines.length === 0) return newTexts.map(newLine);

  if (lines.length === newTexts.length) {
    return newTexts.map((lineText, index) => replaceText(lines[index], lineText));
  }

  if (
    newTexts.length > lines.length &&
    lines.every((line, index) => line.text === newTexts[index])
  ) {
    return [
      ...lines,
      ...newTexts.slice(lines.length).map(newLine),
    ];
  }

  if (
    newTexts.length < lines.length &&
    newTexts.every((lineText, index) => lines[index].text === lineText)
  ) {
    return lines.slice(0, newTexts.length);
  }

  const oldTexts = lines.map((line) => line.text);
  const matches = lcsMatches(oldTexts, newTexts);
  const result: LyricLine[] = [];
  let oldPos = 0;
  let newPos = 0;

  const appendBlock = (oldEnd: number, newEnd: number) => {
    const oldCount = oldEnd - oldPos;
    const newCount = newEnd - newPos;
    const replacements = Math.min(oldCount, newCount);

    for (let i = 0; i < replacements; i++) {
      result.push(replaceText(lines[oldPos + i], newTexts[newPos + i]));
    }
    for (let i = replacements; i < newCount; i++) {
      result.push(newLine(newTexts[newPos + i]));
    }
    // Las líneas antiguas sobrantes del bloque se descartan.
  };

  for (const [oldIndex, newIndex] of matches) {
    appendBlock(oldIndex, newIndex);
    result.push(lines[oldIndex]);
    oldPos = oldIndex + 1;
    newPos = newIndex + 1;
  }
  appendBlock(lines.length, newTexts.length);

  return result;
}
