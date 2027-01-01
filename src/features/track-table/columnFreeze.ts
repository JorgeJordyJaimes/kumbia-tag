/**
 * Utilidades puras para la fijación opcional de columnas del Editor.
 * La función está desactivada por defecto y nunca fija columnas automáticamente.
 */

export const FREEZE_COLUMNS_STORAGE_KEY = "kumbia_tag_freeze_columns_v1";
export const PINNED_COLUMNS_STORAGE_KEY = "kumbia_tag_pinned_columns_v1";

export interface FreezeableColumn {
  key: string | number;
  defaultWidth: number;
}

/**
 * Calcula el desplazamiento izquierdo acumulado de cada columna fijada
 * visible, en el orden actual de columnas activas. Las columnas fijadas se
 * agrupan a la izquierda respetando su orden, igual que una zona congelada.
 */
export function computePinnedOffsets(
  activeColumns: FreezeableColumn[],
  columnWidths: Record<string, number>,
  pinnedColumnKeys: Set<string>,
  enabled: boolean
): Map<string, number> {
  const offsets = new Map<string, number>();
  if (!enabled) return offsets;

  let offset = 0;
  for (const col of activeColumns) {
    const key = String(col.key);
    if (!pinnedColumnKeys.has(key)) continue;
    offsets.set(key, offset);
    offset += columnWidths[key] || col.defaultWidth;
  }
  return offsets;
}

/**
 * Devuelve la última columna fijada visible (la que lleva el separador
 * visual entre la zona fijada y la desplazable).
 */
export function getLastPinnedColumnKey(
  activeColumns: FreezeableColumn[],
  pinnedColumnKeys: Set<string>,
  enabled: boolean
): string | null {
  if (!enabled) return null;
  let last: string | null = null;
  for (const col of activeColumns) {
    const key = String(col.key);
    if (pinnedColumnKeys.has(key)) last = key;
  }
  return last;
}

/**
 * Lee y valida la lista de columnas fijadas guardada. Ignora entradas
 * corruptas o claves de columnas inexistentes.
 */
export function parsePinnedColumnKeys(
  raw: string | null | undefined,
  validKeys: Set<string>
): Set<string> {
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter(
        (key): key is string => typeof key === "string" && validKeys.has(key)
      )
    );
  } catch {
    return new Set();
  }
}
