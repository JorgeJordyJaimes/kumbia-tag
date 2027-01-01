import React, { useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { Check, RotateCcw, SlidersHorizontal, X, ArrowUp, ArrowDown, Pin } from "lucide-react";
import { ColumnDef } from "./TableColumns";

interface ColumnHeaderMenuProps {
  isOpen: boolean;
  position: { x: number; y: number } | null;
  onClose: () => void;
  allColumns: ColumnDef[];
  visibleColumns: Set<string>;
  columnOrder: string[];
  onToggleColumn: (key: string) => void;
  onMoveColumn: (key: string, direction: "up" | "down") => void;
  onShowAll: () => void;
  onResetDefaults: () => void;
  freezeColumnsEnabled: boolean;
  pinnedColumns: Set<string>;
  onToggleFreezeColumns: () => void;
  onTogglePinnedColumn: (key: string) => void;
  onClearPinnedColumns: () => void;
}

export const ColumnHeaderMenu: React.FC<ColumnHeaderMenuProps> = ({
  isOpen,
  position,
  onClose,
  allColumns,
  visibleColumns,
  columnOrder,
  onToggleColumn,
  onMoveColumn,
  onShowAll,
  onResetDefaults,
  freezeColumnsEnabled,
  pinnedColumns,
  onToggleFreezeColumns,
  onTogglePinnedColumn,
  onClearPinnedColumns,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const orderedColumns = useMemo(() => {
    const colMap = new Map(allColumns.map((c) => [String(c.key), c]));
    const result: ColumnDef[] = [];
    for (const key of columnOrder) {
      const col = colMap.get(key);
      if (col) result.push(col);
    }
    for (const col of allColumns) {
      if (!columnOrder.includes(String(col.key))) {
        result.push(col);
      }
    }
    return result;
  }, [allColumns, columnOrder]);

  if (!isOpen || !position) return null;

  // Clamp menu inside window bounds
  const menuWidth = 270;
  const menuHeight = 540;
  const x = Math.min(position.x, window.innerWidth - menuWidth - 10);
  const y = Math.min(position.y, window.innerHeight - menuHeight - 10);

  // Se monta en document.body para que position:fixed use el viewport real
  // (el panel de la tabla usa contain: layout, que altera el bloque contenedor).
  return createPortal(
    <>
      {/* Invisible backdrop to detect outside clicks */}
      <div
        className="fixed inset-0 z-40 bg-transparent"
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />

      {/* Menu Container */}
      <div
        ref={menuRef}
        style={{ top: `${Math.max(10, y)}px`, left: `${Math.max(10, x)}px` }}
        className="fixed z-50 w-[270px] bg-white dark:bg-[#0c1820] border border-slate-200 dark:border-studio-border/90 rounded-lg shadow-xl dark:shadow-2xl dark:shadow-black/80 flex flex-col overflow-hidden text-xs text-slate-800 dark:text-slate-200 select-none animate-in fade-in zoom-in-95 duration-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 bg-slate-100 dark:bg-studio-card/80 border-b border-slate-200 dark:border-studio-border font-semibold text-slate-800 dark:text-slate-200">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="text-[11px] uppercase tracking-wider">Orden y Visibilidad</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-0.5 rounded transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Fijación opcional de columnas (desactivada por defecto) */}
        <div className="px-3 py-2 border-b border-slate-200 dark:border-studio-border bg-white dark:bg-[#0b1016] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Pin
                className={`w-3.5 h-3.5 flex-shrink-0 ${
                  freezeColumnsEnabled ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                }`}
              />
              <span className="text-[11px] font-semibold truncate text-slate-700 dark:text-slate-200">
                Fijar columnas
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={freezeColumnsEnabled}
              aria-label="Activar o desactivar fijación de columnas"
              onClick={onToggleFreezeColumns}
              title={
                freezeColumnsEnabled
                  ? "Desactivar fijación de columnas"
                  : "Activar para permitir fijar columnas al desplazar horizontalmente"
              }
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors ${
                freezeColumnsEnabled
                  ? "bg-emerald-500 border-emerald-600"
                  : "bg-slate-200 dark:bg-white/10 border-slate-300 dark:border-white/15"
              }`}
            >
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full bg-white shadow transition-transform ${
                  freezeColumnsEnabled ? "translate-x-[14px]" : "translate-x-[2px]"
                }`}
              />
            </button>
          </div>
          {freezeColumnsEnabled && (
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
              <span>
                {pinnedColumns.size > 0
                  ? `${pinnedColumns.size} fijada${pinnedColumns.size > 1 ? "s" : ""}`
                  : "Usa el pin de cada columna"}
              </span>
              {pinnedColumns.size > 0 && (
                <button
                  type="button"
                  onClick={onClearPinnedColumns}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline"
                  title="Desfijar todas las columnas"
                >
                  Quitar todas
                </button>
              )}
            </div>
          )}
        </div>

        {/* Info hint */}
        <div className="px-3 py-1 bg-slate-50 dark:bg-black/30 border-b border-slate-200 dark:border-white/[0.05] text-[10px] text-slate-500 font-mono flex items-center justify-between">
          <span>Usa las flechas para mover</span>
          <span>(izq ↔ der)</span>
        </div>

        {/* Column List with checkboxes and reorder arrows */}
        <div className="p-1.5 max-h-72 overflow-y-auto space-y-0.5">
          {orderedColumns.map((col, idx) => {
            const colKey = String(col.key);
            const isVisible = visibleColumns.has(colKey);
            const isLastVisible = isVisible && visibleColumns.size === 1;
            const isFirst = idx === 0;
            const isLast = idx === orderedColumns.length - 1;
            const isPinned = pinnedColumns.has(colKey);

            return (
              <div
                key={colKey}
                className={`flex items-center justify-between px-2 py-1 rounded transition-colors group ${
                  isVisible
                    ? "hover:bg-slate-100 dark:hover:bg-studio-card text-slate-800 dark:text-slate-200"
                    : "hover:bg-slate-50 dark:hover:bg-studio-card/50 text-slate-400 dark:text-slate-500"
                }`}
              >
                {/* Checkbox and Label */}
                <label
                  className={`flex items-center gap-2 cursor-pointer flex-1 min-w-0 pr-1 ${
                    isLastVisible ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <div
                    className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors flex-shrink-0 ${
                      isVisible
                        ? "bg-emerald-600 border-emerald-500 text-white"
                        : "border-slate-300 dark:border-slate-600 bg-white dark:bg-studio-bg"
                    }`}
                  >
                    {isVisible && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span className="text-xs truncate">{col.label}</span>
                  <input
                    type="checkbox"
                    checked={isVisible}
                    disabled={isLastVisible}
                    onChange={() => onToggleColumn(colKey)}
                    className="sr-only"
                  />
                </label>

                {/* Fijar / desfijar columna (solo con la función activada) */}
                {freezeColumnsEnabled && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePinnedColumn(colKey);
                    }}
                    disabled={!isVisible}
                    aria-pressed={isPinned}
                    className={`p-1 rounded transition disabled:opacity-25 disabled:cursor-not-allowed ${
                      isPinned
                        ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/15"
                        : "text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10"
                    }`}
                    title={
                      !isVisible
                        ? "Muestra la columna para poder fijarla"
                        : isPinned
                        ? "Desfijar columna"
                        : "Fijar columna"
                    }
                  >
                    <Pin className={`w-3 h-3 ${isPinned ? "fill-current" : ""}`} />
                  </button>
                )}

                {/* Move Left / Right buttons */}
                <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveColumn(colKey, "up");
                    }}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 hover:text-emerald-500 disabled:opacity-20 disabled:hover:text-slate-500 transition"
                    title="Mover hacia la izquierda"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveColumn(colKey, "down");
                    }}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 hover:text-emerald-500 disabled:opacity-20 disabled:hover:text-slate-500 transition"
                    title="Mover hacia la derecha"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="p-2 border-t border-slate-200 dark:border-studio-border/70 bg-slate-50 dark:bg-studio-card/40 flex flex-col gap-1 text-[11px]">
          <button
            type="button"
            onClick={onShowAll}
            className="w-full text-left px-2 py-1 rounded hover:bg-slate-200/60 dark:hover:bg-studio-card text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium transition-colors"
          >
            ✓ Mostrar todas las columnas
          </button>
          <button
            type="button"
            onClick={onResetDefaults}
            className="w-full text-left px-2 py-1 rounded hover:bg-slate-200/60 dark:hover:bg-studio-card text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Restablecer orden y anchos
          </button>
        </div>
      </div>
    </>,
    document.body
  );
};
