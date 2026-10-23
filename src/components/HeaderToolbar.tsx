import React, { useState, useMemo } from "react";
import {
  FolderOpen,
  RefreshCw,
  Disc3,
  Filter,
  Image as ImageIcon,
  CheckSquare,
  X,
  Square,
  FileText,
  Compass,
  Headphones,
  Volume2,
} from "lucide-react";
import { useLibraryStore } from "../stores/useLibraryStore";
import { useNavigationStore } from "../stores/useNavigationStore";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useFileSystem } from "../hooks/useFileSystem";
import { ConfirmModal } from "./ConfirmModal";

export const HeaderToolbar: React.FC = () => {
  const { activeTab, setActiveTab } = useNavigationStore();
  const { isPlaying, currentTrack } = usePlayerStore();

  const {
    currentPath,
    tracks,
    selectedPaths,
    formatFilter,
    setFormatFilter,
    mediaFilter,
    setMediaFilter,
    isLoading,
  } = useLibraryStore();

  const { loadFolder, pickFolder, cancelScan } = useFileSystem();
  const [showPathInput, setShowPathInput] = useState(false);
  const [manualPath, setManualPath] = useState("");

  // Confirmation modals state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isReloadModalOpen, setIsReloadModalOpen] = useState(false);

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
    <>
      <div className="flex flex-col select-none text-xs z-30 shadow-sm border-b border-studio-border bg-studio-card">
        {/* =========================================================================
            RENGLÓN 1 (SUPERIOR): LOGO DE LA APP, PESTAÑAS PRINCIPALES Y ESTADO GENERAL
            ========================================================================= */}
        <div className="bg-[#09151b] border-b border-studio-border/60 px-3 py-1.5 flex items-center justify-between gap-3">
          {/* Logo y Pestañas de Navegación */}
          <div className="flex items-center gap-3">
            {/* App Brand Logo */}
            <div className="flex items-center gap-1.5 pr-3 border-r border-studio-border/60">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Disc3 className="w-3.5 h-3.5 animate-spin-slow" />
              </div>
              <span className="font-bold text-sm tracking-tight text-white">
                Kumbia<span className="text-emerald-400">Tag</span>
              </span>
            </div>

            {/* Pestañas Principales en el Renglón Superior */}
            <nav className="flex items-center gap-1 bg-[#050c0f] p-0.5 rounded-lg border border-studio-border/80">
              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                  activeTab === "editor"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-300 hover:text-white hover:bg-studio-card"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Editor</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("explorer")}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                  activeTab === "explorer"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-300 hover:text-white hover:bg-studio-card"
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explorador</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("player")}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
                  activeTab === "player"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-300 hover:text-white hover:bg-studio-card"
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>Reproductor</span>
                {isPlaying && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping ml-0.5" />
                )}
              </button>
            </nav>
          </div>

          {/* Indicador de Tema en Reproducción & Contador Global de Selección */}
          <div className="flex items-center gap-2.5">
            {currentTrack && (
              <button
                type="button"
                onClick={() => setActiveTab("player")}
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0b1c24] border border-emerald-500/30 hover:border-emerald-500/60 text-xs transition max-w-xs text-left"
                title="Clic para ir al Reproductor y ver carátula / letra"
              >
                <Volume2
                  className={`w-3.5 h-3.5 flex-shrink-0 ${
                    isPlaying ? "text-emerald-400 animate-pulse" : "text-slate-400"
                  }`}
                />
                <span className="truncate text-slate-200">
                  <span className="font-semibold text-white">{currentTrack.title || currentTrack.filename}</span>
                  {currentTrack.artist && (
                    <span className="text-emerald-300/80 ml-1">· {currentTrack.artist}</span>
                  )}
                </span>
              </button>
            )}

            {/* Total / Selección de Audios */}
            <div className="flex items-center gap-1 text-[11px] font-mono bg-[#050c0f] border border-studio-border/80 px-2 py-0.5 rounded text-slate-300">
              <CheckSquare className="w-3 h-3 text-emerald-400" />
              <span>
                <strong className="text-emerald-400">{selectedPaths.size}</strong> /{" "}
                <span>{tracks.length} audios</span>
              </span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            RENGLÓN 2 (INFERIOR): EXAMINAR CARPETAS, RUTA ACTUAL Y FILTROS DE AUDIO / FOTO
            ========================================================================= */}
        <div className="px-3 py-1.5 flex items-center justify-between gap-3 bg-studio-card">
          {/* Lado Izquierdo: Examinar, Recargar, Detener, Ruta de carpeta */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Open Folder Button */}
            <button
              type="button"
              onClick={pickFolder}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow transition active:scale-95 disabled:opacity-50"
              title="Examinar carpeta de música..."
            >
              <FolderOpen className="w-3.5 h-3.5 text-emerald-100" />
              <span>Examinar...</span>
            </button>

            {/* Reload Folder Button with Confirmation */}
            <button
              type="button"
              onClick={() => setIsReloadModalOpen(true)}
              disabled={!currentPath || isLoading}
              className="p-1 text-slate-300 hover:text-white hover:bg-studio-hover rounded border border-studio-border/60 transition disabled:opacity-30"
              title="Recargar carpeta actual"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-emerald-400" : ""}`}
              />
            </button>

            {/* Abort / Stop Scanning Button (visible during scan) */}
            {isLoading && (
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                className="flex items-center gap-1 px-2 py-1 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-semibold text-xs transition active:scale-95 animate-pulse"
                title="Detener el escaneo en curso"
              >
                <Square className="w-3 h-3 fill-rose-400 text-rose-400" />
                <span>Detener</span>
              </button>
            )}

            {/* Toggle Manual Path Form */}
            <button
              type="button"
              onClick={() => setShowPathInput(!showPathInput)}
              className={`px-2 py-1 rounded border text-[11px] font-mono transition ${
                showPathInput
                  ? "bg-studio-hover text-white border-studio-border"
                  : "text-studio-textMuted border-transparent hover:text-white hover:bg-studio-hover"
              }`}
              title="Introducir ruta manualmente"
            >
              Ruta
            </button>

            {/* Current Working Path Badge / Manual Input */}
            {showPathInput ? (
              <form onSubmit={handleManualSubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  value={manualPath}
                  onChange={(e) => setManualPath(e.target.value)}
                  placeholder="Ej. F:\Musica\Cumbia Peruana"
                  className="bg-studio-bg border border-studio-border px-2 py-0.5 rounded text-xs text-studio-text font-mono w-60 focus:outline-none focus:border-emerald-500"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 bg-emerald-600 text-white font-semibold rounded text-xs"
                >
                  Ir
                </button>
                <button
                  type="button"
                  onClick={() => setShowPathInput(false)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </form>
            ) : (
              <div
                className="max-w-[240px] md:max-w-[360px] lg:max-w-[500px] truncate bg-studio-bg/70 border border-studio-border/60 px-2 py-0.5 rounded text-[11px] font-mono text-slate-300"
                title={currentPath || "Ninguna carpeta seleccionada"}
              >
                {currentPath ? (
                  <span className="flex items-center gap-1.5">
                    <span className="text-teal-400 font-bold">📁</span>
                    <span className="truncate">{currentPath}</span>
                  </span>
                ) : (
                  <span className="text-slate-500 italic">Ninguna carpeta cargada</span>
                )}
              </div>
            )}
          </div>

          {/* Lado Derecho: Filtros Dinámicos de Formato de Audio y Portadas/Fotos */}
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

              {/* Render ONLY audio formats that exist after scan */}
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
                title="Mostrar todos los archivos"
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
        </div>
      </div>

      {/* Confirmation Modal for Cancelling Scan */}
      <ConfirmModal
        isOpen={isCancelModalOpen}
        title="¿Detener escaneo de archivos?"
        message="¿Estás seguro de que deseas detener el escaneo en curso? Las pistas ya cargadas hasta este momento se mantendrán en la lista para que puedas editarlas y analizarlas."
        confirmText="Detener Escaneo"
        cancelText="Continuar Escaneando"
        variant="danger"
        onConfirm={cancelScan}
        onClose={() => setIsCancelModalOpen(false)}
      />

      {/* Confirmation Modal for Reloading Folder */}
      <ConfirmModal
        isOpen={isReloadModalOpen}
        title="¿Recargar carpeta de música?"
        message="¿Deseas volver a escanear la carpeta actual? Esto reiniciará la lista de pistas para recargar todos los archivos y metadatos actualizados desde el disco."
        confirmText="Recargar Todo"
        cancelText="Cancelar"
        variant="primary"
        onConfirm={() => currentPath && loadFolder(currentPath)}
        onClose={() => setIsReloadModalOpen(false)}
      />
    </>
  );
};
