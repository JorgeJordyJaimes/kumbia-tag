import React from "react";
import { AlertTriangle, Check } from "lucide-react";
import { RenamePreview } from "../../types";

interface DiffPreviewProps {
  previews: RenamePreview[];
  isLoading: boolean;
}

export const DiffPreview: React.FC<DiffPreviewProps> = ({ previews, isLoading }) => {
  return (
    <div className="border border-slate-200 dark:border-studio-border rounded-lg overflow-hidden bg-white dark:bg-studio-bg shadow-sm">
      <div className="grid grid-cols-[1.5fr_1.5fr_130px] bg-slate-50 dark:bg-studio-card/90 p-2 text-[11px] font-mono text-slate-600 dark:text-studio-textMuted border-b border-slate-200 dark:border-studio-border">
        <div>Nombre Actual</div>
        <div>Nuevo Nombre Planificado</div>
        <div>Estado</div>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-studio-border/50 max-h-[42vh] overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-xs text-slate-500 dark:text-studio-textMuted font-mono">
            Calculando plan transaccional de renombrado...
          </div>
        ) : previews.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 dark:text-studio-textMuted">
            No hay pistas seleccionadas para renombrar.
          </div>
        ) : (
          previews.map((item, idx) => (
            <div
              key={idx}
              className={`grid grid-cols-[1.5fr_1.5fr_130px] p-2 text-xs font-mono items-center transition ${
                item.has_conflict
                  ? "bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300"
                  : "hover:bg-slate-50 dark:hover:bg-studio-hover text-slate-700 dark:text-slate-300"
              }`}
            >
              <div className="truncate text-slate-600 dark:text-slate-400 pr-2" title={item.current_filename}>
                {item.current_filename}
              </div>
              <div className="truncate text-emerald-600 dark:text-emerald-400 font-medium pr-2" title={item.new_filename}>
                {item.new_filename}
              </div>
              <div className="truncate">
                {item.has_conflict ? (
                  <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1 text-[11px]" title={item.error}>
                    <AlertTriangle className="w-3 h-3 flex-shrink-0" /> Conflicto
                  </span>
                ) : item.current_filename === item.new_filename ? (
                  <span className="text-slate-400 dark:text-slate-500 text-[11px]">Sin cambios</span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-[11px]">
                    <Check className="w-3 h-3 flex-shrink-0" /> Válido
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
