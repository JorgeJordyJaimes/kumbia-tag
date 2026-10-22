import React, { useState, useEffect } from "react";
import { AudioMetadata, RenamePreview } from "../types";
import { AlertTriangle, Check, FileEdit, X } from "lucide-react";

interface RenameModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTracks: AudioMetadata[];
  onExecuteRename: (previews: RenamePreview[]) => Promise<void>;
  onPreviewRename: (paths: string[], pattern: string) => Promise<RenamePreview[]>;
}

export const RenameModal: React.FC<RenameModalProps> = ({
  isOpen,
  onClose,
  selectedTracks,
  onExecuteRename,
  onPreviewRename,
}) => {
  const [pattern, setPattern] = useState("%artist% - %title%");
  const [previews, setPreviews] = useState<RenamePreview[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (isOpen && selectedTracks.length > 0) {
      updatePreview(pattern);
    }
  }, [isOpen, pattern, selectedTracks]);

  const updatePreview = async (currentPattern: string) => {
    setIsLoading(true);
    try {
      const paths = selectedTracks.map((t) => t.path);
      const res = await onPreviewRename(paths, currentPattern);
      setPreviews(res);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onExecuteRename(previews);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const insertToken = (token: string) => {
    setPattern((prev) => prev + token);
  };

  if (!isOpen) return null;

  const hasConflicts = previews.some((p) => p.has_conflict);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-studio-card border border-studio-border rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-studio-border flex items-center justify-between bg-studio-card/80">
          <div className="flex items-center gap-2">
            <FileEdit className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Renombrado Masivo por Plantilla</h2>
            <span className="text-xs text-studio-textMuted font-mono">({selectedTracks.length} pistas seleccionadas)</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-studio-textMuted hover:text-white rounded hover:bg-studio-hover"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pattern Controls */}
        <div className="p-4 border-b border-studio-border space-y-3 bg-studio-bg/40">
          <div>
            <label className="block text-[11px] uppercase font-mono text-studio-textMuted mb-1">
              Patrón de Renombrado
            </label>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              className="w-full bg-studio-bg border border-studio-border px-3 py-2 rounded font-mono text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Quick Token Pills */}
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[10px] text-studio-textMuted uppercase font-mono mr-1">Tokens:</span>
            {[
              "%artist%",
              "%title%",
              "%album%",
              "%track%",
              "%year%",
              "%bpm%",
              "%key%",
            ].map((tok) => (
              <button
                key={tok}
                type="button"
                onClick={() => insertToken(tok)}
                className="px-2 py-0.5 rounded bg-studio-hover text-[11px] font-mono text-emerald-400 border border-emerald-500/20 hover:border-emerald-500/50"
              >
                {tok}
              </button>
            ))}

            <span className="text-[10px] text-studio-textMuted uppercase font-mono ml-2 mr-1">Formato:</span>
            {["$upper()", "$lower()", "$caps()"].map((fn) => (
              <button
                key={fn}
                type="button"
                onClick={() => insertToken(fn)}
                className="px-2 py-0.5 rounded bg-studio-hover text-[11px] font-mono text-sky-400 border border-sky-500/20 hover:border-sky-500/50"
              >
                {fn}
              </button>
            ))}
          </div>
        </div>

        {/* Live Preview List */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="text-[11px] text-studio-textMuted uppercase font-mono mb-2 flex items-center justify-between">
            <span>Previsualización en Tiempo Real (Dry-run)</span>
            {hasConflicts && (
              <span className="text-rose-400 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Hay conflictos detectados
              </span>
            )}
          </div>

          <div className="border border-studio-border rounded-lg overflow-hidden bg-studio-bg">
            <div className="grid grid-cols-[1.5fr_1.5fr_120px] bg-studio-card/80 p-2 text-[11px] font-mono text-studio-textMuted border-b border-studio-border">
              <div>Nombre Actual</div>
              <div>Nuevo Nombre</div>
              <div>Estado</div>
            </div>

            <div className="divide-y divide-studio-border/50 max-h-[40vh] overflow-y-auto">
              {isLoading ? (
                <div className="p-4 text-center text-xs text-studio-textMuted">Calculando previsualización...</div>
              ) : (
                previews.map((item, idx) => (
                  <div
                    key={idx}
                    className={`grid grid-cols-[1.5fr_1.5fr_120px] p-2 text-xs font-mono items-center ${
                      item.has_conflict ? "bg-rose-950/20 text-rose-300" : "hover:bg-studio-hover"
                    }`}
                  >
                    <div className="truncate text-slate-400 pr-2">{item.current_filename}</div>
                    <div className="truncate text-emerald-400 font-medium pr-2">{item.new_filename}</div>
                    <div className="truncate">
                      {item.has_conflict ? (
                        <span className="text-rose-400 flex items-center gap-1 text-[11px]" title={item.error}>
                          <AlertTriangle className="w-3 h-3" /> Conflicto
                        </span>
                      ) : item.current_filename === item.new_filename ? (
                        <span className="text-slate-500 text-[11px]">Sin cambios</span>
                      ) : (
                        <span className="text-emerald-400 flex items-center gap-1 text-[11px]">
                          <Check className="w-3 h-3" /> Válido
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-studio-border bg-studio-card flex justify-between items-center">
          <div className="text-xs text-studio-textMuted font-mono">
            {hasConflicts ? (
              <span className="text-rose-400">Los archivos con conflicto no serán sobreescritos.</span>
            ) : (
              <span>Todos los nombres calculados son seguros para aplicar en disco.</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-studio-hover border border-studio-border text-xs text-studio-text hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={isApplying || previews.length === 0}
              className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white shadow-md disabled:opacity-40 transition"
            >
              {isApplying ? "Renombrando..." : "Aplicar Renombrado"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
