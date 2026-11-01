import React, { useEffect, useRef } from "react";
import { Check, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { ColumnDef } from "./TableColumns";

interface ColumnHeaderMenuProps {
  isOpen: boolean;
  position: { x: number; y: number } | null;
  onClose: () => void;
  allColumns: ColumnDef[];
  visibleColumns: Set<string>;
  onToggleColumn: (key: string) => void;
  onShowAll: () => void;
  onResetDefaults: () => void;
}

export const ColumnHeaderMenu: React.FC<ColumnHeaderMenuProps> = ({
  isOpen,
  position,
  onClose,
  allColumns,
  visibleColumns,
  onToggleColumn,
  onShowAll,
  onResetDefaults,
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

  if (!isOpen || !position) return null;

  // Clamp menu inside window bounds
  const menuWidth = 240;
  const menuHeight = 440;
  const x = Math.min(position.x, window.innerWidth - menuWidth - 10);
  const y = Math.min(position.y, window.innerHeight - menuHeight - 10);

  return (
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
        className="fixed z-50 w-60 bg-white dark:bg-[#0c1820] border border-slate-200 dark:border-studio-border/90 rounded-lg shadow-xl dark:shadow-2xl dark:shadow-black/80 flex flex-col overflow-hidden text-xs text-slate-800 dark:text-slate-200 select-none animate-in fade-in zoom-in-95 duration-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 bg-slate-100 dark:bg-studio-card/80 border-b border-slate-200 dark:border-studio-border font-semibold text-slate-800 dark:text-slate-200">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="text-[11px] uppercase tracking-wider">Columnas Visibles</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-0.5 rounded transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Column List with checkboxes */}
        <div className="p-1.5 max-h-72 overflow-y-auto space-y-0.5">
          {allColumns.map((col) => {
            const isVisible = visibleColumns.has(String(col.key));
            const isLastVisible = isVisible && visibleColumns.size === 1;

            return (
              <label
                key={String(col.key)}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer transition-colors ${
                  isVisible
                    ? "hover:bg-slate-100 dark:hover:bg-studio-card text-slate-800 dark:text-slate-200"
                    : "hover:bg-slate-50 dark:hover:bg-studio-card/50 text-slate-400 dark:text-slate-500"
                } ${isLastVisible ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                      isVisible
                        ? "bg-emerald-600 border-emerald-500 text-white"
                        : "border-slate-300 dark:border-slate-600 bg-white dark:bg-studio-bg"
                    }`}
                  >
                    {isVisible && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span className="text-xs">{col.label}</span>
                </div>
                <input
                  type="checkbox"
                  checked={isVisible}
                  disabled={isLastVisible}
                  onChange={() => onToggleColumn(String(col.key))}
                  className="sr-only"
                />
              </label>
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
    </>
  );
};
