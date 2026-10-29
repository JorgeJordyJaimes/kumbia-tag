import React from "react";
import { Activity, FileEdit, Search, X } from "lucide-react";
import { useLibraryStore } from "../stores/useLibraryStore";
import { useTaskQueueStore } from "../stores/useTaskQueueStore";
import { Button } from "./Button";
import { ProgressBar } from "./ProgressBar";
import { StatusIndicator } from "../features/dsp-analyzer/StatusIndicator";

interface FooterBarProps {
  onOpenDspModal: () => void;
  onOpenRenameModal: () => void;
}

export const FooterBar: React.FC<FooterBarProps> = ({
  onOpenDspModal,
  onOpenRenameModal,
}) => {
  const { tracks, selectedPaths, searchQuery, setSearchQuery } = useLibraryStore();
  const { isAnalyzing, currentProgress, finishAnalysis } = useTaskQueueStore();

  const targetCount = selectedPaths.size > 0 ? selectedPaths.size : tracks.length;

  const handleCancelAnalysis = async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("cancel_analysis");
    } catch {
      // Ignorar error si no está en Tauri
    }
    finishAnalysis();
  };

  return (
    <footer className="h-12 bg-studio-card border-t border-studio-border px-4 flex items-center justify-between select-none text-xs gap-3 z-30">
      {/* Left: Action Buttons & Quick Search Bar */}
      <div className="flex items-center gap-2.5">
        <Button
          variant="primary"
          onClick={onOpenDspModal}
          disabled={targetCount === 0 || isAnalyzing}
          icon={<Activity className="w-3.5 h-3.5" />}
        >
          Analizar BPM & Key ({targetCount})
        </Button>

        <Button
          variant="secondary"
          onClick={onOpenRenameModal}
          disabled={targetCount === 0 || isAnalyzing}
          icon={<FileEdit className="w-3.5 h-3.5 text-studio-textMuted" />}
        >
          Renombrar Archivos ({targetCount})
        </Button>

        {/* Global Quick Search Bar */}
        <div className="relative ml-2 w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-studio-textMuted pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar por artista, título, álbum o ruta..."
            className="w-full bg-studio-bg border border-studio-border rounded-lg pl-9 pr-7 py-1.5 text-xs text-white placeholder-studio-textMuted focus:outline-none focus:border-studio-accent focus:ring-1 focus:ring-studio-accent transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-studio-textMuted hover:text-white transition"
              title="Limpiar búsqueda"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Right Progress / Status Section */}
      <div className="flex items-center gap-4">
        {isAnalyzing && currentProgress ? (
          <div className="flex items-center gap-2">
            <div className="w-64">
              <ProgressBar
                current={currentProgress.current}
                total={currentProgress.total}
                label="Procesando Audio (Rayon DSP)..."
                sublabel={currentProgress.currentPath.split(/[/\\]/).pop()}
              />
            </div>
            <button
              type="button"
              onClick={handleCancelAnalysis}
              className="px-2 py-1 text-[11px] bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded font-medium transition flex items-center gap-1 border border-rose-500/30"
              title="Detener análisis (se conservan todas las pistas ya calculadas)"
            >
              <X className="w-3 h-3" />
              <span>Cancelar</span>
            </button>
          </div>
        ) : (
          <StatusIndicator />
        )}
      </div>
    </footer>
  );
};
