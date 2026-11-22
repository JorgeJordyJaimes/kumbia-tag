import React from "react";
import { ActiveMarker } from "./ActiveMarker";

export interface LyricRowProps {
  text: string;
  time: number;
  isActive: boolean;
  synced: boolean;
  isLaptop: boolean;
  onSeek: (time: number) => void;
  lineIndex: number;
  registerRef: (index: number, element: HTMLElement | null) => void;
}

/**
 * Una fila de letra. Botón nativo, memoizado y sin cambios de peso,
 * escala, sombra o desenfoque. El movimiento vertical lo aporta el
 * contenedor compartido de `KaraokeStage`.
 */
export const LyricRow = React.memo(
  ({
    text,
    time,
    isActive,
    synced,
    isLaptop,
    onSeek,
    lineIndex,
    registerRef,
  }: LyricRowProps) => {
    const canSeek = synced && time >= 0;

    return (
      <button
        type="button"
        ref={(element) => registerRef(lineIndex, element)}
        onClick={() => {
          if (canSeek) onSeek(time);
        }}
        disabled={!canSeek}
        aria-current={isActive ? "true" : undefined}
        title={canSeek ? "Saltar a este verso" : undefined}
        className={`group flex w-full items-start gap-3 text-left font-medium transition-colors duration-[140ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400 disabled:cursor-default ${
          isLaptop ? "text-[24px] leading-[1.35]" : "text-[32px] leading-[1.35]"
        } ${
          isActive
            ? "text-[#0B0F12] dark:text-[#E8ECEF]"
            : "text-[#4B5563] dark:text-[#7C8A93] hover:text-[#0B0F12] dark:hover:text-[#E8ECEF]"
        }`}
      >
        <ActiveMarker active={isActive} />
        <span className="min-w-0 break-words">{text}</span>
      </button>
    );
  }
);

LyricRow.displayName = "LyricRow";
