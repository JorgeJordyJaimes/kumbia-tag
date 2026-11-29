import { useCallback, useEffect, useRef } from "react";
import { AlertCircle, Pause, Play, Tag } from "lucide-react";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { formatCalibrationTimestamp } from "./calibrationUtils";
import { isTextInputTarget, resolveCalibrationKey } from "./calibrationKeyboard";
import { CalibrationHeader } from "./CalibrationHeader";
import type { CalibrationSession, CalibrationTransport } from "./types";

export interface LyricsCalibrationWorkspaceProps {
  session: CalibrationSession;
  transport: CalibrationTransport;
  /** Valores reactivos del hook de audio; el transporte solo se usa para comandos. */
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  rate: number;
  isSaving: boolean;
  error: string | null;
  onSave: () => void;
  onClose: () => void;
}

/**
 * Superficie compartida del estudio de calibración: cabecera, lista de versos y
 * transporte. Es presentacional respecto al host: recibe el transporte y los
 * valores reactivos de audio, y lee el borrador y las acciones del store.
 *
 * Task 8 sustituye las filas y el transporte provisionales por los componentes
 * editables; Task 9 conecta la apertura real desde el editor y el reproductor.
 */
export function LyricsCalibrationWorkspace({
  session,
  transport,
  currentTime,
  duration,
  isPlaying,
  rate,
  isSaving,
  error,
  onSave,
  onClose,
}: LyricsCalibrationWorkspaceProps) {
  const lines = useLyricsCalibrationStore((s) => s.lines);
  const mode = useLyricsCalibrationStore((s) => s.mode);
  const activeLineIndex = useLyricsCalibrationStore((s) => s.activeLineIndex);
  const dirty = useLyricsCalibrationStore((s) => s.dirty);
  const setMode = useLyricsCalibrationStore((s) => s.setMode);
  const setActiveLine = useLyricsCalibrationStore((s) => s.setActiveLine);
  const stamp = useLyricsCalibrationStore((s) => s.stamp);
  const nudge = useLyricsCalibrationStore((s) => s.nudge);
  const undo = useLyricsCalibrationStore((s) => s.undo);
  const redo = useLyricsCalibrationStore((s) => s.redo);
  const commitTextEdit = useLyricsCalibrationStore((s) => s.commitTextEdit);

  const rootRef = useRef<HTMLDivElement | null>(null);

  const activeLine =
    activeLineIndex >= 0 && activeLineIndex < lines.length ? lines[activeLineIndex] : null;

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      transport.pause();
    } else {
      transport.play();
    }
  }, [isPlaying, transport]);

  /** Marca la línea activa con el tiempo vivo del transporte (sobrescribe). */
  const stampActiveLine = useCallback(() => {
    commitTextEdit();
    if (activeLineIndex < 0 || !lines[activeLineIndex]) return;
    stamp(activeLineIndex, transport.currentTime, true);
  }, [activeLineIndex, commitTextEdit, lines, stamp, transport]);

  /** Ajusta la línea activa ±`delta` segundos; sin tiempo, usa el actual. */
  const nudgeActiveLine = useCallback(
    (delta: number) => {
      commitTextEdit();
      if (activeLineIndex < 0 || !lines[activeLineIndex]) return;
      nudge(activeLineIndex, delta, transport.currentTime);
    },
    [activeLineIndex, commitTextEdit, lines, nudge, transport]
  );

  const handleUndo = useCallback(() => {
    commitTextEdit();
    undo();
  }, [commitTextEdit, undo]);

  const handleRedo = useCallback(() => {
    commitTextEdit();
    redo();
  }, [commitTextEdit, redo]);

  // Al abrir, el foco entra en el portal. Si el usuario venía escribiendo en el
  // editor de fondo, sus teclas deben llegar al estudio y no a un campo oculto.
  useEffect(() => {
    rootRef.current?.focus();
  }, []);

  // Atajos globales del estudio. Se registran en fase de captura para llegar
  // antes que los listeners de `window` del layout principal (Espacio de
  // App.tsx, Ctrl+S del editor, etc.); `preventDefault` + `stopPropagation`
  // impiden que la misma pulsación actúe dos veces sobre la ventana de fondo.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;

      const action = resolveCalibrationKey(event);
      if (!action) return;

      // Escape dentro de un campo de texto sale del campo (lo resuelve la fila
      // editable en Task 8); el estudio solo cierra desde fuera del input.
      if (action === "close" && isTextInputTarget(event.target)) return;

      // Enter confirma y avanza desde la fila (Task 8); el loop llega con el
      // transporte completo. El workspace no debe interceptarlos todavía.
      if (action === "commitAndAdvance" || action === "toggleLoop") return;

      event.preventDefault();
      event.stopPropagation();

      switch (action) {
        case "playPause":
          handlePlayPause();
          break;
        case "stampOverwrite":
          stampActiveLine();
          break;
        case "save":
          onSave();
          break;
        case "undo":
          handleUndo();
          break;
        case "redo":
          handleRedo();
          break;
        case "nudgeBack50":
          nudgeActiveLine(-0.05);
          break;
        case "nudgeForward50":
          nudgeActiveLine(0.05);
          break;
        case "nudgeBack200":
          nudgeActiveLine(-0.2);
          break;
        case "nudgeForward200":
          nudgeActiveLine(0.2);
          break;
        case "close":
          onClose();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [
    handlePlayPause,
    handleRedo,
    handleUndo,
    nudgeActiveLine,
    onClose,
    onSave,
    stampActiveLine,
  ]);

  const title = session.track.title?.trim() || session.track.filename;

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Estudio de calibración: ${title}`}
      className="fixed inset-0 z-[9998] flex animate-fade-in flex-col overflow-hidden bg-slate-50 font-sans text-slate-900 outline-none dark:bg-[#050505] dark:text-slate-100"
    >
      <CalibrationHeader
        track={session.track}
        index={session.index}
        queueLength={session.queue.length}
        mode={mode}
        dirty={dirty}
        isSaving={isSaving}
        onModeChange={setMode}
        onSave={onSave}
        onClose={onClose}
      />

      {error && (
        <div
          role="alert"
          className="flex flex-shrink-0 items-center gap-2 border-b border-red-500/30 bg-red-500/10 px-4 py-1.5 text-xs text-red-600 dark:text-red-300"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{error}</span>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 min-[1100px]:grid-cols-[minmax(0,3fr)_minmax(320px,2fr)] min-[1100px]:overflow-hidden">
        {/* Columna izquierda: letra. Task 8 reemplaza estas filas de solo lectura. */}
        <section
          aria-label="Letra de la pista"
          className="flex min-h-[320px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#0a0e13] min-[1100px]:min-h-0"
        >
          <div className="flex flex-shrink-0 items-center justify-between border-b border-slate-200 px-3 py-2 dark:border-white/[0.08]">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              Letra
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
              {lines.length} {lines.length === 1 ? "línea" : "líneas"}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5">
            {lines.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Aún no hay letra para esta pista. Pega o escribe la letra para empezar.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {lines.map((line, lineIndex) => {
                  const isActive = lineIndex === activeLineIndex;
                  return (
                    <li key={lineIndex}>
                      <button
                        type="button"
                        onClick={() => setActiveLine(lineIndex)}
                        aria-current={isActive ? "true" : undefined}
                        className={`flex w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition ${
                          isActive
                            ? "border-emerald-500/40 bg-emerald-500/10"
                            : "border-transparent hover:bg-slate-100 dark:hover:bg-white/[0.04]"
                        }`}
                      >
                        <span className="w-6 shrink-0 text-right font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                          {String(lineIndex + 1).padStart(2, "0")}
                        </span>
                        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300">
                          {formatCalibrationTimestamp(line.time)}
                        </span>
                        <span
                          aria-label={line.time >= 0 ? "Marcada" : "Sin marcar"}
                          className={`w-4 shrink-0 text-center text-[11px] ${
                            line.time >= 0
                              ? "text-emerald-500"
                              : "text-slate-300 dark:text-slate-600"
                          }`}
                        >
                          {line.time >= 0 ? "✓" : "·"}
                        </span>
                        <span
                          className={`min-w-0 flex-1 truncate text-[13px] ${
                            line.text
                              ? "text-slate-800 dark:text-slate-200"
                              : "italic text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          {line.text || "Sin texto"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Columna derecha: transporte provisional. Task 8 lo reemplaza. */}
        <aside
          aria-label="Transporte"
          className="flex flex-col gap-3 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#0a0e13] min-[1100px]:min-h-0"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              Transporte
            </h2>
            <span className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:border-white/[0.08] dark:text-slate-400">
              {rate.toFixed(2)}×
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePlayPause}
              aria-label={isPlaying ? "Pausar" : "Reproducir"}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-emerald-950 shadow-emerald-glow transition hover:bg-emerald-400 active:scale-95"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0">
              <p className="font-mono text-lg leading-tight tabular-nums text-slate-900 dark:text-slate-100">
                {formatCalibrationTimestamp(currentTime)}
              </p>
              <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                de {formatCalibrationTimestamp(duration)}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              Verso activo
            </p>
            <p
              className={`mt-1 text-sm ${
                activeLine
                  ? "truncate text-slate-800 dark:text-slate-200"
                  : "italic text-slate-400 dark:text-slate-500"
              }`}
            >
              {activeLine ? activeLine.text || "—" : "Sin verso seleccionado"}
            </p>
            {activeLine && (
              <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatCalibrationTimestamp(activeLine.time)}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={stampActiveLine}
            disabled={!activeLine}
            title="Marcar la línea activa con el tiempo actual (F2)"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Tag className="h-4 w-4" aria-hidden="true" />
            Marcar
          </button>

          <p className="mt-auto text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            Espacio reproduce o pausa · F2 / Ctrl+Espacio marcan · [ y ] ajustan 50 ms · Shift + [ y ]
            ajustan 200 ms · Esc cierra.
          </p>
        </aside>
      </div>
    </div>
  );
}
