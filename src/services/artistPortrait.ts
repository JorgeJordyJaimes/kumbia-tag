import { ipc } from "../lib/ipc";

/**
 * Caché en memoria de retratos de artista. Las imágenes viven en
 * `AppData/artists/` como WebP de 512 px y nunca se escriben en el audio.
 */
const portraitCache = new Map<string, string | null>();
const pendingRequests = new Map<string, Promise<string | null>>();
type PortraitListener = (name: string, url: string | null) => void;
const portraitListeners = new Set<PortraitListener>();

export function subscribeArtistPortrait(
  listener: PortraitListener
): () => void {
  portraitListeners.add(listener);
  return () => {
    portraitListeners.delete(listener);
  };
}

function notifyArtistPortrait(name: string, url: string | null): void {
  portraitListeners.forEach((listener) => listener(name, url));
}

export function getCachedArtistPortrait(name: string): string | null {
  return portraitCache.get(name) ?? null;
}

export async function loadArtistPortrait(name: string): Promise<string | null> {
  if (!name) return null;
  if (portraitCache.has(name)) {
    return portraitCache.get(name) ?? null;
  }
  if (pendingRequests.has(name)) {
    return pendingRequests.get(name)!;
  }

  const request = (async () => {
    try {
      const base64 = await ipc.artists.readPortrait(name);
      const url = base64 ? `data:image/webp;base64,${base64}` : null;
      portraitCache.set(name, url);
      return url;
    } catch {
      portraitCache.set(name, null);
      return null;
    } finally {
      pendingRequests.delete(name);
    }
  })();

  pendingRequests.set(name, request);
  return request;
}

export async function saveArtistPortrait(
  name: string,
  base64: string
): Promise<string> {
  await ipc.artists.savePortrait(name, base64);
  const url = `data:image/webp;base64,${base64}`;
  portraitCache.set(name, url);
  notifyArtistPortrait(name, url);
  return url;
}

export async function removeArtistPortrait(name: string): Promise<void> {
  await ipc.artists.deletePortrait(name);
  portraitCache.set(name, null);
  notifyArtistPortrait(name, null);
}

export function invalidateArtistPortrait(name: string): void {
  portraitCache.delete(name);
  pendingRequests.delete(name);
}
