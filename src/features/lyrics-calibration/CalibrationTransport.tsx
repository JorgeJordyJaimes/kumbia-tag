import { useEffect, useRef } from "react";
import { Flag, Pause, Play, Repeat, Square, Tag, Volume2, VolumeX } from "lucide-react";
import { formatCalibrationTimestamp } from "./calibrationUtils";
import { SECTION_TITLE } from "./calibrationStyles";
import type { CalibrationPlaybackState, CalibrationTransport } from "./types";

/** Velocidades de reproducción disponibles en el estudio. */
export const CALIBRATION_RATES = [0.5, 0.75, 1, 1.25, 1.5] as const;

/** Bucle A-B del transporte; mismo tipo que `playback.loop` de la sesión. */
export type CalibrationLoopRange = CalibrationPlaybackState["loop"];

/** Duración por defecto de un bucle creado de golpe, en segundos. */
const LOOP_SPAN = 4;

/** Hueco mínimo entre A y B para que el bucle sea audible. */
const LOOP_MIN_SPAN = 0.2;

export interface CalibrationTransportPanelProps {
  transport: CalibrationTransport;
  /** Valor reactivo del hook: es lo único que se pinta del tiempo. */
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  rate: number;
  /** Volumen del estudio, de 0 a 1. */
  volume: number;
  loop: CalibrationLoopRange;
  /** `false` cuando no hay verso activo que marcar. */
  canStamp: boolean;
  /** `false` cuando no hay verso activo al que marcar el final. */
  canStampEnd: boolean;
  onTogglePlay: () => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onRateChange: (rate: number) => void;
  onVolumeChange: (volume: number) => void;
  onLoopChange: (loop: CalibrationLoopRange) => void;
  onStampStart: () => void;
  onStampEnd: () => void;
}

/**
 * Panel de transporte del estudio: play/pausa, tiempo, barra de búsqueda,
 * velocidad, bucle A-B y los dos botones grandes de marcar inicio/final.
 *
 * Recibe el tiempo reactivo del hook (nunca lee `transport.currentTime` para
 * pintar) y usa `transport` solo para comandos. El cierre del bucle se aplica
 * sobre cada actualización de `currentTime`, equivalente al `timeupdate`.
 */
export function CalibrationTransportPanel({
  transport,
  currentTime,
  duration,
  isPlaying,
  rate,
  volume,
  loop,
  canStamp,
  canStampEnd,
  onTogglePlay,
  onStop,
  onSeek,
  onRateChange,
  onVolumeChange,
  onLoopChange,
  onStampStart,
  onStampEnd,
}: CalibrationTransportPanelProps) {
  /** Último volumen audible para que el botón de silencio lo restaure. */
  const lastAudibleVolumeRef = useRef(volume > 0 ? volume : 1);
  if (volume > 0) lastAudibleVolumeRef.current = volume;

  useEffect(() => {
    if (!loop) return;
    // El cierre se compara con el tiempo vivo del motor; `currentTime` solo
    // dispara la comprobación en cada actualización reactiva.
    if (transport.currentTime >= loop.end) transport.seek(loop.start);
  }, [currentTime, loop, transport]);

  const max = duration > 0 ? duration : 0;
  const sliderValue = Math.min(Math.max(currentTime, 0), max || 0);
  const muted = volume <= 0.001;
  const volumePercent = Math.round((muted ? 0 : volume) * 100);

  /** Silencia el estudio o restaura el último volumen audible. */
  const handleToggleMute = () => {
    onVolumeChange(muted ? lastAudibleVolumeRef.current : 0);
  };

  /** Crea un bucle de 4 s (o lo quita si ya existe) alrededor del tiempo actual. */
  const handleToggleLoop = () => {
    if (loop) {
      onLoopChange(null);
      return;
    }
    const start = Math.max(0, transport.currentTime);
    const end = duration > start ? Math.min(start + LOOP_SPAN, duration) : start + LOOP_SPAN;
    onLoopChange({ start, end: end > start ? end : start + LOOP_MIN_SPAN });
  };

  /** Fija A en el tiempo actual, conservando B si sigue por delante. */
  const handleSetLoopStart = () => {
    const start = Math.max(0, transport.currentTime);
    const fallback = duration > start ? Math.min(start + LOOP_SPAN, duration) : start + LOOP_SPAN;
    const end = loop && loop.end > start ? loop.end : fallback;
    onLoopChange({ start, end: end > start ? end : start + LOOP_MIN_SPAN });
  };

  /** Fija B en el tiempo actual, conservando A si sigue por detrás. */
  const handleSetLoopEnd = () => {
    const end = Math.max(LOOP_MIN_SPAN, transport.currentTime);
    const start = loop && loop.start < end ? loop.start : Math.max(0, end - LOOP_SPAN);
    onLoopChange({ start, end });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className={SECTION_TITLE}>Transporte</h2>
        <span className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:border-white/[0.08] dark:text-slate-400">
          {rate.toFixed(2)}×
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pausar" : "Reproducir"}
            title={isPlaying ? "Pausar (Espacio)" : "Reproducir (Espacio)"}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-emerald-950 shadow-emerald-glow transition hover:bg-emerald-400 active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onStop}
            disabled={max <= 0}
            aria-label="Detener"
            title="Detener y volver al inicio"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-red-400/50 dark:hover:text-red-300"
          >
            <Square className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>
        </div>

        <div className="min-w-0">
          <p className="font-mono text-lg leading-tight tabular-nums text-slate-900 dark:text-slate-100">
            {formatCalibrationTimestamp(currentTime)}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            de {formatCalibrationTimestamp(max)}
          </p>
        </div>

        <div
          role="group"
          aria-label="Volumen del estudio"
          className="ml-auto flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 dark:border-white/[0.08] dark:bg-white/[0.02]"
        >
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "Activar sonido" : "Silenciar"}
            aria-pressed={muted}
            title={muted ? "Activar sonido" : "Silenciar"}
            className="shrink-0 p-0.5 text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-emerald-300"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-red-500" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(event) => onVolumeChange(Number.parseFloat(event.target.value))}
            aria-label="Volumen del estudio"
            title={`Volumen: ${volumePercent}%`}
            className="h-1.5 w-16 cursor-pointer accent-emerald-500 sm:w-20"
          />
          <span className="w-8 shrink-0 text-right font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
            {volumePercent}%
          </span>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={max}
        step={0.01}
        value={sliderValue}
        onChange={(event) => onSeek(Number.parseFloat(event.target.value))}
        disabled={max <= 0}
        aria-label="Posición de reproducción"
        title="Buscar en la pista"
        className="h-1.5 w-full cursor-pointer rounded-full accent-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
      />

      <div role="group" aria-label="Velocidad de reproducción" className="flex flex-wrap items-center gap-1">
        {CALIBRATION_RATES.map((value) => {
          const isActive = Math.abs(value - rate) < 0.001;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isActive}
              onClick={() => onRateChange(value)}
              title={`Reproducir a ${value}×`}
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums transition ${
                isActive
                  ? "border-emerald-500/50 bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {value}×
            </button>
          );
        })}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-white/[0.08] dark:bg-white/[0.02]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-pressed={Boolean(loop)}
            onClick={handleToggleLoop}
            title="Activar o quitar el bucle A-B (L)"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide transition ${
              loop
                ? "border-lime-400/60 bg-lime-400/15 text-lime-800 dark:border-lime-400/50 dark:text-lime-200"
                : "border-lime-500/30 bg-lime-400/5 text-lime-700 hover:border-lime-500/50 hover:bg-lime-400/10 dark:border-lime-400/20 dark:bg-lime-400/[0.05] dark:text-lime-300 dark:hover:bg-lime-400/10"
            }`}
          >
            <Repeat className="h-3 w-3" aria-hidden="true" />
            Bucle A-B
          </button>

          <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
            {loop
              ? `A ${formatCalibrationTimestamp(loop.start)} → B ${formatCalibrationTimestamp(loop.end)}`
              : "Sin bucle"}
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-1">
          <button
            type="button"
            onClick={handleSetLoopStart}
            title="Fijar el inicio del bucle en el tiempo actual"
            className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:text-emerald-300"
          >
            Fijar A
          </button>
          <button
            type="button"
            onClick={handleSetLoopEnd}
            title="Fijar el final del bucle en el tiempo actual"
            className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 transition hover:border-emerald-500/50 hover:text-emerald-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:text-emerald-300"
          >
            Fijar B
          </button>
          <button
            type="button"
            onClick={() => onLoopChange(null)}
            disabled={!loop}
            title="Quitar el bucle A-B"
            className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400 dark:hover:text-slate-200"
          >
            Limpiar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={onStampStart}
          disabled={!canStamp}
          title="Marcar el inicio del verso activo y avanzar (el tiempo se toma del audio)"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Tag className="h-4 w-4" aria-hidden="true" />
          Marcar inicio
        </button>
        <button
          type="button"
          onClick={onStampEnd}
          disabled={!canStampEnd}
          title={
            canStampEnd
              ? "Marcar el final del verso activo y avanzar (no requiere inicio)"
              : "Selecciona un verso para marcar su final"
          }
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-bold text-sky-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          Marcar final
        </button>
      </div>
    </div>
  );
}
