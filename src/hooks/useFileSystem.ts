import { useLibraryStore } from "../stores/useLibraryStore";
import { AudioMetadata } from "../types";

export function useFileSystem() {
  const {
    setCurrentPath,
    clearSelection,
    startLoading,
    appendTracksBatch,
    finishLoading,
  } = useLibraryStore();

  const loadFolder = async (folderPath: string) => {
    setCurrentPath(folderPath);
    startLoading(0);
    clearSelection();

    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("load_library_stream", { path: folderPath });
    } catch {
      // Mock browser fallback with animated counter
      const demoTracks: AudioMetadata[] = [
        {
          path: `${folderPath}/01 - Cumbia Sobre El Mar.mp3`,
          filename: "01 - Cumbia Sobre El Mar.mp3",
          format: "MP3",
          title: "Cumbia Sobre El Mar",
          artist: "Quantic & Flowering Inferno",
          album: "Death of the Revolution",
          year: 2008,
          genre: "Cumbia",
          track_number: 1,
          bpm: 96.0,
          initial_key: "8A",
          has_cover: true,
        },
        {
          path: `${folderPath}/02 - La Colegiala.flac`,
          filename: "02 - La Colegiala.flac",
          format: "FLAC",
          title: "La Colegiala",
          artist: "Rodolfo Aicardi",
          album: "Grandes Exitos",
          year: 1980,
          genre: "Cumbia",
          track_number: 2,
          bpm: 104.2,
          initial_key: "5A",
          has_cover: false,
        },
        {
          path: `${folderPath}/03 - Cariñito.m4a`,
          filename: "03 - Cariñito.m4a",
          format: "M4A",
          title: "Cariñito",
          artist: "Los Hijos del Sol",
          album: "Cumbia Peruana",
          year: 1979,
          genre: "Chicha",
          track_number: 3,
          bpm: 124.0,
          initial_key: "8B",
          has_cover: true,
        },
      ];

      // Simulate streaming batches in browser
      let i = 0;
      startLoading(demoTracks.length);
      const interval = setInterval(() => {
        if (i < demoTracks.length) {
          appendTracksBatch([demoTracks[i]], i + 1, demoTracks.length);
          i++;
        } else {
          clearInterval(interval);
          finishLoading();
        }
      }, 150);
    }
  };

  const reindexFolder = async (folderPath: string) => {
    setCurrentPath(folderPath);
    startLoading(0);
    clearSelection();

    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("reindex_library", { path: folderPath });
    } catch {
      await loadFolder(folderPath);
    }
  };

  const cancelScan = async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("cancel_library_scan");
    } catch {
      // Browser or error fallback
    } finally {
      finishLoading();
    }
  };

  const pickFolder = async () => {
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const selected = await open({
        directory: true,
        multiple: false,
        title: "Seleccionar Carpeta de Música",
      });
      if (selected && typeof selected === "string") {
        await loadFolder(selected);
      }
    } catch {
      const entered = window.prompt("Introduce la ruta de la carpeta:");
      if (entered) await loadFolder(entered);
    }
  };

  return {
    loadFolder,
    reindexFolder,
    pickFolder,
    cancelScan,
  };
}
