import { memo } from "react";
import { ChevronLeft, ChevronRight, SkipForward } from "lucide-react";
import { getQueueWindow } from "./calibrationQueue";
import type { CalibrationQueueItem } from "./types";

/** Motivo mostrado cuando la cola aún no tiene a dónde navegar. */
export const QUEUE_NAV_UNAVAILABLE_TITLE =
  "Disponible al abrir el estudio desde el editor o el reproductor";

const NAV_BUTTON =
  "inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white";

export interface CalibrationQueueProps {
  queue: CalibrationQueueItem[];
  index: number;
  /** `false` mientras el estudio no reciba un `onNavigate` real. */
  canNavigate: boolean;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  /** Puede ser asíncrono: el workspace espera el guardado antes de navegar. */
  onSaveAndNext: () => void | Promise<void>;
}

/**
 * Cola compacta del estudio con la pista actual resaltada y los controles de
 * navegación. No decide cuándo se puede cambiar de pista: el workspace valida
 * los cambios sin guardar y llama a `onNavigate`.
 */
export const CalibrationQueue = memo(function CalibrationQueue({
  queue,
  index,
  canNavigate,
  onSelect,
  onPrev,
  onNext,
  onSaveAndNext,
}: CalibrationQueueProps) {
  const progress = queue.length > 0 ? `${index + 1} / ${queue.length}` : "0 / 0";
  const hasPrevious = canNavigate && index > 0;
  const hasNext = canNavigate && index >= 0 && index < queue.length - 1;
  const { start, end } = getQueueWindow(index, queue.length);
  const visibleItems = queue.slice(start, end);

  return (
    <section
      aria-label="Cola de calibración"
      className="rounded-lg border border-slate-200 bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.02]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-2.5 py-1.5 dark:border-white/[0.08]">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
          Cola
        </h3>
        <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
          {progress}
        </span>
      </div>

      {queue.length > 0 && (
        <p className="border-b border-slate-200 px-2.5 py-1 font-mono text-[10px] tabular-nums text-slate-400 dark:border-white/[0.08] dark:text-slate-500">
          Mostrando {start + 1}–{end} de {queue.length}
        </p>
      )}

      {queue.length === 0 ? (
        <p className="px-3 py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
          No hay pistas en la cola.
        </p>
      ) : (
        <ul className="max-h-44 overflow-y-auto p-1">
          {visibleItems.map((item, offset) => {
            const itemIndex = start + offset;
            const isCurrent = itemIndex === index;
            return (
              <li key={`${item.path}-${itemIndex}`}>
                <button
                  type="button"
                  onClick={() => onSelect(itemIndex)}
                  aria-current={isCurrent ? "true" : undefined}
                  aria-disabled={!canNavigate || undefined}
                  title={canNavigate ? item.path : QUEUE_NAV_UNAVAILABLE_TITLE}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition ${
                    isCurrent
                      ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                      : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-white/[0.05]"
                  }`}
                >
                  <span className="w-5 shrink-0 text-right font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                    {itemIndex + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold">{item.title}</span>
                    <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {item.artist || "Artista desconocido"}
                    </span>
                  </span>
                  {!item.hasLyrics && (
                    <span
                      title="Sin letra"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-1 border-t border-slate-200 px-2 py-1.5 dark:border-white/[0.08]">
        <span title={canNavigate ? "Pista anterior" : QUEUE_NAV_UNAVAILABLE_TITLE}>
          <button type="button" onClick={onPrev} disabled={!hasPrevious} className={NAV_BUTTON}>
            <ChevronLeft className="h-3 w-3" aria-hidden="true" />
            Anterior
          </button>
        </span>
        <span title={canNavigate ? "Pista siguiente" : QUEUE_NAV_UNAVAILABLE_TITLE}>
          <button type="button" onClick={onNext} disabled={!hasNext} className={NAV_BUTTON}>
            Siguiente
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </span>
        <span
          className="ml-auto"
          title={canNavigate ? "Guardar y pasar a la siguiente pista" : QUEUE_NAV_UNAVAILABLE_TITLE}
        >
          <button
            type="button"
            onClick={() => {
              void onSaveAndNext();
            }}
            disabled={!hasNext}
            className={`${NAV_BUTTON} border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300`}
          >
            <SkipForward className="h-3 w-3" aria-hidden="true" />
            Guardar y siguiente
          </button>
        </span>
      </div>
    </section>
  );
});
