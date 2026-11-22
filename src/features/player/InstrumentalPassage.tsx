import React from "react";
import { Music2 } from "lucide-react";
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
 * Pasaje instrumental: cápsula central con nota musical y, cuando el bloque
 * está activo, la barra que se vacía y la cuenta de entrada.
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
      className={`flex flex-col items-center ${
        isLaptop ? "gap-1.5 py-2" : "gap-2 py-3"
      }`}
    >
      <span className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-4 py-1.5 font-mono text-xs font-bold tracking-wider text-emerald-700 shadow-sm dark:bg-emerald-500/20 dark:text-emerald-300 sm:text-sm">
        <Music2
          aria-hidden="true"
          className={`h-4 w-4 ${isActive ? "hf-note-animated" : ""}`}
        />
        <span>Pasaje Instrumental</span>
      </span>

      {hasTimeline && (
        <InstrumentalTimeline
          startTime={startTime}
          endTime={endTime as number}
          isLaptop={isLaptop}
        />
      )}
    </div>
  );
};
