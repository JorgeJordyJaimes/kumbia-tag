import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from "react";
import { ClipboardPaste, Plus } from "lucide-react";
import { lineIndexAt } from "./lyricsDraft";
import { SECTION_ACTION, SECTION_TITLE } from "./calibrationStyles";

export interface LyricsTextEditorProps {
  value: string;
  lineCount: number;
  activeLineIndex: number;
  textareaRef: RefObject<HTMLTextAreaElement>;
  onChange: (value: string) => void;
  onCursorLineChange: (index: number) => void;
  onStartEdit: () => void;
  onCommitEdit: () => void;
  onAddLine: () => void;
  onPaste: () => void;
  onStampStart: () => void;
}

/**
 * Editor de letra del estudio. Es una vista del array de líneas, no un estado
 * paralelo: cada cambio se reconcilia con `mergeLyricsText` y la lista de
 * TIMESTAMPS se actualiza al instante, conservando los tiempos existentes.
 */
export function LyricsTextEditor({
  value,
  lineCount,
  activeLineIndex,
  textareaRef,
  onChange,
  onCursorLineChange,
  onStartEdit,
  onCommitEdit,
  onAddLine,
  onPaste,
  onStampStart,
}: LyricsTextEditorProps) {
  const syncCursorLine = (target: HTMLTextAreaElement) => {
    onCursorLineChange(lineIndexAt(target.value, target.selectionStart ?? 0));
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "F2" || (event.ctrlKey && event.key === " ")) {
      event.preventDefault();
      event.stopPropagation();
      onStampStart();
      // El estampado cierra el snapshot de texto; se reabre para que seguir
      // escribiendo después de F2 siga agrupando el undo.
      onStartEdit();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.currentTarget.blur();
    }
  };

  return (
    <section
      aria-label="Letra de la canción"
      className="flex min-h-[320px] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#0a0e13] min-[1100px]:min-h-0"
    >
      <div className="flex flex-shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-white/[0.08]">
        <div className="flex items-baseline gap-2">
          <h2 className={SECTION_TITLE}>Letra</h2>
          <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
            {lineCount} {lineCount === 1 ? "línea" : "líneas"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAddLine}
            title="Añadir una línea al final de la letra"
            className={SECTION_ACTION}
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Línea
          </button>
          <button
            type="button"
            onClick={onPaste}
            title="Reemplazar la letra con el texto del portapapeles"
            className={SECTION_ACTION}
          >
            <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
            Pegar letra
          </button>
        </div>
      </div>

      <textarea
        ref={textareaRef}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          syncCursorLine(event.target);
        }}
        onSelect={(event) => syncCursorLine(event.currentTarget)}
        onFocus={(event) => {
          onStartEdit();
          syncCursorLine(event.currentTarget);
        }}
        onBlur={onCommitEdit}
        onKeyDown={handleKeyDown}
        placeholder="Escribe o pega aquí la letra. Cada línea pasa a TIMESTAMPS automáticamente."
        aria-label="Editor de letra"
        spellCheck={false}
        className="min-h-0 flex-1 resize-none bg-transparent px-3 py-2 text-[13px] leading-relaxed text-slate-800 outline-none placeholder:italic placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500"
      />

      <footer className="flex flex-shrink-0 items-center justify-between gap-2 border-t border-slate-200 px-3 py-1.5 text-[10px] text-slate-400 dark:border-white/[0.08] dark:text-slate-500">
        <span className="truncate">Cada línea se sincroniza con TIMESTAMPS al instante.</span>
        <span className="shrink-0 font-mono tabular-nums text-lime-700 dark:text-lime-300">
          {activeLineIndex >= 0 ? `Línea ${activeLineIndex + 1}` : "Sin línea activa"}
        </span>
      </footer>
    </section>
  );
}
