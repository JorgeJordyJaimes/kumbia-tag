import { useRef, useMemo } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Loader2 } from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useTaskQueueStore } from "../../stores/useTaskQueueStore";
import { columns } from "./TableColumns";
import { useTableHotkeys } from "./useTableHotkeys";

export const TrackTable = () => {
  const parentRef = useRef<HTMLDivElement>(null);
  const {
    tracks,
    selectedPaths,
    toggleSelect,
    selectAll,
    formatFilter,
    searchQuery,
    isLoading,
    loadingProgress,
  } = useLibraryStore();
  const { analyzingPaths } = useTaskQueueStore();

  useTableHotkeys();

  // Filtered tracks
  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchFormat = formatFilter === "TODOS" || t.format.toUpperCase() === formatFilter;
      if (!matchFormat) return false;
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

  const virtualizer = useVirtualizer({
    count: filteredTracks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 25,
  });

  const allSelected = filteredTracks.length > 0 && selectedPaths.size === filteredTracks.length;
  const someSelected = selectedPaths.size > 0 && !allSelected;

  const loadPercent = loadingProgress && loadingProgress.total > 0
    ? Math.round((loadingProgress.current / loadingProgress.total) * 100)
    : 0;

  return (
    <div className="flex-1 flex flex-col h-full bg-studio-bg overflow-hidden select-none relative">
      {/* Live Loading Banner if directory is currently scanning & reading */}
      {isLoading && loadingProgress && (
        <div className="bg-emerald-950/40 border-b border-emerald-500/30 px-3 py-1.5 flex items-center justify-between text-xs font-mono text-emerald-400 z-20">
          <div className="flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>
              Cargando pistas: <span className="text-white font-bold">{loadingProgress.current}</span> de{" "}
              <span className="text-white font-bold">{loadingProgress.total}</span> ({loadPercent}%)
            </span>
          </div>
          <div className="w-36 h-1.5 bg-studio-bg rounded-full overflow-hidden border border-emerald-500/20">
            <div
              className="h-full bg-emerald-400 transition-all duration-150"
              style={{ width: `${loadPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Header Grid */}
      <div className="grid grid-cols-[38px_44px_1.6fr_1.3fr_1.2fr_75px_75px_100px_60px_65px_1.4fr] bg-studio-card border-b border-studio-border text-xs text-studio-textMuted font-mono px-2 py-2 sticky top-0 z-10 shadow-sm items-center">
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={allSelected}
            ref={(input) => {
              if (input) input.indeterminate = someSelected;
            }}
            onChange={(e) => selectAll(e.target.checked)}
            className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-emerald-500 cursor-pointer"
          />
        </div>
        {columns.map((col) => (
          <div
            key={String(col.key)}
            className={`font-sans font-semibold text-slate-300 truncate ${
              col.headerAlign === "center" ? "text-center" : ""
            }`}
          >
            {col.label}
          </div>
        ))}
      </div>

      {/* Body Grid with Virtualization */}
      <div ref={parentRef} className="flex-1 overflow-y-auto overflow-x-hidden relative">
        {filteredTracks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-studio-textMuted text-xs gap-2">
            {isLoading ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                <p className="font-semibold text-slate-300">Escaneando archivos de audio...</p>
                {loadingProgress && (
                  <p className="text-[11px] font-mono text-emerald-400">
                    Cargadas {loadingProgress.current} de {loadingProgress.total}
                  </p>
                )}
              </div>
            ) : (
              <>
                <p className="font-semibold text-slate-400">No hay pistas en la lista actual.</p>
                <p className="text-[11px] text-slate-500 font-mono">
                  Haz clic en "Examinar Carpeta..." en el menú lateral para cargar tu música.
                </p>
              </>
            )}
          </div>
        ) : (
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const track = filteredTracks[virtualRow.index];
              const isSelected = selectedPaths.has(track.path);
              const isAnalyzing = analyzingPaths.has(track.path);

              return (
                <div
                  key={track.path}
                  onClick={(e) => toggleSelect(track.path, e.shiftKey, e.ctrlKey || e.metaKey)}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className={`grid grid-cols-[38px_44px_1.6fr_1.3fr_1.2fr_75px_75px_100px_60px_65px_1.4fr] items-center px-2 text-xs border-b border-studio-border/50 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-emerald-500/15 border-emerald-500/30 text-white"
                      : virtualRow.index % 2 === 0
                      ? "bg-studio-bg hover:bg-studio-hover"
                      : "bg-studio-card/30 hover:bg-studio-hover"
                  }`}
                >
                  <div
                    className="flex items-center justify-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(track.path, false, true)}
                      className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {columns.map((col) => (
                    <div key={String(col.key)} className="overflow-hidden">
                      {col.renderCell(track, virtualRow.index, isAnalyzing)}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
