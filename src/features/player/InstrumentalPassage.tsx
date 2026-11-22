import React from "react";
import { formatArchiveTimestamp } from "./karaokeUtils";

interface InstrumentalPassageProps {
  duration?: number | null;
  isLaptop: boolean;
  lineRef: (element: HTMLElement | null) => void;
}

/**
 * Pasaje instrumental. En la Fase 2 muestra la etiqueta y una regla ámbar;
 * la cuenta de entrada se añadirá en la Fase 3.
 */
export const InstrumentalPassage: React.FC<InstrumentalPassageProps> = ({
  duration,
  isLaptop,
  lineRef,
}) => (
  <div
    ref={lineRef}
    className={`flex items-center gap-3 ${isLaptop ? "py-2" : "py-3"}`}
  >
    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300">
      Pasaje Instrumental
    </span>
    <span
      aria-hidden="true"
      className="h-px flex-1 bg-amber-700/40 dark:bg-amber-400/30"
    />
    {typeof duration === "number" && duration > 0 && (
      <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
        {formatArchiveTimestamp(duration)}
      </span>
    )}
  </div>
);
