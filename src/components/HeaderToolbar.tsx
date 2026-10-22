import React, { useState, useMemo } from "react";
import {
  FolderOpen,
  RefreshCw,
  Search,
  Disc3,
  Activity,
  FileSignature,
  Filter,
  Image as ImageIcon,
  CheckSquare,
  X,
} from "lucide-react";
import { useLibraryStore } from "../stores/useLibraryStore";
import { useFileSystem } from "../hooks/useFileSystem";

interface HeaderToolbarProps {
  onOpenDspModal: () => void;
  onOpenRenameModal: () => void;
}

export const HeaderToolbar: React.FC<HeaderToolbarProps> = ({
  onOpenDspModal,
  onOpenRenameModal,
}) => {
  const {
    currentPath,
    tracks,
    selectedPaths,
    formatFilter,
    setFormatFilter,
    mediaFilter,
    setMediaFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
  } = useLibraryStore();

  const { loadFolder, pickFolder } = useFileSystem();
  const [showPathInput, setShowPathInput] = useState(false);
  const [manualPath, setManualPath] = useState("");

  // Dynamically compute ONLY audio formats actually present in the scanned library
  const availableAudioFormats = useMemo(() => {
    const set = new Set<string>();
    for (const t of tracks) {
      if (t.format) set.add(t.format.toUpperCase());
    }
    return Array.from(set).sort();
  }, [tracks]);

  // Audio format count dictionary
  const formatCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of tracks) {
      const fmt = t.format?.toUpperCase() || "OTRO";
      counts[fmt] = (counts[fmt] || 0) + 1;
    }
    return counts;
  }, [tracks]);

  // Count tracks with and without covers
  const coverCounts = useMemo(() => {
    let withCover = 0;
    let withoutCover = 0;
    for (const t of tracks) {
      if (t.has_cover) withCover++;
      else withoutCover++;
    }
    return { withCover, withoutCover };
  }, [tracks]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualPath.trim()) {
      loadFolder(manualPath.trim());
      setManualPath("");
      setShowPathInput(false);
    }
  };

  return (
    <header className="bg-studio-card border-b border-studio-border px-3 py-2 flex items-center justify-between gap-3 select-none text-xs shadow-sm z-30">
      {/* LEFT SECTION: Brand & Folder Navigation Tools (TagScanner Icons Style) */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* App Logo */}
        <div className="flex items-center gap-1.5 pr-2 border-r border-studio-border">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Disc3 className="w-4 h-4 animate-spin-slow" />
          </div>
          <span className="font-bold text-sm tracking-tight text-white">
            Kumbia<span className="text-emerald-400">Tag</span>
          </span>
        </div>

        {/* Action Icon Buttons */}
        <div className="flex items-center gap-1">
          {/* Open Folder Button */}
          <button
            type="button"
            onClick={pickFolder}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow transition active:scale-95 disabled:opacity-50"
            title="Examinar carpeta de música..."
          >
            <FolderOpen className="w-4 h-4 text-emerald-100" />
            <span className="hidden sm:inline">Examinar...</span>
          </button>

          {/* Reload Folder Button */}
          <button
            type="button"
            onClick={() => currentPath && loadFolder(currentPath)}
            disabled={!currentPath || isLoading}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-studio-hover rounded border border-studio-border/60 transition disabled:opacity-30"
            title="Recargar carpeta actual"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-emerald-400" : ""}`}
            />
          </button>

          {/* Toggle Manual Path Form */}
          <button
            type="button"
            onClick={() => setShowPathInput(!showPathInput)}
            className={`px-2 py-1.5 rounded border text-[11px] font-mono transition ${
              showPathInput
                ? "bg-studio-hover text-white border-studio-border"
                : "text-studio-textMuted border-transparent hover:text-white hover:bg-studio-hover"
            }`}
            title="Introducir ruta manualmente"
          >
            Ruta
          </button>
        </div>

        {/* Current Working Path Badge / Manual Input */}
        {showPathInput ? (
          <form onSubmit={handleManualSubmit} className="flex items-center gap-1">
            <input
              type="text"
              value={manualPath}
              onChange={(e) => setManualPath(e.target.value)}
              placeholder="Ej. D:\Musica\Armonia 10"
              className="bg-studio-bg border border-studio-border px-2 py-1 rounded text-xs text-studio-text font-mono w-60 focus:outline-none focus:border-emerald-500"
              autoFocus
            />
            <button
              type="submit"
              className="px-2 py-1 bg-emerald-600 text-white font-semibold rounded text-xs"
            >
              Ir
            </button>
            <button
              type="button"
              onClick={() => setShowPathInput(false)}
              className="p-1 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <div
            className="max-w-[280px] lg:max-w-[360px] truncate bg-studio-bg/60 border border-studio-border/60 px-2 py-1 rounded text-[11px] font-mono text-slate-300"
            title={currentPath || "Ninguna carpeta seleccionada"}
          >
            {currentPath ? (
              <span className="flex items-center gap-1">
                <span className="text-teal-400 font-bold">📁</span>
                <span className="truncate">{currentPath}</span>
              </span>
            ) : (
              <span className="text-slate-500 italic">Ninguna carpeta cargada</span>
            )}
          </div>
        )}
      </div>

      {/* CENTER SECTION: Dynamic Audio Format Filter & Media Filter */}
      <div className="flex items-center gap-2 overflow-x-auto py-0.5">
        {/* Dynamic Audio Format Filter */}
        <div className="flex items-center gap-1 bg-studio-bg/70 border border-studio-border/70 p-0.5 rounded-md">
          <div className="px-1.5 text-studio-textMuted flex items-center gap-1 text-[11px] font-mono">
            <Filter className="w-3 h-3 text-teal-400" />
            <span className="hidden xl:inline text-[10px] uppercase">Audio:</span>
          </div>

          <button
            type="button"
            onClick={() => setFormatFilter("TODOS")}
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition ${
              formatFilter === "TODOS"
                ? "bg-emerald-500 text-slate-950 shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-studio-hover"
            }`}
          >
            TODOS ({tracks.length})
          </button>

          {/* Render ONLY formats that exist after scan */}
          {availableAudioFormats.map((fmt) => {
            const count = formatCounts[fmt] || 0;
            const isSelected = formatFilter.toUpperCase() === fmt;
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition flex items-center gap-1 ${
                  isSelected
                    ? "bg-emerald-500 text-slate-950 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-studio-hover"
                }`}
              >
                <span>{fmt}</span>
                <span className="text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Second Filter: Media / Cover / Other Files Filter */}
        <div className="flex items-center gap-1 bg-studio-bg/70 border border-studio-border/70 p-0.5 rounded-md">
          <div className="px-1 text-studio-textMuted flex items-center gap-1 text-[11px] font-mono">
            <ImageIcon className="w-3 h-3 text-sky-400" />
          </div>

          <button
            type="button"
            onClick={() => setMediaFilter("all")}
            className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition ${
              mediaFilter === "all"
                ? "bg-sky-500 text-slate-950 font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
            title="Mostrar todos los archivos de audio"
          >
            Todo
          </button>

          <button
            type="button"
            onClick={() => setMediaFilter("with_images")}
            className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition flex items-center gap-1 ${
              mediaFilter === "with_images"
                ? "bg-sky-500 text-slate-950 font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
            title="Archivos con imagen / carátula"
          >
            <span>Fotos ({coverCounts.withCover})</span>
          </button>

          <button
            type="button"
            onClick={() => setMediaFilter("no_cover")}
            className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition flex items-center gap-1 ${
              mediaFilter === "no_cover"
                ? "bg-amber-500 text-slate-950 font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
            title="Archivos sin carátula"
          >
            <span>Sin Foto ({coverCounts.withoutCover})</span>
          </button>
        </div>
      </div>

      {/* RIGHT SECTION: Search Bar & Batch Operations */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Compact Search Bar */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-studio-textMuted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar pista, artista, BPM, catálogo..."
            className="w-44 lg:w-56 bg-studio-bg border border-studio-border pl-8 pr-6 py-1 rounded text-xs text-studio-text focus:outline-none focus:border-emerald-500 transition font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-2 text-slate-500 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* DSP Action Button */}
        <button
          type="button"
          onClick={onOpenDspModal}
          disabled={selectedPaths.size === 0}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/80 hover:text-emerald-200 transition font-medium text-xs disabled:opacity-30 disabled:pointer-events-none"
          title="Analizar BPM y Tonalidad Camelot de las pistas seleccionadas"
        >
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden xl:inline">Analizar DSP</span>
        </button>

        {/* Rename Action Button */}
        <button
          type="button"
          onClick={onOpenRenameModal}
          disabled={selectedPaths.size === 0}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-sky-950/70 border border-sky-500/40 text-sky-300 hover:bg-sky-900/80 hover:text-sky-200 transition font-medium text-xs disabled:opacity-30 disabled:pointer-events-none"
          title="Renombrar archivos por plantilla (%artist% - %title% [%bpm%])"
        >
          <FileSignature className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden xl:inline">Renombrar</span>
        </button>

        {/* Selection Counter Badge */}
        <div className="flex items-center gap-1 text-[11px] font-mono bg-studio-bg border border-studio-border px-2 py-1 rounded text-slate-300">
          <CheckSquare className="w-3 h-3 text-emerald-400" />
          <span>
            <strong className="text-emerald-400">{selectedPaths.size}</strong> /{" "}
            <span>{tracks.length}</span>
          </span>
        </div>
      </div>
    </header>
  );
};
