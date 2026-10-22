import React from "react";
import { Activity, FileEdit, Globe } from "lucide-react";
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
  const { tracks, selectedPaths } = useLibraryStore();
  const { isAnalyzing, currentProgress } = useTaskQueueStore();

  const targetCount = selectedPaths.size > 0 ? selectedPaths.size : tracks.length;

  return (
    <footer className="h-12 bg-studio-card border-t border-studio-border px-4 flex items-center justify-between select-none text-xs">
      {/* Left Action Buttons */}
      <div className="flex items-center gap-2">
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

        <Button
          variant="ghost"
          disabled={true}
          icon={<Globe className="w-3.5 h-3.5 text-slate-500" />}
          className="opacity-60"
        >
          <span>Auto-Etiquetar MusicBrainz</span>
          <span className="text-[9px] px-1 bg-slate-800 rounded text-slate-400 ml-1">Fase 5</span>
        </Button>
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
