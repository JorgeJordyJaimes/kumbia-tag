/** Elementos que participan en el recorrido de `Tab` dentro del diálogo. */
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/** Lista los elementos enfocables visibles del contenedor, en orden de DOM. */
export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.hasAttribute("disabled") &&
      element.getAttribute("aria-hidden") !== "true"
  );
}

/**
 * Calcula el siguiente índice enfocable con vuelta circular. Un `currentIndex`
 * fuera de rango entra por el extremo correspondiente (`Tab` por el primero,
 * `Mayús+Tab` por el último).
 */
export function getNextFocusableIndex(
  currentIndex: number,
  total: number,
  shift: boolean
): number {
  if (total <= 0) return -1;
  if (currentIndex < 0 || currentIndex >= total) return shift ? total - 1 : 0;
  return shift ? (currentIndex - 1 + total) % total : (currentIndex + 1) % total;
}
