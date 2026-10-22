import React from "react";
import { Activity, FileEdit, Globe, Sparkles } from "lucide-react";

interface BottomBarProps {
  selectedCount: number;
  totalTracks: number;
  onAnalyzeDsp: () => void;
  onOpenRename: () => void;
  isAnalyzing: boolean;
  analysisProgress: { current: number; total: number; currentPath: string } | null;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  selectedCount,
  totalTracks,
  onAnalyzeDsp,
  onOpenRename,
  isAnalyzing,
  analysisProgress,
}) => {
  const targetCount = selectedCount > 0 ? selectedCount : totalTracks;
  const percent = analysisProgress
    ? Math.round((analysisProgress.current / analysisProgress.total) * 100)
    : 0;

  return (
    <footer className="h-12 bg-studio-card border-t border-studio-border px-4 flex items-center justify-between select-none text-xs">
      {/* Left Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={onAnalyzeDsp}
          disabled={targetCount === 0 || isAnalyzing}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-medium shadow-sm transition active:scale-95"
          title="Estimar BPM y Tonalidad Camelot con motor DSP"
        >
          <Activity className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
          <span>Analizar BPM & Key ({targetCount})</span>
        </button>

        <button
          onClick={onOpenRename}
          disabled={targetCount === 0 || isAnalyzing}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-studio-hover hover:bg-studio-border border border-studio-border text-slate-200 disabled:opacity-40 transition active:scale-95"
          title="Renombrar archivos en lote según plantilla de metadatos"
        >
          <FileEdit className="w-3.5 h-3.5 text-sky-400" />
          <span>Renombrar Archivos...</span>
        </button>

        <button
          disabled={true}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-studio-bg border border-studio-border text-slate-500 cursor-not-allowed opacity-60"
          title="Identificación acústica con MusicBrainz (Fase 5)"
        >
          <Globe className="w-3.5 h-3.5 text-slate-500" />
          <span>Auto-Etiquetar MusicBrainz</span>
          <span className="text-[9px] px-1 bg-slate-800 rounded text-slate-400">Próximamente</span>
        </button>
      </div>

      {/* Right Progress / Status Section */}
      <div className="flex items-center gap-4">
        {isAnalyzing && analysisProgress ? (
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end text-[11px] font-mono">
              <span className="text-emerald-400 font-bold">
                Analizando DSP: {analysisProgress.current} / {analysisProgress.total} ({percent}%)
              </span>
              <span className="text-slate-500 truncate max-w-[200px]" title={analysisProgress.currentPath}>
                {analysisProgress.currentPath.split(/[/\\]/).pop()}
              </span>
            </div>
            <div className="w-32 h-2 bg-studio-bg rounded-full overflow-hidden border border-studio-border">
              <div
                className="h-full bg-emerald-500 transition-all duration-150"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-studio-textMuted font-mono text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Motor de Audio DSP Listo</span>
          </div>
        )}
      </div>
    </footer>
  );
};
