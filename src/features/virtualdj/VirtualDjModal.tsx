import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Disc,
  Database,
  CheckCircle2,
  FolderOpen,
  AlertCircle,
  Loader2,
  Sliders,
  Save,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  Copy,
  Clock,
  HardDrive,
  FileAudio,
} from "lucide-react";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { Modal } from "../../components/Modal";
import { Button } from "../../components/Button";
import { useLibraryStore } from "../../stores/useLibraryStore";
import {
  detectVirtualDjDatabases,
  parseVirtualDjDatabase,
  applyVirtualDjMatches,
} from "../../services/virtualDjService";
import {
  VirtualDjDatabaseInfo,
  VirtualDjParseResult,
} from "../../types";
import { getCamelotColor } from "../track-table/camelotColors";

interface VirtualDjModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SaveProgressPayload {
  current: number;
  total: number;
  path: string;
}

function formatTime(totalSeconds: number): string {
  if (isNaN(totalSeconds) || totalSeconds < 0) return "calculando...";
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  const h = Math.floor(m / 60);
  const remainingM = m % 60;
  if (h > 0) {
    return `${h}h ${remainingM.toString().padStart(2, "0")}m ${s.toString().padStart(2, "0")}s`;
  }
  return `${m.toString().padStart(2, "0")}m ${s.toString().padStart(2, "0")}s`;
}

export const VirtualDjModal: React.FC<VirtualDjModalProps> = ({ isOpen, onClose }) => {
  const { tracks } = useLibraryStore();

  const [databases, setDatabases] = useState<VirtualDjDatabaseInfo[]>([]);
  const [selectedDbPath, setSelectedDbPath] = useState<string>("");
  const [isDetecting, setIsDetecting] = useState<boolean>(false);

  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseResult, setParseResult] = useState<VirtualDjParseResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  // Opciones
  const [useCamelot, setUseCamelot] = useState<boolean>(true);
  const [saveToFiles, setSaveToFiles] = useState<boolean>(true);
  const [skipAlreadyTagged, setSkipAlreadyTagged] = useState<boolean>(false);

  // Estado de aplicación y progreso en tiempo real
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  const [progressCurrent, setProgressCurrent] = useState<number>(0);
  const [progressTotal, setProgressTotal] = useState<number>(0);
  const [currentWritingFile, setCurrentWritingFile] = useState<string>("");
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Visualizador de archivos no coincidentes
  const [showUnmatchedList, setShowUnmatchedList] = useState<boolean>(false);
  const [unmatchedSearch, setUnmatchedSearch] = useState<string>("");
  const [unmatchedExtFilter, setUnmatchedExtFilter] = useState<string>("ALL");
  const [isCopiedUnmatched, setIsCopiedUnmatched] = useState<boolean>(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Detectar bases de datos al abrir el modal
  useEffect(() => {
    if (!isOpen) {
      setParseResult(null);
      setParseError(null);
      setApplySuccess(null);
      setIsApplying(false);
      setProgressCurrent(0);
      setProgressTotal(0);
      setShowUnmatchedList(false);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const loadDbs = async () => {
      setIsDetecting(true);
      const dbs = await detectVirtualDjDatabases();
      setDatabases(dbs);
      if (dbs.length > 0) {
        setSelectedDbPath(dbs[0].path);
      }
      setIsDetecting(false);
    };

    loadDbs();
  }, [isOpen]);

  // Cronómetro durante la aplicación física
  useEffect(() => {
    if (isApplying) {
      setElapsedSeconds(0);
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isApplying]);

  // 2. Analizar la base de datos seleccionada
  const handleScanDatabase = async (pathOverride?: string) => {
    const targetDb = pathOverride || selectedDbPath;
    if (!targetDb || tracks.length === 0) return;

    setIsParsing(true);
    setParseError(null);
    setParseResult(null);
    setApplySuccess(null);
    setShowUnmatchedList(false);

    try {
      const targetPaths = tracks.map((t) => t.path);
      const res = await parseVirtualDjDatabase(targetDb, targetPaths);
      setParseResult(res);
    } catch (err: any) {
      console.error("Error al analizar base de datos de Virtual DJ:", err);
      setParseError(err?.toString() || "Error al leer el archivo database.xml");
    } finally {
      setIsParsing(false);
    }
  };

  useEffect(() => {
    if (selectedDbPath && !parseResult && !isParsing && isOpen && tracks.length > 0) {
      handleScanDatabase(selectedDbPath);
    }
  }, [selectedDbPath, isOpen, tracks.length]);

  // 3. Examinar archivo manual con el diálogo del sistema
  const handleBrowseManualFile = async () => {
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const selected = await open({
        multiple: false,
        filters: [{ name: "VirtualDJ Database (*.xml)", extensions: ["xml"] }],
        title: "Seleccionar base de datos database.xml de Virtual DJ",
      });

      if (selected && typeof selected === "string") {
        setSelectedDbPath(selected);
        handleScanDatabase(selected);
      }
    } catch (err) {
      console.error("Error al examinar archivo:", err);
    }
  };

  // 4. Filtrar pistas a aplicar según opciones
  const effectiveMatches = useMemo(() => {
    if (!parseResult) return [];
    if (!skipAlreadyTagged) return parseResult.matches;

    const hasBpmSet = new Set(
      tracks.filter((t) => t.bpm && t.bpm > 0).map((t) => t.path)
    );
    return parseResult.matches.filter((m) => !hasBpmSet.has(m.target_path));
  }, [parseResult, skipAlreadyTagged, tracks]);

  // 5. Aplicar e importar con escucha de progreso en tiempo real
  const handleApply = async () => {
    if (effectiveMatches.length === 0) return;

    setIsApplying(true);
    setApplySuccess(null);
    setParseError(null);
    setProgressCurrent(0);
    setProgressTotal(effectiveMatches.length);
    setCurrentWritingFile("");

    let unlisten: UnlistenFn | null = null;

    try {
      // Escuchar eventos de progreso emitidos por BatchTagger
      unlisten = await listen<SaveProgressPayload>("save-metadata-progress", (event) => {
        setProgressCurrent(event.payload.current);
        setProgressTotal(event.payload.total);
        setCurrentWritingFile(event.payload.path);
      });

      const result = await applyVirtualDjMatches({
        matches: effectiveMatches,
        useCamelot,
        saveToFiles,
      });

      let msg = `¡Éxito! Se actualizaron ${result.updatedCount.toLocaleString()} pistas con BPM y Tonalidad de Virtual DJ.`;
      if (saveToFiles) {
        msg += " Las etiquetas físicas (ID3 / FLAC) fueron guardadas permanentemente en tus archivos.";
      } else {
        msg += " Los cambios están activos en memoria listos para guardar.";
      }
      setApplySuccess(msg);
    } catch (err: any) {
      setParseError("Error al guardar etiquetas: " + (err?.message || err));
    } finally {
      if (unlisten) unlisten();
      setIsApplying(false);
    }
  };

  // Muestra de coincidencias para la previsualización
  const sampleMatches = useMemo(() => {
    return effectiveMatches.slice(0, 6);
  }, [effectiveMatches]);

  // Estadísticas y filtrado de no coincidentes
  const unmatchedStats = useMemo(() => {
    if (!parseResult?.unmatched_tracks) return { total: 0, byExt: {} };
    const byExt: Record<string, number> = {};
    for (const t of parseResult.unmatched_tracks) {
      const ext = t.extension || "OTRO";
      byExt[ext] = (byExt[ext] || 0) + 1;
    }
    return {
      total: parseResult.unmatched_tracks.length,
      byExt,
    };
  }, [parseResult]);

  const filteredUnmatched = useMemo(() => {
    if (!parseResult?.unmatched_tracks) return [];
    let list = parseResult.unmatched_tracks;

    if (unmatchedExtFilter !== "ALL") {
      list = list.filter((t) => t.extension === unmatchedExtFilter);
    }

    if (unmatchedSearch.trim()) {
      const q = unmatchedSearch.toLowerCase();
      list = list.filter(
        (t) =>
          t.filename.toLowerCase().includes(q) ||
          t.folder.toLowerCase().includes(q) ||
          t.path.toLowerCase().includes(q)
      );
    }

    return list;
  }, [parseResult, unmatchedExtFilter, unmatchedSearch]);

  const handleCopyUnmatched = async () => {
    if (!parseResult?.unmatched_tracks) return;
    try {
      const lines = parseResult.unmatched_tracks.map((t) => `${t.folder}\\${t.filename}`);
      await navigator.clipboard.writeText(lines.join("\n"));
      setIsCopiedUnmatched(true);
      setTimeout(() => setIsCopiedUnmatched(false), 2000);
    } catch (err) {
      console.error("Error al copiar lista:", err);
    }
  };

  // Cálculo de porcentaje y estimación de tiempo restante (ETA)
  const percentCompleted = useMemo(() => {
    if (progressTotal === 0) return 0;
    return Math.min(100, Math.round((progressCurrent / progressTotal) * 100));
  }, [progressCurrent, progressTotal]);

  const estimatedRemainingSecs = useMemo(() => {
    if (progressCurrent === 0 || elapsedSeconds < 2) return null;
    const rate = progressCurrent / elapsedSeconds;
    const remaining = progressTotal - progressCurrent;
    return Math.max(0, Math.round(remaining / rate));
  }, [progressCurrent, progressTotal, elapsedSeconds]);

  const currentFilenameDisplay = useMemo(() => {
    if (!currentWritingFile) return "";
    return currentWritingFile.split(/[/\\]/).pop() || currentWritingFile;
  }, [currentWritingFile]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Importar BPM y Tonalidad desde Virtual DJ"
      subtitle="Lee directamente database.xml y escribe los metadatos en tus archivos"
      icon={<Disc className="w-5 h-5 text-sky-400 animate-spin-slow" />}
      footer={
        <div className="flex justify-between items-center w-full">
          <span className="text-xs text-slate-500 dark:text-studio-textMuted font-mono">
            {isApplying ? (
              <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Guardando en disco: {progressCurrent.toLocaleString()} / {progressTotal.toLocaleString()} ({percentCompleted}%)
              </span>
            ) : parseResult ? (
              <span>
                {effectiveMatches.length.toLocaleString()} pistas listas para importar
              </span>
            ) : (
              "Selecciona tu base de datos de Virtual DJ"
            )}
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} disabled={isApplying}>
              {applySuccess ? "Cerrar" : "Cancelar"}
            </Button>
            <Button
              variant="primary"
              onClick={handleApply}
              isLoading={isApplying}
              disabled={effectiveMatches.length === 0 || isApplying || Boolean(applySuccess)}
              icon={saveToFiles ? <Save className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            >
              {saveToFiles
                ? `Importar y Guardar (${effectiveMatches.length.toLocaleString()})`
                : `Importar a Editor (${effectiveMatches.length.toLocaleString()})`}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs select-none">
        {/* Banner de Éxito */}
        {applySuccess && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 space-y-1 animate-fade-in">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Importación Completada</span>
            </div>
            <p className="text-[11.5px] text-emerald-200/90 leading-relaxed">{applySuccess}</p>
          </div>
        )}

        {/* =========================================================================
            BARRA DE PROGRESO EN VIVO DURANTE EL GUARDADO
        ========================================================================= */}
        {isApplying && (
          <div className="p-4 rounded-xl bg-gradient-to-b from-emerald-950/40 to-slate-900/80 border border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.15)] space-y-3 animate-fade-in">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-bold text-emerald-300 text-sm">
                  Escribiendo etiquetas en archivos físicos...
                </span>
              </div>
              <span className="font-mono text-emerald-400 font-bold text-base">
                {percentCompleted}%
              </span>
            </div>

            {/* Barra animada */}
            <div className="h-3.5 bg-black/60 rounded-full overflow-hidden border border-emerald-500/30 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-400 to-sky-400 shadow-[0_0_12px_rgba(52,211,153,0.5)] transition-all duration-300 ease-out"
                style={{ width: `${percentCompleted}%` }}
              />
            </div>

            {/* Métricas de tiempo y velocidad */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono">
              <div className="p-2 rounded bg-black/40 border border-white/5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <div className="truncate">
                  <span className="text-[10px] text-slate-400 block uppercase">Transcurrido</span>
                  <span className="text-white font-semibold">{formatTime(elapsedSeconds)}</span>
                </div>
              </div>

              <div className="p-2 rounded bg-black/40 border border-white/5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <div className="truncate">
                  <span className="text-[10px] text-slate-400 block uppercase">Restante Aprox.</span>
                  <span className="text-amber-300 font-semibold">
                    {estimatedRemainingSecs !== null ? formatTime(estimatedRemainingSecs) : "calculando..."}
                  </span>
                </div>
              </div>

              <div className="p-2 rounded bg-black/40 border border-white/5 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                <div className="truncate">
                  <span className="text-[10px] text-slate-400 block uppercase">Pistas</span>
                  <span className="text-sky-300 font-semibold">
                    {progressCurrent.toLocaleString()} / {progressTotal.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Archivo actual */}
            {currentFilenameDisplay && (
              <div className="text-[10.5px] font-mono text-slate-400 truncate flex items-center gap-1.5 bg-black/30 px-2.5 py-1 rounded border border-white/[0.04]">
                <FileAudio className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                <span className="text-slate-500">Guardando:</span>
                <span className="text-slate-200 truncate">{currentFilenameDisplay}</span>
              </div>
            )}
          </div>
        )}

        {/* Tarjeta 1: Base de Datos Detectada */}
        <div className="bg-slate-50 dark:bg-studio-bg/60 p-3.5 rounded-xl border border-slate-200 dark:border-studio-border space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-studio-textMuted uppercase">
              <Database className="w-3.5 h-3.5 text-sky-400" />
              <span>Base de Datos Virtual DJ (database.xml)</span>
            </div>
            {isDetecting && (
              <span className="flex items-center gap-1 text-[11px] text-sky-400 font-mono">
                <Loader2 className="w-3 h-3 animate-spin" /> Buscando...
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <select
              value={selectedDbPath}
              onChange={(e) => {
                setSelectedDbPath(e.target.value);
                handleScanDatabase(e.target.value);
              }}
              disabled={isParsing || isApplying}
              className="flex-1 bg-white dark:bg-[#070a0e] ring-1 ring-slate-300 dark:ring-white/10 px-2.5 py-1.5 rounded-md text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-sky-500/50"
            >
              {databases.map((db, idx) => (
                <option key={idx} value={db.path}>
                  {db.label} — {db.path} ({(db.file_size_bytes / (1024 * 1024)).toFixed(1)} MB)
                </option>
              ))}
              {!databases.some((d) => d.path === selectedDbPath) && selectedDbPath && (
                <option value={selectedDbPath}>Archivo manual: {selectedDbPath}</option>
              )}
            </select>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleBrowseManualFile}
              disabled={isParsing || isApplying}
              icon={<FolderOpen className="w-3.5 h-3.5" />}
              title="Buscar database.xml en otra carpeta"
            >
              Examinar
            </Button>
          </div>
        </div>

        {/* Tarjeta 2: Estadísticas de Cruce y Coincidencias */}
        {isParsing && (
          <div className="p-4 bg-sky-500/5 border border-sky-500/20 rounded-xl text-center space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-sky-400 mx-auto" />
            <p className="text-xs text-slate-300 font-medium">
              Analizando base de datos y cruzando {tracks.length.toLocaleString()} pistas...
            </p>
          </div>
        )}

        {parseError && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 flex items-start gap-2 text-xs">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <span>{parseError}</span>
          </div>
        )}

        {parseResult && !isParsing && (
          <div className="space-y-3">
            {/* Métricas clave */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-studio-card border border-slate-200 dark:border-studio-border text-center">
                <span className="block text-[10px] text-slate-500 font-mono uppercase">En Virtual DJ</span>
                <span className="font-bold text-sm text-slate-900 dark:text-white font-mono">
                  {parseResult.total_xml_with_bpm.toLocaleString()}
                </span>
                <span className="block text-[9.5px] text-slate-500">con BPM analizado</span>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-center">
                <span className="block text-[10px] text-emerald-400 font-mono uppercase">Coincidencias</span>
                <span className="font-bold text-sm text-emerald-300 font-mono">
                  {parseResult.matched_count.toLocaleString()}
                </span>
                <span className="block text-[9.5px] text-emerald-400/90 font-medium">
                  {tracks.length > 0
                    ? `${Math.round((parseResult.matched_count / tracks.length) * 100)}% de tu biblioteca`
                    : "0%"}
                </span>
              </div>

              <div
                onClick={() => setShowUnmatchedList(!showUnmatchedList)}
                className={`p-2.5 rounded-lg border text-center cursor-pointer transition ${
                  showUnmatchedList
                    ? "bg-amber-500/20 border-amber-500/60 shadow-amber-500/10 shadow-sm"
                    : "bg-slate-100 dark:bg-studio-card border-slate-200 dark:border-studio-border hover:border-amber-500/40"
                }`}
                title="Haz clic para ver la lista de archivos que no coincidieron"
              >
                <span className="block text-[10px] text-slate-500 font-mono uppercase flex items-center justify-center gap-1">
                  <span>Sin Coincidencia</span>
                  {showUnmatchedList ? (
                    <ChevronUp className="w-3 h-3 text-amber-400" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  )}
                </span>
                <span className="font-bold text-sm text-amber-400 font-mono">
                  {parseResult.unmatched_count.toLocaleString()}
                </span>
                <span className="block text-[9.5px] text-amber-500/90 font-medium underline">
                  {showUnmatchedList ? "Ocultar lista" : "Ver lista detallada"}
                </span>
              </div>
            </div>

            {/* =========================================================================
                DRAWER / VISOR DE ARCHIVOS NO COINCIDENTES
            ========================================================================= */}
            {showUnmatchedList && parseResult.unmatched_tracks && parseResult.unmatched_tracks.length > 0 && (
              <div className="bg-slate-100 dark:bg-[#070a0e] p-3 rounded-xl border border-amber-500/30 space-y-2.5 animate-fade-in shadow-inner">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                      Archivos no registrados en Virtual DJ ({unmatchedStats.total})
                    </span>
                    {/* Badges de extensiones */}
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setUnmatchedExtFilter("ALL")}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold transition ${
                          unmatchedExtFilter === "ALL"
                            ? "bg-amber-400 text-black"
                            : "bg-white/5 text-slate-400 hover:text-white"
                        }`}
                      >
                        Todos ({unmatchedStats.total})
                      </button>
                      {Object.entries(unmatchedStats.byExt).map(([ext, count]) => (
                        <button
                          key={ext}
                          type="button"
                          onClick={() => setUnmatchedExtFilter(ext)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold transition ${
                            unmatchedExtFilter === ext
                              ? "bg-amber-400 text-black"
                              : "bg-white/5 text-slate-400 hover:text-white"
                          }`}
                        >
                          {ext}: {count}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyUnmatched}
                    className="flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-mono"
                    title="Copiar lista de rutas no coincidentes al portapapeles"
                  >
                    {isCopiedUnmatched ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar lista</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Buscador interno */}
                <div className="relative">
                  <Search className="w-3 h-3 text-slate-500 absolute left-2 top-2" />
                  <input
                    type="text"
                    value={unmatchedSearch}
                    onChange={(e) => setUnmatchedSearch(e.target.value)}
                    placeholder="Filtrar por nombre o carpeta..."
                    className="w-full bg-white dark:bg-[#0c1015] border border-slate-300 dark:border-white/10 rounded-md pl-6 pr-2 py-1 text-[11px] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Lista con scroll */}
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-200 dark:divide-white/[0.04] text-[11px] font-mono rounded border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-black/30 p-1">
                  {filteredUnmatched.length === 0 ? (
                    <div className="p-3 text-center text-slate-500 italic text-xs">
                      No hay archivos que coincidan con el filtro
                    </div>
                  ) : (
                    filteredUnmatched.map((item, idx) => (
                      <div key={idx} className="py-1 px-1.5 flex items-center justify-between gap-2 hover:bg-white/[0.03]">
                        <div className="truncate flex-1">
                          <span className="text-slate-500 dark:text-slate-400 text-[10px] block truncate">
                            📁 {item.folder}
                          </span>
                          <span className="text-slate-800 dark:text-slate-200 font-medium truncate block">
                            {item.filename}
                          </span>
                        </div>
                        <span className="px-1 py-0.5 rounded text-[9.5px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex-shrink-0">
                          {item.extension}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <p className="text-[10px] text-slate-500 italic">
                  💡 Estos temas no estaban escaneados en Virtual DJ o su análisis no pudo extraer un tempo claro (0 BPM).
                </p>
              </div>
            )}

            {/* Muestra previa de pistas cruzadas */}
            {!showUnmatchedList && sampleMatches.length > 0 && (
              <div className="bg-slate-50 dark:bg-studio-bg/60 p-3 rounded-xl border border-slate-200 dark:border-studio-border space-y-2">
                <span className="text-[10.5px] font-mono text-slate-500 dark:text-studio-textMuted uppercase block">
                  Vista Previa de Valores Detectados (Primeros temas):
                </span>
                <div className="divide-y divide-slate-200 dark:divide-white/[0.06] text-[11px]">
                  {sampleMatches.map((m, idx) => {
                    const colorInfo = getCamelotColor(m.camelot_key);
                    const filename = m.target_path.split(/[/\\]/).pop() || m.target_path;
                    return (
                      <div key={idx} className="py-1.5 flex items-center justify-between gap-2">
                        <span className="truncate text-slate-800 dark:text-slate-200 font-medium max-w-[260px] md:max-w-xs" title={filename}>
                          {filename}
                        </span>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="font-mono text-amber-500 font-semibold text-xs">
                            {m.bpm.toFixed(1)} BPM
                          </span>
                          {colorInfo ? (
                            <span
                              style={{
                                color: colorInfo.text,
                                backgroundColor: colorInfo.bg,
                                borderColor: colorInfo.border,
                              }}
                              className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border"
                            >
                              {useCamelot ? m.camelot_key : m.musical_key}
                            </span>
                          ) : (
                            <span className="font-mono text-sky-400 font-bold text-[10.5px]">
                              {useCamelot ? m.camelot_key : m.musical_key}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Opciones de Guardado e Importación */}
            <div className="bg-slate-50 dark:bg-studio-bg/60 p-3.5 rounded-xl border border-slate-200 dark:border-studio-border space-y-2.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-studio-textMuted uppercase">
                <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                <span>Opciones de Sincronización</span>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCamelot}
                  onChange={(e) => setUseCamelot(e.target.checked)}
                  disabled={isApplying}
                  className="accent-emerald-500 rounded"
                />
                <span className="text-slate-900 dark:text-white font-medium">
                  Convertir a notación Rueda Camelot oficial (ej. <span className="font-mono text-sky-400 font-bold">Am &rarr; 8A</span>, <span className="font-mono text-sky-400 font-bold">D &rarr; 10B</span>)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToFiles}
                  onChange={(e) => setSaveToFiles(e.target.checked)}
                  disabled={isApplying}
                  className="accent-emerald-500 rounded"
                />
                <span className="text-slate-900 dark:text-white font-medium">
                  Guardar permanentemente en archivos físicos (<span className="font-mono text-emerald-400">TBPM</span> y <span className="font-mono text-emerald-400">TKEY</span> en MP3, Vorbis en FLAC)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipAlreadyTagged}
                  onChange={(e) => setSkipAlreadyTagged(e.target.checked)}
                  disabled={isApplying}
                  className="accent-emerald-500 rounded"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  Omitir pistas que ya tengan un BPM asignado en la app
                </span>
              </label>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
