import { useEffect } from "react";

/**
 * Hook de rendimiento (Tarea A5):
 * Añade la clase 'is-scrolling' a <html> durante el scroll y la retira 120ms después del cese.
 * Mientras está activo, desactiva pointer-events sobre filas para eliminar repintados por :hover continuo.
 */
export function useScrollingClass(elementRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    let timer = 0;
    const root = document.documentElement;

    const onScroll = () => {
      if (!root.classList.contains("is-scrolling")) {
        root.classList.add("is-scrolling");
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        root.classList.remove("is-scrolling");
      }, 120);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
      root.classList.remove("is-scrolling");
    };
  }, [elementRef]);
}
