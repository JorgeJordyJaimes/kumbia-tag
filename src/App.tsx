import { useState } from "react";
import { HeaderToolbar } from "./components/HeaderToolbar";
import { TrackTable } from "./features/track-table/TrackTable";
import { MetadataEditor } from "./features/inspector/MetadataEditor";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FooterBar } from "./components/FooterBar";
import { AnalyzerModal } from "./features/dsp-analyzer/AnalyzerModal";
import { BatchRenamerModal } from "./features/batch-renamer/BatchRenamerModal";
import { useLibraryStore } from "./stores/useLibraryStore";
import { useTaskQueueStore } from "./stores/useTaskQueueStore";
import { useTauriEvent } from "./hooks/useTauriEvent";
import { AnalysisProgressPayload, AudioMetadata, FolderStats } from "./types";

export function App() {
  const [isDspModalOpen, setIsDspModalOpen] = useState(false);
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);

  const {
    updateSingleTrackFeatures,
    startLoading,
    appendTracksBatch,
    finishLoading,
    setFolderStats,
  } = useLibraryStore();
  const { updateProgress, finishAnalysis } = useTaskQueueStore();

  // 1. Listen to Progressive Library Loading Events (Live track counting & folder stats)
  useTauriEvent<Record<string, FolderStats>>("library-folder-stats", (stats) => {
    setFolderStats(stats);
  });

  useTauriEvent<number>("library-load-started", (total) => {
    startLoading(total);
  });

  useTauriEvent<{ tracks: AudioMetadata[]; current: number; total: number }>(
    "library-load-batch",
    (payload) => {
      appendTracksBatch(payload.tracks, payload.current, payload.total);
    }
  );

  useTauriEvent("library-load-finished", () => {
    finishLoading();
  });

  // 2. Listen to DSP progress stream emitted by Rayon backend
  useTauriEvent<AnalysisProgressPayload>("dsp-progress", (payload) => {
    updateProgress(payload.current, payload.total, payload.path);
    updateSingleTrackFeatures(
      payload.path,
      payload.result.bpm,
      payload.result.key_camelot
    );
  });

  // 3. Listen to DSP completion
  useTauriEvent("dsp-complete", () => {
    finishAnalysis();
  });

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-studio-bg text-slate-100 font-sans">
      {/* Top Navigation Toolbar */}
      <HeaderToolbar />

      {/* Main Workspace Body: Full Width Virtualized Track Grid + Inspector */}
      <div className="flex flex-1 overflow-hidden">
        {/* Center / Main Track Data Grid */}
        <ErrorBoundary fallbackMessage="Error en la tabla de pistas.">
          <TrackTable />
        </ErrorBoundary>

        {/* Right Inspector & Tag Editor */}
        <ErrorBoundary fallbackMessage="Error en el editor de metadatos.">
          <MetadataEditor />
        </ErrorBoundary>
      </div>

      {/* Bottom Batch Actions & DSP Progress Bar */}
      <FooterBar
        onOpenDspModal={() => setIsDspModalOpen(true)}
        onOpenRenameModal={() => setIsRenameModalOpen(true)}
      />

      {/* Modals */}
      <AnalyzerModal
        isOpen={isDspModalOpen}
        onClose={() => setIsDspModalOpen(false)}
      />

      <BatchRenamerModal
        isOpen={isRenameModalOpen}
        onClose={() => setIsRenameModalOpen(false)}
      />
    </div>
  );
}

export default App;
