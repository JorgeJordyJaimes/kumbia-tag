import { useCallback, useEffect, useRef } from "react";
import { AlertCircle } from "lucide-react";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { formatCalibrationTimestamp } from "./calibrationUtils";
import { isTextInputTarget, resolveCalibrationKey } from "./calibrationKeyboard";
import { CalibrationHeader } from "./CalibrationHeader";
import { CalibrationLineRow } from "./CalibrationLineRow";
import { CalibrationTransportPanel } from "./CalibrationTransport";
import type { CalibrationLoopRange } from "./CalibrationTransport";
import { CalibrationQueue } from "./CalibrationQueuePanel";
import type { CalibrationSession, CalibrationTransport } from "./types";

/** Aviso antes de abandonar una pista con cambios sin guardar. */
const CONFIRM_LEAVE_DIRTY = "Hay cambios sin guardar en esta pista. ¿Cambiar de pista de todos modos?";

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
  /**
   * Guarda la letra actual. Puede devolver `false` para indicar que el guardado
   * falló; en ese caso «Guardar y siguiente» no avanza de pista.
   */
  onSave: () => boolean | void | Promise<boolean | void>;
  onClose: () => void;
  /**
   * Cambia la pista abierta en la cola. Task 9 lo conecta a
   * `loadCalibrationEntry`; mientras falte, la navegación de la cola queda
   * deshabilitada.
   */
  onNavigate?: (index: number) => void;
}

/**
 * Superficie compartida del estudio de calibración: cabecera, filas editables,
 * transporte completo y cola. Es presentacional respecto al host: recibe el
 * transporte y los valores reactivos de audio, y lee el borrador y las acciones
 * del store.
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
  onNavigate,
}: LyricsCalibrationWorkspaceProps) {
  const lines = useLyricsCalibrationStore((s) => s.lines);
  const mode = useLyricsCalibrationStore((s) => s.mode);
  const activeLineIndex = useLyricsCalibrationStore((s) => s.activeLineIndex);
  const dirty = useLyricsCalibrationStore((s) => s.dirty);
  const setMode = useLyricsCalibrationStore((s) => s.setMode);
  const setActiveLine = useLyricsCalibrationStore((s) => s.setActiveLine);
  const setPlayback = useLyricsCalibrationStore((s) => s.setPlayback);
  const stamp = useLyricsCalibrationStore((s) => s.stamp);
  const nudge = useLyricsCalibrationStore((s) => s.nudge);
  const undo = useLyricsCalibrationStore((s) => s.undo);
  const redo = useLyricsCalibrationStore((s) => s.redo);
  const commitTextEdit = useLyricsCalibrationStore((s) => s.commitTextEdit);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const savingAndNextRef = useRef(false);

  const activeLine =
    activeLineIndex >= 0 && activeLineIndex < lines.length ? lines[activeLineIndex] : null;

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      transport.pause();
    } else {
      transport.play();
    }
  }, [isPlaying, transport]);

  const handleSeek = useCallback(
    (time: number) => {
      transport.seek(time);
    },
    [transport]
  );

  /** Aplica la velocidad en el motor y la guarda en la sesión. */
  const handleRateChange = useCallback(
    (nextRate: number) => {
      transport.setRate?.(nextRate);
      setPlayback({ rate: nextRate });
    },
    [setPlayback, transport]
  );

  /** El transporte es dueño del bucle activo; el workspace solo lo persiste. */
  const handleLoopChange = useCallback(
    (loop: CalibrationLoopRange) => {
      setPlayback({ loop });
    },
    [setPlayback]
  );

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

  /**
   * Alterna el bucle A-B: si ya hay uno lo quita; si no, lo crea desde el verso
   * activo hasta el siguiente verso con tiempo (o 4 s como respaldo).
   */
  const toggleLoop = useCallback(() => {
    commitTextEdit();
    if (session.playback.loop) {
      setPlayback({ loop: null });
      return;
    }

    const line = activeLine;
    const start = line && line.time >= 0 ? line.time : Math.max(0, transport.currentTime);
    let end = 0;
    for (let i = (line ? activeLineIndex : -1) + 1; i < lines.length; i++) {
      if (lines[i].time > start) {
        end = lines[i].time;
        break;
      }
    }
    if (end <= start) {
      end = duration > start ? Math.min(start + 4, duration) : start + 4;
    }
    if (end - start < 0.2) end = start + 0.2;

    setPlayback({ loop: { start, end } });
  }, [
    activeLine,
    activeLineIndex,
    commitTextEdit,
    duration,
    lines,
    session.playback.loop,
    setPlayback,
    transport,
  ]);

  /** Cambia de pista en la cola, confirmando antes si hay cambios sin guardar. */
  const requestNavigate = useCallback(
    (target: number) => {
      if (!onNavigate) return;
      if (target < 0 || target >= session.queue.length) return;
      if (target === session.index) return;

      commitTextEdit();
      if (dirty && !window.confirm(CONFIRM_LEAVE_DIRTY)) return;
      onNavigate(target);
    },
    [commitTextEdit, dirty, onNavigate, session.index, session.queue.length]
  );

  const handleQueueSelect = useCallback(
    (target: number) => {
      if (target === session.index) return;
      requestNavigate(target);
    },
    [requestNavigate, session.index]
  );

  const handleQueuePrev = useCallback(() => {
    requestNavigate(session.index - 1);
  }, [requestNavigate, session.index]);

  const handleQueueNext = useCallback(() => {
    requestNavigate(session.index + 1);
  }, [requestNavigate, session.index]);

  /**
   * Guarda y avanza solo si el guardado no falla. `onSave()` puede devolver
   * `false` (Task 9) para señalar un error; cualquier otro valor continúa.
   */
  const handleSaveAndNext = useCallback(async () => {
    const target = session.index + 1;
    if (!onNavigate || target >= session.queue.length) return;
    if (savingAndNextRef.current) return;

    savingAndNextRef.current = true;
    try {
      commitTextEdit();
      const saved = await onSave();
      if (saved === false) return;
      onNavigate(target);
    } catch {
      // Un guardado rechazado tampoco debe cambiar de pista.
    } finally {
      savingAndNextRef.current = false;
    }
  }, [commitTextEdit, onNavigate, onSave, session.index, session.queue.length]);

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

      // Escape dentro de un campo de texto solo sale del campo; Enter y F2 los
      // resuelve la fila editable para marcar la línea que tiene el foco.
      if (action === "close" && isTextInputTarget(event.target)) return;
      if (action === "commitAndAdvance") return;
      if (action === "stampOverwrite" && isTextInputTarget(event.target)) return;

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
        case "toggleLoop":
          toggleLoop();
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
    toggleLoop,
  ]);

  const title = session.track.title?.trim() || session.track.filename;
  const canNavigate = Boolean(onNavigate);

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
        {/* Columna izquierda: letra editable. */}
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
              <ul className="space-y-1">
                {lines.map((line, lineIndex) => (
                  <CalibrationLineRow
                    key={lineIndex}
                    line={line}
                    index={lineIndex}
                    isActive={lineIndex === activeLineIndex}
                    mode={mode}
                    transport={transport}
                    onSelect={setActiveLine}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Columna derecha: transporte, verso activo y cola. */}
        <aside
          aria-label="Transporte"
          className="flex flex-col gap-3 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#0a0e13] min-[1100px]:min-h-0"
        >
          <CalibrationTransportPanel
            transport={transport}
            currentTime={currentTime}
            duration={duration}
            isPlaying={isPlaying}
            rate={rate}
            loop={session.playback.loop}
            canStamp={Boolean(activeLine)}
            onTogglePlay={handlePlayPause}
            onSeek={handleSeek}
            onRateChange={handleRateChange}
            onLoopChange={handleLoopChange}
            onStamp={stampActiveLine}
          />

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

          <CalibrationQueue
            queue={session.queue}
            index={session.index}
            canNavigate={canNavigate}
            onSelect={handleQueueSelect}
            onPrev={handleQueuePrev}
            onNext={handleQueueNext}
            onSaveAndNext={handleSaveAndNext}
          />

          <p className="mt-auto text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            Espacio reproduce o pausa · F2 / Ctrl+Espacio marcan · [ y ] ajustan 50 ms · Shift + [ y ]
            ajustan 200 ms · L alterna el bucle · Esc cierra.
          </p>
        </aside>
      </div>
    </div>
  );
}
