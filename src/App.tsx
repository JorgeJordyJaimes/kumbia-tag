import { useState, useEffect } from "react";
import { HeaderToolbar } from "./components/HeaderToolbar";
import { TrackTable } from "./features/track-table/TrackTable";
import { MetadataEditor } from "./features/inspector/MetadataEditor";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { MusicBeeBottomPlayer } from "./components/MusicBeeBottomPlayer";
import { ExplorerView } from "./features/explorer/ExplorerView";
import { PlayerView } from "./features/player/PlayerView";
import { AnalyzerModal } from "./features/dsp-analyzer/AnalyzerModal";
import { BatchRenamerModal } from "./features/batch-renamer/BatchRenamerModal";
import { PerfDebugPanel } from "./components/PerfDebugPanel";
import { useLibraryStore } from "./stores/useLibraryStore";
import { useTaskQueueStore } from "./stores/useTaskQueueStore";
import { useNavigationStore } from "./stores/useNavigationStore";
import { usePlayerStore } from "./stores/usePlayerStore";
import { useThemeStore } from "./stores/useThemeStore";
import { useTauriEvent } from "./hooks/useTauriEvent";
import { AnalysisProgressPayload, AudioMetadata, FolderStats } from "./types";

export function App() {
  const [isDspModalOpen, setIsDspModalOpen] = useState(false);
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);

  const { activeTab } = useNavigationStore();
  const { theme } = useThemeStore();

  const {
    updateSingleTrackFeatures,
    startLoading,
    appendTracksBatch,
    finishLoading,
    setFolderStats,
  } = useLibraryStore();
  const { updateProgress, finishAnalysis } = useTaskQueueStore();

  // Global Spacebar shortcut to Play/Pause when not focused on an input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        const target = e.target as HTMLElement;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        usePlayerStore.getState().togglePlay();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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
      undefined // Solo analiza BPM; Camelot se introduce manualmente
    );
  });

  // 3. Listen to DSP completion
  useTauriEvent("dsp-complete", () => {
    finishAnalysis();
  });

  return (
    <div className={`flex flex-col h-screen w-screen overflow-hidden ${theme === "dark" ? "bg-studio-bg text-slate-100" : "bg-slate-100 text-slate-900"} font-sans`}>
      {/* Top Navigation Toolbar with Tab Switcher */}
      <HeaderToolbar />

      {/* Main Workspace Body: Dynamic View by Active Tab (Preserves scroll & state across tabs in-session) */}
      <div className="flex flex-1 overflow-hidden relative">
        <div className={`flex flex-1 overflow-hidden ${activeTab === "editor" ? "" : "hidden"}`}>
          <ErrorBoundary fallbackMessage="Error en la tabla de pistas.">
            <TrackTable />
          </ErrorBoundary>
          <ErrorBoundary fallbackMessage="Error en el editor de metadatos.">
            <MetadataEditor />
          </ErrorBoundary>
        </div>

        <div className={`flex flex-1 overflow-hidden ${activeTab === "explorer" ? "" : "hidden"}`}>
          <ErrorBoundary fallbackMessage="Error en el explorador facetado.">
            <ExplorerView />
          </ErrorBoundary>
        </div>

        <div className={`flex flex-1 overflow-hidden ${activeTab === "player" ? "" : "hidden"}`}>
          <ErrorBoundary fallbackMessage="Error en el reproductor.">
            <PlayerView />
          </ErrorBoundary>
        </div>
      </div>

      {/* Persistent Bottom Player (MusicBee style, visible in ALL tabs) */}
      <MusicBeeBottomPlayer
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

      {/* Panel de Telemetría y Experimentos A/B (Ctrl+Shift+P) */}
      {(import.meta.env.VITE_PERF === "1" || import.meta.env.DEV) && <PerfDebugPanel />}
    </div>
  );
}

export default App;
