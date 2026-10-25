// Memory cache for embedded audio cover artwork
// Loads lazily and asynchronously without bloating initial library scan or RAM
const memoryCoverCache = new Map<string, string | null>();
const pendingRequests = new Map<string, Promise<string | null>>();

export async function getTrackCoverBase64(path: string): Promise<string | null> {
  if (!path) return null;
  if (memoryCoverCache.has(path)) {
    return memoryCoverCache.get(path) || null;
  }
  if (pendingRequests.has(path)) {
    return pendingRequests.get(path)!;
  }

  const req = (async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const b64 = await invoke<string | null>("read_track_cover", { path });
      memoryCoverCache.set(path, b64 || null);
      return b64 || null;
    } catch {
      memoryCoverCache.set(path, null);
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
  memoryCoverCache.set(path, b64);
  pendingRequests.delete(path);
}

export function invalidateCoverCache(path: string): void {
  if (!path) return;
  memoryCoverCache.delete(path);
  pendingRequests.delete(path);
}
