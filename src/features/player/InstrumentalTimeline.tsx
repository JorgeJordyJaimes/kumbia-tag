import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePlayerStore } from "../../stores/usePlayerStore";
import {
  getInstrumentalBarScale,
  getInstrumentalTimelineState,
} from "./karaokeUtils";

interface InstrumentalTimelineProps {
  startTime: number;
  endTime: number;
  isLaptop: boolean;
}

/**
 * Barra y cuenta de entrada del pasaje instrumental.
 * La barra se actualiza por rAF directo al DOM (sin re-render por frame)
 * y se reancla con cada `timeupdate`, seek o cambio de pausa.
 */
export const InstrumentalTimeline: React.FC<InstrumentalTimelineProps> = ({
  startTime,
  endTime,
  isLaptop,
}) => {
  const currentTime = usePlayerStore((s) => s.currentTime);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const barRef = useRef<HTMLDivElement | null>(null);
  const anchorRef = useRef({
    time: currentTime,
    perf: typeof performance !== "undefined" ? performance.now() : 0,
  });
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  const renderBar = useCallback(
    (time: number) => {
      const bar = barRef.current;
      if (!bar) return;
      bar.style.transform = `scaleX(${getInstrumentalBarScale(
        time,
        startTime,
        endTime
      )})`;
    },
    [endTime, startTime]
  );

  // Se reancla con cada actualización de tiempo, seek o cambio de pausa:
  // así el tiempo detenido no se descuenta de la barra al reanudar.
  useEffect(() => {
    anchorRef.current = {
      time: currentTime,
      perf: typeof performance !== "undefined" ? performance.now() : 0,
    };
    renderBar(currentTime);
  }, [currentTime, isPlaying, renderBar]);

  useEffect(() => {
    if (!isPlaying || reduceMotion) return;
    let raf = 0;
    const tick = () => {
      const anchor = anchorRef.current;
      const time =
        anchor.time +
        (performance.now() - anchor.perf) / 1000;
      renderBar(time);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, reduceMotion, renderBar]);

  const {
    showCountdown,
    filledDots,
    countdownLabel,
    remainingLabel,
  } = getInstrumentalTimelineState(currentTime, startTime, endTime);

  return (
    <div className="min-w-0 flex-1">
      <div
        aria-hidden="true"
        className="relative h-1 overflow-hidden bg-amber-700/20 dark:bg-amber-400/15 motion-reduce:hidden"
      >
        <div
          ref={barRef}
          className="absolute inset-0 origin-left bg-amber-600 will-change-transform dark:bg-amber-400"
        />
      </div>

      <span className="hidden font-mono text-[10px] tabular-nums text-amber-800 motion-reduce:inline dark:text-amber-300">
        Restan {remainingLabel}
      </span>

      {showCountdown && (
        <div className="mt-1 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex items-center gap-1 motion-reduce:hidden"
          >
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className={`h-1.5 w-1.5 rounded-full ${
                  index < filledDots
                    ? "bg-amber-600 dark:bg-amber-400"
                    : "border border-amber-600/40 dark:border-amber-400/30"
                }`}
              />
            ))}
          </span>
          <span
            className={`font-mono uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300 ${
              isLaptop ? "text-[9px]" : "text-[10px]"
            }`}
          >
            Entra en {countdownLabel}
          </span>
        </div>
      )}
    </div>
  );
};
