import { useState, useEffect, useMemo } from "react";
import { Sidebar } from "./components/Sidebar";
import { TrackTable } from "./components/TrackTable";
import { Inspector } from "./components/Inspector";
import { BottomBar } from "./components/BottomBar";
import { RenameModal } from "./components/RenameModal";
import { AudioMetadata, MetadataUpdate, RenamePreview, AnalysisProgressPayload } from "./types";

export function App() {
  const [currentPath, setCurrentPath] = useState<string>("");
  const [tracks, setTracks] = useState<AudioMetadata[]>([]);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState("TODOS");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingPaths, setAnalyzingPaths] = useState<Set<string>>(new Set());
  const [analysisProgress, setAnalysisProgress] = useState<{
    current: number;
    total: number;
    currentPath: string;
  } | null>(null);
  const [isRenameOpen, setIsRenameOpen] = useState(false);

  // Load Tauri event listener for DSP progress
  useEffect(() => {
    let unlistenProgress: (() => void) | undefined;
    let unlistenComplete: (() => void) | undefined;

    const setupListeners = async () => {
      try {
        const { listen } = await import("@tauri-apps/api/event");

        unlistenProgress = await listen<AnalysisProgressPayload>("dsp-progress", (event) => {
          const { current, total, path, result } = event.payload;
          setAnalysisProgress({ current, total, currentPath: path });

          // Update the track in our local state with the newly calculated BPM and Key
          setTracks((prev) =>
            prev.map((t) => {
              if (t.path === path) {
                return {
                  ...t,
                  bpm: result.bpm ?? t.bpm,
                  initial_key: result.key_camelot ?? t.initial_key,
                };
              }
              return t;
            })
          );

          setAnalyzingPaths((prev) => {
            const next = new Set(prev);
            next.delete(path);
            return next;
          });
        });

        unlistenComplete = await listen("dsp-complete", () => {
          setIsAnalyzing(false);
          setAnalysisProgress(null);
          setAnalyzingPaths(new Set());
        });
      } catch {
        // Not in Tauri runtime (e.g. browser preview)
      }
    };

    setupListeners();

    return () => {
      if (unlistenProgress) unlistenProgress();
      if (unlistenComplete) unlistenComplete();
    };
  }, []);

  // Scan folder and fetch metadata
  const handleSelectFolder = async (folderPath: string) => {
    setCurrentPath(folderPath);
    setIsLoading(true);
    setSelectedPaths(new Set());

    try {
      const { invoke } = await import("@tauri-apps/api/core");

      // 1. Scan directory
      const summaries = await invoke<Array<{ path: string }>>("scan_directory", { path: folderPath });
      const paths = summaries.map((s) => s.path);

      if (paths.length === 0) {
        setTracks([]);
        setIsLoading(false);
        return;
      }

      // 2. Read metadata in parallel with rayon on the backend
      const metas = await invoke<AudioMetadata[]>("read_tracks_metadata", { paths });
      setTracks(metas);
    } catch {
      // Browser preview demo data fallback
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
      setTracks(demoTracks);
    } finally {
      setIsLoading(false);
    }
  };

  // Filtered tracks
  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchesFormat =
        formatFilter === "TODOS" || t.format.toUpperCase() === formatFilter;

      if (!matchesFormat) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      return (
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.artist && t.artist.toLowerCase().includes(q)) ||
        (t.album && t.album.toLowerCase().includes(q)) ||
        (t.filename && t.filename.toLowerCase().includes(q)) ||
        (t.initial_key && t.initial_key.toLowerCase().includes(q)) ||
        (t.bpm && t.bpm.toString().includes(q))
      );
    });
  }, [tracks, formatFilter, searchQuery]);

  // Selection handlers
  const handleToggleSelect = (path: string, isShift: boolean, isCtrl: boolean) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (isShift && prev.size > 0) {
        // Range selection
        const trackList = filteredTracks;
        const lastSelected = Array.from(prev).pop();
        const startIdx = trackList.findIndex((t) => t.path === lastSelected);
        const endIdx = trackList.findIndex((t) => t.path === path);
        if (startIdx !== -1 && endIdx !== -1) {
          const [low, high] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
          for (let i = low; i <= high; i++) {
            next.add(trackList[i].path);
          }
        } else {
          next.add(path);
        }
      } else if (isCtrl) {
        if (next.has(path)) next.delete(path);
        else next.add(path);
      } else {
        next.clear();
        next.add(path);
      }
      return next;
    });
  };

  const handleSelectAll = (select: boolean) => {
    if (select) {
      setSelectedPaths(new Set(filteredTracks.map((t) => t.path)));
    } else {
      setSelectedPaths(new Set());
    }
  };

  // Inspector save
  const handleSaveTags = async (updates: MetadataUpdate[]) => {
    setIsSaving(true);
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("save_tracks_metadata", { updates });

      // Update local state
      setTracks((prev) =>
        prev.map((track) => {
          const update = updates.find((u) => u.path === track.path);
          if (!update) return track;
          return {
            ...track,
            title: update.title ?? track.title,
            artist: update.artist ?? track.artist,
            album: update.album ?? track.album,
            album_artist: update.album_artist ?? track.album_artist,
            year: update.year ?? track.year,
            genre: update.genre ?? track.genre,
            track_number: update.track_number ?? track.track_number,
            total_tracks: update.total_tracks ?? track.total_tracks,
            comment: update.comment ?? track.comment,
            bpm: update.bpm ?? track.bpm,
            initial_key: update.initial_key ?? track.initial_key,
            cover_base64:
              update.cover_bytes_base64 === "REMOVE"
                ? undefined
                : update.cover_bytes_base64 ?? track.cover_base64,
            has_cover:
              update.cover_bytes_base64 === "REMOVE"
                ? false
                : !!(update.cover_bytes_base64 ?? track.has_cover),
          };
        })
      );
    } catch {
      // Mock update for browser dev
      setTracks((prev) =>
        prev.map((track) => {
          const update = updates.find((u) => u.path === track.path);
          if (!update) return track;
          return { ...track, ...update };
        })
      );
    } finally {
      setIsSaving(false);
    }
  };

  // DSP Analysis
  const handleAnalyzeDsp = async () => {
    const targetTracks =
      selectedPaths.size > 0
        ? filteredTracks.filter((t) => selectedPaths.has(t.path))
        : filteredTracks;

    if (targetTracks.length === 0) return;

    const paths = targetTracks.map((t) => t.path);
    setIsAnalyzing(true);
    setAnalyzingPaths(new Set(paths));
    setAnalysisProgress({ current: 0, total: paths.length, currentPath: paths[0] });

    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("analyze_audio_features", { paths });
    } catch {
      // Fallback simulation in browser
      let current = 0;
      const interval = setInterval(() => {
        if (current < paths.length) {
          const p = paths[current];
          setTracks((prev) =>
            prev.map((t) =>
              t.path === p
                ? { ...t, bpm: 120 + (current % 15), initial_key: "8A" }
                : t
            )
          );
          current++;
          setAnalysisProgress({ current, total: paths.length, currentPath: p });
        } else {
          clearInterval(interval);
          setIsAnalyzing(false);
          setAnalysisProgress(null);
          setAnalyzingPaths(new Set());
        }
      }, 300);
    }
  };

  // Rename actions
  const handlePreviewRename = async (paths: string[], pattern: string): Promise<RenamePreview[]> => {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      return await invoke<RenamePreview[]>("preview_rename", { paths, pattern });
    } catch {
      // Fallback preview
      return paths.map((p) => {
        const fname = p.split(/[/\\]/).pop() || "";
        const cleanPattern = pattern.replace("%artist%", "Artist").replace("%title%", "Title");
        return {
          original_path: p,
          current_filename: fname,
          new_filename: `${cleanPattern}.mp3`,
          new_path: `${p.substring(0, p.lastIndexOf("/"))}/${cleanPattern}.mp3`,
          has_conflict: false,
        };
      });
    }
  };

  const handleExecuteRename = async (previews: RenamePreview[]) => {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("execute_rename", { previews });
      // Reload current folder after rename
      if (currentPath) {
        handleSelectFolder(currentPath);
      }
    } catch {
      console.warn("Executed mock rename");
    }
  };

  const selectedTracksList = useMemo(() => {
    return tracks.filter((t) => selectedPaths.has(t.path));
  }, [tracks, selectedPaths]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-studio-bg text-slate-100 font-sans">
      {/* Main Workspace Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          currentPath={currentPath}
          onSelectFolder={handleSelectFolder}
          formatFilter={formatFilter}
          onFormatFilterChange={setFormatFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          totalTracks={filteredTracks.length}
          selectedCount={selectedPaths.size}
          isLoading={isLoading}
          onRefresh={() => currentPath && handleSelectFolder(currentPath)}
        />

        {/* Center Virtualized Track Data Grid */}
        <TrackTable
          tracks={filteredTracks}
          selectedPaths={selectedPaths}
          onToggleSelect={handleToggleSelect}
          onSelectAll={handleSelectAll}
          analyzingPaths={analyzingPaths}
        />

        {/* Right Inspector & Tag Editor */}
        <Inspector
          selectedTracks={selectedTracksList}
          onSave={handleSaveTags}
          isSaving={isSaving}
        />
      </div>

      {/* Bottom Batch Actions & Progress Bar */}
      <BottomBar
        selectedCount={selectedPaths.size}
        totalTracks={filteredTracks.length}
        onAnalyzeDsp={handleAnalyzeDsp}
        onOpenRename={() => setIsRenameOpen(true)}
        isAnalyzing={isAnalyzing}
        analysisProgress={analysisProgress}
      />

      {/* Rename Dialog Modal */}
      <RenameModal
        isOpen={isRenameOpen}
        onClose={() => setIsRenameOpen(false)}
        selectedTracks={
          selectedPaths.size > 0 ? selectedTracksList : filteredTracks
        }
        onPreviewRename={handlePreviewRename}
        onExecuteRename={handleExecuteRename}
      />
    </div>
  );
}

export default App;
