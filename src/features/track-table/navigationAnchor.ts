import type { VirtualTableItem } from "./grouping";
import { getVirtualRowHeight } from "./grouping";

export interface NavigationAnchor {
  /** `id` del elemento virtual (cabecera de carpeta o ruta de pista). */
  itemId: string;
  /** Desplazamiento dentro de ese elemento, en píxeles. */
  offsetPx: number;
}

/**
 * Captura el elemento virtual situado en el borde superior visible para un
 * `scrollTop` dado, junto con el desplazamiento dentro de él.
 */
export function captureNavigationAnchor(
  items: readonly VirtualTableItem[],
  scrollTop: number
): NavigationAnchor | null {
  if (items.length === 0) return null;
  const target = Math.max(0, Number.isFinite(scrollTop) ? scrollTop : 0);

  let offset = 0;
  for (const item of items) {
    const height = getVirtualRowHeight(item);
    if (target < offset + height) {
      return {
        itemId: item.id,
        offsetPx: Math.max(0, target - offset),
      };
    }
    offset += height;
  }

  const last = items[items.length - 1];
  return {
    itemId: last.id,
    offsetPx: Math.max(0, getVirtualRowHeight(last) - 1),
  };
}

/**
 * Calcula el `scrollTop` que vuelve a mostrar el ancla capturada. Devuelve
 * `null` si el elemento ya no existe en la nueva lista.
 */
export function computeAnchorScrollTop(
  items: readonly VirtualTableItem[],
  anchor: NavigationAnchor | null
): number | null {
  if (!anchor || items.length === 0) return null;

  let offset = 0;
  for (const item of items) {
    const height = getVirtualRowHeight(item);
    if (item.id === anchor.itemId) {
      const clampedOffset = Math.min(
        Math.max(0, anchor.offsetPx),
        Math.max(0, height - 1)
      );
      return offset + clampedOffset;
    }
    offset += height;
  }
  return null;
}
