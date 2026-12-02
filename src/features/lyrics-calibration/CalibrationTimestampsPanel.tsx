import { Eraser, Link2 } from "lucide-react";
import type { LyricLine } from "../../services/lyricsService";
import { CalibrationLineRow } from "./CalibrationLineRow";
import { SECTION_ACTION, SECTION_TITLE } from "./calibrationStyles";
import type { CalibrationMode, CalibrationTransport } from "./types";

export interface CalibrationTimestampsPanelProps {
  lines: LyricLine[];
  activeLineIndex: number;
  mode: CalibrationMode;
  transport: CalibrationTransport;
  hasTimestamps: boolean;
  hasEndTimes: boolean;
  onSelect: (index: number) => void;
  onCloseGaps: () => void;
  onClearTimestamps: () => void;
  onFocusEditor: () => void;
}

/**
 * Listado de versos con sus tiempos. Vive en la columna derecha, justo debajo
 * del verso activo, y comparte el array de líneas con el editor de LETRA.
 */
export function CalibrationTimestampsPanel({
  lines,
  activeLineIndex,
  mode,
  transport,
  hasTimestamps,
  hasEndTimes,
  onSelect,
  onCloseGaps,
  onClearTimestamps,
  onFocusEditor,
}: CalibrationTimestampsPanelProps) {
  const timedCount = lines.filter((line) => line.time >= 0).length;

  return (
    <section
      aria-label="Timestamps de la letra"
      className="flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.02] min-[1100px]:min-h-0"
    >
      <div className="flex flex-shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-2.5 py-1.5 dark:border-white/[0.08]">
        <div className="flex items-baseline gap-2">
          <h2 className={SECTION_TITLE}>Timestamps</h2>
          <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
            {lines.length} {lines.length === 1 ? "línea" : "líneas"} · {timedCount} con
            tiempo
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCloseGaps}
            disabled={!hasEndTimes}
            title="Deriva el inicio de cada línea desde el final de la anterior; marca antes el inicio de la primera línea a mano"
            className={`${SECTION_ACTION} hover:border-lime-500/50 hover:bg-lime-400/10 hover:text-lime-700 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-lime-300`}
          >
            <Link2 className="h-3 w-3" aria-hidden="true" />
            Cerrar huecos
          </button>
          <button
            type="button"
            onClick={onClearTimestamps}
            disabled={!hasTimestamps}
            title="Borrar todas las marcas de inicio y final de esta canción"
            className={`${SECTION_ACTION} hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-red-300`}
          >
            <Eraser className="h-3 w-3" aria-hidden="true" />
            Borrar timestamps
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {lines.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-8 text-center">
            <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">
              Aún no hay líneas. Escribe en LETRA para crear la primera.
            </p>
            <button
              type="button"
              onClick={onFocusEditor}
              className={`${SECTION_ACTION} px-2.5 py-1.5 text-[11px]`}
            >
              Escribir en LETRA
            </button>
          </div>
        ) : (
          <ul className="space-y-1">
            {lines.map((line, index) => (
              <CalibrationLineRow
                key={index}
                line={line}
                index={index}
                isActive={index === activeLineIndex}
                mode={mode}
                transport={transport}
                onSelect={onSelect}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
