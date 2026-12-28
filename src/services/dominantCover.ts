import { ipc } from "../lib/ipc";
import type { AudioMetadata } from "../types";

const resolved = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();

/** Rutas únicas de pistas que declaran tener carátula (flag o base64). */
export function selectCoverCandidatePaths(
  tracks: readonly AudioMetadata[]
): string[] {
  const seen = new Set<string>();
  const paths: string[] = [];
  for (const track of tracks) {
    if (!track.path) continue;
    if (!(track.has_cover || track.cover_base64)) continue;
    if (seen.has(track.path)) continue;
    seen.add(track.path);
    paths.push(track.path);
  }
  return paths;
}

export function hasCoverCandidates(tracks: readonly AudioMetadata[]): boolean {
  return tracks.some((track) => Boolean(track.has_cover || track.cover_base64));
}

function cacheKey(paths: readonly string[]): string {
  return [...paths].sort((a, b) => a.localeCompare(b)).join("\u0001");
}

/**
 * Miniatura ya resuelta en memoria para estas pistas, o `undefined` si aún
 * no se ha consultado. `null` significa que se consultó y no había carátula.
 */
export function getCachedDominantCoverThumbnail(
  tracks: readonly AudioMetadata[]
): string | null | undefined {
  const paths = selectCoverCandidatePaths(tracks);
  if (paths.length === 0) return null;
  const key = cacheKey(paths);
  return resolved.has(key) ? resolved.get(key) ?? null : undefined;
}

/**
 * Obtiene la miniatura de la carátula más repetida entre las pistas del álbum.
 * El backend lee las carátulas y cuenta cuál aparece más veces; aquí se
 * memoriza por conjunto de rutas y se deduplican peticiones simultáneas.
 */
export function getDominantCoverThumbnail(
  tracks: readonly AudioMetadata[]
): Promise<string | null> {
  const paths = selectCoverCandidatePaths(tracks);
  if (paths.length === 0) return Promise.resolve(null);

  const key = cacheKey(paths);
  if (resolved.has(key)) return Promise.resolve(resolved.get(key) ?? null);

  const inflight = pending.get(key);
  if (inflight) return inflight;

  const request = ipc.tags
    .readDominantCoverThumbnail(paths)
    .then((base64) => {
      resolved.set(key, base64);
      return base64;
    })
    .catch(() => {
      resolved.set(key, null);
      return null;
    })
    .finally(() => {
      pending.delete(key);
    });

  pending.set(key, request);
  return request;
}

export function clearDominantCoverCache(): void {
  resolved.clear();
  pending.clear();
}
