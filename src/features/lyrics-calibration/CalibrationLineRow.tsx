import { memo, useCallback, useEffect, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
} from "react";
import { Eraser, Flag, Minus, Music, Play, Plus, StickyNote, Tag, Trash2 } from "lucide-react";
import type { LyricLine, LyricLineKind } from "../../services/lyricsService";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { parseTimestampInput } from "../player/karaokeUtils";
import {
  formatCalibrationTimestamp,
  insertMarkerAfter,
  isConvertibleSlot,
} from "./calibrationUtils";
import { ACTIVE_TIMESTAMP_ROW } from "./calibrationStyles";
import type { CalibrationMode, CalibrationTransport } from "./types";

/** Ajuste fino de cada botón de nudge, en segundos. */
const NUDGE_STEP = 0.05;

const TOOL_BUTTON =
  "inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white";

/**
 * Enfoca un campo de texto dejando el cursor al final. Nunca selecciona todo:
 * un Espacio posterior debe insertarse, no reemplazar el texto de la fila.
 */
function focusInputAtEnd(input: HTMLInputElement | null): void {
  if (!input) return;
  input.focus();
  const end = input.value.length;
  input.setSelectionRange(end, end);
}

/** Etiqueta corta del estado de la línea dentro de la lista. */
function lineStatusLabel(line: LyricLine): string {
  if (isConvertibleSlot(line)) return "Espacio";
  if (line.kind === "instrumental") return "Instrumental";
  if (line.kind === "note") return "Nota";
  if (line.kind === "anchor") return "Ancla";
  if (line.time >= 0 && line.endTime !== undefined) return "Completa";
  if (line.time >= 0) return "Inicio";
  if (line.endTime !== undefined) return "Final";
  return "Sin marcar";
}

export interface CalibrationLineRowProps {
  line: LyricLine;
  index: number;
  isActive: boolean;
  mode: CalibrationMode;
  /** Fuente de comandos y del tiempo vivo al marcar; no se pinta tiempo aquí. */
  transport: CalibrationTransport;
  onSelect: (index: number) => void;
}

/**
 * Fila editable del estudio: número, chip de tiempo, texto, estado y las
 * acciones de marcado/ajuste. Toda la lógica de líneas vive en el store y en
 * `calibrationUtils`; la fila solo orquesta y mantiene el foco en la lista.
 */
export const CalibrationLineRow = memo(function CalibrationLineRow({
  line,
  index,
  isActive,
  mode,
  transport,
  onSelect,
}: CalibrationLineRowProps) {
  const beginTextEdit = useLyricsCalibrationStore((s) => s.beginTextEdit);
  const updateLineText = useLyricsCalibrationStore((s) => s.updateLineText);
  const commitTextEdit = useLyricsCalibrationStore((s) => s.commitTextEdit);
  const setLines = useLyricsCalibrationStore((s) => s.setLines);
  const stamp = useLyricsCalibrationStore((s) => s.stamp);
  const stampEnd = useLyricsCalibrationStore((s) => s.stampEnd);
  const nudge = useLyricsCalibrationStore((s) => s.nudge);
  const clearTime = useLyricsCalibrationStore((s) => s.clearTime);
  const insertLine = useLyricsCalibrationStore((s) => s.insertLine);
  const removeLine = useLyricsCalibrationStore((s) => s.removeLine);

  const rowRef = useRef<HTMLLIElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const timeInputRef = useRef<HTMLInputElement | null>(null);
  const [editingTime, setEditingTime] = useState<"start" | "end" | null>(null);
  const [timeDraft, setTimeDraft] = useState("");
  const isSlot = isConvertibleSlot(line);

  useEffect(() => {
    if (!editingTime) return;
    timeInputRef.current?.focus();
    timeInputRef.current?.select();
  }, [editingTime]);

  const selectThisLine = useCallback(() => {
    if (!isActive) onSelect(index);
  }, [index, isActive, onSelect]);

  /**
   * Al pulsar la fila (número, estado o hueco), el foco entra en su texto para
   * poder escribir sin apuntar a la caja exacta. Los botones y chips conservan
   * su propia interacción.
   */
  const handleRowMouseDown = useCallback(
    (event: ReactMouseEvent<HTMLLIElement>) => {
      selectThisLine();
      const target = event.target as HTMLElement;
      if (target.closest("button, input, select, textarea, a, [role='button']")) return;
      event.preventDefault();
      textInputRef.current?.focus();
    },
    [selectThisLine]
  );

  // --- Edición del texto ---------------------------------------------------

  const handleTextKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.blur();
        return;
      }

      const isStampKey = event.key === "F2" || (event.ctrlKey && event.key === " ");
      if (isStampKey) {
        event.preventDefault();
        event.stopPropagation();
        selectThisLine();
        commitTextEdit();
        stamp(index, transport.currentTime, true);
        // Reabre el snapshot: el estampado ya quedó como paso discreto.
        beginTextEdit(index);
        return;
      }

      const isShiftEnter =
        event.key === "Enter" &&
        event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey;
      if (isShiftEnter) {
        event.preventDefault();
        event.stopPropagation();
        commitTextEdit();
        insertLine(index);
        onSelect(index + 1);

        // La fila nueva aún no existe en el DOM: se enfoca tras el render.
        window.requestAnimationFrame(() => {
          const nextRow = rowRef.current?.nextElementSibling as HTMLElement | null;
          const nextInput = nextRow?.querySelector<HTMLInputElement>(
            'input[data-calibration-text="true"]'
          );
          focusInputAtEnd(nextInput ?? null);
        });
        return;
      }

      const isPlainEnter =
        event.key === "Enter" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey;
      if (!isPlainEnter) return;

      event.preventDefault();
      event.stopPropagation();
      commitTextEdit();

      // En modo sincronizar, confirmar una línea sin tiempo la marca con el
      // tiempo vivo del transporte sin pisar un tiempo ya asignado.
      if (mode === "sync" && line.time < 0) {
        stamp(index, transport.currentTime, false);
      }

      const total = useLyricsCalibrationStore.getState().lines.length;
      onSelect(Math.min(index + 1, Math.max(total - 1, 0)));

      // El foco avanza con la selección para poder marcar en cadena con Enter.
      // El cursor queda al final: seleccionar todo haría que un Espacio
      // posterior borrase el texto de la línea siguiente.
      const nextRow = rowRef.current?.nextElementSibling as HTMLElement | null;
      const nextInput = nextRow?.querySelector<HTMLInputElement>(
        'input[data-calibration-text="true"]'
      );
      focusInputAtEnd(nextInput ?? null);
    },
    [
      beginTextEdit,
      commitTextEdit,
      index,
      insertLine,
      line.time,
      mode,
      onSelect,
      selectThisLine,
      stamp,
      transport,
    ]
  );

  // --- Edición del tiempo --------------------------------------------------

  const startTimeEdit = useCallback(
    (target: "start" | "end") => {
      commitTextEdit();
      selectThisLine();
      const value = target === "start" ? line.time : line.endTime ?? -1;
      setTimeDraft(value >= 0 ? formatCalibrationTimestamp(value) : "");
      setEditingTime(target);
    },
    [commitTextEdit, line.endTime, line.time, selectThisLine]
  );

  const applyTimeDraft = useCallback(() => {
    const seconds = parseTimestampInput(timeDraft);
    if (seconds >= 0 && editingTime === "start") {
      commitTextEdit();
      stamp(index, seconds, true);
    } else if (seconds >= 0 && editingTime === "end") {
      commitTextEdit();
      stampEnd(index, seconds);
    }
    setEditingTime(null);
  }, [commitTextEdit, editingTime, index, stamp, stampEnd, timeDraft]);

  const handleTimeKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        applyTimeDraft();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setEditingTime(null);
      }
    },
    [applyTimeDraft]
  );

  // --- Acciones de marcado y estructura ------------------------------------

  const handleMark = useCallback(() => {
    selectThisLine();
    commitTextEdit();
    stamp(index, transport.currentTime, true);
  }, [commitTextEdit, index, selectThisLine, stamp, transport]);

  /** Marca el final de esta misma línea sin cambiar la selección. */
  const handleMarkEnd = useCallback(() => {
    selectThisLine();
    commitTextEdit();
    stampEnd(index, transport.currentTime);
  }, [commitTextEdit, index, selectThisLine, stampEnd, transport]);

  const handleNudge = useCallback(
    (delta: number) => {
      selectThisLine();
      commitTextEdit();
      nudge(index, delta, transport.currentTime);
    },
    [commitTextEdit, index, nudge, selectThisLine, transport]
  );

  const handleClearTime = useCallback(() => {
    selectThisLine();
    commitTextEdit();
    clearTime(index);
  }, [clearTime, commitTextEdit, index, selectThisLine]);

  const handleListen = useCallback(() => {
    selectThisLine();
    commitTextEdit();
    transport.seek(Math.max(0, line.time));
    transport.play();
  }, [commitTextEdit, line.time, selectThisLine, transport]);

  /** Inserta un marcador (♪ pasaje, ♫ nota) justo debajo de esta línea. */
  const insertMarker = useCallback(
    (kind: LyricLineKind) => {
      commitTextEdit();
      const current = useLyricsCalibrationStore.getState().lines;
      const fillsSlot = isConvertibleSlot(current[index]);
      const next = insertMarkerAfter(
        current,
        index,
        kind === "instrumental" ? "instrumental" : "note"
      );
      setLines(next, true);
      onSelect(fillsSlot ? index : index + 1);
    },
    [commitTextEdit, index, onSelect, setLines]
  );

  const handleRemove = useCallback(() => {
    commitTextEdit();
    const total = useLyricsCalibrationStore.getState().lines.length;
    removeLine(index);
    const remaining = total - 1;
    onSelect(remaining <= 0 ? -1 : Math.min(index, remaining - 1));
  }, [commitTextEdit, index, onSelect, removeLine]);

  /** Chip editable de inicio o final; comparten el mismo editor en línea. */
  const renderTimeControl = (target: "start" | "end") => {
    const value = target === "start" ? line.time : line.endTime ?? -1;
    if (editingTime === target) {
      return (
        <input
          ref={timeInputRef}
          key={target}
          type="text"
          inputMode="decimal"
          value={timeDraft}
          onChange={(event) => setTimeDraft(event.target.value)}
          onKeyDown={handleTimeKeyDown}
          onBlur={() => setEditingTime(null)}
          aria-label={`${target === "start" ? "Inicio" : "Final"} de la línea ${index + 1} (MM:SS.cc)`}
          className="w-[92px] shrink-0 rounded border border-emerald-500/60 bg-white px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-800 outline-none dark:bg-[#121820] dark:text-slate-100"
        />
      );
    }
    const isStart = target === "start";
    return (
      <button
        key={target}
        type="button"
        onClick={() => startTimeEdit(target)}
        title={`Editar ${isStart ? "inicio" : "final"} a mano (MM:SS.cc)`}
        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition ${
          isStart
            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:border-emerald-500/70 dark:text-emerald-300"
            : "border-sky-500/40 bg-sky-500/10 text-sky-700 hover:border-sky-500/70 dark:text-sky-300"
        }`}
      >
        {isStart ? "In" : "Fin"} {formatCalibrationTimestamp(value)}
      </button>
    );
  };

  return (
    <li
      ref={rowRef}
      data-calibration-line={index}
      aria-current={isActive ? "true" : undefined}
      onMouseDown={handleRowMouseDown}
      className={`rounded-lg border px-2 py-1.5 transition ${
        isActive
          ? ACTIVE_TIMESTAMP_ROW
          : isSlot
          ? "border-dashed border-slate-300/70 hover:bg-slate-100 dark:border-white/[0.12] dark:hover:bg-white/[0.04]"
          : "border-transparent hover:bg-slate-100 dark:hover:bg-white/[0.04]"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`w-6 shrink-0 text-right font-mono text-[11px] tabular-nums ${
            isActive
              ? "text-lime-600 dark:text-lime-300"
              : "text-slate-400 dark:text-slate-500"
          }`}
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          {renderTimeControl("start")}
          {renderTimeControl("end")}
        </div>

        <span
          title={`Estado: ${lineStatusLabel(line)}`}
          className={`w-[70px] shrink-0 truncate text-[10px] font-semibold uppercase tracking-wide ${
            line.time >= 0
              ? "text-emerald-600 dark:text-emerald-400"
              : line.endTime !== undefined
              ? "text-sky-600 dark:text-sky-400"
              : "text-slate-400 dark:text-slate-600"
          }`}
        >
          {lineStatusLabel(line)}
        </span>

        <input
          ref={textInputRef}
          type="text"
          data-calibration-text="true"
          value={line.text}
          placeholder={isSlot ? "Espacio para ♪ / ♫" : "Sin texto"}
          aria-label={`Texto de la línea ${index + 1}`}
          onFocus={() => {
            selectThisLine();
            beginTextEdit(index);
          }}
          onChange={(event) => updateLineText(index, event.target.value)}
          onBlur={commitTextEdit}
          onKeyDown={handleTextKeyDown}
          className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-[13px] text-slate-800 outline-none transition placeholder:italic placeholder:text-slate-400 focus:border-lime-500/70 focus:bg-white dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:border-lime-400/70 dark:focus:bg-[#121820]"
        />
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-1 pl-8">
        <button
          type="button"
          onClick={handleListen}
          title="Reproducir desde el tiempo de esta línea"
          className={TOOL_BUTTON}
        >
          <Play className="h-3 w-3" aria-hidden="true" />
          Escuchar desde aquí
        </button>
        <button
          type="button"
          onClick={handleMark}
          title="Marcar el inicio de esta línea con el tiempo actual"
          className="inline-flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"
        >
          <Tag className="h-3 w-3" aria-hidden="true" />
          Inicio
        </button>
        <button
          type="button"
          onClick={handleMarkEnd}
          title="Marcar el final de esta línea con el tiempo actual (no requiere inicio)"
          className="inline-flex items-center gap-1 rounded border border-sky-500/50 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-300"
        >
          <Flag className="h-3 w-3" aria-hidden="true" />
          Final
        </button>
        <button
          type="button"
          onClick={() => handleNudge(-NUDGE_STEP)}
          title="Adelantar 50 ms"
          className={TOOL_BUTTON}
        >
          <Minus className="h-3 w-3" aria-hidden="true" />
          −50 ms
        </button>
        <button
          type="button"
          onClick={() => handleNudge(NUDGE_STEP)}
          title="Atrasar 50 ms"
          className={TOOL_BUTTON}
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          +50 ms
        </button>
        <button
          type="button"
          onClick={handleClearTime}
          disabled={line.time < 0 && line.endTime === undefined}
          title="Quitar el inicio y el final de esta línea"
          className={`${TOOL_BUTTON} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <Eraser className="h-3 w-3" aria-hidden="true" />
          Borrar tiempo
        </button>
        <button
          type="button"
          onClick={() => insertMarker("instrumental")}
          title={
            isSlot
              ? "Convertir este espacio en un pasaje instrumental (♪)"
              : "Insertar un pasaje instrumental (♪) sin tiempo"
          }
          className={TOOL_BUTTON}
        >
          <Music className="h-3 w-3" aria-hidden="true" />
          Insertar pasaje
        </button>
        <button
          type="button"
          onClick={() => insertMarker("note")}
          title={
            isSlot
              ? "Convertir este espacio en una nota musical (♫)"
              : "Insertar una nota (♫) sin tiempo"
          }
          className={TOOL_BUTTON}
        >
          <StickyNote className="h-3 w-3" aria-hidden="true" />
          Insertar nota
        </button>
        <button
          type="button"
          onClick={handleRemove}
          title="Eliminar esta línea de la letra"
          className={`${TOOL_BUTTON} hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-300`}
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
          Eliminar línea
        </button>
      </div>
    </li>
  );
});
