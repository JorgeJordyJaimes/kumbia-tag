import { ArrowLeft, Loader2, MonitorUp, Save } from "lucide-react";
import type { AudioMetadata } from "../../types";
import type { CalibrationMode } from "./types";

const MODES: ReadonlyArray<{ id: CalibrationMode; label: string }> = [
  { id: "text", label: "Texto" },
  { id: "sync", label: "Sincronizar" },
  { id: "fine", label: "Ajuste fino" },
];

export interface CalibrationHeaderProps {
  track: AudioMetadata;
  index: number;
  queueLength: number;
  mode: CalibrationMode;
  dirty: boolean;
  isSaving: boolean;
  onModeChange: (mode: CalibrationMode) => void;
  onSave: () => void;
  onClose: () => void;
  onOpenWindow?: () => void;
  openWindowLabel?: string;
}

/**
 * Cabecera del estudio: volver, progreso de la cola, pista, estado de guardado,
 * selector de modo y botón Guardar. No conoce el transporte ni el motor de audio.
 */
export function CalibrationHeader({
  track,
  index,
  queueLength,
  mode,
  dirty,
  isSaving,
  onModeChange,
  onSave,
  onClose,
  onOpenWindow,
  openWindowLabel,
}: CalibrationHeaderProps) {
  const title = track.title?.trim() || track.filename;
  const artist = track.artist?.trim() || track.album_artist?.trim() || "Artista desconocido";
  const progress = queueLength > 0 ? `${index + 1} / ${queueLength}` : "0 / 0";

  return (
    <header className="flex flex-shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-3 py-2 dark:border-white/[0.08] dark:bg-[#0a0e13]">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          title="Volver al editor (Esc)"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-[#18212a] dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Volver</span>
        </button>

        <span
          aria-hidden="true"
          className="hidden h-6 w-px bg-slate-200 sm:block dark:bg-white/10"
        />

        <span className="shrink-0 font-mono text-[11px] tabular-nums tracking-tight text-slate-500 dark:text-slate-400">
          {progress}
        </span>

        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h1>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{artist}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onOpenWindow && (
          <button
            type="button"
            onClick={onOpenWindow}
            disabled={isSaving}
            title={openWindowLabel ?? "Abrir en ventana"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-[#18212a] dark:hover:text-white"
          >
            <MonitorUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">
              {openWindowLabel ?? "Abrir en ventana"}
            </span>
          </button>
        )}

        <span
          className={`hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest sm:flex ${
            dirty ? "text-amber-500" : "text-slate-400 dark:text-slate-500"
          }`}
          aria-live="polite"
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              dirty ? "animate-pulse bg-amber-400" : "bg-emerald-500/80"
            }`}
          />
          {dirty ? "Pendiente" : "Guardado"}
        </span>

        <div
          role="group"
          aria-label="Modo de trabajo"
          className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/[0.08] dark:bg-[#121820]"
        >
          {MODES.map((item) => {
            const isActive = item.id === mode;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onModeChange(item.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  isActive
                    ? "bg-emerald-500/15 text-emerald-700 shadow-inner-bevel dark:text-emerald-300"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onSave}
          disabled={!dirty || isSaving}
          title="Guardar letra (Ctrl+Enter)"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isSaving ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </header>
  );
}
