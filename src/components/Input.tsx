import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  isDirty?: boolean;
  isMultiple?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  isDirty = false,
  isMultiple = false,
  className = "",
  id,
  placeholder,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  const displayPlaceholder =
    isMultiple && !props.value && !placeholder ? "<MÚLTIPLES VALORES>" : placeholder;

  return (
    <div className="w-full flex flex-col gap-1">
      {label && (
        <div className="flex items-center justify-between">
          <label
            htmlFor={inputId}
            className="font-sans text-[11px] font-semibold text-slate-700 dark:text-slate-400 tracking-[-0.015em]"
          >
            {label}
          </label>
          {/* Visible únicamente cuando el valor difiere del archivo físico */}
          {isDirty && (
            <span className="font-mono text-[10.5px] font-bold text-amber-400 flex items-center gap-1 select-none">
              <span>●</span>
              <span>PENDIENTE</span>
            </span>
          )}
        </div>
      )}
      <input
        id={inputId}
        placeholder={displayPlaceholder}
        className={`w-full bg-white dark:bg-[#050505] text-slate-900 dark:text-slate-50 font-sans text-xs font-medium px-3 py-1.5 rounded-md shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.75)] transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:italic placeholder:font-mono focus:outline-none ${
          error
            ? "border border-red-500/80 focus:border-red-400 focus:ring-1 focus:ring-red-400/30"
            : isDirty
            ? "border border-amber-400/60 bg-amber-400/[0.02] focus:border-sky-400 focus:ring-1 focus:ring-sky-400/25"
            : "border border-slate-300 dark:border-white/[0.08] focus:border-sky-500 dark:focus:border-sky-400/70 focus:ring-1 focus:ring-sky-500/20 dark:focus:ring-sky-400/20"
        } ${className}`}
        {...props}
      />
      {error ? (
        <span className="text-[10px] text-red-400 font-mono">{error}</span>
      ) : helperText ? (
        <span className="text-[10px] text-slate-500 font-mono">{helperText}</span>
      ) : null}
    </div>
  );
};
