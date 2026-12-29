import React from "react";
import { X } from "lucide-react";
import { VARIOS_SIN_CAMBIAR } from "../lib/constants";

export { VARIOS_SIN_CAMBIAR };

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  isDirty?: boolean;
  isMultiple?: boolean;
  onClear?: () => void;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  isDirty = false,
  isMultiple = false,
  onClear,
  className = "",
  id,
  placeholder,
  type = "text",
  onFocus,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  const isDiscrepancy = props.value === VARIOS_SIN_CAMBIAR;
  const effectiveType = isDiscrepancy && type === "number" ? "text" : type;

  const displayPlaceholder =
    isMultiple && !props.value && !placeholder ? VARIOS_SIN_CAMBIAR : placeholder;

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value === VARIOS_SIN_CAMBIAR) {
      e.target.select();
    }
    onFocus?.(e);
  };

  const showClearButton =
    Boolean((onClear || isDiscrepancy) && !props.disabled && props.value);

  return (
    <div className="w-full flex flex-col gap-1">
      {label && (
        <div className="flex items-start justify-between gap-2">
          <label
            htmlFor={inputId}
            className="font-sans text-[11px] font-bold text-teal-700 dark:text-teal-300 tracking-wide leading-snug"
          >
            {label}
          </label>
          <div className="flex shrink-0 flex-col items-end gap-0.5">
            {isDiscrepancy && (
              <span
                className="font-mono text-[9.5px] font-semibold text-amber-500/90 dark:text-amber-400/90 italic flex items-center gap-0.5 select-none"
                title="Los archivos seleccionados contienen valores distintos en este campo. Puedes borrarlo para vaciarlo o escribir un nuevo valor para unificarlos a todos."
              >
                <span>‹varios valores›</span>
              </span>
            )}
            {/* Visible únicamente cuando el valor difiere del archivo físico */}
            {isDirty && (
              <span className="font-mono text-[10.5px] font-bold text-amber-400 flex items-center gap-1 select-none">
                <span>●</span>
                <span>PENDIENTE</span>
              </span>
            )}
          </div>
        </div>
      )}
      <div className="relative flex items-center w-full">
        <input
          id={inputId}
          type={effectiveType}
          placeholder={displayPlaceholder}
          onFocus={handleFocus}
          className={`w-full bg-white dark:bg-[#050505] text-slate-900 dark:text-slate-50 font-sans text-xs font-medium px-3 py-2 rounded-md shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)] transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:italic placeholder:font-mono focus:outline-none ${
            showClearButton ? "pr-9" : ""
          } ${
            isDiscrepancy
              ? "text-amber-600 dark:text-amber-400 italic font-mono bg-amber-500/[0.04] border border-amber-500/40 dark:border-amber-400/30 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/25"
              : error
              ? "border border-red-500/80 focus:border-red-400 focus:ring-1 focus:ring-red-400/30"
              : isDirty
              ? "border border-amber-400/60 bg-amber-400/[0.02] focus:border-sky-400 focus:ring-1 focus:ring-sky-400/25"
              : "border border-slate-300 dark:border-white/[0.08] focus:border-sky-500 dark:focus:border-sky-400/70 focus:ring-1 focus:ring-sky-500/20 dark:focus:ring-sky-400/20"
          } ${className}`}
          {...props}
        />
        {showClearButton && (
          <button
            type="button"
            onClick={onClear}
            tabIndex={-1}
            title="Borrar / vaciar este campo en todos los archivos seleccionados"
            aria-label={label ? `Borrar ${label}` : "Borrar campo"}
            className="absolute right-1.5 text-slate-400 hover:text-red-400 dark:text-slate-500 dark:hover:text-red-400 p-1 rounded transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {error ? (
        <span className="text-[10px] text-red-400 font-mono">{error}</span>
      ) : helperText ? (
        <span className="text-[10px] text-slate-500 font-mono">{helperText}</span>
      ) : null}
    </div>
  );
};
