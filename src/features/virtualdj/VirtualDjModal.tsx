import React, { useState, useEffect, useMemo } from "react";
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
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { Button } from "../../components/Button";
import { useLibraryStore } from "../../stores/useLibraryStore";
import {
  detectVirtualDjDatabases,
  parseVirtualDjDatabase,
  applyVirtualDjMatches,
} from "../../services/virtualDjService";
import { VirtualDjDatabaseInfo, VirtualDjParseResult } from "../../types";
import { getCamelotColor } from "../track-table/camelotColors";

interface VirtualDjModalProps {
  isOpen: boolean;
  onClose: () => void;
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

  // Estado de aplicación
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  // 1. Detectar bases de datos al abrir el modal
  useEffect(() => {
    if (!isOpen) {
      setParseResult(null);
      setParseError(null);
      setApplySuccess(null);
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

  // 2. Analizar la base de datos seleccionada
  const handleScanDatabase = async (pathOverride?: string) => {
    const targetDb = pathOverride || selectedDbPath;
    if (!targetDb || tracks.length === 0) return;

    setIsParsing(true);
    setParseError(null);
    setParseResult(null);
    setApplySuccess(null);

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

  // Disparar escaneo automático cuando se detecta y selecciona una BD por primera vez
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

    // Crear mapa de tracks actuales con BPM
    const hasBpmSet = new Set(
      tracks.filter((t) => t.bpm && t.bpm > 0).map((t) => t.path)
    );
    return parseResult.matches.filter((m) => !hasBpmSet.has(m.target_path));
  }, [parseResult, skipAlreadyTagged, tracks]);

  // 5. Aplicar e importar
  const handleApply = async () => {
    if (effectiveMatches.length === 0) return;

    setIsApplying(true);
    setApplySuccess(null);

    try {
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
      setIsApplying(false);
    }
  };

  // Muestra de coincidencias para la previsualización
  const sampleMatches = useMemo(() => {
    return effectiveMatches.slice(0, 6);
  }, [effectiveMatches]);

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
            {parseResult ? (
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

              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-studio-card border border-slate-200 dark:border-studio-border text-center">
                <span className="block text-[10px] text-slate-500 font-mono uppercase">Sin Coincidencia</span>
                <span className="font-bold text-sm text-amber-400 font-mono">
                  {parseResult.unmatched_count.toLocaleString()}
                </span>
                <span className="block text-[9.5px] text-slate-500">no registradas en VDJ</span>
              </div>
            </div>

            {/* Muestra previa de pistas cruzadas */}
            {sampleMatches.length > 0 && (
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
