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
          className="block text-[10px] uppercase font-mono text-studio-textMuted mb-1"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full bg-studio-bg border px-2.5 py-1.5 rounded text-xs text-white placeholder-slate-600 focus:outline-none transition ${
          error
            ? "border-rose-500/80 focus:border-rose-500"
            : "border-studio-border focus:border-emerald-500"
        } ${className}`}
        {...props}
      />
      {error ? (
        <span className="text-[10px] text-rose-400 mt-1 block">{error}</span>
      ) : helperText ? (
        <span className="text-[10px] text-studio-textMuted mt-1 block font-mono">{helperText}</span>
      ) : null}
    </div>
  );
};
