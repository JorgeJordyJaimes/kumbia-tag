import React, { useState, useMemo } from "react";
import {
  Download,
  Copy,
  Check,
  CheckCircle2,
  X,
  Settings2,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { generateKumbiaSoundCsv } from "../../services/kumbiaSoundExport";
import { Button } from "../../components/Button";
import kumbiaSoundLogo from "../../../assets/brand/kumbia-sound/kumbia-sound-logo-circular.png";

interface ExportMetadataModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportMetadataModal: React.FC<ExportMetadataModalProps> = ({ isOpen, onClose }) => {
  const { tracks, selectedPaths } = useLibraryStore();

  const [scope, setScope] = useState<"all" | "selected">(
    selectedPaths.size > 0 ? "selected" : "all"
  );
  const [delimiter, setDelimiter] = useState<"," | ";">(",");
  const [withBom, setWithBom] = useState<boolean>(true);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  const tracksToExport = useMemo(() => {
    if (scope === "selected" && selectedPaths.size > 0) {
      return tracks.filter((t) => selectedPaths.has(t.path));
    }
    return tracks;
  }, [tracks, selectedPaths, scope]);

  const csvContent = useMemo(() => {
    if (tracksToExport.length === 0) return "";
    return generateKumbiaSoundCsv({
      delimiter,
      withBom,
      tracks: tracksToExport,
    });
  }, [tracksToExport, delimiter, withBom]);

  // Preview de las primeras 3 líneas
  const previewLines = useMemo(() => {
    if (!csvContent) return [];
    const lines = csvContent.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
    return lines.slice(0, 4);
  }, [csvContent]);

  const handleCopyClipboard = async () => {
    if (!csvContent) return;
    try {
      await navigator.clipboard.writeText(csvContent);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error("Error al copiar al portapapeles:", err);
    }
  };

  const handleSaveCsv = async () => {
    if (!csvContent || tracksToExport.length === 0) return;
    setIsExporting(true);
    setExportSuccess(null);

    const defaultFilename = `kumbia_sound_catalog_${new Date().toISOString().slice(0, 10)}.csv`;

    try {
      // Intentar guardar con el diálogo nativo de Tauri si está disponible
      const { save } = await import("@tauri-apps/plugin-dialog");
      const { writeTextFile } = await import("@tauri-apps/plugin-fs");

      const filePath = await save({
        defaultPath: defaultFilename,
        filters: [{ name: "Archivo CSV (*.csv)", extensions: ["csv"] }],
        title: "Guardar catálogo de metadatos Kumbia Sound",
      });

      if (filePath) {
        await writeTextFile(filePath, csvContent);
        setExportSuccess(`Catálogo exportado exitosamente en: ${filePath}`);
      }
    } catch {
      // Fallback navegador web para descarga directa
      const blob = new Blob([csvContent], {
        type: `text/csv;charset=${withBom ? "utf-8" : "utf-8"};`,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", defaultFilename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportSuccess(`Descarga de catálogo iniciada (${defaultFilename})`);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#0B0F12] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070a0e]">
          <div className="flex items-center gap-3">
            <div
              className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-red-500/40 bg-[#180506] shadow-sm"
              title="Kumbia Sound"
            >
              <img
                src={kumbiaSoundLogo}
                alt="Logo de Kumbia Sound"
                className="h-full w-full object-contain"
                draggable={false}
              />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Exportar Metadatos para Kumbia Sound
              </h2>
              <p className="text-[11px] text-slate-500">
                Genera el archivo CSV estandarizado de 31 columnas para el sistema de ingesta
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.05] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Selector de Ámbito (Scope) */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Pistas a incluir en el catálogo:</span>
              <span className="font-mono text-emerald-500 font-bold">
                {tracksToExport.length} pista(s) seleccionada(s)
              </span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border text-xs font-semibold transition ${
                  scope === "all"
                    ? "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400"
                    : "bg-slate-100 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.06]"
                }`}
              >
                <span>Todas las pistas ({tracks.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setScope("selected")}
                disabled={selectedPaths.size === 0}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border text-xs font-semibold transition disabled:opacity-40 ${
                  scope === "selected"
                    ? "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400"
                    : "bg-slate-100 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.06]"
                }`}
              >
                <span>Solo seleccionadas ({selectedPaths.size})</span>
              </button>
            </div>
          </div>

          {/* Opciones de Formato CSV */}
          <div className="p-3 bg-slate-50 dark:bg-[#070a0e] rounded-lg border border-slate-200 dark:border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 text-[11px] uppercase tracking-wider">
              <Settings2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Configuración de Exportación</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Delimitador */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-600 dark:text-slate-400">Delimitador:</label>
                <select
                  value={delimiter}
                  onChange={(e) => setDelimiter(e.target.value as "," | ";")}
                  className="w-full bg-white dark:bg-[#12181D] border border-slate-300 dark:border-white/15 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                >
                  <option value=",">Coma ( , ) - Estándar Kumbia Sound</option>
                  <option value=";">Punto y coma ( ; ) - Excel Regional</option>
                </select>
              </div>

              {/* Codificación */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-600 dark:text-slate-400">Codificación:</label>
                <select
                  value={withBom ? "bom" : "plain"}
                  onChange={(e) => setWithBom(e.target.value === "bom")}
                  className="w-full bg-white dark:bg-[#12181D] border border-slate-300 dark:border-white/15 rounded-md px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                >
                  <option value="bom">UTF-8 con BOM (Compatible con Excel)</option>
                  <option value="plain">UTF-8 plano (Estándar Linux/Web)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Reglas Mandatorias de Validación */}
          <div className="space-y-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Reglas mandatorias aplicadas automáticamente:
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>31 columnas exactas verificadas</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>DURACION_MMSS con ceros a la izquierda</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>LADO_FISICO validado ('A'/'B', vacío en CD)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>Booleanos como 'SI' o vacío (sin FALSE)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>VOZ estricto e 'Instrumental'</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>Escape RFC 4180 con comillas dobles</span>
              </div>
            </div>
          </div>

          {/* Vista Previa de la Fila 1 y Pistas */}
          <div className="space-y-1">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Vista previa del contenido generado:
            </span>
            <div className="bg-[#050505] p-2.5 rounded-lg border border-white/10 font-mono text-[10px] text-slate-300 overflow-x-auto max-h-32 whitespace-pre leading-relaxed shadow-inner">
              {previewLines.map((line, idx) => (
                <div
                  key={idx}
                  className={idx === 0 ? "text-emerald-400 font-bold border-b border-white/10 pb-1 mb-1" : ""}
                >
                  {line}
                </div>
              ))}
            </div>
          </div>

          {exportSuccess && (
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-medium text-xs flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 flex-shrink-0" />
              <span>{exportSuccess}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#070a0e]">
          <button
            type="button"
            onClick={handleCopyClipboard}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.06] text-xs font-semibold transition"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{isCopied ? "¡Copiado al portapapeles!" : "Copiar CSV"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white text-xs font-medium transition"
            >
              Cerrar
            </button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSaveCsv}
              isLoading={isExporting}
              icon={<Download className="w-4 h-4" />}
              className="font-bold shadow-[0_4px_12px_rgba(16,185,129,0.3)]"
            >
              Exportar para Kumbia Sound
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
