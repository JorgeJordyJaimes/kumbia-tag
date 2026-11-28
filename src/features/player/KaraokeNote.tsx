import React, { useEffect, useRef } from "react";
import { Music2 } from "lucide-react";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { getNoteVisual } from "./noteAnimation";

interface KaraokeNoteProps {
  since: number;
  /** Fin de la nota: normalmente el inicio de la siguiente línea. */
  until?: number | null;
  bpm?: number | null;
  isLaptop: boolean;
  lineRef: (element: HTMLElement | null) => void;
}

/**
 * Nota del pasaje instrumental. Ocupa el slot del verso activo, mientras la
 * última frase cantada queda arriba como contexto.
 *
 * La animación se escribe directamente sobre un único elemento en cada
 * fotograma: no hay re-render de React ni cambios de layout. La escala y la
 * opacidad salen de `getNoteVisual`, que depende solo del tiempo de canción.
 */
export const KaraokeNote: React.FC<KaraokeNoteProps> = ({
  since,
  until,
  bpm,
  isLaptop,
  lineRef,
}) => {
  const iconRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const element = iconRef.current;
    if (!element) return;

    const apply = (songTime: number) => {
      const hidden =
        songTime < since || (until != null && songTime >= until);
      if (hidden) {
        element.style.opacity = "0";
        element.style.transform = "scale(0.85)";
        return;
      }
      const { opacity, scale } = getNoteVisual(songTime, since, bpm);
      element.style.opacity = String(opacity);
      element.style.transform = `scale(${scale})`;
    };

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      element.style.opacity = "1";
      element.style.transform = "scale(1)";
      return;
    }

    let anchorTime = usePlayerStore.getState().currentTime;
    let anchorPerf = performance.now();
    let lastStoreTime = anchorTime;
    let raf = 0;

    const tick = () => {
      const state = usePlayerStore.getState();
      if (state.currentTime !== lastStoreTime) {
        lastStoreTime = state.currentTime;
        anchorTime = state.currentTime;
        anchorPerf = performance.now();
      }
      const songTime = state.isPlaying
        ? anchorTime + (performance.now() - anchorPerf) / 1000
        : anchorTime;
      apply(songTime);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [since, until, bpm]);

  return (
    <div
      ref={lineRef}
      role="img"
      aria-label="Nota musical"
      className={`flex items-center justify-center ${isLaptop ? "py-2" : "py-3"}`}
    >
      <span
        ref={iconRef}
        className="inline-flex text-emerald-600 will-change-transform dark:text-emerald-400"
        style={{ opacity: 0, transform: "scale(0.85)" }}
      >
        <Music2
          aria-hidden="true"
          className={isLaptop ? "h-10 w-10" : "h-14 w-14"}
        />
      </span>
    </div>
  );
};
