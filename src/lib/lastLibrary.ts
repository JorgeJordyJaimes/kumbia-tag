/**
 * Persistencia de la última carpeta de biblioteca.
 *
 * Se guarda en `localStorage` (el perfil del WebView2 sobrevive a reinicios,
 * como ya ocurre con el nivel de efectos y la densidad de pantalla) para que
 * la app pueda recargar la misma ruta al abrirse sin pedirla otra vez.
 */

export const LAST_LIBRARY_STORAGE_KEY = "kumbiatag_last_library_path";

/** Subconjunto de `Storage` que necesita la persistencia. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Normaliza una ruta: recorta espacios y descarta valores vacíos. */
export function normalizeLibraryPath(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Devuelve la última ruta guardada, o `null` si no hay o no es válida. */
export function readLastLibraryPath(storage: KeyValueStorage): string | null {
  try {
    return normalizeLibraryPath(storage.getItem(LAST_LIBRARY_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Guarda la ruta. Ignora valores vacíos y errores de almacenamiento. */
export function writeLastLibraryPath(storage: KeyValueStorage, path: string): void {
  const normalized = normalizeLibraryPath(path);
  if (!normalized) return;
  try {
    storage.setItem(LAST_LIBRARY_STORAGE_KEY, normalized);
  } catch {
    // Almacenamiento deshabilitado: la app sigue funcionando sin recordar la ruta.
  }
}

/** Olvida la ruta guardada. */
export function clearLastLibraryPath(storage: KeyValueStorage): void {
  try {
    storage.removeItem(LAST_LIBRARY_STORAGE_KEY);
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}
