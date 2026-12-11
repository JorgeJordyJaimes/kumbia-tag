import { ipc } from "../lib/ipc";
import type { EntityImageType } from "./entityImages";

/**
 * Caché en memoria de retratos de artista. Las imágenes viven en
 * `AppData/artists/` como WebP de 512 px y nunca se escriben en el audio.
 *
 * Cada entidad tiene su propia foto: la clave de almacenamiento lleva el
 * tipo prefijado (`singer:…`, `group:…`, `publisher:…`), de modo que un
 * vocalista y su grupo —aunque compartan nombre— nunca comparten retrato.
 * Las fotos guardadas antes de esta separación se buscan como respaldo con
 * su nombre sin prefijo (compatibilidad), hasta que se sube una nueva.
 */
const KNOWN_TYPE_PREFIXES: readonly string[] = [
  "singer",
  "group",
  "publisher",
  "genre",
  "artist",
];

/** Clave de almacenamiento de la foto de una entidad, separada por tipo. */
export function portraitStorageKey(
  type: EntityImageType | undefined,
  name: string
): string {
  return type ? `${type}:${name}` : name;
}

/** Nombre heredado (sin prefijo de tipo) de una clave con prefijo conocido. */
export function legacyPortraitName(storageKey: string): string {
  const separator = storageKey.indexOf(":");
  if (separator <= 0) return storageKey;
  const prefix = storageKey.slice(0, separator);
  return KNOWN_TYPE_PREFIXES.includes(prefix)
    ? storageKey.slice(separator + 1)
    : storageKey;
}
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
      let base64 = await ipc.artists.readPortrait(name);
      // Compatibilidad: foto guardada antes de separar por tipo (sin prefijo).
      const legacyName = legacyPortraitName(name);
      if (!base64 && legacyName !== name) {
        base64 = await ipc.artists.readPortrait(legacyName);
      }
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
  // Al quitar la foto de esta entidad también cae su versión heredada sin
  // prefijo, para que no "resucite" al cargar de nuevo.
  const legacyName = legacyPortraitName(name);
  if (legacyName !== name) {
    await ipc.artists.deletePortrait(legacyName).catch(() => undefined);
  }
  portraitCache.set(name, null);
  notifyArtistPortrait(name, null);
}

export function invalidateArtistPortrait(name: string): void {
  portraitCache.delete(name);
  pendingRequests.delete(name);
}
