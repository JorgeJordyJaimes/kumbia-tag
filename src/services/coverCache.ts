// Memory cache for embedded audio cover artwork and thumbnails.
// Both caches use a byte budget instead of an entry count, so a few very
// large covers cannot balloon the process memory.

import { ipc } from "../lib/ipc";
import { ByteLruCache } from "./byteLruCache";

/** Presupuesto de la caché de carátulas completas (base64 en memoria). */
export const COVER_CACHE_BUDGET_BYTES = 24 * 1024 * 1024;
/** Presupuesto de la caché de miniaturas. */
export const THUMB_CACHE_BUDGET_BYTES = 8 * 1024 * 1024;

const memoryCoverCache = new ByteLruCache<string | null>(
  COVER_CACHE_BUDGET_BYTES
);
const pendingRequests = new Map<string, Promise<string | null>>();

export async function getTrackCoverBase64(path: string): Promise<string | null> {
  if (!path) return null;
  if (memoryCoverCache.has(path)) {
    return memoryCoverCache.get(path) ?? null;
  }
  if (pendingRequests.has(path)) {
    return pendingRequests.get(path)!;
  }

  const req = (async () => {
    try {
      const b64 = await ipc.tags.readTrackCover(path);
      memoryCoverCache.set(path, b64 || null, b64 ? b64.length : 0);
      return b64 || null;
    } catch {
      memoryCoverCache.set(path, null, 0);
      return null;
    } finally {
      pendingRequests.delete(path);
    }
  })();

  pendingRequests.set(path, req);
  return req;
}

export function getCachedCoverSync(path: string): string | null {
  return memoryCoverCache.get(path) ?? null;
}

export function setCachedCover(path: string, b64: string | null): void {
  if (!path) return;
  memoryCoverCache.set(path, b64, b64 ? b64.length : 0);
  pendingRequests.delete(path);
}

export function invalidateCoverCache(path: string): void {
  if (!path) return;
  memoryCoverCache.delete(path);
  pendingRequests.delete(path);
}

// ---------------------------------------------------------------------------
// Miniaturas de carátula (JPEG de hasta 256 px, generadas y cacheadas por el
// backend). Su presupuesto es mucho menor porque cada entrada pesa pocos KB.
// ---------------------------------------------------------------------------
const memoryThumbCache = new ByteLruCache<string | null>(
  THUMB_CACHE_BUDGET_BYTES
);
const pendingThumbRequests = new Map<string, Promise<string | null>>();

export async function getTrackCoverThumbnail(
  path: string
): Promise<string | null> {
  if (!path) return null;
  if (memoryThumbCache.has(path)) {
    return memoryThumbCache.get(path) ?? null;
  }
  if (pendingThumbRequests.has(path)) {
    return pendingThumbRequests.get(path)!;
  }

  const request = (async () => {
    try {
      const b64 = await ipc.tags.readTrackCoverThumbnail(path);
      memoryThumbCache.set(path, b64, b64 ? b64.length : 0);
      return b64;
    } catch {
      memoryThumbCache.set(path, null, 0);
      return null;
    } finally {
      pendingThumbRequests.delete(path);
    }
  })();

  pendingThumbRequests.set(path, request);
  return request;
}

export function getCachedCoverThumbSync(path: string): string | null {
  return memoryThumbCache.get(path) ?? null;
}
