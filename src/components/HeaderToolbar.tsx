import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  FolderOpen,
  RefreshCw,
  Disc3,
  Disc,
  Filter,
  CheckSquare,
  Square,
  SlidersHorizontal,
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
  FileSpreadsheet,
} from "lucide-react";
import { useLibraryStore } from "../stores/useLibraryStore";
import { useNavigationStore } from "../stores/useNavigationStore";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useFileSystem } from "../hooks/useFileSystem";
import { ConfirmModal } from "./ConfirmModal";
import { getFormatColor } from "./FormatBadge";
import { DiscrepancyAnalyzerModal } from "../features/discrepancy-analyzer/DiscrepancyAnalyzerModal";
import { AnalyzerModal } from "../features/dsp-analyzer/AnalyzerModal";
import { ExportMetadataModal } from "../features/export/ExportMetadataModal";
import { VirtualDjModal } from "../features/virtualdj/VirtualDjModal";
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
    toggleFormatFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
  } = useLibraryStore();

  const { loadFolder, pickFolder, cancelScan } = useFileSystem();
  const [isEditingPath, setIsEditingPath] = useState(false);
  const [manualPath, setManualPath] = useState("");
  const pathInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Format Dropdown Popover state
  const [isFormatMenuOpen, setIsFormatMenuOpen] = useState(false);
  const formatMenuRef = useRef<HTMLDivElement>(null);

  // Modals state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isReloadModalOpen, setIsReloadModalOpen] = useState(false);
  const [isDiscrepancyModalOpen, setIsDiscrepancyModalOpen] = useState(false);
  const [isDspModalOpen, setIsDspModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isVdjModalOpen, setIsVdjModalOpen] = useState(false);
  const { isAnalyzing, currentProgress } = useTaskQueueStore();

  // Close format dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (formatMenuRef.current && !formatMenuRef.current.contains(e.target as Node)) {
        setIsFormatMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const pickFolderRef = useRef(pickFolder);
  pickFolderRef.current = pickFolder;

  // Global hotkeys (Ctrl+F for search, Ctrl+O for open folder)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        pickFolderRef.current();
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

  // Check if all formats are active
  const isAllFormatsActive =
    formatFilter.length === 0 || formatFilter.includes("TODOS");

  // Determine current format filter button label
  const formatButtonLabel = useMemo(() => {
    if (isAllFormatsActive) return "Todos";
    if (formatFilter.length === 1) return formatFilter[0];
    return `${formatFilter.length} formatos`;
  }, [isAllFormatsActive, formatFilter]);

  return (
    <>
      <div className="flex flex-col select-none text-xs z-30 shadow-2xl border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#050505]">
        {/* =========================================================================
            RENGLÓN 1: HARDWARE OBSIDIAN APPSHELL — BRAND, ISLA DE PESTAÑAS Y ESTADO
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

          {/* Lado Derecho: Contador Global y Selector de Tema */}
          <div className="flex items-center gap-2.5">
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 px-1">
              <span className="text-slate-700 dark:text-slate-300 font-semibold">{tracks.length.toLocaleString()}</span> pistas
            </div>

            {/* Selector de Modo Claro / Modo Oscuro */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.1] hover:border-slate-300 dark:hover:border-white/25 shadow-sm text-xs font-semibold transition active:translate-y-[1px]"
              title={theme === "dark" ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
              aria-label="Alternar tema"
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
            RENGLÓN 2: BARRA DE HERRAMIENTAS MODERNA CON ICONOS, TOOLTIPS Y FILTRO
            ========================================================================= */}
        {activeTab === "editor" && (
          <div className="px-3.5 py-1.5 flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#0B0F12]">
            {/* Lado Izquierdo: Botones de Acción con solo Icono + Tooltips */}
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              {/* Botón 1: Examinar Carpeta */}
              <button
                type="button"
                onClick={pickFolder}
                disabled={isLoading}
                className="p-1.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:border-emerald-500/50 shadow-sm transition active:translate-y-[1px] disabled:opacity-40 flex-shrink-0"
                title="Examinar carpeta de música... (Ctrl+O)"
                aria-label="Examinar carpeta de música"
              >
                <FolderOpen className="w-4 h-4" />
              </button>

              {/* Botón 2: Recargar Carpeta */}
              <button
                type="button"
                onClick={() => setIsReloadModalOpen(true)}
                disabled={!currentPath || isLoading}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-white/[0.08] shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
                title="Recargar carpeta actual"
                aria-label="Recargar carpeta actual"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-emerald-400" : ""}`} />
              </button>

              {/* Botón 3: Detener Escaneo (Visible únicamente durante carga) */}
              {isLoading && (
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="p-1.5 rounded-md bg-red-950/80 border border-red-500/50 text-red-400 shadow-sm transition active:translate-y-[1px] animate-pulse flex-shrink-0"
                  title="Detener escaneo de archivos en curso"
                  aria-label="Detener escaneo"
                >
                  <Square className="w-4 h-4 fill-red-400 text-red-400" />
                </button>
              )}

              {/* Separador fino */}
              <div className="h-4 w-[1px] bg-slate-300 dark:bg-white/[0.1] mx-0.5 flex-shrink-0" />

              {/* Botón 4: Seleccionar Todo */}
              <button
                type="button"
                onClick={() => selectAll(true)}
                disabled={tracks.length === 0}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-white/[0.08] shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
                title="Seleccionar todo (Ctrl+A)"
                aria-label="Seleccionar todo"
              >
                <CheckSquare className="w-4 h-4" />
              </button>

              {/* Botón 5: Deseleccionar Todo */}
              <button
                type="button"
                onClick={clearSelection}
                disabled={selectedPaths.size === 0}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-red-500 dark:hover:text-red-400 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-white/[0.08] shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
                title="Deseleccionar todo (Esc)"
                aria-label="Deseleccionar todo"
              >
                <Square className="w-4 h-4" />
              </button>

              {/* Botón 6: Invertir Selección */}
              <button
                type="button"
                onClick={invertSelection}
                disabled={tracks.length === 0}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-sky-500 dark:hover:text-sky-400 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-white/[0.08] shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
                title="Invertir selección"
                aria-label="Invertir selección"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {/* Contador discreto de Selección Activa */}
              {selectedPaths.size > 0 && (
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-400/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex-shrink-0 animate-pop-in"
                  title={`${selectedPaths.size} pistas seleccionadas`}
                >
                  {selectedPaths.size}
                </span>
              )}

              {/* Separador fino */}
              <div className="h-4 w-[1px] bg-slate-300 dark:bg-white/[0.1] mx-0.5 flex-shrink-0" />

              {/* Botón 7: Analizar Discrepancias */}
              <button
                type="button"
                onClick={() => setIsDiscrepancyModalOpen(true)}
                disabled={tracks.length === 0}
                className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-emerald-500/30 shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
                title="Analizar discrepancias ortográficas y de nombres"
                aria-label="Analizar discrepancias"
              >
                <Sparkles className="w-4 h-4" />
              </button>

              {/* Botón 8: Analizar BPM y Tonalidad DSP */}
              <button
                type="button"
                onClick={() => setIsDspModalOpen(true)}
                disabled={tracks.length === 0 || isAnalyzing}
                className={`p-1.5 rounded-md border text-xs font-semibold shadow-sm transition active:translate-y-[1px] disabled:opacity-30 flex-shrink-0 ${
                  isAnalyzing
                    ? "bg-amber-950/80 text-amber-300 border-amber-400/50 animate-pulse"
                    : "bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] text-amber-600 dark:text-amber-400 border-slate-200 dark:border-amber-500/30"
                }`}
                title={
                  isAnalyzing
                    ? currentProgress
                      ? `Analizando BPM (${currentProgress.percentage}%)`
                      : "Analizando BPM..."
                    : "Analizar BPM y tonalidad por procesamiento DSP"
                }
                aria-label="Analizar BPM"
              >
                {isAnalyzing ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                ) : (
                  <Activity className="w-4 h-4" />
                )}
              </button>

              {/* Botón 8b: Importar BPM y Tonalidad desde Virtual DJ */}
              <button
                type="button"
                onClick={() => setIsVdjModalOpen(true)}
                disabled={tracks.length === 0}
                className="p-1.5 text-sky-600 dark:text-sky-400 hover:text-sky-500 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-sky-500/30 shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
                title="Importar BPM y Tonalidad desde Virtual DJ (database.xml)"
                aria-label="Importar desde Virtual DJ"
              >
                <Disc className="w-4 h-4" />
              </button>

              {/* Botón 9: Exportar Metadatos (Kumbia Sound CSV) */}
              <button
                type="button"
                onClick={() => setIsExportModalOpen(true)}
                disabled={tracks.length === 0}
                className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-emerald-500/30 shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0"
                title="Exportar metadatos para Kumbia Sound (CSV)"
                aria-label="Exportar metadatos para Kumbia Sound"
              >
                <FileSpreadsheet className="w-4 h-4" />
              </button>

              {/* Separador fino */}
              <div className="h-4 w-[1px] bg-slate-300 dark:bg-white/[0.1] mx-0.5 flex-shrink-0" />

              {/* Ranura de Ruta con Breadcrumbs o Edición Manual */}
              {isEditingPath ? (
                <form onSubmit={handleManualPathSubmit} className="flex items-center gap-1 flex-1 max-w-sm">
                  <input
                    ref={pathInputRef}
                    type="text"
                    value={manualPath}
                    onChange={(e) => setManualPath(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setIsEditingPath(false);
                    }}
                    placeholder="Ej. F:\Musica\Cumbia"
                    className="flex-1 bg-white dark:bg-[#050505] border border-emerald-500 px-2 py-0.5 rounded-md text-xs text-slate-900 dark:text-white font-mono shadow-inner focus:outline-none transition"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-md text-xs shadow"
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
                  className="group flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-100 dark:bg-[#050505] border border-slate-200 dark:border-white/[0.08] text-[11px] font-mono text-slate-700 dark:text-slate-300 max-w-[240px] md:max-w-[300px] lg:max-w-[360px] truncate cursor-pointer hover:border-slate-400 dark:hover:border-white/20 transition shadow-inner flex-shrink"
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
                    <span className="text-slate-400 italic">Haz clic para examinar ruta...</span>
                  )}
                </div>
              )}

              {/* Barra de Búsqueda Global en Todas las Columnas (Ctrl+F) */}
              <div className="relative flex items-center flex-1 min-w-[150px] max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar pistas..."
                  className="w-full bg-white dark:bg-[#050505] border border-slate-300 dark:border-white/[0.08] focus:border-sky-400 rounded-md pl-8 pr-12 py-1 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 font-sans shadow-sm focus:outline-none transition"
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
            </div>

            {/* Lado Derecho: Menú Desplegable con Selección Múltiple de Formatos de Audio */}
            {availableAudioFormats.length > 0 && (
              <div className="relative flex-shrink-0" ref={formatMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsFormatMenuOpen(!isFormatMenuOpen)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition active:translate-y-[1px] border shadow-sm ${
                    isAllFormatsActive
                      ? "bg-white dark:bg-[#12181D] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-[#1A2229]"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/25"
                  }`}
                  title="Filtrar por formatos de audio (selección múltiple)"
                  aria-label="Filtro de formato de audio"
                >
                  <Filter className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                  <span>{formatButtonLabel}</span>
                  <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
                </button>

                {/* Menú Desplegable Popover */}
                {isFormatMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-60 rounded-md bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.12] shadow-2xl z-50 py-1.5 text-xs animate-pop-in">
                    <div className="px-3 py-1 font-semibold text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] mb-1">
                      <span>Formatos de Audio</span>
                      <span className="text-[10px] font-normal lowercase text-slate-400">multiselección</span>
                    </div>

                    {/* Opción 1: Todos los formatos */}
                    <button
                      type="button"
                      onClick={() => setFormatFilter(["TODOS"])}
                      className="w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                    >
                      <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-medium">
                        <input
                          type="checkbox"
                          checked={isAllFormatsActive}
                          onChange={() => {}}
                          className="rounded border-slate-300 text-emerald-500 focus:ring-0 pointer-events-none"
                        />
                        Todos los formatos
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">({tracks.length})</span>
                    </button>

                    <div className="h-[1px] bg-slate-200 dark:bg-white/[0.08] my-1" />

                    {/* Lista de Formatos Disponibles con Checkboxes */}
                    <div className="max-h-56 overflow-y-auto">
                      {availableAudioFormats.map((fmt) => {
                        const count = formatCounts[fmt] || 0;
                        const isChecked =
                          !isAllFormatsActive &&
                          formatFilter.map((f) => f.toUpperCase()).includes(fmt.toUpperCase());
                        const formatColor = getFormatColor(fmt);

                        return (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => toggleFormatFilter(fmt, availableAudioFormats)}
                            className="w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                          >
                            <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}}
                                className="rounded border-slate-300 text-emerald-500 focus:ring-0 pointer-events-none"
                              />
                              <span
                                className="w-2 h-2 rounded-full inline-block flex-shrink-0"
                                style={{ backgroundColor: formatColor.isCustomColor ? formatColor.bg : "#94A3B8" }}
                              />
                              <span className="font-mono font-semibold">{fmt}</span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">({count})</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Pie de Menú con Acciones Rápidas */}
                    <div className="mt-1 pt-1 border-t border-slate-200 dark:border-white/[0.08] px-3 flex justify-between items-center text-[11px]">
                      <button
                        type="button"
                        onClick={() => setFormatFilter(["TODOS"])}
                        className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                      >
                        Ver todos
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsFormatMenuOpen(false)}
                        className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-medium"
                      >
                        Listo
                      </button>
                    </div>
                  </div>
                )}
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
        onOpenVirtualDj={() => {
          setIsDspModalOpen(false);
          setIsVdjModalOpen(true);
        }}
      />

      {/* Modal Exportador de Metadatos Kumbia Sound CSV */}
      <ExportMetadataModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />

      {/* Modal Importador de BPM y Tonalidad desde Virtual DJ */}
      <VirtualDjModal
        isOpen={isVdjModalOpen}
        onClose={() => setIsVdjModalOpen(false)}
      />
    </>
  );
};
