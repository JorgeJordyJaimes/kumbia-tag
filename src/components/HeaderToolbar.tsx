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
  Image as ImageIcon,
  Mic2,
  RotateCcw,
  ClipboardCopy,
  ClipboardPaste,
} from "lucide-react";
import { useLibraryStore } from "../stores/useLibraryStore";
import { useNavigationStore } from "../stores/useNavigationStore";
import { usePlayerStore } from "../stores/usePlayerStore";
import { useLyricsCalibrationStore } from "../stores/useLyricsCalibrationStore";
import { useSettingsStore, ScreenDensityMode } from "../stores/useSettingsStore";
import { useFileSystem } from "../hooks/useFileSystem";
import { ConfirmModal } from "./ConfirmModal";
import { SettingsMenu } from "./SettingsMenu";
import { getFormatColor } from "./FormatBadge";
import { DiscrepancyAnalyzerModal } from "../features/discrepancy-analyzer/DiscrepancyAnalyzerModal";
import { AnalyzerModal } from "../features/dsp-analyzer/AnalyzerModal";
import { ExportMetadataModal } from "../features/export/ExportMetadataModal";
import { VirtualDjModal } from "../features/virtualdj/VirtualDjModal";
import { TagCopyPasteModal } from "../features/tag-clipboard/TagCopyPasteModal";
import { sortItemsForClipboard, type CopiedTrackSnapshot } from "../features/tag-clipboard/tagClipboardUtils";
import {
  base64Size,
  formatLimitMb,
  MAX_CLIPBOARD_BYTES,
  MAX_CLIPBOARD_TRACKS,
  textSize,
} from "../features/tag-clipboard/clipboardLimits";
import { getTrackCoverBase64 } from "../services/coverCache";
import { ipc } from "../lib/ipc";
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
    coverFilter,
    setCoverFilter,
    lyricsFilter,
    setLyricsFilter,
    resetFilters,
    searchQuery,
    setSearchQuery,
    isLoading,
    orderedVisiblePaths,
    copiedTagsClipboard,
    setCopiedTagsClipboard,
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
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isCopyingTags, setIsCopyingTags] = useState(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const { isAnalyzing, currentProgress } = useTaskQueueStore();

  // Settings dropdown and density restart state
  const { densityMode, setDensityMode } = useSettingsStore();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [restartTargetMode, setRestartTargetMode] = useState<ScreenDensityMode | null>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  // Close format & settings dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (formatMenuRef.current && !formatMenuRef.current.contains(e.target as Node)) {
        setIsFormatMenuOpen(false);
      }
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(e.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const pickFolderRef = useRef(pickFolder);
  pickFolderRef.current = pickFolder;

  const selectedTargetTracks = useMemo(
    () => tracks.filter((t) => selectedPaths.has(t.path)),
    [tracks, selectedPaths]
  );

  const handleCopyTags = async () => {
    if (selectedPaths.size === 0 || isCopyingTags) return;
    setIsCopyingTags(true);
    try {
      const selectedList = tracks.filter((t) => selectedPaths.has(t.path));
      const ordered = sortItemsForClipboard(selectedList, (t) => t, "table", orderedVisiblePaths);

      if (ordered.length > MAX_CLIPBOARD_TRACKS) {
        alert(
          `La selección supera el límite de ${MAX_CLIPBOARD_TRACKS} pistas para copiar etiquetas. Reduce la selección.`
        );
        return;
      }

      const fullMetas = await ipc.tags.readTracksMetadata(ordered.map((t) => t.path));
      const metaMap = new Map(fullMetas.map((m) => [m.path, m]));

      const snapshots: CopiedTrackSnapshot[] = [];
      let payloadChars = 0;

      for (const t of ordered) {
        const meta = metaMap.get(t.path) ?? t;
        const coverBase64 = meta.has_cover
          ? t.cover_base64 ?? (await getTrackCoverBase64(t.path).catch(() => null))
          : null;

        payloadChars += base64Size(coverBase64) + textSize(meta.lyrics);
        if (payloadChars > MAX_CLIPBOARD_BYTES) {
          alert(
            `La selección supera el límite de ${formatLimitMb(
              MAX_CLIPBOARD_BYTES
            )} para copiar etiquetas (carátulas y letras). Reduce la selección.`
          );
          return;
        }

        snapshots.push({ metadata: meta, coverBase64 });
      }

      setCopiedTagsClipboard(snapshots);
      setCopyToast(`${snapshots.length} etiqueta(s) copiada(s) en orden`);
      setTimeout(() => setCopyToast(null), 2600);
    } catch (err) {
      console.error("Error al copiar etiquetas en bloque:", err);
      alert(`Error al copiar etiquetas: ${err}`);
    } finally {
      setIsCopyingTags(false);
    }
  };

  const handleCopyTagsRef = useRef(handleCopyTags);
  handleCopyTagsRef.current = handleCopyTags;

  // Global hotkeys (Ctrl+F, Ctrl+O, Ctrl+Shift+C, Ctrl+Shift+V)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // El estudio de calibración es modal: no debe abrir buscador, carpeta ni
      // modales de etiquetas de la ventana de fondo.
      if (useLyricsCalibrationStore.getState().isOpen) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        pickFolderRef.current();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "c") {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
        e.preventDefault();
        handleCopyTagsRef.current();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "v") {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
        const st = useLibraryStore.getState();
        if (st.copiedTagsClipboard.length > 0 && st.selectedPaths.size > 0) {
          e.preventDefault();
          setIsPasteModalOpen(true);
        }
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

  // Cover statistics
  const coverStats = useMemo(() => {
    let withCover = 0;
    let withoutCover = 0;
    for (const t of tracks) {
      if (t.has_cover || Boolean(t.cover_base64)) {
        withCover++;
      } else {
        withoutCover++;
      }
    }
    return { withCover, withoutCover, total: tracks.length };
  }, [tracks]);

  // Lyrics statistics
  const lyricsStats = useMemo(() => {
    let withLyrics = 0;
    let withoutLyrics = 0;
    for (const t of tracks) {
      if (t.has_lyrics || Boolean(t.lyrics && t.lyrics.trim().length > 0)) {
        withLyrics++;
      } else {
        withoutLyrics++;
      }
    }
    return { withLyrics, withoutLyrics, total: tracks.length };
  }, [tracks]);

  // Check if filters are active
  const isAllFormatsActive =
    formatFilter.length === 0 || formatFilter.includes("TODOS");
  const isCoverActive = coverFilter !== "all";
  const isLyricsActive = lyricsFilter !== "all";
  const isAnyFilterActive = !isAllFormatsActive || isCoverActive || isLyricsActive;

  // Active filter count
  const activeFiltersCount =
    (!isAllFormatsActive ? 1 : 0) +
    (isCoverActive ? 1 : 0) +
    (isLyricsActive ? 1 : 0);

  // Determine current filter button label
  const filterButtonLabel = useMemo(() => {
    const labels: string[] = [];
    if (!isAllFormatsActive) {
      labels.push(formatFilter.length === 1 ? formatFilter[0] : `${formatFilter.length} formatos`);
    }
    if (isCoverActive) {
      labels.push(coverFilter === "has_cover" ? "Con carátula" : "Sin carátula");
    }
    if (isLyricsActive) {
      labels.push(lyricsFilter === "has_lyrics" ? "Con letra" : "Sin letra");
    }

    if (labels.length === 0) return "Todos";
    if (labels.length === 1) return labels[0];
    return `${labels.length} filtros`;
  }, [isAllFormatsActive, formatFilter, isCoverActive, coverFilter, isLyricsActive, lyricsFilter]);

  return (
    <>
      <div className="flex flex-col select-none text-xs z-30 shadow-2xl border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#050505]">
        {/* =========================================================================
            RENGLÓN 1: HARDWARE OBSIDIAN APPSHELL — PESTAÑAS AMPLIADAS Y CONFIGURACIÓN
            ========================================================================= */}
        <div className="bg-slate-50 dark:bg-[#0B0F12] border-b border-slate-200 dark:border-white/[0.08] px-3.5 py-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Lado Izquierdo: Configuración */}
          <div className="flex items-center justify-self-start">
            {/* Menú Desplegable de Configuraciones */}
            <SettingsMenu
              containerRef={settingsMenuRef}
              isOpen={isSettingsOpen}
              onToggle={() => setIsSettingsOpen((prev) => !prev)}
              onClose={() => setIsSettingsOpen(false)}
              densityMode={densityMode}
              onRequestDensityChange={setRestartTargetMode}
            />
          </div>

          {/* Centro: Pestañas principales */}
          <nav className="flex items-center justify-self-center gap-1.5 bg-slate-200/80 dark:bg-[#070A0E] p-1 rounded-xl border border-slate-300/80 dark:border-white/[0.08] shadow-inner">
              <button
                type="button"
                onClick={() => setActiveTab("editor")}
                className={`px-4 py-2 sm:px-5 sm:py-2 rounded-lg text-[15px] sm:text-base font-bold flex items-center gap-2 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "editor"
                    ? "bg-white dark:bg-[#12181F] text-slate-900 dark:text-emerald-400 border border-slate-300 dark:border-emerald-500/50 shadow-md"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-300/50 dark:hover:bg-white/[0.06] font-semibold"
                }`}
              >
                <FileText className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${activeTab === "editor" ? "text-emerald-500 dark:text-emerald-400" : "text-slate-400"}`} />
                <span className="tracking-wide">Editor</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("explorer")}
                className={`px-4 py-2 sm:px-5 sm:py-2 rounded-lg text-[15px] sm:text-base font-bold flex items-center gap-2 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "explorer"
                    ? "bg-white dark:bg-[#12181F] text-slate-900 dark:text-emerald-400 border border-slate-300 dark:border-emerald-500/50 shadow-md"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-300/50 dark:hover:bg-white/[0.06] font-semibold"
                }`}
              >
                <Compass className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${activeTab === "explorer" ? "text-emerald-500 dark:text-emerald-400" : "text-slate-400"}`} />
                <span className="tracking-wide">Explorador</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("player")}
                className={`px-4 py-2 sm:px-5 sm:py-2 rounded-lg text-[15px] sm:text-base font-bold flex items-center gap-2 transition-all duration-75 active:translate-y-[1px] ${
                  activeTab === "player"
                    ? "bg-white dark:bg-[#12181F] text-slate-900 dark:text-emerald-400 border border-slate-300 dark:border-emerald-500/50 shadow-md"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-300/50 dark:hover:bg-white/[0.06] font-semibold"
                }`}
              >
                <Headphones className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${activeTab === "player" ? "text-emerald-500 dark:text-emerald-400" : "text-slate-400"}`} />
                <span className="tracking-wide">Reproductor</span>
                {isPlaying && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399] ml-1" />
                )}
              </button>
            </nav>

          {/* Lado Derecho: Contador Global y Selector de Tema */}
          <div className="flex items-center gap-2.5 justify-self-end">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 px-1 hidden sm:block">
              <span className="text-slate-700 dark:text-slate-300 font-bold">{tracks.length.toLocaleString()}</span> pistas
            </div>

            {/* Selector de Modo Claro / Modo Oscuro */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.1] hover:border-slate-300 dark:hover:border-white/25 shadow-sm text-xs font-semibold transition active:translate-y-[1px]"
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
                title="Analizar discrepancias ortográficas, codificación y limpiar comentarios Mixed In Key"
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

              {/* Botón 10a: Copiar Etiquetas en Orden (Estilo TagScanner) */}
              <button
                type="button"
                onClick={handleCopyTags}
                disabled={selectedPaths.size === 0 || isCopyingTags}
                className="p-1.5 text-sky-600 dark:text-sky-400 hover:text-sky-500 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] rounded-md border border-slate-200 dark:border-sky-500/30 shadow-sm transition disabled:opacity-30 active:translate-y-[1px] flex-shrink-0 flex items-center gap-1"
                title="Copiar todas las etiquetas en orden (incluye carátula y letra) — Ctrl+Shift+C"
                aria-label="Copiar etiquetas"
              >
                {isCopyingTags ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ClipboardCopy className="w-4 h-4" />
                )}
              </button>

              {/* Botón 10b: Pegar Etiquetas en Orden (Estilo TagScanner) */}
              <button
                type="button"
                onClick={() => setIsPasteModalOpen(true)}
                disabled={copiedTagsClipboard.length === 0 || selectedPaths.size === 0}
                className={`relative p-1.5 rounded-md border shadow-sm transition active:translate-y-[1px] flex-shrink-0 flex items-center gap-1 ${
                  copiedTagsClipboard.length > 0 && selectedPaths.size > 0
                    ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-300 border-emerald-500/45"
                    : "bg-white dark:bg-[#12181D] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/[0.08] disabled:opacity-30"
                }`}
                title={
                  copiedTagsClipboard.length === 0
                    ? "Primero selecciona las pistas origen (ej. MP3) y pulsa Copiar Etiquetas"
                    : selectedPaths.size === 0
                    ? `${copiedTagsClipboard.length} etiqueta(s) en portapapeles — selecciona las pistas destino (FLAC/WAV) para pegar`
                    : `Pegar ${copiedTagsClipboard.length} etiqueta(s) en orden sobre ${selectedPaths.size} pista(s) — Ctrl+Shift+V`
                }
                aria-label="Pegar etiquetas"
              >
                <ClipboardPaste className="w-4 h-4" />
                {copiedTagsClipboard.length > 0 && (
                  <span className="px-1 rounded bg-sky-500/20 text-sky-600 dark:text-sky-300 font-mono text-[9.5px] font-bold">
                    {copiedTagsClipboard.length}
                  </span>
                )}
              </button>

              {copyToast && (
                <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/35 text-sky-600 dark:text-sky-300 font-mono text-[10px] font-semibold animate-fade-in flex-shrink-0">
                  ✓ {copyToast}
                </span>
              )}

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

            {/* Lado Derecho: Menú Desplegable con Filtros Multicriterio (Formatos, Carátulas y Letras) */}
            {tracks.length > 0 && (
              <div className="relative flex-shrink-0" ref={formatMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsFormatMenuOpen(!isFormatMenuOpen)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition active:translate-y-[1px] border shadow-sm ${
                    !isAnyFilterActive
                      ? "bg-white dark:bg-[#12181D] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-[#1A2229]"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/25"
                  }`}
                  title="Filtrar por formatos de audio, presencia de carátula o letras"
                  aria-label="Filtros de colección"
                >
                  <Filter className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                  <span>{filterButtonLabel}</span>
                  {activeFiltersCount > 1 && (
                    <span className="w-4 h-4 rounded-full bg-emerald-500 text-white text-[9.5px] font-bold flex items-center justify-center -mr-0.5">
                      {activeFiltersCount}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
                </button>

                {/* Menú Desplegable Popover Multicriterio */}
                {isFormatMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-72 rounded-lg bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/[0.12] shadow-2xl z-50 py-1.5 text-xs animate-pop-in max-h-[85vh] flex flex-col">
                    {/* Encabezado General */}
                    <div className="px-3 py-1.5 font-bold text-[11px] text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08]">
                      <span className="flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 text-emerald-500" />
                        Filtros de Colección
                      </span>
                      {isAnyFilterActive && (
                        <button
                          type="button"
                          onClick={() => resetFilters()}
                          className="text-[10px] lowercase text-amber-500 hover:text-amber-400 flex items-center gap-1 font-mono hover:underline"
                          title="Restablecer todos los filtros a sus valores predeterminados"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          restablecer
                        </button>
                      )}
                    </div>

                    <div className="overflow-y-auto flex-1 divide-y divide-slate-100 dark:divide-white/[0.06]">
                      {/* ========================================================= */}
                      {/* SECCIÓN 1: FORMATOS DE AUDIO */}
                      {/* ========================================================= */}
                      <div className="py-1.5">
                        <div className="px-3 py-1 font-semibold text-[10.5px] text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Disc3 className="w-3 h-3 text-sky-400" />
                            Formatos de Audio
                          </span>
                          <span className="text-[10px] font-normal lowercase text-slate-400">multiselección</span>
                        </div>

                        {/* Opción Todos los formatos */}
                        <button
                          type="button"
                          onClick={() => setFormatFilter(["TODOS"])}
                          className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                        >
                          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-medium text-[11.5px]">
                            <input
                              type="checkbox"
                              checked={isAllFormatsActive}
                              onChange={() => {}}
                              className="rounded border-slate-300 text-emerald-500 focus:ring-0 pointer-events-none w-3.5 h-3.5"
                            />
                            Todos los formatos
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">({tracks.length})</span>
                        </button>

                        {/* Lista con scroll de formatos individuales */}
                        <div className="max-h-36 overflow-y-auto mt-0.5">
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
                                className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                              >
                                <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 text-[11.5px]">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {}}
                                    className="rounded border-slate-300 text-emerald-500 focus:ring-0 pointer-events-none w-3.5 h-3.5"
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
                      </div>

                      {/* ========================================================= */}
                      {/* SECCIÓN 2: CARÁTULA / PORTADA */}
                      {/* ========================================================= */}
                      <div className="py-1.5">
                        <div className="px-3 py-1 font-semibold text-[10.5px] text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <ImageIcon className="w-3 h-3 text-amber-400" />
                            Carátula / Portada
                          </span>
                        </div>

                        {/* Todas */}
                        <button
                          type="button"
                          onClick={() => setCoverFilter("all")}
                          className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                        >
                          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 text-[11.5px]">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                coverFilter === "all"
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-slate-300 dark:border-white/20 bg-transparent"
                              }`}
                            >
                              {coverFilter === "all" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            Todas
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">({coverStats.total})</span>
                        </button>

                        {/* Con carátula */}
                        <button
                          type="button"
                          onClick={() => setCoverFilter("has_cover")}
                          className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                        >
                          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 text-[11.5px]">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                coverFilter === "has_cover"
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-slate-300 dark:border-white/20 bg-transparent"
                              }`}
                            >
                              {coverFilter === "has_cover" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            Con carátula
                          </span>
                          <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-semibold">
                            ({coverStats.withCover})
                          </span>
                        </button>

                        {/* Sin carátula */}
                        <button
                          type="button"
                          onClick={() => setCoverFilter("no_cover")}
                          className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                        >
                          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 text-[11.5px]">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                coverFilter === "no_cover"
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-slate-300 dark:border-white/20 bg-transparent"
                              }`}
                            >
                              {coverFilter === "no_cover" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            Sin carátula
                          </span>
                          <span className="text-[10px] font-mono text-amber-500 dark:text-amber-400 font-semibold">
                            ({coverStats.withoutCover})
                          </span>
                        </button>
                      </div>

                      {/* ========================================================= */}
                      {/* SECCIÓN 3: LETRAS DE CANCIÓN */}
                      {/* ========================================================= */}
                      <div className="py-1.5">
                        <div className="px-3 py-1 font-semibold text-[10.5px] text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Mic2 className="w-3 h-3 text-pink-400" />
                            Letras de Canción
                          </span>
                        </div>

                        {/* Todas */}
                        <button
                          type="button"
                          onClick={() => setLyricsFilter("all")}
                          className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                        >
                          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 text-[11.5px]">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                lyricsFilter === "all"
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-slate-300 dark:border-white/20 bg-transparent"
                              }`}
                            >
                              {lyricsFilter === "all" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            Todas
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">({lyricsStats.total})</span>
                        </button>

                        {/* Con letra */}
                        <button
                          type="button"
                          onClick={() => setLyricsFilter("has_lyrics")}
                          className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                        >
                          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 text-[11.5px]">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                lyricsFilter === "has_lyrics"
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-slate-300 dark:border-white/20 bg-transparent"
                              }`}
                            >
                              {lyricsFilter === "has_lyrics" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            Con letra
                          </span>
                          <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-semibold">
                            ({lyricsStats.withLyrics})
                          </span>
                        </button>

                        {/* Sin letra */}
                        <button
                          type="button"
                          onClick={() => setLyricsFilter("no_lyrics")}
                          className="w-full text-left px-3 py-1 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#12181D] transition"
                        >
                          <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200 text-[11.5px]">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                lyricsFilter === "no_lyrics"
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-slate-300 dark:border-white/20 bg-transparent"
                              }`}
                            >
                              {lyricsFilter === "no_lyrics" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            Sin letra
                          </span>
                          <span className="text-[10px] font-mono text-pink-500 dark:text-pink-400 font-semibold">
                            ({lyricsStats.withoutLyrics})
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Pie de Menú con Acciones Rápidas */}
                    <div className="mt-1 pt-1.5 border-t border-slate-200 dark:border-white/[0.08] px-3 flex justify-between items-center text-[11px] bg-slate-50 dark:bg-white/[0.02]">
                      <button
                        type="button"
                        onClick={() => resetFilters()}
                        disabled={!isAnyFilterActive}
                        className={`font-medium transition flex items-center gap-1 ${
                          isAnyFilterActive
                            ? "text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                            : "text-slate-400 cursor-not-allowed opacity-50"
                        }`}
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restablecer todo
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsFormatMenuOpen(false)}
                        className="px-2.5 py-0.5 rounded bg-emerald-500 hover:bg-emerald-600 text-white font-semibold transition"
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

      {/* Modal Copiar y Pegar Etiquetas en Orden (Estilo TagScanner) */}
      <TagCopyPasteModal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        targetTracks={selectedTargetTracks}
      />

      {/* Modal de Reinicio Mandatorio para aplicar cambios de pantalla / rendimiento */}
      {restartTargetMode && (
        <div className="fixed inset-0 z-[99999] bg-slate-900/70 dark:bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0E1318] border border-slate-200 dark:border-white/15 p-6 shadow-2xl">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
                <RotateCcw className="w-6 h-6 animate-spin-slow" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Reinicio de la APP Requerido
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Para aplicar los cambios de rendimiento y escala
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
              Has seleccionado el <strong className="text-emerald-500">{restartTargetMode === "laptop" ? "Modo Laptop (Compacto & Optimizado)" : "Modo Monitor (Escala Completa)"}</strong>. Para reconfigurar el motor de aceleración gráfica, aplicar todas las reducciones y asegurar el máximo rendimiento, es necesario reiniciar Kumbia Tag.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 mb-5 text-[11px] space-y-2 text-slate-600 dark:text-slate-400">
              {restartTargetMode === "laptop" ? (
                <>
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span className="text-xs">✓</span> Reducción total de carga en GPU integrada
                  </div>
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span className="text-xs">✓</span> Desactivación de desenfoques y filtros pesados
                  </div>
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span className="text-xs">✓</span> Calibración compacta para pantallas portátiles de 13"–15"
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-semibold">
                    <span className="text-xs">✓</span> Escala ampliada para monitores de alta resolución
                  </div>
                  <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-semibold">
                    <span className="text-xs">✓</span> Efectos visuales completos y tipografías generosas
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRestartTargetMode(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setDensityMode(restartTargetMode);
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 transition active:scale-95 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar Ahora</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
