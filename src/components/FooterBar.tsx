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
  const { isAnalyzing, currentProgress } = useTaskQueueStore();

  const targetCount = selectedPaths.size > 0 ? selectedPaths.size : tracks.length;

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
          icon={<FileEdit className="w-3.5 h-3.5 text-sky-400" />}
        >
          Renombrar Archivos...
        </Button>

        {/* Search Bar in Footer */}
        <div className="relative ml-2">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-studio-textMuted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar pista, artista, BPM, catálogo..."
            className="w-56 md:w-72 bg-studio-bg border border-studio-border pl-8 pr-6 py-1 rounded text-xs text-studio-text focus:outline-none focus:border-emerald-500 transition font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-2 text-slate-500 hover:text-white"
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
          <div className="w-64">
            <ProgressBar
              current={currentProgress.current}
              total={currentProgress.total}
              label="Procesando Audio (Rayon DSP)..."
              sublabel={currentProgress.currentPath.split(/[/\\]/).pop()}
            />
          </div>
        ) : (
          <StatusIndicator />
        )}
      </div>
    </footer>
  );
};
