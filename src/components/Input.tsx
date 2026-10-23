import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  className = "",
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[10px] uppercase font-mono tracking-wider font-semibold text-slate-400 mb-1"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full bg-black/75 ring-1 ring-white/[0.08] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none transition-all ${
          error
            ? "ring-rose-500/80 focus:ring-rose-500"
            : "focus:ring-emerald-500/60 focus:shadow-[inset_0_2px_4px_rgba(0,0,0,0.8),0_0_10px_rgba(52,211,153,0.2)]"
        } ${className}`}
        {...props}
      />
      {error ? (
        <span className="text-[10px] text-rose-400 mt-1 block font-mono">{error}</span>
      ) : helperText ? (
        <span className="text-[10px] text-slate-500 mt-1 block font-mono">{helperText}</span>
      ) : null}
    </div>
  );
};
