import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "secondary",
  size = "md",
  isLoading = false,
  icon,
  className = "",
  disabled,
  ...props
}) => {
  const baseClasses =
    "inline-flex items-center justify-center font-sans text-xs font-medium tracking-[-0.015em] rounded-md transition-all duration-75 select-none disabled:opacity-35 disabled:cursor-not-allowed active:translate-y-[1px] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/50 cursor-pointer";

  const variantClasses = {
    primary:
      "bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold border border-emerald-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_8px_rgba(52,211,153,0.35)]",
    secondary:
      "bg-white dark:bg-[#0B0F12] text-slate-700 dark:text-slate-50 border border-slate-300 dark:border-white/[0.08] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_4px_rgba(0,0,0,0.6)] hover:bg-slate-100 dark:hover:bg-[#12181D] hover:border-slate-400 dark:hover:border-white/[0.15]",
    danger:
      "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-500/40 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_2px_6px_rgba(239,68,68,0.3)] hover:bg-red-100 dark:hover:bg-red-900/60 hover:text-red-900 dark:hover:text-white",
    ghost:
      "bg-transparent hover:bg-slate-100 dark:hover:bg-[#12181D] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent hover:border-slate-300 dark:hover:border-white/[0.08]",
  }[variant];

  const sizeClasses = {
    sm: "px-2.5 py-1 text-xs gap-1.5",
    md: "px-3.5 py-1.5 text-xs gap-2",
    lg: "px-4 py-2 text-sm gap-2",
  }[size];

  return (
    <button
      disabled={disabled || isLoading}
      className={`${baseClasses} ${variantClasses} ${sizeClasses} ${className}`}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      ) : (
        icon
      )}
      <span>{children}</span>
    </button>
  );
};
