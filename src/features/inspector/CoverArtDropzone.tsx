import React, { useState, useEffect } from "react";
import {
  UploadCloud,
  Trash2,
  Loader2,
  Eye,
  Save,
  Disc,
  Wand2,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { optimizeCoverImage, ImageOptimizationResult } from "../../services/imageOptimizer";
import { FullCoverModal } from "./FullCoverModal";

export interface DistinctCoverItem {
  id: string;
  base64: string;
  trackCount: number;
  samplePath: string;
}

export interface ImageInfo {
  format: string;
  width: number;
  height: number;
  sizeFormatted: string;
}

interface CoverArtDropzoneProps {
  coverBase64: string | null;
  distinctCovers?: DistinctCoverItem[];
  isLoadingCovers?: boolean;
  onCoverChange: (base64: string | null) => void;
  onSaveCoverOnly?: () => Promise<void>;
  isSavingCover?: boolean;
  isCoverModified?: boolean;
  isMultiple?: boolean;
  selectedCount?: number;
}

export const CoverArtDropzone: React.FC<CoverArtDropzoneProps> = ({
  coverBase64,
  distinctCovers = [],
  isLoadingCovers = false,
  onCoverChange,
  onSaveCoverOnly,
  isSavingCover = false,
  isCoverModified = false,
  isMultiple = false,
  selectedCount = 1,
}) => {
  const [isCompact, setIsCompact] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("kumbia_cover_compact");
      return saved !== null ? saved === "true" : true;
    } catch {
      return true;
    }
  });

  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [, setStats] = useState<ImageOptimizationResult | null>(null);
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [activeDigIndex, setActiveDigIndex] = useState<number>(0);

  const toggleCompact = () => {
    setIsCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("kumbia_cover_compact", String(next));
      } catch {}
      return next;
    });
  };

  // Determinar la imagen activa (si hay carátula unificada o si estamos en modo Diggin')
  const isDigginMode = isMultiple && !coverBase64 && distinctCovers.length > 1;
  const activeDigCover = isDigginMode ? distinctCovers[activeDigIndex] || distinctCovers[0] : null;
  const currentDisplayBase64 = coverBase64 || activeDigCover?.base64 || null;

  useEffect(() => {
    setActiveDigIndex(0);
  }, [distinctCovers.length]);

  useEffect(() => {
    if (!isCoverModified) {
      setStats(null);
    }
  }, [coverBase64, isCoverModified, selectedCount]);

  useEffect(() => {
    if (!currentDisplayBase64) {
      setImageInfo(null);
      return;
    }

    const cleanB64 = currentDisplayBase64
      .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "")
      .replace(/\s+/g, "");

    const bytes = Math.floor((cleanB64.length * 3) / 4);

    let format = "JPEG";
    if (cleanB64.startsWith("iVBOR")) format = "PNG";
    else if (cleanB64.startsWith("/9j/")) format = "JPEG";
    else if (cleanB64.startsWith("UklGR")) format = "WEBP";
    else if (cleanB64.startsWith("R0lGO")) format = "GIF";

    const sizeFormatted =
      bytes >= 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.round(bytes / 1024)} KB`;

    const img = new Image();
    const fullSrc = currentDisplayBase64.startsWith("data:")
      ? currentDisplayBase64
      : `data:image/jpeg;base64,${currentDisplayBase64}`;

    img.onload = () => {
      setImageInfo({
        format,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        sizeFormatted,
      });
    };
    img.onerror = () => {
      setImageInfo({
        format,
        width: 0,
        height: 0,
        sizeFormatted,
      });
    };
    img.src = fullSrc;
  }, [currentDisplayBase64]);

  const processAndSetFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return;

    setIsOptimizing(true);
    setStats(null);

    try {
      const result = await optimizeCoverImage(file);
      setStats(result);
      onCoverChange(result.base64);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        onCoverChange(result);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processAndSetFile(e.target.files[0]);
    }
  };

  const handleRemove = () => {
    setStats(null);
    setImageInfo(null);
    onCoverChange(null);
  };

  const displaySrc = currentDisplayBase64
    ? currentDisplayBase64.startsWith("data:")
      ? currentDisplayBase64
      : `data:image/jpeg;base64,${currentDisplayBase64}`
    : null;

  return (
    <div className="flex flex-col items-center justify-center w-full">
      {/* Botón flotante para alternar vista compacta / expandida */}
      <div className="w-full flex items-center justify-between mb-1.5 px-0.5 text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
        <span className="font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Carátula</span>
        <button
          type="button"
          onClick={toggleCompact}
          className="flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white transition active:translate-y-[1px]"
          title={isCompact ? "Expandir carátula a tamaño completo" : "Modo compacto para ver más formulario"}
        >
          {isCompact ? (
            <>
              <Maximize2 className="w-3 h-3" />
              <span>Expandir</span>
            </>
          ) : (
            <>
              <Minimize2 className="w-3 h-3" />
              <span>Compactar</span>
            </>
          )}
        </button>
      </div>

      {/* Outer Machined Enclosure */}
      <div className="w-full p-1 rounded-lg bg-slate-100 dark:bg-black/70 border border-slate-200 dark:border-white/[0.1] shadow-inner relative">
        {isCompact ? (
          /* ===================================================================
             VISTA COMPACTA (HORIZONTAL): AHORRA 100+ PX VERTICALES
             =================================================================== */
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="w-full flex items-center gap-3 p-1.5 rounded-md bg-white dark:bg-[#070a0e] border border-slate-200 dark:border-white/10"
          >
            {/* Miniatura 72×72 con dropzone */}
            <div className="relative w-18 h-18 w-[72px] h-[72px] rounded-md overflow-hidden bg-slate-100 dark:bg-black/60 border border-slate-200 dark:border-white/15 flex-shrink-0 flex items-center justify-center group">
              {isOptimizing ? (
                <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
              ) : displaySrc ? (
                <>
                  <img src={displaySrc} alt="Carátula" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPreviewOpen(true)}
                      className="p-1 bg-white/20 rounded hover:bg-white/40 text-white"
                      title="Previsualizar carátula en tamaño original"
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRemove}
                      className="p-1 bg-red-600/80 rounded hover:bg-red-500 text-white"
                      title="Quitar"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </>
              ) : (
                <label className="flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-emerald-500 w-full h-full p-1 text-center">
                  <UploadCloud className="w-5 h-5" />
                  <span className="text-[9px] mt-0.5 font-sans">Subir</span>
                  <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
                </label>
              )}
            </div>

            {/* Datos Técnicos y Botones de Acción al lado */}
            <div className="flex-1 min-w-0 flex flex-col justify-between h-[72px] py-0.5">
              <div className="flex items-center justify-between text-[10.5px] font-mono">
                {imageInfo ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold truncate">
                    {imageInfo.format} · {imageInfo.width}×{imageInfo.height}
                  </span>
                ) : (
                  <span className="text-slate-400 italic">Sin carátula</span>
                )}
                {imageInfo && (
                  <span className="text-slate-500 text-[10px]">{imageInfo.sizeFormatted}</span>
                )}
              </div>

              {/* Acciones Rápidas */}
              <div className="flex items-center gap-1.5 pt-1">
                <label className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded bg-slate-100 dark:bg-[#12181D] hover:bg-slate-200 dark:hover:bg-[#1A2229] border border-slate-200 dark:border-white/10 text-[10.5px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer transition active:translate-y-[1px]">
                  <UploadCloud className="w-3 h-3 text-emerald-500" />
                  <span>{displaySrc ? "Cambiar" : "Cargar"}</span>
                  <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
                </label>

                {displaySrc && onSaveCoverOnly && isCoverModified && (
                  <button
                    type="button"
                    onClick={onSaveCoverOnly}
                    disabled={isSavingCover}
                    className="flex items-center gap-1 py-1 px-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10.5px] shadow-sm transition active:translate-y-[1px] disabled:opacity-50"
                    title="Guardar exclusivamente la carátula"
                  >
                    {isSavingCover ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Save className="w-3 h-3" />
                    )}
                    <span>Guardar</span>
                  </button>
                )}

                {displaySrc && (
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(true)}
                    className="p-1 rounded bg-slate-100 dark:bg-[#12181D] hover:bg-slate-200 dark:hover:bg-[#1A2229] border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-sky-400 transition"
                    title="Previsualizar carátula en tamaño original"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ===================================================================
             VISTA EXPANDIDA (CLÁSICA 192×192)
             =================================================================== */
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="w-full h-48 rounded-md border border-dashed border-slate-300 dark:border-white/10 bg-white dark:bg-[#070a0e] flex flex-col items-center justify-center relative overflow-hidden group shadow-inner"
          >
            {isOptimizing ? (
              <div className="flex flex-col items-center justify-center gap-2 p-3 text-center animate-pulse">
                <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
                <span className="text-[11px] font-mono text-emerald-300 font-bold">
                  Optimizando HD...
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  Preservando 2048px sin pérdidas
                </span>
              </div>
            ) : isLoadingCovers ? (
              <div className="flex flex-col items-center justify-center gap-2 p-3 text-center">
                <Disc className="w-6 h-6 text-teal-400 animate-spin" />
                <span className="text-[11px] font-mono text-teal-300 font-bold">
                  Inspeccionando lote...
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {selectedCount} pistas seleccionadas
                </span>
              </div>
            ) : isDigginMode && activeDigCover ? (
              <div className="w-full h-full relative flex items-center justify-center p-3 select-none">
                <div className="w-36 h-36 rounded-md overflow-hidden ring-1 ring-white/20 shadow-2xl bg-black relative">
                  <img
                    src={activeDigCover.base64.startsWith("data:") ? activeDigCover.base64 : `data:image/jpeg;base64,${activeDigCover.base64}`}
                    alt="Carátula"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 border border-white/20 text-[9px] font-mono text-emerald-300 font-bold">
                    {activeDigCover.trackCount} temas
                  </div>
                  <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-1.5 p-1.5">
                    <button
                      type="button"
                      onClick={() => onCoverChange(activeDigCover.base64)}
                      className="p-1.5 bg-emerald-500 rounded-md text-slate-950 font-bold hover:bg-emerald-400"
                      title="Unificar lote con esta carátula"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPreviewOpen(true)}
                      className="p-1.5 bg-slate-900/80 hover:bg-black text-sky-400 border border-white/20 rounded-md shadow-sm active:translate-y-[1px] transition-all"
                      title="Previsualizar carátula en tamaño original"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <label className="p-1.5 bg-white dark:bg-[#12181D] hover:bg-slate-100 dark:hover:bg-[#1A2229] border border-slate-300 dark:border-white/20 rounded-md text-slate-700 dark:text-slate-300 font-bold cursor-pointer shadow-sm">
                      <UploadCloud className="w-3.5 h-3.5 text-teal-400" />
                      <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
                    </label>
                    <button
                      type="button"
                      onClick={handleRemove}
                      className="p-1.5 bg-red-600 rounded-md text-white hover:bg-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : displaySrc ? (
              <>
                <img
                  src={displaySrc}
                  alt="Carátula Frontal"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-2 p-2">
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(true)}
                    className="p-2 bg-slate-900/80 hover:bg-black text-sky-400 border border-white/20 rounded-md shadow-sm active:translate-y-[1px] transition-all"
                    title="Previsualizar carátula en tamaño original"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <label
                    className="p-2 bg-emerald-500 rounded-md text-slate-950 font-bold cursor-pointer hover:bg-emerald-400 shadow-sm active:translate-y-[1px] transition-all"
                    title="Cambiar carátula"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
                  </label>

                  {onSaveCoverOnly && isCoverModified && (
                    <button
                      type="button"
                      onClick={onSaveCoverOnly}
                      disabled={isSavingCover}
                      className="p-2 bg-emerald-600 rounded-md text-slate-950 font-bold hover:bg-emerald-400 shadow-sm active:translate-y-[1px] transition-all disabled:opacity-50"
                      title="Guardar solo carátula"
                    >
                      {isSavingCover ? (
                        <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                      ) : (
                        <Save className="w-4 h-4 text-slate-950" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="p-2 bg-red-600 rounded-md text-white hover:bg-red-500 shadow-sm active:translate-y-[1px] transition-all"
                    title="Eliminar carátula"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <label className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-900 dark:hover:text-white p-4 text-center group">
                <div className="w-10 h-10 rounded-md bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center mb-2 group-hover:border-emerald-500/40 group-hover:text-emerald-400 transition-all">
                  <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-emerald-400" />
                </div>
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Arrastra una carátula</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  o haz clic para examinar
                </span>
                <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Barra de información TagScanner cuando está expandido */}
      {!isCompact && currentDisplayBase64 && imageInfo && (
        <div className="mt-2 w-full flex items-center justify-between px-2.5 py-1 rounded bg-slate-100 dark:bg-[#070a0e] border border-slate-200 dark:border-white/[0.08] text-[11px] font-mono text-slate-700 dark:text-slate-300 shadow-sm">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-emerald-500 dark:text-emerald-400 font-bold">{imageInfo.format}</span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span>{imageInfo.width > 0 ? `${imageInfo.width}×${imageInfo.height}` : "HD"}</span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="text-slate-500 dark:text-slate-400">{imageInfo.sizeFormatted}</span>
          </div>
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="p-1 text-slate-400 hover:text-sky-400 rounded transition flex-shrink-0"
            title="Previsualizar carátula en tamaño original"
          >
            <Eye className="w-3.5 h-3.5 text-sky-400" />
          </button>
        </div>
      )}

      {/* Modal Lightbox de Pantalla Completa para la Carátula */}
      {currentDisplayBase64 && (
        <FullCoverModal
          isOpen={isPreviewOpen}
          coverBase64={currentDisplayBase64}
          imageInfo={imageInfo}
          onClose={() => setIsPreviewOpen(false)}
        />
      )}
    </div>
  );
};
