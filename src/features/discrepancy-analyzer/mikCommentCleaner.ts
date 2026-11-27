import type { AudioMetadata } from "../../types";

export interface MikCommentParseResult {
  matched: boolean;
  originalComment: string;
  cleanedComment: string;
  extractedKey?: string;
  extractedEnergy?: number;
  matchedSegment: string;
}

export interface MikCommentIssue {
  id: string;
  trackPath: string;
  trackTitle: string;
  trackArtist: string;
  trackFormat: string;
  originalComment: string;
  cleanedComment: string;
  matchedSegment: string;
  extractedKey?: string;
  extractedEnergy: number;
  currentEnergy?: number;
  currentKey?: string;
  needsEnergyTagSync: boolean;
  needsKeyTagSync: boolean;
}

const KEY_TOKEN = "(?:0?[1-9]|1[0-2])[AB]|[A-G][#b]?m?";
const PREPEND_WITH_KEY_RE = new RegExp(
  `^(?<key>${KEY_TOKEN})\\s*[-–—]\\s*Energy\\s+(?<energy>10|[1-9])(?:\\s*[-–—]\\s*(?<rest>[\\s\\S]*))?$`,
  "i"
);
const PREPEND_ENERGY_ONLY_RE =
  /^Energy\s+(?<energy>10|[1-9])(?:\s*[-–—]\s*(?<rest>[\s\S]*))?$/i;
const APPEND_WITH_OPTIONAL_KEY_RE = new RegExp(
  `^(?<rest>[\\s\\S]+?)\\s*[-–—]\\s*(?:(?<key>${KEY_TOKEN})\\s*[-–—]\\s*)?Energy\\s+(?<energy>10|[1-9])$`,
  "i"
);

function normalizeExtractedKey(rawKey?: string): string | undefined {
  if (!rawKey) return undefined;
  const trimmed = rawKey.trim();
  const camelot = trimmed.match(/^0?([1-9]|1[0-2])([AB])$/i);
  if (camelot) {
    return `${camelot[1]}${camelot[2].toUpperCase()}`;
  }
  return trimmed;
}

function matchSingleMikSegment(text: string): {
  key?: string;
  energy: number;
  rest: string;
  segment: string;
} | null {
  const m1 = text.match(PREPEND_WITH_KEY_RE);
  if (m1?.groups) {
    const energy = parseInt(m1.groups.energy, 10);
    const rest = (m1.groups.rest || "").trim();
    const key = normalizeExtractedKey(m1.groups.key);
    const segment = rest ? text.slice(0, text.length - rest.length).replace(/\s*[-–—]\s*$/, "").trim() : text;
    return { key, energy, rest, segment };
  }

  const m2 = text.match(PREPEND_ENERGY_ONLY_RE);
  if (m2?.groups) {
    const energy = parseInt(m2.groups.energy, 10);
    const rest = (m2.groups.rest || "").trim();
    const segment = rest ? text.slice(0, text.length - rest.length).replace(/\s*[-–—]\s*$/, "").trim() : text;
    return { energy, rest, segment };
  }

  const m3 = text.match(APPEND_WITH_OPTIONAL_KEY_RE);
  if (m3?.groups) {
    const energy = parseInt(m3.groups.energy, 10);
    const rest = (m3.groups.rest || "").trim();
    const key = normalizeExtractedKey(m3.groups.key);
    const segment = text.slice(rest.length).replace(/^\s*[-–—]\s*/, "").trim();
    return { key, energy, rest, segment };
  }

  return null;
}

/**
 * Detecta y limpia la marca de Mixed In Key (`11A - Energy 5 - ...`) en comentarios
 * preservando intacto cualquier comentario previo o posterior del usuario.
 */
export function parseMikComment(comment?: string | null): MikCommentParseResult {
  const original = comment ?? "";
  const trimmed = original.trim();

  if (!trimmed) {
    return {
      matched: false,
      originalComment: original,
      cleanedComment: original,
      matchedSegment: "",
    };
  }

  let working = trimmed;
  let extractedKey: string | undefined;
  let extractedEnergy: number | undefined;
  const segments: string[] = [];

  // Soporta múltiples pasadas si el usuario analizó dos veces en Mixed In Key
  for (let pass = 0; pass < 3; pass++) {
    const match = matchSingleMikSegment(working);
    if (!match) break;

    if (extractedKey === undefined && match.key) {
      extractedKey = match.key;
    }
    if (extractedEnergy === undefined) {
      extractedEnergy = match.energy;
    }
    segments.push(match.segment);
    working = match.rest;

    if (!working) break;
  }

  if (extractedEnergy === undefined) {
    return {
      matched: false,
      originalComment: original,
      cleanedComment: original,
      matchedSegment: "",
    };
  }

  return {
    matched: true,
    originalComment: original,
    cleanedComment: working,
    extractedKey,
    extractedEnergy,
    matchedSegment: segments.join(" - "),
  };
}

/**
 * Escanea la biblioteca y retorna todas las pistas cuyos comentarios contienen
 * el patrón inyectado por Mixed In Key.
 */
export function findMikCommentIssues(tracks: AudioMetadata[]): MikCommentIssue[] {
  const issues: MikCommentIssue[] = [];

  for (const track of tracks) {
    if (!track.comment) continue;
    const parsed = parseMikComment(track.comment);
    if (!parsed.matched || parsed.extractedEnergy === undefined) continue;

    issues.push({
      id: `mik_${track.path}`,
      trackPath: track.path,
      trackTitle: track.title || track.filename,
      trackArtist: track.artist || track.album_artist || "Sin artista",
      trackFormat: track.format || "MP3",
      originalComment: track.comment,
      cleanedComment: parsed.cleanedComment,
      matchedSegment: parsed.matchedSegment,
      extractedKey: parsed.extractedKey,
      extractedEnergy: parsed.extractedEnergy,
      currentEnergy: track.energy_level,
      currentKey: track.initial_key,
      needsEnergyTagSync: track.energy_level !== parsed.extractedEnergy,
      needsKeyTagSync: Boolean(parsed.extractedKey && !track.initial_key?.trim()),
    });
  }

  return issues;
}
