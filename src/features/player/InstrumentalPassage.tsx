import React from "react";
import { Music2 } from "lucide-react";
import { formatArchiveTimestamp } from "./karaokeUtils";
import { InstrumentalTimeline } from "./InstrumentalTimeline";

interface InstrumentalPassageProps {
  startTime: number;
  endTime: number | null;
  duration?: number | null;
  isActive: boolean;
  isLaptop: boolean;
  lineRef: (element: HTMLElement | null) => void;
}

/**
 * Pasaje instrumental. Cuando es el bloque activo muestra la barra que se
 * vacía y la cuenta de entrada; en reposo deja una regla ámbar estática.
 */
export const InstrumentalPassage: React.FC<InstrumentalPassageProps> = ({
  startTime,
  endTime,
  duration,
  isActive,
  isLaptop,
  lineRef,
}) => {
  const hasTimeline =
    isActive &&
    typeof duration === "number" &&
    duration > 0 &&
    typeof endTime === "number";

  return (
    <div
      ref={lineRef}
      className={`flex items-center gap-3 ${isLaptop ? "py-2" : "py-3"}`}
    >
      <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300">
        <Music2
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 ${
            isActive
              ? "hf-note-animated text-amber-600 dark:text-amber-400"
              : "text-amber-700/50 dark:text-amber-400/40"
          }`}
        />
        Pasaje Instrumental
      </span>

      {hasTimeline ? (
        <InstrumentalTimeline
          startTime={startTime}
          endTime={endTime as number}
          isLaptop={isLaptop}
        />
      ) : (
        <span
          aria-hidden="true"
          className="h-1 min-w-0 flex-1 bg-amber-700/20 dark:bg-amber-400/15"
        />
      )}

      {typeof duration === "number" && duration > 0 && (
        <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
          {formatArchiveTimestamp(duration)}
        </span>
      )}
    </div>
  );
};
