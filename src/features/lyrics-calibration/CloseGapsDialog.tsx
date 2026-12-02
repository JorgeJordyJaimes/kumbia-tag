import { useEffect, useRef } from "react";
import { AlertTriangle, Link2, X } from "lucide-react";
import type { CloseGapsPlan } from "./calibrationUtils";
import { formatCalibrationTimestamp } from "./calibrationUtils";

export interface CloseGapsDialogProps {
  plan: CloseGapsPlan;
  onApply: () => void;
  onCancel: () => void;
}

/** Resumen legible de una línea del plan, con su texto recortado. */
function changeLabel(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "(sin texto)";
  return trimmed.length > 42 ? `${trimmed.slice(0, 42)}…` : trimmed;
}

/**
 * Vista previa de «Cerrar huecos»: enseña exactamente qué inicios se generan y
 * qué finales se estiran antes de tocar el borrador. Es un diálogo modal dentro
 * del estudio; el workspace se encarga de la trampa de foco y de `Esc`.
 */
export function CloseGapsDialog({ plan, onApply, onCancel }: CloseGapsDialogProps) {
  const applyRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    applyRef.current?.focus();
  }, []);

  const starts = plan.changes.filter((change) => change.target === "start");
  const ends = plan.changes.filter((change) => change.target === "end");
  const summaryParts: string[] = [];
  if (starts.length > 0) {
    summaryParts.push(
      `${starts.length} ${starts.length === 1 ? "inicio" : "inicios"}`
    );
  }
  if (ends.length > 0) {
    summaryParts.push(
      `${ends.length} ${ends.length === 1 ? "final estirado" : "finales estirados"}`
    );
  }

  return (
    <div
      className="absolute inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-gaps-title"
        aria-describedby="close-gaps-summary"
        data-close-gaps-dialog="true"
        className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#0a0e13]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-white/[0.08]">
          <div className="flex items-start gap-2">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <Link2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="close-gaps-title"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Cerrar huecos
              </h2>
              <p
                id="close-gaps-summary"
                className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400"
              >
                Se aplicarán {summaryParts.join(" y ") || "cambios"} sobre el
                borrador. Todavía no se ha guardado nada.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            title="Cancelar (Esc)"
            aria-label="Cancelar el cierre de huecos"
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {plan.changes.length > 0 && (
            <ul className="space-y-1">
              {plan.changes.map((change) => {
                const line = plan.lines[change.index];
                const isStart = change.target === "start";
                return (
                  <li
                    key={`${change.index}-${change.target}`}
                    className="flex items-center gap-2 rounded-md border border-slate-100 px-2 py-1.5 text-[11px] dark:border-white/[0.05]"
                  >
                    <span className="w-6 shrink-0 text-right font-mono tabular-nums text-slate-400 dark:text-slate-500">
                      {String(change.index + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`w-12 shrink-0 rounded px-1 py-0.5 text-center text-[10px] font-bold uppercase tracking-wide ${
                        isStart
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      }`}
                    >
                      {isStart ? "Inicio" : "Final"}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-slate-600 dark:text-slate-300">
                      {changeLabel(line?.text ?? "")}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                      {formatCalibrationTimestamp(change.from)} →{" "}
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {formatCalibrationTimestamp(change.to)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {plan.largeGaps.length > 0 && (
            <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {plan.largeGaps.length}{" "}
                {plan.largeGaps.length === 1 ? "hueco grande" : "huecos grandes"} sin tocar
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-700/80 dark:text-amber-200/70">
                Líneas{" "}
                {plan.largeGaps
                  .map((index) => String(index + 1).padStart(2, "0"))
                  .join(", ")}
                . Se conservan porque parecen pausas, pasajes o inicios marcados a
                mano.
              </p>
            </div>
          )}

          {plan.unresolved.length > 0 && (
            <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/[0.06] px-3 py-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-red-600 dark:text-red-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {plan.unresolved.length}{" "}
                {plan.unresolved.length === 1 ? "línea seguirá" : "líneas seguirán"} con
                final pero sin inicio
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-red-600/80 dark:text-red-200/70">
                Líneas{" "}
                {plan.unresolved
                  .map((index) => String(index + 1).padStart(2, "0"))
                  .join(", ")}
                . Marca su inicio a mano o revisa el final de la línea anterior antes
                de guardar.
              </p>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-200 px-4 py-3 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-[#18212a] dark:hover:text-white"
          >
            Cancelar
          </button>
          <button
            ref={applyRef}
            type="button"
            onClick={onApply}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-emerald-950 transition hover:bg-emerald-400"
          >
            Aplicar cierre
          </button>
        </footer>
      </div>
    </div>
  );
}
