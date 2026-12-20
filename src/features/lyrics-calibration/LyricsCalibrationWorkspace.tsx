import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { parseLrc } from "../../services/lyricsService";
import { confirmAction } from "../../lib/confirm";
import {
  formatCalibrationTimestamp,
  getFirstContentIndex,
  loadCalibrationLines,
  planCloseGaps,
} from "./calibrationUtils";
import type { CloseGapsPlan } from "./calibrationUtils";
import { SECTION_TITLE } from "./calibrationStyles";
import { getFocusableElements, getNextFocusableIndex } from "./focusTrap";
import { isTextInputTarget, resolveCalibrationKey } from "./calibrationKeyboard";
import { CalibrationHeader } from "./CalibrationHeader";
import { CalibrationTimestampsPanel } from "./CalibrationTimestampsPanel";
import { CloseGapsDialog } from "./CloseGapsDialog";
import { CalibrationTransportPanel } from "./CalibrationTransport";
import type { CalibrationLoopRange } from "./CalibrationTransport";
import { CalibrationQueue } from "./CalibrationQueuePanel";
import { lineIndexAt } from "./lyricsDraft";
import { LyricsTextEditor } from "./LyricsTextEditor";
import type { CalibrationSession, CalibrationTransport } from "./types";

/** Aviso antes de abandonar una pista con cambios sin guardar. */
const CONFIRM_LEAVE_DIRTY =
  "Hay cambios sin guardar en esta pista. Si cambias de pista, se descartarán. ¿Descartar y cambiar?";

/** Aviso antes de reemplazar el borrador con la letra del portapapeles. */
const CONFIRM_REPLACE_DIRTY =
  "Hay cambios sin guardar en esta pista. Si pegas una letra nueva, se descartarán. ¿Reemplazar la letra?";

/** Botones del aviso de descarte al navegar. */
const DISCARD_NAV_LABELS = {
  okLabel: "Descartar y cambiar",
  cancelLabel: "Seguir aquí",
} as const;

export interface LyricsCalibrationWorkspaceProps {
  session: CalibrationSession;
  transport: CalibrationTransport;
  /** Valores reactivos del hook de audio; el transporte solo se usa para comandos. */
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  rate: number;
  /** Volumen del estudio, de 0 a 1. */
  volume: number;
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
  /** Abre el estudio en la ventana independiente. Solo en el host integrado. */
  onOpenWindow?: () => void;
  /** Texto del botón: «Abrir en ventana» o «Abrir en segunda pantalla». */
  windowLabel?: string;
}

/**
 * Superficie compartida del estudio de calibración: cabecera, editor LETRA,
 * cola, transporte, verso activo y lista TIMESTAMPS. Es presentacional respecto
 * al host: recibe el transporte y los valores reactivos de audio, y lee el
 * borrador y las acciones del store.
 */
export function LyricsCalibrationWorkspace({
  session,
  transport,
  currentTime,
  duration,
  isPlaying,
  rate,
  volume,
  isSaving,
  error,
  onSave,
  onClose,
  onNavigate,
  onOpenWindow,
  windowLabel,
}: LyricsCalibrationWorkspaceProps) {
  const lines = useLyricsCalibrationStore((s) => s.lines);
  const mode = useLyricsCalibrationStore((s) => s.mode);
  const activeLineIndex = useLyricsCalibrationStore((s) => s.activeLineIndex);
  const dirty = useLyricsCalibrationStore((s) => s.dirty);
  const setMode = useLyricsCalibrationStore((s) => s.setMode);
  const setActiveLine = useLyricsCalibrationStore((s) => s.setActiveLine);
  const setPlayback = useLyricsCalibrationStore((s) => s.setPlayback);
  const stamp = useLyricsCalibrationStore((s) => s.stamp);
  const stampEnd = useLyricsCalibrationStore((s) => s.stampEnd);
  const clearAllTimestamps = useLyricsCalibrationStore((s) => s.clearAllTimestamps);
  const nudge = useLyricsCalibrationStore((s) => s.nudge);
  const insertLine = useLyricsCalibrationStore((s) => s.insertLine);
  const setLines = useLyricsCalibrationStore((s) => s.setLines);
  const undo = useLyricsCalibrationStore((s) => s.undo);
  const redo = useLyricsCalibrationStore((s) => s.redo);
  const beginTextEdit = useLyricsCalibrationStore((s) => s.beginTextEdit);
  const updateLyricsText = useLyricsCalibrationStore((s) => s.updateLyricsText);
  const commitTextEdit = useLyricsCalibrationStore((s) => s.commitTextEdit);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const savingAndNextRef = useRef(false);
  const openerRef = useRef<HTMLElement | null>(null);
  const lyricsEditorRef = useRef<HTMLTextAreaElement>(null);
  const [gapPlan, setGapPlan] = useState<CloseGapsPlan | null>(null);

  const activeLine =
    activeLineIndex >= 0 && activeLineIndex < lines.length ? lines[activeLineIndex] : null;

  const lyricsText = lines.map((line) => line.text).join("\n");

  /**
   * Enfoca el editor de LETRA en el siguiente frame, cuando React ya aplicó el
   * texto nuevo. El cursor se coloca al inicio o al final del último renglón.
   */
  const focusLyricsEditorAt = useCallback(
    (position: number | "end") => {
      window.requestAnimationFrame(() => {
        const editor = lyricsEditorRef.current;
        if (!editor) return;
        editor.focus();
        const end =
          position === "end"
            ? editor.value.length
            : Math.max(0, Math.min(position, editor.value.length));
        editor.setSelectionRange(end, end);
        const total = useLyricsCalibrationStore.getState().lines.length;
        if (total > 0) {
          setActiveLine(Math.min(lineIndexAt(editor.value, end), total - 1));
        }
      });
    },
    [setActiveLine]
  );

  /** Añade una línea vacía al final de la letra y deja el cursor en ella. */
  const handleAddLine = useCallback(() => {
    commitTextEdit();
    const nextIndex = useLyricsCalibrationStore.getState().lines.length;
    insertLine(nextIndex - 1);
    setActiveLine(nextIndex);
    focusLyricsEditorAt("end");
  }, [commitTextEdit, focusLyricsEditorAt, insertLine, setActiveLine]);

  /**
   * Reemplaza el borrador con el texto del portapapeles. Acepta LRC con
   * timestamps o letra plana; la plana queda sin marcar y en modo Sincronizar.
   * Un portapapeles vacío (o ilegible) no cambia nada.
   */
  const handlePasteLyrics = useCallback(async () => {
    if (
      dirty &&
      !(await confirmAction(CONFIRM_REPLACE_DIRTY, {
        okLabel: "Reemplazar",
        cancelLabel: "Cancelar",
      }))
    ) {
      return;
    }

    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      return;
    }
    if (!text.trim()) return;

    const parsed = parseLrc(text, duration);
    const nextLines = loadCalibrationLines(parsed);
    if (nextLines.length === 0) return;

    commitTextEdit();
    setLines(nextLines, true);
    setMode(parsed.synced ? "fine" : "sync");
    setActiveLine(0);
    focusLyricsEditorAt(0);
  }, [
    commitTextEdit,
    dirty,
    duration,
    focusLyricsEditorAt,
    setActiveLine,
    setLines,
    setMode,
  ]);

  const handleLyricsTextChange = useCallback(
    (text: string) => {
      updateLyricsText(text);
    },
    [updateLyricsText]
  );

  const handlePasteEditor = useCallback(() => {
    void handlePasteLyrics();
  }, [handlePasteLyrics]);

  const handleLyricsCursorLine = useCallback(
    (index: number) => {
      const total = useLyricsCalibrationStore.getState().lines.length;
      const next = total === 0 ? -1 : Math.min(Math.max(index, 0), total - 1);
      if (next !== activeLineIndex) setActiveLine(next);
    },
    [activeLineIndex, setActiveLine]
  );

  const handleLyricsStartEdit = useCallback(() => {
    commitTextEdit();
    beginTextEdit(-1);
  }, [beginTextEdit, commitTextEdit]);

  const handleFocusEditor = useCallback(() => {
    focusLyricsEditorAt("end");
  }, [focusLyricsEditorAt]);

  const hasTimestamps = lines.some(
    (line) => line.time >= 0 || line.endTime !== undefined
  );
  const hasEndTimes = lines.some((line) => line.endTime !== undefined);

  /**
   * Calcula el cierre de huecos sobre el borrador actual y abre la vista previa.
   * No toca nada hasta que el usuario confirma en el diálogo.
   */
  const handleOpenCloseGaps = useCallback(() => {
    commitTextEdit();
    const current = useLyricsCalibrationStore.getState().lines;
    const firstIndex = getFirstContentIndex(current);
    if (firstIndex >= 0 && current[firstIndex].time < 0) {
      window.alert(
        "Marca el inicio de la primera línea antes de cerrar huecos. La primera línea no se calcula automáticamente. Puedes guardar el trabajo sin cerrar huecos."
      );
      return;
    }

    const plan = planCloseGaps(current);
    if (plan.changes.length === 0) {
      if (plan.unresolved.length > 0) {
        window.alert(
          "No hay huecos que cerrar, pero hay líneas con final y sin inicio. Marca el inicio de la primera línea o revisa el final de la línea anterior."
        );
      } else {
        window.alert("No hay huecos que cerrar en esta letra.");
      }
      return;
    }
    setGapPlan(plan);
  }, [commitTextEdit]);

  const handleApplyCloseGaps = useCallback(() => {
    if (!gapPlan) return;
    const firstChange = gapPlan.changes[0];
    setLines(gapPlan.lines, true);
    setGapPlan(null);
    if (firstChange) setActiveLine(firstChange.index);
  }, [gapPlan, setActiveLine, setLines]);

  const handleCancelCloseGaps = useCallback(() => {
    setGapPlan(null);
  }, []);

  /** Borra todos los inicios y finales del borrador, tras confirmación. */
  const handleClearAllTimestamps = useCallback(async () => {
    if (!hasTimestamps) return;
    if (
      !(await confirmAction(
        "¿Borrar todas las marcas de tiempo de esta canción? La letra se conserva; podrás guardar después.",
        { okLabel: "Borrar", cancelLabel: "Cancelar" }
      ))
    ) {
      return;
    }
    commitTextEdit();
    clearAllTimestamps();
    setActiveLine(0);
  }, [clearAllTimestamps, commitTextEdit, hasTimestamps, setActiveLine]);

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      transport.pause();
    } else {
      transport.play();
    }
  }, [isPlaying, transport]);

  /** Detiene la reproducción y devuelve la pista al inicio. */
  const handleStop = useCallback(() => {
    transport.stop?.();
  }, [transport]);

  const handleSeek = useCallback(
    (time: number) => {
      transport.seek(time);
    },
    [transport]
  );

  /** Aplica el volumen en el motor de audio del estudio. */
  const handleVolumeChange = useCallback(
    (nextVolume: number) => {
      transport.setVolume?.(nextVolume);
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
    // Se lee el estado vivo: el cursor del editor puede haber cambiado de
    // línea entre el render y la pulsación de F2.
    const current = useLyricsCalibrationStore.getState();
    if (
      current.activeLineIndex < 0 ||
      !current.lines[current.activeLineIndex]
    ) {
      return;
    }
    stamp(current.activeLineIndex, transport.currentTime, true);
  }, [commitTextEdit, stamp, transport]);

  /** Pasa a la línea siguiente tras una marcación; en la última, se queda. */
  const advanceAfterStamp = useCallback(() => {
    const total = useLyricsCalibrationStore.getState().lines.length;
    if (total === 0) return;
    setActiveLine(Math.min(activeLineIndex + 1, total - 1));
  }, [activeLineIndex, setActiveLine]);

  /** Botón grande «Marcar inicio»: marca y avanza. */
  const stampStartAndAdvance = useCallback(() => {
    commitTextEdit();
    if (activeLineIndex < 0 || !lines[activeLineIndex]) return;
    stamp(activeLineIndex, transport.currentTime, true);
    advanceAfterStamp();
  }, [activeLineIndex, advanceAfterStamp, commitTextEdit, lines, stamp, transport]);

  /** Botón grande «Marcar final»: marca el fin (haya o no inicio) y avanza. */
  const stampEndAndAdvance = useCallback(() => {
    commitTextEdit();
    if (activeLineIndex < 0) return;
    const line = lines[activeLineIndex];
    if (!line) return;
    // Un final anterior al inicio no se acepta; no se avanza para no perder el punto.
    if (line.time >= 0 && transport.currentTime < line.time) return;
    stampEnd(activeLineIndex, transport.currentTime);
    advanceAfterStamp();
  }, [activeLineIndex, advanceAfterStamp, commitTextEdit, lines, stampEnd, transport]);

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
    async (target: number) => {
      if (!onNavigate) return;
      if (target < 0 || target >= session.queue.length) return;
      if (target === session.index) return;

      commitTextEdit();
      if (dirty && !(await confirmAction(CONFIRM_LEAVE_DIRTY, DISCARD_NAV_LABELS))) {
        return;
      }
      onNavigate(target);
    },
    [commitTextEdit, dirty, onNavigate, session.index, session.queue.length]
  );

  const handleQueueSelect = useCallback(
    (target: number) => {
      if (target === session.index) return;
      void requestNavigate(target);
    },
    [requestNavigate, session.index]
  );

  const handleQueuePrev = useCallback(() => {
    void requestNavigate(session.index - 1);
  }, [requestNavigate, session.index]);

  const handleQueueNext = useCallback(() => {
    void requestNavigate(session.index + 1);
  }, [requestNavigate, session.index]);

  /** Cierra la edición de texto pendiente antes de guardar. */
  const handleSave = useCallback(() => {
    commitTextEdit();
    void onSave();
  }, [commitTextEdit, onSave]);

  /** Confirma el texto pendiente antes de transferir la sesión a otra ventana. */
  const handleOpenWindow = useCallback(() => {
    commitTextEdit();
    onOpenWindow?.();
  }, [commitTextEdit, onOpenWindow]);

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
  // Al cerrar, el foco vuelve al control que abrió el diálogo.
  useEffect(() => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    rootRef.current?.focus();

    return () => {
      const opener = openerRef.current;
      if (opener && document.contains(opener)) opener.focus();
    };
  }, []);

  // Mantiene visible la línea activa cuando los botones grandes avanzan solos.
  useEffect(() => {
    if (activeLineIndex < 0) return;
    const row = rootRef.current?.querySelector<HTMLElement>(
      `[data-calibration-line="${activeLineIndex}"]`
    );
    row?.scrollIntoView({ block: "nearest" });
  }, [activeLineIndex]);

  // Atajos globales del estudio. Se registran en fase de captura para llegar
  // antes que los listeners de `window` del layout principal (Espacio de
  // App.tsx, Ctrl+S del editor, etc.); `preventDefault` + `stopPropagation`
  // impiden que la misma pulsación actúe dos veces sobre la ventana de fondo.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;

      // El diálogo es `aria-modal`: `Tab` y `Mayús+Tab` recorren solo sus
      // controles y vuelven al otro extremo, sin escapar al editor de fondo.
      if (event.key === "Tab") {
        const root = rootRef.current;
        if (!root) return;

        // Con la vista previa abierta, Tab se queda dentro del diálogo.
        const scope =
          root.querySelector<HTMLElement>('[data-close-gaps-dialog="true"]') ?? root;
        const focusables = getFocusableElements(scope);
        if (focusables.length === 0) {
          event.preventDefault();
          scope.focus();
          return;
        }

        const currentIndex = focusables.indexOf(document.activeElement as HTMLElement);
        const nextIndex = getNextFocusableIndex(currentIndex, focusables.length, event.shiftKey);
        event.preventDefault();
        event.stopPropagation();
        if (nextIndex >= 0) focusables[nextIndex].focus();
        return;
      }

      // La vista previa de «Cerrar huecos» secuestra el resto de atajos: solo
      // `Esc` la cierra. `Enter` lo resuelve el botón que tenga el foco.
      if (gapPlan) {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          setGapPlan(null);
        }
        return;
      }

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
          handleSave();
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
    gapPlan,
    handlePlayPause,
    handleRedo,
    handleSave,
    handleUndo,
    nudgeActiveLine,
    onClose,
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
        onSave={handleSave}
        onClose={onClose}
        onOpenWindow={onOpenWindow ? handleOpenWindow : undefined}
        openWindowLabel={windowLabel}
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

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] min-[1100px]:overflow-hidden">
        {/* Columna izquierda: LETRA y EN COLA. */}
        <div className="flex min-h-0 flex-col gap-3">
          <LyricsTextEditor
            value={lyricsText}
            lineCount={lines.length}
            activeLineIndex={activeLineIndex}
            textareaRef={lyricsEditorRef}
            onChange={handleLyricsTextChange}
            onCursorLineChange={handleLyricsCursorLine}
            onStartEdit={handleLyricsStartEdit}
            onCommitEdit={commitTextEdit}
            onAddLine={handleAddLine}
            onPaste={handlePasteEditor}
            onStampStart={stampActiveLine}
          />

          <div className="shrink-0">
            <CalibrationQueue
              queue={session.queue}
              index={session.index}
              canNavigate={canNavigate}
              onSelect={handleQueueSelect}
              onPrev={handleQueuePrev}
              onNext={handleQueueNext}
              onSaveAndNext={handleSaveAndNext}
            />
          </div>
        </div>

        {/* Columna derecha: transporte, verso activo y TIMESTAMPS. */}
        <aside
          aria-label="Transporte y timestamps"
          className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#0a0e13]"
        >
          <div className="shrink-0">
            <CalibrationTransportPanel
              transport={transport}
              currentTime={currentTime}
              duration={duration}
              isPlaying={isPlaying}
              rate={rate}
              volume={volume}
              loop={session.playback.loop}
              canStamp={Boolean(activeLine)}
              canStampEnd={Boolean(activeLine)}
              onTogglePlay={handlePlayPause}
              onStop={handleStop}
              onSeek={handleSeek}
              onRateChange={handleRateChange}
              onVolumeChange={handleVolumeChange}
              onLoopChange={handleLoopChange}
              onStampStart={stampStartAndAdvance}
              onStampEnd={stampEndAndAdvance}
            />
          </div>

          <div className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
            <p className={SECTION_TITLE}>Verso activo</p>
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
                In {formatCalibrationTimestamp(activeLine.time)} · Fin{" "}
                {formatCalibrationTimestamp(activeLine.endTime ?? -1)}
              </p>
            )}
          </div>

          <CalibrationTimestampsPanel
            lines={lines}
            activeLineIndex={activeLineIndex}
            mode={mode}
            transport={transport}
            hasTimestamps={hasTimestamps}
            hasEndTimes={hasEndTimes}
            onSelect={setActiveLine}
            onCloseGaps={handleOpenCloseGaps}
            onClearTimestamps={handleClearAllTimestamps}
            onFocusEditor={handleFocusEditor}
          />

          <p className="shrink-0 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            Espacio reproduce o pausa · F2 / Ctrl+Espacio marcan el inicio · los botones grandes de
            inicio/final avanzan · Cerrar huecos deriva los inicios de los finales (marca antes el
            inicio de la primera línea) · [ y ] ajustan 50 ms · Shift + [ y ] ajustan 200 ms · L
            alterna el bucle · Esc cierra.
          </p>
        </aside>
      </div>

      {gapPlan && (
        <CloseGapsDialog
          plan={gapPlan}
          onApply={handleApplyCloseGaps}
          onCancel={handleCancelCloseGaps}
        />
      )}
    </div>
  );
}
