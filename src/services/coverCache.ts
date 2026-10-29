// Memory cache for embedded audio cover artwork
// Loads lazily and asynchronously without bloating initial library scan or RAM
// D3/R2-7: Límite estricto de LRU a 50 carátulas en memoria JS para proteger equipos de 8GB y LPDDR5
const MAX_CACHE_SIZE = 50;
const memoryCoverCache = new Map<string, string | null>();
const pendingRequests = new Map<string, Promise<string | null>>();

function enforceLimit(): void {
  while (memoryCoverCache.size > MAX_CACHE_SIZE) {
    const oldestKey = memoryCoverCache.keys().next().value;
    if (oldestKey !== undefined) {
      memoryCoverCache.delete(oldestKey);
    } else {
      break;
    }
  }
}

export async function getTrackCoverBase64(path: string): Promise<string | null> {
  if (!path) return null;
  if (memoryCoverCache.has(path)) {
    const cached = memoryCoverCache.get(path) || null;
    // Actualizar posición LRU
    memoryCoverCache.delete(path);
    memoryCoverCache.set(path, cached);
    return cached;
  }
  if (pendingRequests.has(path)) {
    return pendingRequests.get(path)!;
  }

  const req = (async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const b64 = await invoke<string | null>("read_track_cover", { path });
      memoryCoverCache.delete(path);
      memoryCoverCache.set(path, b64 || null);
      enforceLimit();
      return b64 || null;
    } catch {
      memoryCoverCache.delete(path);
      memoryCoverCache.set(path, null);
      enforceLimit();
      return null;
    } finally {
      pendingRequests.delete(path);
    }
  })();

  pendingRequests.set(path, req);
  return req;
}

export function getCachedCoverSync(path: string): string | null {
  return memoryCoverCache.get(path) || null;
}

export function setCachedCover(path: string, b64: string | null): void {
  if (!path) return;
  memoryCoverCache.delete(path);
  memoryCoverCache.set(path, b64);
  enforceLimit();
  pendingRequests.delete(path);
}

export function invalidateCoverCache(path: string): void {
  if (!path) return;
  memoryCoverCache.delete(path);
  pendingRequests.delete(path);
}
