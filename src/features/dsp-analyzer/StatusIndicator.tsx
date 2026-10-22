import React from "react";
import { Activity, CheckCircle2 } from "lucide-react";
import { useTaskQueueStore } from "../../stores/useTaskQueueStore";

export const StatusIndicator: React.FC = () => {
  const { isAnalyzing, currentProgress } = useTaskQueueStore();

  if (isAnalyzing && currentProgress) {
    return (
      <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
        <Activity className="w-3.5 h-3.5 animate-spin" />
        <span>
          Analizando DSP: {currentProgress.current} / {currentProgress.total} ({currentProgress.percentage}%)
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 text-slate-500 text-xs font-mono">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500/70" />
      <span>DSP Listo</span>
    </div>
  );
};
