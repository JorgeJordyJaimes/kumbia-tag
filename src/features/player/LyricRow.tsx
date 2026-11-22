import React from "react";

export interface LyricRowProps {
  text: string;
  time: number;
  isActive: boolean;
  /** Distancia en líneas respecto al verso enfocado. */
  distance: number;
  /** true si la línea ya se cantó (queda por encima del verso activo). */
  isPast: boolean;
  userScrolling: boolean;
  synced: boolean;
  isLaptop: boolean;
  onSeek: (time: number) => void;
  lineIndex: number;
  registerRef: (index: number, element: HTMLElement | null) => void;
}

/**
 * Una fila de letra. El verso activo crece, se pinta en esmeralda y brilla.
 * Lo ya cantado queda en gris apagado; lo que viene se muestra más pequeño
 * y se atenúa por distancia. El desplazamiento vertical lo aporta
 * el contenedor de `KaraokeStage`.
 */
export const LyricRow = React.memo(
  ({
    text,
    time,
    isActive,
    distance,
    isPast,
    userScrolling,
    synced,
    isLaptop,
    onSeek,
    lineIndex,
    registerRef,
  }: LyricRowProps) => {
    const canSeek = synced && time >= 0;

    const sizeClass = !synced
      ? isLaptop
        ? "text-lg sm:text-xl md:text-2xl"
        : "text-2xl sm:text-3xl md:text-4xl"
      : isActive
      ? isLaptop
        ? "text-2xl sm:text-3xl md:text-4xl"
        : "text-4xl sm:text-5xl md:text-6xl lg:text-7xl"
      : isPast
      ? isLaptop
        ? "text-sm sm:text-base"
        : "text-base sm:text-lg"
      : distance === 1
      ? isLaptop
        ? "text-lg sm:text-xl md:text-2xl"
        : "text-xl sm:text-2xl md:text-3xl lg:text-4xl"
      : distance === 2
      ? isLaptop
        ? "text-base sm:text-lg md:text-xl"
        : "text-lg sm:text-xl md:text-2xl"
      : isLaptop
      ? "text-sm sm:text-base"
      : "text-base sm:text-lg";

    let emphasis = "";
    let filter: string | undefined;

    if (!synced) {
      emphasis =
        "text-slate-800 dark:text-slate-200 font-medium opacity-85 hover:opacity-100";
    } else if (isActive) {
      emphasis = isLaptop
        ? "scale-[1.02] text-emerald-600 dark:text-emerald-400 font-black opacity-100 select-text z-10 drop-shadow-sm dark:drop-shadow-[0_4px_30px_rgba(52,211,153,0.5)]"
        : "scale-[1.03] text-emerald-600 dark:text-emerald-400 font-black opacity-100 drop-shadow-md dark:drop-shadow-[0_6px_36px_rgba(52,211,153,0.6)] select-text z-10";
    } else if (isPast) {
      emphasis =
        distance >= 4 && !userScrolling
          ? "opacity-0 pointer-events-none select-none"
          : "text-slate-400 dark:text-slate-500 font-normal opacity-25 hover:opacity-60";
    } else if (distance === 1) {
      emphasis =
        "text-slate-800 dark:text-slate-200 font-bold opacity-80 hover:opacity-100 hover:text-slate-900 dark:hover:text-white";
      filter = isLaptop ? undefined : "blur(0.2px)";
    } else if (distance === 2) {
      emphasis =
        "text-slate-600 dark:text-slate-400 font-semibold opacity-45 hover:opacity-75";
      filter = isLaptop ? undefined : "blur(0.6px)";
    } else if (distance === 3) {
      emphasis = userScrolling
        ? "text-slate-400 dark:text-slate-500 font-normal opacity-30 hover:opacity-70"
        : "text-slate-400 dark:text-slate-500 font-normal opacity-20";
    } else {
      emphasis = userScrolling
        ? "scale-90 text-slate-400 dark:text-slate-600 font-normal opacity-30 hover:opacity-70"
        : "opacity-0 pointer-events-none select-none scale-90";
    }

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
        style={filter ? { filter } : undefined}
        className={`relative block w-full origin-center select-none text-center font-sans leading-tight tracking-tight transition-[color,opacity,transform,font-size] duration-300 ease-out motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:focus-visible:outline-emerald-400 disabled:cursor-default ${sizeClass} ${emphasis}`}
      >
        <span className="mx-auto block break-words">{text}</span>
      </button>
    );
  }
);

LyricRow.displayName = "LyricRow";
