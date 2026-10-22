import React from "react";

interface ProgressBarProps {
  current: number;
  total: number;
  label?: string;
  sublabel?: string;
  color?: "emerald" | "sky" | "amber";
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  total,
  label,
  sublabel,
  color = "emerald",
}) => {
  const percentage = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

  const colorClass = {
    emerald: "bg-emerald-500",
    sky: "bg-sky-500",
    amber: "bg-amber-500",
  }[color];

  return (
    <div className="w-full space-y-1 text-xs font-mono">
      {(label || sublabel) && (
        <div className="flex justify-between items-center text-[11px]">
          <span className="text-white font-medium truncate max-w-[240px]">{label}</span>
          <span className="text-studio-textMuted">
            {current} / {total} ({percentage}%)
          </span>
        </div>
      )}
      <div className="w-full h-2 bg-studio-bg rounded-full overflow-hidden border border-studio-border">
        <div
          className={`h-full ${colorClass} transition-all duration-200`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {sublabel && (
        <div className="text-[10px] text-slate-500 truncate" title={sublabel}>
          {sublabel}
        </div>
      )}
    </div>
  );
};
