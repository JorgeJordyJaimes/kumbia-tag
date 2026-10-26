import React, { useState, useMemo } from "react";
import {
  FolderOpen,
  RefreshCw,
  Disc3,
  Filter,
  CheckSquare,
  X,
  Square,
  FileText,
  Compass,
  Headphones,
  Volume2,
  Search,
  Sparkles,
  Activity,
  Loader2,
  Sun,
  Moon,
} from "lucide-react";
import { useLibraryStore } from "../stores/useLibraryStore";
import { useNavigationStore } from "../stores/useNavigationStore";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useFileSystem } from "../hooks/useFileSystem";
import { ConfirmModal } from "./ConfirmModal";
import { getFormatColor } from "./FormatBadge";
import { DiscrepancyAnalyzerModal } from "../features/discrepancy-analyzer/DiscrepancyAnalyzerModal";
import { AnalyzerModal } from "../features/dsp-analyzer/AnalyzerModal";
import { useTaskQueueStore } from "../stores/useTaskQueueStore";
import { useThemeStore } from "../stores/useThemeStore";

export const HeaderToolbar: React.FC = () => {
  const { activeTab, setActiveTab } = useNavigationStore();
  const { isPlaying, currentTrack } = usePlayerStore();
  const { theme, toggleTheme } = useThemeStore();

  const {
    currentPath,
    tracks,
    selectedPaths,
    selectAll,
    clearSelection,
    formatFilter,
    setFormatFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
  } = useLibraryStore();

  const { loadFolder, pickFolder, cancelScan } = useFileSystem();
  const [showPathInput, setShowPathInput] = useState(false);
  const [manualPath, setManualPath] = useState("");

  // Confirmation & feature modals state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isReloadModalOpen, setIsReloadModalOpen] = useState(false);
  const [isDiscrepancyModalOpen, setIsDiscrepancyModalOpen] = useState(false);
  const [isDspModalOpen, setIsDspModalOpen] = useState(false);
  const { isAnalyzing, currentProgress } = useTaskQueueStore();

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
      <div className="flex flex-col select-none text-xs z-30 shadow-2xl border-b border-white/[0.08] bg-[#050505]">
        {/* =========================================================================
            RENGLÓN 1: HARDWARE OBSIDIAN APPSHELL — BRAND, ISLA DE PESTAÑAS Y ESTADO
            ========================================================================= */}
        <div className="bg-[#0B0F12] border-b border-white/[0.08] px-3.5 py-1.5 flex items-center justify-between gap-3">
          {/* Lado Izquierdo: Brand Capsule & Floating Tab Island */}
          <div className="flex items-center gap-3">
            {/* Logo de Hardware Maquinado con efecto Double-Bezel */}
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0B0F12] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
              <div className="w-5 h-5 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.3)]">
                <Disc3 className="w-3.5 h-3.5 animate-spin-slow" />
              </div>
              <span className="font-bold text-xs tracking-tight text-white flex items-center gap-0.5">
                Kumbia<span className="text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]">Tag</span>
              </span>
            </div>

            {/* Isla Flotante de Pestañas Principales (Floating Double-Bezel Island) */}
            <nav className="flex items-center gap-1 bg-slate-100 dark:bg-[#050505] p-0.5 rounded-md border border-slate-200 dark:border-white/[0.08] shadow-inner">
              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "editor"
                    ? "bg-white dark:bg-[#12181D] text-slate-900 dark:text-white border border-emerald-500/50 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_8px_rgba(16,185,129,0.25)] font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-[#12181D]"
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Editor</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("explorer")}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "explorer"
                    ? "bg-white dark:bg-[#12181D] text-slate-900 dark:text-white border border-emerald-500/50 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_8px_rgba(16,185,129,0.25)] font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-[#12181D]"
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                <span>Explorador</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("player")}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "player"
                    ? "bg-white dark:bg-[#12181D] text-slate-900 dark:text-white border border-emerald-500/50 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_8px_rgba(16,185,129,0.25)] font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-[#12181D]"
                }`}
              >
                <Headphones className="w-3.5 h-3.5 text-emerald-400" />
                <span>Reproductor</span>
                {isPlaying && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399] ml-0.5" />
                )}
              </button>
            </nav>
          </div>

          {/* Lado Derecho: Indicador de Reproducción Activa & Contador Global */}
          <div className="flex items-center gap-2.5">
            {currentTrack && (
              <button
                type="button"
                onClick={() => setActiveTab("player")}
                className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0B0F12] border border-emerald-500/30 hover:border-emerald-500/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-xs transition active:translate-y-[1px] max-w-xs text-left"
                title="Clic para ir al Reproductor de Vinilo y Letras"
              >
                <Volume2
                  className={`w-3.5 h-3.5 flex-shrink-0 ${
                    isPlaying ? "text-emerald-400 animate-pulse drop-shadow-[0_0_6px_rgba(52,211,153,0.6)]" : "text-slate-400"
                  }`}
                />
                <span className="truncate text-slate-200 font-sans">
                  <span className="font-semibold text-white">{currentTrack.title || currentTrack.filename}</span>
                  {currentTrack.artist && (
                    <span className="text-emerald-300/80 ml-1">· {currentTrack.artist}</span>
                  )}
                </span>
              </button>
            )}

            {/* Ranura Maquinada: Contador Global de Selección */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono bg-[#050505] border border-white/[0.08] px-2.5 py-1 rounded-md text-slate-300 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
              <CheckSquare className="w-3.5 h-3.5 text-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.4)]" />
              <span>
                <strong className="text-emerald-400 font-bold">{selectedPaths.size}</strong>
                <span className="text-slate-500 mx-1">/</span>
                <span className="text-slate-300">{tracks.length}</span>
                <span className="text-slate-500 ml-1 hidden sm:inline">audios</span>
              </span>
            </div>

            {/* Selector de Modo Claro / Modo Oscuro */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B0F12] border border-white/[0.1] hover:border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-xs font-semibold transition active:translate-y-[1px]"
              title={theme === "dark" ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]" />
                  <span className="hidden lg:inline text-slate-300">Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-500 drop-shadow-[0_0_6px_rgba(99,102,241,0.6)]" />
                  <span className="hidden lg:inline text-slate-700">Modo Oscuro</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* =========================================================================
            RENGLÓN 2: SUB-BARRA DE CHASIS MAQUINADO — BOTONES TÁCTILES Y FILTROS (Visible solo en Editor)
            ========================================================================= */}
        {activeTab === "editor" && (
          <div className="px-3.5 py-1.5 flex items-center justify-between gap-3 bg-[#0B0F12]">
          {/* Lado Izquierdo: Examinar, Recargar, Detener y Ranura de Ruta */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Botón Principal "Examinar..." con Arquitectura Machined Button-in-Button */}
            <button
              type="button"
              onClick={pickFolder}
              disabled={isLoading}
              className="group flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_2px_8px_rgba(16,185,129,0.35),inset_0_1px_0_rgba(255,255,255,0.4)] transition active:translate-y-[1px] disabled:opacity-50"
              title="Examinar carpeta de música..."
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-950" />
              <span>Examinar...</span>
            </button>

            {/* Botón Recargar Carpeta con Double-Bezel */}
            <button
              type="button"
              onClick={() => setIsReloadModalOpen(true)}
              disabled={!currentPath || isLoading}
              className="p-1.5 text-slate-300 hover:text-white bg-[#0B0F12] hover:bg-[#12181D] rounded-md border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition disabled:opacity-30 active:translate-y-[1px]"
              title="Recargar carpeta actual"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-emerald-400" : ""}`}
              />
            </button>

            {/* Botón Detener Escaneo (Visible únicamente durante carga) */}
            {isLoading && (
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-950/80 border border-red-500/50 text-red-200 font-semibold text-xs shadow-[0_0_12px_rgba(244,63,94,0.3)] transition active:translate-y-[1px] animate-pulse"
                title="Detener el escaneo en curso"
              >
                <Square className="w-3 h-3 fill-red-400 text-red-400" />
                <span>Detener</span>
              </button>
            )}

            {/* Toggle de Introducción Manual de Ruta */}
            <button
              type="button"
              onClick={() => setShowPathInput(!showPathInput)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition border active:translate-y-[1px] ${
                showPathInput
                  ? "bg-[#12181D] text-white border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]"
                  : "bg-[#0B0F12] text-slate-400 hover:text-white border-white/[0.08] hover:bg-[#12181D]"
              }`}
              title="Introducir ruta manualmente"
            >
              Ruta
            </button>

            {/* Ranura de la Ruta Actual en Disco (Slot Recessed) */}
            {showPathInput ? (
              <form onSubmit={handleManualSubmit} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={manualPath}
                  onChange={(e) => setManualPath(e.target.value)}
                  placeholder="Ej. F:\Musica\Cumbia Peruana"
                  className="bg-black/80 ring-1 ring-white/10 px-2.5 py-1 rounded-lg text-xs text-white font-mono w-64 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] focus:outline-none focus:ring-emerald-500/60 transition"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs shadow"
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
                className="max-w-[240px] md:max-w-[360px] lg:max-w-[500px] truncate bg-slate-100 dark:bg-black/70 ring-1 ring-slate-200 dark:ring-white/[0.08] shadow-inner px-2.5 py-1 rounded-lg text-[11px] font-mono text-slate-700 dark:text-slate-300"
                title={currentPath || "Ninguna carpeta seleccionada"}
              >
                {currentPath ? (
                  <span className="flex items-center gap-1.5">
                    <span className="text-emerald-400 font-bold">📁</span>
                    <span className="truncate">{currentPath}</span>
                  </span>
                ) : (
                  <span className="text-slate-500 italic">Ninguna carpeta cargada</span>
                )}
              </div>
            )}

            {/* Barra de Búsqueda Global en Todas las Columnas */}
            <div className="relative flex items-center min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar (cantante, grupo, título, director...)"
                className="w-full bg-white dark:bg-[#050505] border border-slate-300 dark:border-white/[0.08] focus:border-emerald-500 rounded-md pl-8 pr-7 py-1 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-sans shadow-sm dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)] focus:outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 p-0.5 text-slate-400 hover:text-white transition"
                  title="Limpiar búsqueda"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Botón Analizador de Discrepancias en Metadatos */}
            <button
              type="button"
              onClick={() => setIsDiscrepancyModalOpen(true)}
              disabled={tracks.length === 0}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#12181D] hover:bg-[#1A2229] text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 hover:border-emerald-500/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-xs font-semibold transition active:translate-y-[1px] disabled:opacity-40 flex-shrink-0"
              title="Analizar y corregir discrepancias ortográficas, dobles espacios o variantes en metadatos"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Discrepancias</span>
            </button>

            {/* Botón Analizar BPM y Tonalidad (DSP) */}
            <button
              type="button"
              onClick={() => setIsDspModalOpen(true)}
              disabled={tracks.length === 0 || isAnalyzing}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition active:translate-y-[1px] disabled:opacity-40 flex-shrink-0 ${
                isAnalyzing
                  ? "bg-amber-950/80 text-amber-300 border border-amber-400/50 shadow-md font-mono animate-pulse"
                  : "bg-[#12181D] hover:bg-[#1A2229] text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-500/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
              }`}
              title="Analizar BPM (Tempo de las canciones) mediante procesamiento DSP"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  <span className="font-mono">
                    {currentProgress ? `Analizando BPM ${currentProgress.percentage}%` : "Analizando..."}
                  </span>
                </>
              ) : (
                <>
                  <Activity className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Analizar BPM</span>
                </>
              )}
            </button>

            {/* Botón Seleccionar Todo */}
            <button
              type="button"
              onClick={() => selectAll(true)}
              disabled={tracks.length === 0}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#12181D] hover:bg-[#1A2229] text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 border border-sky-400/40 dark:border-sky-500/30 hover:border-sky-500/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-xs font-semibold transition active:translate-y-[1px] disabled:opacity-40 flex-shrink-0"
              title="Seleccionar todos los archivos visibles (Ctrl+A)"
            >
              <CheckSquare className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
              <span className="hidden sm:inline">Seleccionar todo</span>
            </button>

            {/* Botón Deseleccionar Todo */}
            <button
              type="button"
              onClick={() => clearSelection()}
              disabled={selectedPaths.size === 0}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#12181D] hover:bg-[#1A2229] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-white/[0.1] hover:border-slate-400 dark:hover:border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-xs font-semibold transition active:translate-y-[1px] disabled:opacity-40 flex-shrink-0"
              title="Deseleccionar todos los archivos (Esc)"
            >
              <Square className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">Deseleccionar</span>
              {selectedPaths.size > 0 && (
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                  ({selectedPaths.size})
                </span>
              )}
            </button>
          </div>

          {/* Lado Derecho: Filtros Dinámicos en Bandejas Empotradas */}
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            {/* Bandeja de Formatos de Audio */}
            <div className="flex items-center gap-1 bg-black/60 ring-1 ring-white/[0.08] p-0.5 rounded-lg shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]">
              <div className="px-1.5 text-slate-500 flex items-center gap-1 text-[11px] font-mono">
                <Filter className="w-3 h-3 text-emerald-400" />
                <span className="hidden xl:inline text-[10px] uppercase font-semibold text-slate-400">Audio:</span>
              </div>

              <button
                type="button"
                onClick={() => setFormatFilter("TODOS")}
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold transition ${
                  formatFilter === "TODOS"
                    ? "bg-gradient-to-b from-emerald-500 to-emerald-600 text-slate-950 shadow-[0_1px_4px_rgba(16,185,129,0.3)]"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                TODOS ({tracks.length})
              </button>

              {availableAudioFormats.map((fmt) => {
                const count = formatCounts[fmt] || 0;
                const isSelected = formatFilter.toUpperCase() === fmt;
                const formatColor = getFormatColor(fmt);
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormatFilter(fmt)}
                    style={
                      isSelected
                        ? formatColor.isCustomColor
                          ? {
                              backgroundColor: formatColor.bg,
                              color: formatColor.text,
                              boxShadow: `0 1px 6px ${formatColor.bg}66`,
                            }
                          : {
                              backgroundColor: "rgba(255, 255, 255, 0.15)",
                              color: "#ffffff",
                            }
                        : undefined
                    }
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold transition flex items-center gap-1.5 active:translate-y-[1px] ${
                      isSelected
                        ? "ring-1 ring-white/30"
                        : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full inline-block flex-shrink-0"
                      style={{ backgroundColor: formatColor.isCustomColor ? formatColor.bg : "#94A3B8" }}
                    />
                    <span>{fmt}</span>
                    <span className="text-[10px] opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
            </div>
          </div>
        )}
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

      {/* Modal Analizador de Discrepancias y Corrector de Metadatos */}
      <DiscrepancyAnalyzerModal
        isOpen={isDiscrepancyModalOpen}
        onClose={() => setIsDiscrepancyModalOpen(false)}
      />

      {/* Modal Analizador de BPM y Tonalidad DSP */}
      <AnalyzerModal
        isOpen={isDspModalOpen}
        onClose={() => setIsDspModalOpen(false)}
      />
    </>
  );
};
