import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  FolderOpen,
  RefreshCw,
  Disc3,
  Filter,
  CheckSquare,
  Square,
  Check,
  FileText,
  Compass,
  Headphones,
  Search,
  Sparkles,
  Activity,
  Loader2,
  Sun,
  Moon,
  ChevronDown,
  X,
  SlidersHorizontal,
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
  const { isPlaying } = usePlayerStore();
  const { theme, toggleTheme } = useThemeStore();

  const {
    currentPath,
    tracks,
    selectedPaths,
    selectAll,
    clearSelection,
    invertSelection,
    formatFilter,
    setFormatFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
  } = useLibraryStore();

  const { loadFolder, pickFolder, cancelScan } = useFileSystem();
  const [isEditingPath, setIsEditingPath] = useState(false);
  const [manualPath, setManualPath] = useState("");
  const pathInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Selection Chip Dropdown state
  const [isSelectionMenuOpen, setIsSelectionMenuOpen] = useState(false);
  const selectionMenuRef = useRef<HTMLDivElement>(null);

  // Modals state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isReloadModalOpen, setIsReloadModalOpen] = useState(false);
  const [isDiscrepancyModalOpen, setIsDiscrepancyModalOpen] = useState(false);
  const [isDspModalOpen, setIsDspModalOpen] = useState(false);
  const { isAnalyzing, currentProgress } = useTaskQueueStore();

  // Close selection dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (selectionMenuRef.current && !selectionMenuRef.current.contains(e.target as Node)) {
        setIsSelectionMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Global hotkey Ctrl+F to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Available audio formats present in current collection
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

  const handleManualPathSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualPath.trim()) {
      loadFolder(manualPath.trim());
      setManualPath("");
      setIsEditingPath(false);
    }
  };

  // Convert current path into nice breadcrumb parts
  const breadcrumbParts = useMemo(() => {
    if (!currentPath) return [];
    return currentPath.replace(/\\/g, "/").split("/").filter(Boolean);
  }, [currentPath]);

  return (
    <>
      <div className="flex flex-col select-none text-xs z-30 shadow-2xl border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#050505]">
        {/* =========================================================================
            RENGLÓN 1: HARDWARE OBSIDIAN APPSHELL — BRAND, ISLA DE PESTAÑAS Y SELECCIÓN
            ========================================================================= */}
        <div className="bg-slate-50 dark:bg-[#0B0F12] border-b border-slate-200 dark:border-white/[0.08] px-3.5 py-1.5 flex items-center justify-between gap-3">
          {/* Lado Izquierdo: Brand Capsule & Floating Tab Island */}
          <div className="flex items-center gap-3">
            {/* Logo de Hardware Maquinado */}
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.1] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
              <div className="w-5 h-5 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Disc3 className="w-3.5 h-3.5 animate-spin-slow" />
              </div>
              <span className="font-bold text-xs tracking-tight text-slate-900 dark:text-white flex items-center gap-0.5">
                Kumbia<span className="text-emerald-500 dark:text-emerald-400">Tag</span>
              </span>
            </div>

            {/* Isla Flotante de Pestañas Principales (Floating Double-Bezel Island) */}
            <nav className="flex items-center gap-1 bg-slate-200/70 dark:bg-[#050505] p-0.5 rounded-md border border-slate-300/80 dark:border-white/[0.08] shadow-inner">
              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "editor"
                    ? "bg-white dark:bg-[#12181D] text-slate-900 dark:text-white border border-slate-200 dark:border-emerald-500/50 shadow-sm font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-[#12181D]"
                }`}
              >
                <FileText className={`w-3.5 h-3.5 ${activeTab === "editor" ? "text-emerald-500 dark:text-emerald-400" : "text-slate-400"}`} />
                <span>Editor</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("explorer")}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "explorer"
                    ? "bg-white dark:bg-[#12181D] text-slate-900 dark:text-white border border-slate-200 dark:border-emerald-500/50 shadow-sm font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-[#12181D]"
                }`}
              >
                <Compass className={`w-3.5 h-3.5 ${activeTab === "explorer" ? "text-emerald-500 dark:text-emerald-400" : "text-slate-400"}`} />
                <span>Explorador</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("player")}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "player"
                    ? "bg-white dark:bg-[#12181D] text-slate-900 dark:text-white border border-slate-200 dark:border-emerald-500/50 shadow-sm font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-[#12181D]"
                }`}
              >
                <Headphones className={`w-3.5 h-3.5 ${activeTab === "player" ? "text-emerald-500 dark:text-emerald-400" : "text-slate-400"}`} />
                <span>Reproductor</span>
                {isPlaying && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399] ml-0.5" />
                )}
              </button>
            </nav>
          </div>

          {/* Lado Derecho: Chip Inteligente de Selección + Selector de Tema */}
          <div className="flex items-center gap-2.5">
            {/* Chip de Selección Unificado (Aparece únicamente cuando hay pistas seleccionadas) */}
            {selectedPaths.size > 0 && (
              <div className="relative" ref={selectionMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsSelectionMenuOpen(!isSelectionMenuOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-yellow-400/10 dark:bg-yellow-400/15 border border-yellow-500/30 text-yellow-800 dark:text-yellow-300 font-mono text-[11px] font-semibold transition active:translate-y-[1px] shadow-sm hover:bg-yellow-400/20"
                  title="Opciones de selección"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-yellow-500 dark:text-yellow-400" />
                  <span>{selectedPaths.size} seleccionada{selectedPaths.size === 1 ? "" : "s"}</span>
                  <ChevronDown className="w-3 h-3 text-yellow-600 dark:text-yellow-400 ml-0.5" />
                </button>

                {/* Menú Desplegable de Selección */}
                {isSelectionMenuOpen && (
                  <div className="absolute right-0 mt-1 w-56 rounded-md bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.12] shadow-xl z-50 py-1 text-xs animate-pop-in">
                    <button
                      type="button"
                      onClick={() => {
                        selectAll(true);
                        setIsSelectionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                    >
                      <span className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        Seleccionar todo visible
                      </span>
                      <kbd className="text-[10px] font-mono text-slate-400">Ctrl+A</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        invertSelection();
                        setIsSelectionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                    >
                      <span className="flex items-center gap-2">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                        Invertir selección
                      </span>
                    </button>
                    <div className="h-[1px] bg-slate-200 dark:bg-white/[0.08] my-1" />
                    <button
                      type="button"
                      onClick={() => {
                        clearSelection();
                        setIsSelectionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 flex items-center justify-between text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                    >
                      <span className="flex items-center gap-2">
                        <Square className="w-3.5 h-3.5" />
                        Deseleccionar todo
                      </span>
                      <kbd className="text-[10px] font-mono text-slate-400">Esc</kbd>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Contador Global discreto */}
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 hidden sm:inline px-1">
              <span className="text-slate-700 dark:text-slate-300 font-semibold">{tracks.length}</span> pistas
            </div>

            {/* Selector de Modo Claro / Modo Oscuro */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.1] hover:border-slate-300 dark:hover:border-white/25 shadow-sm text-xs font-semibold transition active:translate-y-[1px]"
              title={theme === "dark" ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden lg:inline text-slate-300">Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-500" />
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
          <div className="px-3.5 py-1.5 flex items-center justify-between gap-2.5 bg-slate-50 dark:bg-[#0B0F12]">
            {/* Lado Izquierdo: Examinar, Recargar, Detener y Ranura de Ruta Unificada */}
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {/* Botón Principal "Examinar..." con Arquitectura Machined Button-in-Button */}
              <button
                type="button"
                onClick={pickFolder}
                disabled={isLoading}
                className="group flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-sm transition active:translate-y-[1px] disabled:opacity-50 flex-shrink-0"
                title="Examinar carpeta de música..."
              >
                <FolderOpen className="w-3.5 h-3.5 text-slate-950" />
                <span>Examinar</span>
              </button>

              {/* Botón Recargar Carpeta */}
              <button
                type="button"
                onClick={() => setIsReloadModalOpen(true)}
                disabled={!currentPath || isLoading}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#0B0F12] hover:bg-slate-100 dark:hover:bg-[#12181D] rounded-md border border-slate-200 dark:border-white/[0.08] shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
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
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-950/80 border border-red-500/50 text-red-200 font-semibold text-xs shadow-sm transition active:translate-y-[1px] animate-pulse flex-shrink-0"
                  title="Detener el escaneo en curso"
                >
                  <Square className="w-3 h-3 fill-red-400 text-red-400" />
                  <span>Detener</span>
                </button>
              )}

              {/* Ranura de Ruta Unificada con Breadcrumb y Clic para Edición Directa */}
              {isEditingPath ? (
                <form onSubmit={handleManualPathSubmit} className="flex items-center gap-1 flex-1 max-w-md">
                  <input
                    ref={pathInputRef}
                    type="text"
                    value={manualPath}
                    onChange={(e) => setManualPath(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setIsEditingPath(false);
                    }}
                    placeholder="Ej. F:\Musica\Cumbia Peruana"
                    className="flex-1 bg-white dark:bg-[#050505] border border-emerald-500 px-2.5 py-1 rounded-md text-xs text-slate-900 dark:text-white font-mono shadow-inner focus:outline-none transition"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-md text-xs shadow"
                  >
                    Ir
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingPath(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div
                  onClick={() => {
                    setManualPath(currentPath);
                    setIsEditingPath(true);
                  }}
                  className="group flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-[#050505] border border-slate-200 dark:border-white/[0.08] text-[11px] font-mono text-slate-700 dark:text-slate-300 max-w-[280px] md:max-w-[340px] lg:max-w-[420px] truncate cursor-pointer hover:border-slate-400 dark:hover:border-white/20 transition shadow-inner"
                  title="Haz clic para editar o pegar una ruta manualmente"
                >
                  <span className="text-emerald-500 dark:text-emerald-400 font-bold flex-shrink-0">📁</span>
                  {breadcrumbParts.length > 0 ? (
                    <span className="truncate flex items-center gap-1">
                      {breadcrumbParts.map((part, idx) => (
                        <React.Fragment key={idx}>
                          {idx > 0 && <span className="text-slate-400 dark:text-slate-600 select-none">›</span>}
                          <span className={idx === breadcrumbParts.length - 1 ? "font-bold text-slate-900 dark:text-white" : ""}>
                            {part}
                          </span>
                        </React.Fragment>
                      ))}
                    </span>
                  ) : (
                    <span className="text-slate-400 italic">Haz clic para examinar o pegar ruta...</span>
                  )}
                </div>
              )}

              {/* Separador vertical fino */}
              <div className="h-5 w-[1px] bg-slate-200 dark:bg-white/[0.08] mx-0.5 flex-shrink-0" />

              {/* Barra de Búsqueda Global en Todas las Columnas (Ancha + Atajo Ctrl+F) */}
              <div className="relative flex items-center flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar en todo el catálogo..."
                  className="w-full bg-white dark:bg-[#050505] border border-slate-300 dark:border-white/[0.08] focus:border-sky-400 rounded-md pl-8 pr-14 py-1 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-sans shadow-sm focus:outline-none transition"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
                    title="Limpiar búsqueda"
                  >
                    <X className="w-3 h-3" />
                  </button>
                ) : (
                  <kbd className="absolute right-2 text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.1] px-1 rounded pointer-events-none">
                    Ctrl+F
                  </kbd>
                )}
              </div>

              {/* Separador vertical fino */}
              <div className="h-5 w-[1px] bg-slate-200 dark:bg-white/[0.08] mx-0.5 flex-shrink-0" />

              {/* Botón Analizador de Discrepancias */}
              <button
                type="button"
                onClick={() => setIsDiscrepancyModalOpen(true)}
                disabled={tracks.length === 0}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-emerald-500/30 text-xs font-semibold transition active:translate-y-[1px] disabled:opacity-40 flex-shrink-0 shadow-sm"
                title="Analizar discrepancias ortográficas y de nombres"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                <span className="hidden md:inline">Discrepancias</span>
              </button>

              {/* Botón Analizar BPM */}
              <button
                type="button"
                onClick={() => setIsDspModalOpen(true)}
                disabled={tracks.length === 0 || isAnalyzing}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition active:translate-y-[1px] disabled:opacity-40 flex-shrink-0 shadow-sm ${
                  isAnalyzing
                    ? "bg-amber-950/80 text-amber-300 border border-amber-400/50 font-mono animate-pulse"
                    : "bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-amber-500/30"
                }`}
                title="Analizar BPM mediante procesamiento DSP"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                    <span className="font-mono">
                      {currentProgress ? `BPM ${currentProgress.percentage}%` : "Analizando..."}
                    </span>
                  </>
                ) : (
                  <>
                    <Activity className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <span className="hidden md:inline">Analizar BPM</span>
                  </>
                )}
              </button>
            </div>

            {/* Lado Derecho: Bandeja de Formatos (Oculta si hay <= 1 formato) */}
            {availableAudioFormats.length > 1 && (
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-black/60 border border-slate-200 dark:border-white/[0.08] p-0.5 rounded-lg flex-shrink-0 shadow-inner">
                <div className="px-1.5 text-slate-500 flex items-center gap-1 text-[11px] font-mono">
                  <Filter className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                  <span className="hidden xl:inline text-[10px] uppercase font-semibold text-slate-400">Audio:</span>
                </div>

                <button
                  type="button"
                  onClick={() => setFormatFilter("TODOS")}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold transition active:translate-y-[1px] ${
                    formatFilter === "TODOS"
                      ? "bg-emerald-500 text-slate-950 font-bold shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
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
                        isSelected && formatColor.isCustomColor
                          ? {
                              backgroundColor: formatColor.bg,
                              color: formatColor.text,
                            }
                          : undefined
                      }
                      className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold transition flex items-center gap-1.5 active:translate-y-[1px] ${
                        isSelected
                          ? !formatColor.isCustomColor
                            ? "bg-slate-300 dark:bg-white/20 text-slate-900 dark:text-white"
                            : ""
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/[0.04]"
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
            )}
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
