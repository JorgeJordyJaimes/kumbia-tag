import type { AudioMetadata } from "../../types";
import { isSamePath } from "../../lib/pathMatch";

/** Umbral mínimo de similitud para considerar una versión coincidente. */
export const MIN_LYRIC_SIMILARITY = 0.45;

const STOP_WORDS = new Set([
  "la", "el", "de", "que", "y", "en", "un", "una", "los", "las", "por", "con",
  "se", "me", "te", "mi", "tu", "su", "nos", "del", "al", "es", "son", "fue",
  "para", "pero", "como", "mas", "ya", "o", "si", "lo", "le", "les", "ha", "hay",
]);

/** Normaliza una letra para comparar: minúsculas, sin acentos ni puntuación. */
export function normalizeLyrics(raw: string): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita acentos
    .replace(/\[.*?\]/g, " ") // quita [Coro], [Estrofa] y timestamps LRC
    .replace(/\(.*?\)/g, " ") // quita (bis), (x2)
    .replace(/[.,;:!?"'«»()¿¡\-—_\n\r\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractWordTokens(normalized: string): Set<string> {
  const words = normalized
    .split(" ")
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
  return new Set(words);
}

function similarityFromNormalized(normA: string, normB: string): number {
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  // Si una contiene a la otra casi por completo.
  if (normA.length > 40 && normB.includes(normA)) return 0.95;
  if (normB.length > 40 && normA.includes(normB)) return 0.95;

  const tokensA = extractWordTokens(normA);
  const tokensB = extractWordTokens(normB);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection++;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

/** Similitud Jaccard de palabras clave (0 a 1) entre dos letras. */
export function calculateLyricsSimilarity(textA: string, textB: string): number {
  return similarityFromNormalized(normalizeLyrics(textA), normalizeLyrics(textB));
}

export interface LyricCandidate {
  track: AudioMetadata;
  lyrics: string;
}

export interface LyricMatch {
  track: AudioMetadata;
  /** Similitud de 0 a 1 frente a la letra de referencia. */
  similarity: number;
}

/**
 * Compara UNA sola letra de referencia contra un conjunto de candidatos y
 * devuelve los que alcanzan el umbral, de mayor a menor similitud.
 *
 * La función es atómica por canción: no recibe álbumes, artistas ni listas de
 * referencia múltiples. Excluye la propia pista de referencia y elimina
 * duplicados por ruta.
 */
export function findLyricMatches(
  referenceLyrics: string,
  referencePath: string,
  candidates: LyricCandidate[],
  options?: { minSimilarity?: number }
): LyricMatch[] {
  const normalizedReference = normalizeLyrics(referenceLyrics);
  if (!normalizedReference) return [];

  const minSimilarity = options?.minSimilarity ?? MIN_LYRIC_SIMILARITY;
  const seenPaths = new Set<string>();
  const matches: LyricMatch[] = [];

  for (const candidate of candidates) {
    const path = candidate.track.path;
    const normalizedPath = path.replace(/\\/g, "/").toLowerCase();
    if (isSamePath(path, referencePath) || seenPaths.has(normalizedPath)) continue;
    seenPaths.add(normalizedPath);

    const normalizedCandidate = normalizeLyrics(candidate.lyrics);
    if (!normalizedCandidate) continue;

    const similarity = similarityFromNormalized(
      normalizedReference,
      normalizedCandidate
    );
    if (similarity >= minSimilarity) {
      matches.push({ track: candidate.track, similarity });
    }
  }

  return matches.sort((a, b) => {
    if (b.similarity !== a.similarity) return b.similarity - a.similarity;
    const titleA = (a.track.title || a.track.filename || "").toLocaleLowerCase();
    const titleB = (b.track.title || b.track.filename || "").toLocaleLowerCase();
    const byTitle = titleA.localeCompare(titleB);
    if (byTitle !== 0) return byTitle;
    return a.track.path.localeCompare(b.track.path);
  });
}
