import { useState, useEffect } from "react";
import { HeaderToolbar } from "./components/HeaderToolbar";
import { TrackTable } from "./features/track-table/TrackTable";
import { MetadataEditor } from "./features/inspector/MetadataEditor";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { MusicBeeBottomPlayer } from "./components/MusicBeeBottomPlayer";
import { ExplorerView } from "./features/explorer/ExplorerView";
import { PlayerView } from "./features/player/PlayerView";
import { BatchRenamerModal } from "./features/batch-renamer/BatchRenamerModal";
import { EqualizerModal } from "./features/equalizer/EqualizerModal";
import { LyricsCalibrationHost } from "./features/lyrics-calibration/LyricsCalibrationHost";
import { PerfDebugPanel } from "./components/PerfDebugPanel";
import { useLibraryStore } from "./stores/useLibraryStore";
import { useNavigationStore } from "./stores/useNavigationStore";
import { useThemeStore } from "./stores/useThemeStore";
import { usePlayerStore } from "./stores/usePlayerStore";
import { useLyricsCalibrationStore } from "./stores/useLyricsCalibrationStore";
import { confirmAction } from "./lib/confirm";
import {
  buscarActualizacion,
  formatearNotasActualizacion,
  instalarActualizacion,
} from "./services/appUpdater";
import { useTauriEvent } from "./hooks/useTauriEvent";
import { useFileSystem } from "./hooks/useFileSystem";
import { useRestoreLastLibrary } from "./hooks/useRestoreLastLibrary";
import { IPC_EVENTS } from "./lib/ipc";
import { emitCalibrationSaved } from "./features/lyrics-calibration/calibrationEvents";
import { isSamePath } from "./lib/pathMatch";
import { AudioMetadata, FolderStats } from "./types";

export function App() {
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [driveWarning, setDriveWarning] = useState<string | null>(null);

  const { activeTab } = useNavigationStore();
  const { theme } = useThemeStore();

  // Restaura la última biblioteca usada; si la ruta ya no existe, avisa.
  const { missingPath, dismissMissingPath } = useRestoreLastLibrary();
  const { pickFolder } = useFileSystem();

  const {
    startLoading,
    appendTracksBatch,
    finishLoading,
    setFolderStats,
    setCurrentPath,
  } = useLibraryStore();

  // Actualizaciones automáticas: comprobación silenciosa unos segundos
  // después de abrir (solo en la versión instalada, nunca en desarrollo).
  useEffect(() => {
    if (import.meta.env.DEV) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const info = await buscarActualizacion();
        if (!info || cancelled) return;
        const notasPlanas = formatearNotasActualizacion(info.notes);
        const notas = notasPlanas ? `\n\n${notasPlanas}` : "";
        const acepta = await confirmAction(
          `Está disponible la versión v${info.version} (ahora tienes la v${info.currentVersion}).${notas}\n\n¿Descargar e instalar ahora? La app se cerrará durante la instalación y volverá a abrirse.`,
          {
            title: "Actualización disponible",
            kind: "info",
            okLabel: "Actualizar ahora",
            cancelLabel: "Más tarde",
          }
        );
        if (acepta && !cancelled) {
          await instalarActualizacion();
        }
      } catch (error) {
        // Sin red o endpoint no disponible: la app sigue igual, sin avisar.
        console.warn("No se pudo comprobar actualizaciones:", error);
      }
    }, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Global Spacebar shortcut to Play/Pause when not focused on an input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (useLyricsCalibrationStore.getState().isOpen) return;

      if (e.code === "Space") {
        if (e.defaultPrevented) {
          return;
        }
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable ||
            target.closest('button, a, [role="button"], [contenteditable="true"]'))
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
  useTauriEvent<Record<string, FolderStats>>(IPC_EVENTS.libraryFolderStats, (stats) => {
    setFolderStats(stats);
  });

  useTauriEvent<number>(IPC_EVENTS.libraryLoadStarted, (total) => {
    startLoading(total);
  });

  useTauriEvent<{ tracks: AudioMetadata[]; current: number; total: number }>(
    IPC_EVENTS.libraryLoadBatch,
    (payload) => {
      appendTracksBatch(payload.tracks, payload.current, payload.total);
    }
  );

  useTauriEvent(IPC_EVENTS.libraryLoadFinished, () => {
    finishLoading();
  });

  // Listen to drive disconnection/connection status
  useTauriEvent<{ connected: boolean; message: string }>(IPC_EVENTS.libraryDriveStatus, (status) => {
    if (!status.connected) {
      setDriveWarning(status.message);
    } else {
      setDriveWarning(null);
    }
  });

  // Listen to library path remapped across volume letters (e.g. F: on PC -> D: on Laptop)
  useTauriEvent<string>(IPC_EVENTS.libraryPathRemapped, (remappedPath) => {
    setCurrentPath(remappedPath);
  });

  // 2. Guardado desde la ventana independiente de calibración.
  useTauriEvent<{ path: string; lrc: string }>(
    IPC_EVENTS.lyricsCalibrationSaved,
    (payload) => {
      try {
        useLibraryStore
          .getState()
          .updateTracksFromUpdates([{ path: payload.path, lyrics: payload.lrc }]);
        if (isSamePath(usePlayerStore.getState().currentTrack?.path, payload.path)) {
          usePlayerStore
            .getState()
            .syncTrackMetadata({ path: payload.path, lyrics: payload.lrc });
        }
        // Actualiza el campo de letra del inspector sin recargar el formulario.
        emitCalibrationSaved(payload);
      } catch (sideEffectError) {
        console.error(
          "La letra se guardó en la ventana, pero falló la actualización de la interfaz:",
          sideEffectError
        );
      }
    }
  );

  // 5. Al cerrar la ventana de calibración, la principal recupera el foco.
  useTauriEvent(IPC_EVENTS.lyricsCalibrationClosed, () => {
    void import("@tauri-apps/api/window")
      .then(({ getCurrentWindow }) => getCurrentWindow().setFocus())
      .catch(() => {
        // Fuera de Tauri no hay ventana que enfocar.
      });
  });

  // 6. La X de la ventana principal cierra el estudio integrado antes que la
  // app. El siguiente clic (sin estudio) sí cierra la aplicación.
  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    void import("@tauri-apps/api/window")
      .then(({ getCurrentWindow }) =>
        getCurrentWindow().onCloseRequested(async (event) => {
          const state = useLyricsCalibrationStore.getState();
          if (!state.isOpen || state.host !== "integrated") return;

          const canClose =
            !state.dirty ||
            (await confirmAction(
              "Hay cambios sin guardar. Si cierras el estudio, se descartarán. ¿Cerrar sin guardar?",
              { okLabel: "Descartar y cerrar", cancelLabel: "Seguir editando" }
            ));

          if (canClose) state.close();
          event.preventDefault();
        })
      )
      .then((stop) => {
        if (cancelled) stop();
        else unlisten = stop;
      })
      .catch(() => {
        // Fuera de Tauri (tests o navegador) no hay ventana que interceptar.
      });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  return (
    <div className={`flex flex-col h-screen w-screen overflow-hidden ${theme === "dark" ? "bg-studio-bg text-slate-100" : "bg-slate-100 text-slate-900"} font-sans`}>
      {/* Top Navigation Toolbar with Tab Switcher */}
      <HeaderToolbar />

      {/* Banner de última biblioteca no encontrada */}
      {missingPath && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-200 px-4 py-1.5 text-xs flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-amber-400 flex-shrink-0">⚠️ Biblioteca no encontrada:</span>
            <span className="font-mono truncate" title={missingPath}>
              {missingPath}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                dismissMissingPath();
                void pickFolder();
              }}
              className="text-amber-950 bg-amber-400 hover:bg-amber-300 px-2 py-0.5 rounded text-[11px] font-bold transition"
            >
              Elegir carpeta
            </button>
            <button
              type="button"
              onClick={dismissMissingPath}
              className="text-amber-300 hover:text-white bg-amber-500/20 px-2 py-0.5 rounded text-[11px] transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Banner de unidad externa desconectada */}
      {driveWarning && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-200 px-4 py-1.5 text-xs flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-amber-400">⚠️ Modo Lectura:</span>
            <span>{driveWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setDriveWarning(null)}
            className="text-amber-300 hover:text-white bg-amber-500/20 px-2 py-0.5 rounded text-[11px] transition"
          >
            Entendido
          </button>
        </div>
      )}

      {/* Main Workspace Body: Dynamic View by Active Tab (D4: Unmount inactive heavy views) */}
      <div className="flex flex-1 overflow-hidden relative">
        <div className={`flex flex-1 overflow-hidden ${activeTab === "editor" ? "" : "hidden"}`}>
          <ErrorBoundary fallbackMessage="Error en la tabla de pistas.">
            <TrackTable />
          </ErrorBoundary>
          <ErrorBoundary fallbackMessage="Error en el editor de metadatos.">
            <MetadataEditor />
          </ErrorBoundary>
        </div>

        {activeTab === "explorer" && (
          <div className="flex flex-1 overflow-hidden">
            <ErrorBoundary fallbackMessage="Error en el explorador facetado.">
              <ExplorerView />
            </ErrorBoundary>
          </div>
        )}

        {activeTab === "player" && (
          <div className="flex flex-1 overflow-hidden">
            <ErrorBoundary fallbackMessage="Error en el reproductor.">
              <PlayerView />
            </ErrorBoundary>
          </div>
        )}
      </div>

      {/* Persistent Bottom Player (MusicBee style, visible in ALL tabs) */}
      <MusicBeeBottomPlayer />

      {/* Modals */}
      <BatchRenamerModal
        isOpen={isRenameModalOpen}
        onClose={() => setIsRenameModalOpen(false)}
      />

      {/* Ecualizador Gráfico de 20 Bandas AIMP */}
      <EqualizerModal />

      {/* Estudio de Calibración de Letras: portal a pantalla completa */}
      <LyricsCalibrationHost />

      {/* Panel de Telemetría y Experimentos A/B (Ctrl+Shift+P) */}
      <PerfDebugPanel />
    </div>
  );
}

export default App;
