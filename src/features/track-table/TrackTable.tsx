import { useState, useRef, useMemo } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Loader2 } from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { useTaskQueueStore } from "../../stores/useTaskQueueStore";
import { columns } from "./TableColumns";
import { useTableHotkeys } from "./useTableHotkeys";
import { AudioMetadata } from "../../types";

const GRID_COLS_CLASS =
  "grid grid-cols-[38px_44px_1.5fr_1.2fr_1.1fr_65px_60px_90px_55px_110px_1.1fr_65px_1.3fr] min-w-[1200px] items-center";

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

  const [sortConfig, setSortConfig] = useState<{
    column: keyof AudioMetadata | "index" | null;
    direction: "asc" | "desc";
  }>({ column: null, direction: "asc" });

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
        (t.genre && t.genre.toLowerCase().includes(q)) ||
        (t.catalog_number && t.catalog_number.toLowerCase().includes(q)) ||
        (t.comment && t.comment.toLowerCase().includes(q)) ||
        (t.bpm && t.bpm.toString().includes(q))
      );
    });
  }, [tracks, formatFilter, searchQuery]);

  // Sorted tracks
  const sortedTracks = useMemo(() => {
    if (!sortConfig.column) return filteredTracks;
    const { column, direction } = sortConfig;
    const multiplier = direction === "asc" ? 1 : -1;

    return [...filteredTracks].sort((a, b) => {
      if (column === "index") {
        const aNum = a.track_number ?? 0;
        const bNum = b.track_number ?? 0;
        return (aNum - bNum) * multiplier;
      }

      const valA = a[column];
      const valB = b[column];

      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;

      if (typeof valA === "number" && typeof valB === "number") {
        return (valA - valB) * multiplier;
      }

      return (
        String(valA).localeCompare(String(valB), undefined, {
          numeric: true,
          sensitivity: "base",
        }) * multiplier
      );
    });
  }, [filteredTracks, sortConfig]);

  const handleSort = (key: keyof AudioMetadata | "selection" | "index" | "actions") => {
    if (key === "selection" || key === "actions") return;
    setSortConfig((prev) => {
      if (prev.column === key) {
        if (prev.direction === "asc") return { column: key, direction: "desc" };
        return { column: null, direction: "asc" };
      }
      return { column: key as keyof AudioMetadata | "index", direction: "asc" };
    });
  };

  const virtualizer = useVirtualizer({
    count: sortedTracks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 25,
  });

  const allSelected = sortedTracks.length > 0 && selectedPaths.size === sortedTracks.length;
  const someSelected = selectedPaths.size > 0 && !allSelected;

  const loadPercent =
    loadingProgress && loadingProgress.total > 0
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

      {/* Scrollable Container for Table (Grid Header + Virtualized Rows) */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden flex flex-col">
        {/* Header Grid */}
        <div
          className={`${GRID_COLS_CLASS} bg-studio-card border-b border-studio-border text-xs text-studio-textMuted font-mono px-2 py-2 sticky top-0 z-10 shadow-sm`}
        >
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
          {columns.map((col) => {
            const isSorted = sortConfig.column === col.key;
            return (
              <div
                key={String(col.key)}
                onClick={() => handleSort(col.key)}
                className={`font-sans font-semibold text-slate-300 truncate cursor-pointer hover:text-white transition-colors flex items-center gap-1 select-none ${
                  col.headerAlign === "center" ? "justify-center text-center" : ""
                }`}
                title={`Ordenar por ${col.label}`}
              >
                <span className="truncate">{col.label}</span>
                {isSorted && (
                  <span className="text-[10px] text-emerald-400 font-mono">
                    {sortConfig.direction === "asc" ? "▲" : "▼"}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Body Grid with Virtualization */}
        <div ref={parentRef} className="flex-1 overflow-y-auto overflow-x-hidden relative">
          {sortedTracks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-studio-textMuted text-xs gap-2 py-12">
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
                    Haz clic en "Examinar Carpeta..." en el menú superior para cargar tu música.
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
                const track = sortedTracks[virtualRow.index];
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
                    className={`${GRID_COLS_CLASS} px-2 text-xs border-b border-studio-border/30 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-emerald-950/40 text-emerald-200 border-emerald-500/30"
                        : virtualRow.index % 2 === 0
                        ? "bg-studio-bg hover:bg-studio-card/80"
                        : "bg-studio-card/30 hover:bg-studio-card/80"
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
    </div>
  );
};
