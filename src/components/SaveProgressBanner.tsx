import React from "react";
import { Loader2 } from "lucide-react";

export interface SaveProgressState {
  current: number;
  total: number;
  path?: string;
}

interface SaveProgressBannerProps {
  progress: SaveProgressState | null;
  label?: string;
  accent?: "amber" | "emerald" | "sky";
}

/**
 * Barra de progreso en vivo compartida para operaciones de guardado masivo en disco.
 * Muestra siempre el conteo exacto (`actual / total`), porcentaje y archivo en proceso.
 */
export const SaveProgressBanner: React.FC<SaveProgressBannerProps> = ({
  progress,
  label = "Procesando archivos",
  accent = "emerald",
}) => {
  if (!progress || progress.total <= 0) return null;

  const clampedCurrent = Math.min(progress.current, progress.total);
  const percent = Math.round((clampedCurrent / progress.total) * 100);
  const fileName = progress.path ? progress.path.split(/[\\/]/).pop() : "";

  const accentClasses =
    accent === "amber"
      ? {
          container: "bg-amber-950/75 border-amber-500/40 text-amber-200",
          icon: "text-amber-400",
          badge: "bg-amber-500/20 text-amber-300 border-amber-500/40",
          barBg: "bg-black/50 border-amber-500/30",
          barFill: "bg-gradient-to-r from-amber-500 to-emerald-400",
        }
      : accent === "sky"
      ? {
          container: "bg-sky-950/75 border-sky-500/40 text-sky-200",
          icon: "text-sky-400",
          badge: "bg-sky-500/20 text-sky-300 border-sky-500/40",
          barBg: "bg-black/50 border-sky-500/30",
          barFill: "bg-gradient-to-r from-sky-500 to-emerald-400",
        }
      : {
          container: "bg-emerald-950/75 border-emerald-500/40 text-emerald-200",
          icon: "text-emerald-400",
          badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
          barBg: "bg-black/50 border-emerald-500/30",
          barFill: "bg-gradient-to-r from-emerald-500 to-teal-300",
        };

  return (
    <div
      className={`px-5 py-2.5 border-b ${accentClasses.container} font-mono text-xs space-y-1.5 animate-fade-in`}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Loader2 className={`w-3.5 h-3.5 animate-spin flex-shrink-0 ${accentClasses.icon}`} />
          <span className="font-semibold truncate">{label}</span>
          {fileName && (
            <span className="text-[11px] opacity-75 truncate hidden sm:inline">
              • {fileName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] font-bold tabular-nums">
            {clampedCurrent.toLocaleString()} / {progress.total.toLocaleString()} pistas
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums border ${accentClasses.badge}`}
          >
            {percent}%
          </span>
        </div>
      </div>

      <div className={`w-full h-2 rounded-full overflow-hidden border ${accentClasses.barBg}`}>
        <div
          className={`h-full ${accentClasses.barFill} transition-[width] duration-150`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};
