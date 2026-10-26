import React, { useState, useEffect } from "react";
import {
  UploadCloud,
  Trash2,
  CheckCircle2,
  Loader2,
  Eye,
  Save,
  Disc,
  ChevronLeft,
  ChevronRight,
  Wand2,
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
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [stats, setStats] = useState<ImageOptimizationResult | null>(null);
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [activeDigIndex, setActiveDigIndex] = useState<number>(0);

  // Determinar la imagen activa (si hay carátula unificada o si estamos en modo Diggin')
  const isDigginMode = isMultiple && !coverBase64 && distinctCovers.length > 1;
  const activeDigCover = isDigginMode ? distinctCovers[activeDigIndex] || distinctCovers[0] : null;
  const currentDisplayBase64 = coverBase64 || activeDigCover?.base64 || null;

  // Resetear índice de navegación cuando cambie la lista de carátulas distintas
  useEffect(() => {
    setActiveDigIndex(0);
  }, [distinctCovers.length]);

  // Limpiar estadísticas de optimización previas cuando cambia la selección externa
  useEffect(() => {
    if (!isCoverModified) {
      setStats(null);
    }
  }, [coverBase64, isCoverModified, selectedCount]);

  // Extraer formato, resolución (WxH) y peso exacto cuando cambia la imagen visualizada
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

    const src = currentDisplayBase64.startsWith("data:")
      ? currentDisplayBase64
      : `data:image/${format.toLowerCase()};base64,${cleanB64}`;

    const img = new Image();
    img.onload = () => {
      setImageInfo({
        format,
        width: img.naturalWidth,
        height: img.naturalHeight,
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
    img.src = src;
  }, [currentDisplayBase64]);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const processFile = async (file: File) => {
    if (file.type.startsWith("image/")) {
      setIsOptimizing(true);
      try {
        // Optimizar manteniendo la nitidez HD (2048x2048) y reduciendo peso en un 80-90%
        const result = await optimizeCoverImage(file, 2048, 0.86);
        setStats(result);
        onCoverChange(result.base64);
      } catch (err) {
        console.warn("Fallo en optimización de imagen, usando lectura estándar:", err);
        const reader = new FileReader();
        reader.onload = () => {
          const res = reader.result as string;
          const parts = res.split(",");
          const cleanB64 = (parts[1] || parts[0]).replace(/\s+/g, "");
          onCoverChange(cleanB64);
        };
        reader.readAsDataURL(file);
      } finally {
        setIsOptimizing(false);
      }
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
      {/* Outer Machined Enclosure (CNC Double-Bezel Architecture) */}
      <div className="p-1 rounded-lg bg-black/70 ring-1 ring-white/[0.1] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_10px_25px_rgba(0,0,0,0.6)] relative">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="w-48 h-48 rounded-md border border-dashed border-white/10 bg-[#070a0e] flex flex-col items-center justify-center relative overflow-hidden group shadow-inner"
        >
          {/* 1. Estado: Optimizando nueva carátula */}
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
            /* 2. Estado: Analizando carátulas del lote */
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
            /* 3. Estado: MODO DIGGIN' (Pila de Vinilos / Carátulas Múltiples) */
            <div className="w-full h-full relative flex items-center justify-center p-3 select-none">
              {/* Stack de Vinilos en 3D */}
              {Array.from({ length: Math.min(4, distinctCovers.length) })
                .map((_, i) => distinctCovers.length - 1 - i)
                .map((relativePos) => {
                  const itemIndex = (activeDigIndex + relativePos) % distinctCovers.length;
                  const item = distinctCovers[itemIndex];
                  const isFront = relativePos === 0;

                  // Desplazamientos visuales según profundidad en la pila
                  const offsets = [
                    { x: 0, y: 0, rotate: 0, scale: 1, z: 30, opacity: 1 },
                    { x: 10, y: -7, rotate: 3, scale: 0.96, z: 20, opacity: 0.85 },
                    { x: 18, y: -13, rotate: 6, scale: 0.92, z: 10, opacity: 0.7 },
                    { x: 26, y: -18, rotate: 9, scale: 0.88, z: 5, opacity: 0.55 },
                  ];
                  const cfg = offsets[Math.min(relativePos, offsets.length - 1)];
                  const itemSrc = item.base64.startsWith("data:")
                    ? item.base64
                    : `data:image/jpeg;base64,${item.base64}`;

                  return (
                    <div
                      key={item.id || itemIndex}
                      style={{
                        transform: `translate(${cfg.x}px, ${cfg.y}px) rotate(${cfg.rotate}deg) scale(${cfg.scale})`,
                        zIndex: cfg.z,
                        opacity: cfg.opacity,
                      }}
                      onClick={() => !isFront && setActiveDigIndex(itemIndex)}
                      className={`absolute w-36 h-36 rounded-md transition-all duration-300 ${
                        isFront ? "cursor-default" : "cursor-pointer hover:opacity-100"
                      }`}
                    >
                      {/* Disco de Vinilo saliendo de la funda */}
                      {isFront && (
                        <div className="absolute -right-3 top-2 bottom-2 w-24 rounded-full bg-gradient-to-tr from-neutral-950 via-neutral-800 to-black border border-white/20 shadow-xl flex items-center justify-center -z-10 group-hover:translate-x-4 transition-transform duration-300">
                          <div className="w-18 h-18 rounded-full border border-neutral-700/60 flex items-center justify-center">
                            <div className="w-12 h-12 rounded-full border border-neutral-700/50 flex items-center justify-center">
                              <div className="w-6 h-6 rounded-full bg-amber-600/90 border border-white/30 flex items-center justify-center shadow-inner">
                                <div className="w-1.5 h-1.5 rounded-full bg-black" />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Funda del Álbum */}
                      <div className="w-full h-full rounded-md overflow-hidden ring-1 ring-white/20 shadow-2xl bg-black relative">
                        <img
                          src={itemSrc}
                          alt={`Carátula ${itemIndex + 1}`}
                          className="w-full h-full object-cover"
                        />

                        {/* Badge de cantidad de pistas que tienen esta carátula */}
                        <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-md border border-white/20 text-[9px] font-mono text-emerald-300 font-bold">
                          {item.trackCount} {item.trackCount === 1 ? "tema" : "temas"}
                        </div>

                        {/* Acciones flotantes al pasar el cursor sobre la carátula frontal */}
                        {isFront && (
                          <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-1.5 p-1.5">
                            {/* Unificar lote con esta carátula */}
                            <button
                              type="button"
                              onClick={() => onCoverChange(item.base64)}
                              className="p-1.5 bg-emerald-500 rounded-md text-slate-950 font-bold cursor-pointer hover:bg-emerald-400 shadow-md active:translate-y-[1px] transition-all"
                              title={`Unificar lote: Usar esta carátula en las ${selectedCount} pistas seleccionadas`}
                            >
                              <Wand2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Previsualizar en grande */}
                            <button
                              type="button"
                              onClick={() => setIsPreviewOpen(true)}
                              className="p-1.5 bg-[#12181D] hover:bg-[#1A2229] border border-white/20 rounded-md text-white shadow-md active:translate-y-[1px] transition-all"
                              title="Ver en tamaño original"
                            >
                              <Eye className="w-3.5 h-3.5 text-sky-400" />
                            </button>

                            {/* Cambiar todas / Subir nueva */}
                            <label
                              className="p-1.5 bg-[#12181D] hover:bg-[#1A2229] border border-white/20 rounded-md text-slate-300 font-bold cursor-pointer shadow-md active:translate-y-[1px] transition-all"
                              title="Subir una nueva carátula para todas las pistas"
                            >
                              <UploadCloud className="w-3.5 h-3.5 text-teal-400" />
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileInput}
                                className="hidden"
                              />
                            </label>

                            {/* Eliminar carátulas del lote */}
                            <button
                              type="button"
                              onClick={handleRemove}
                              className="p-1.5 bg-red-600 rounded-md text-white hover:bg-red-500 shadow-md active:translate-y-[1px] transition-all"
                              title="Quitar carátulas de todas las pistas"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : displaySrc ? (
            /* 4. Estado: Carátula Única o Unificada en Selección */
            <>
              <img
                src={displaySrc}
                alt="Carátula Frontal"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />

              {/* TagScanner-style Hover Action Bar */}
              <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-2 p-2">
                {/* Cambiar foto */}
                <label
                  className="p-2 bg-emerald-500 rounded-md text-slate-950 font-bold cursor-pointer hover:bg-emerald-400 shadow-[0_2px_8px_rgba(52,211,153,0.4)] active:translate-y-[1px] transition-all"
                  title="Cambiar carátula"
                >
                  <UploadCloud className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                </label>

                {/* Previsualizar en Grande (Ojo) */}
                <button
                  type="button"
                  onClick={() => setIsPreviewOpen(true)}
                  className="p-2 bg-[#12181D] hover:bg-[#1A2229] border border-white/20 rounded-md text-white shadow-[0_2px_8px_rgba(0,0,0,0.5)] active:translate-y-[1px] transition-all"
                  title="Ver en tamaño original (Previsualización)"
                >
                  <Eye className="w-4 h-4 text-sky-400" />
                </button>

                {/* Guardar solo carátula (si está modificada y callback provisto) */}
                {onSaveCoverOnly && isCoverModified && (
                  <button
                    type="button"
                    onClick={onSaveCoverOnly}
                    disabled={isSavingCover}
                    className="p-2 bg-emerald-600 rounded-md text-slate-950 font-bold hover:bg-emerald-400 shadow-[0_2px_8px_rgba(52,211,153,0.4)] active:translate-y-[1px] transition-all disabled:opacity-50"
                    title="Guardar solo carátula"
                  >
                    {isSavingCover ? (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    ) : (
                      <Save className="w-4 h-4 text-slate-950" />
                    )}
                  </button>
                )}

                {/* Eliminar carátula */}
                <button
                  type="button"
                  onClick={handleRemove}
                  className="p-2 bg-red-600 rounded-md text-white hover:bg-red-500 shadow-[0_2px_8px_rgba(244,63,94,0.4)] active:translate-y-[1px] transition-all"
                  title="Eliminar carátula"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            /* 5. Estado Vacío: Sin carátula */
            <label className="flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:text-white p-4 text-center group">
              <div className="w-10 h-10 rounded-md bg-white/[0.04] ring-1 ring-white/[0.08] flex items-center justify-center mb-2 group-hover:ring-emerald-500/40 group-hover:text-emerald-400 transition-all">
                <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-emerald-400" />
              </div>
              <span className="text-[11px] font-medium text-slate-300">Arrastra una carátula</span>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                o haz clic para examinar
              </span>
              <input type="file" accept="image/*" onChange={handleFileInput} className="hidden" />
            </label>
          )}
        </div>
      </div>

      {/* Controles de Navegación Diggin' (si hay varias carátulas distintas) */}
      {isDigginMode && distinctCovers.length > 1 && (
        <div className="mt-2 w-full flex flex-col items-center gap-1.5">
          <div className="flex items-center justify-between w-full px-2 py-1 bg-[#070a0e] rounded border border-amber-500/30 text-xs font-mono shadow-sm">
            <button
              type="button"
              onClick={() =>
                setActiveDigIndex(
                  (prev) => (prev - 1 + distinctCovers.length) % distinctCovers.length
                )
              }
              className="p-1 text-amber-300 hover:text-white hover:bg-amber-950/60 rounded transition"
              title="Carátula anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5">
              <Disc className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-white font-bold text-[11px]">
                {activeDigIndex + 1} de {distinctCovers.length}
              </span>
              <span className="text-amber-400/60">•</span>
              <span className="text-amber-300 text-[11px]">
                {distinctCovers[activeDigIndex]?.trackCount} temas
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveDigIndex((prev) => (prev + 1) % distinctCovers.length)}
              className="p-1 text-amber-300 hover:text-white hover:bg-amber-950/60 rounded transition"
              title="Siguiente carátula"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onCoverChange(distinctCovers[activeDigIndex]?.base64)}
            className="w-full flex items-center justify-center gap-1.5 py-1 px-2.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 hover:text-white text-[11px] font-mono transition"
            title="Usar esta carátula para todas las pistas seleccionadas"
          >
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Unificar lote con esta carátula</span>
          </button>
        </div>
      )}

      {/* TagScanner Information Bar: Formato, Resolución y Peso + Botón de Ojo */}
      {currentDisplayBase64 && imageInfo && (
        <div className="mt-2 w-full flex items-center justify-between px-2.5 py-1 rounded bg-[#070a0e] border border-white/[0.08] text-[11px] font-mono text-slate-300 shadow-sm">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-emerald-400 font-bold">{imageInfo.format}</span>
            <span className="text-slate-500">·</span>
            <span>
              {imageInfo.width > 0 ? `${imageInfo.width}×${imageInfo.height}` : "HD"}
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">{imageInfo.sizeFormatted}</span>
          </div>

          {/* Icono de Ojo estilo TagScanner */}
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="p-1 text-slate-400 hover:text-sky-300 hover:bg-white/[0.06] rounded transition flex-shrink-0"
            title="Previsualizar carátula en tamaño original"
          >
            <Eye className="w-3.5 h-3.5 text-sky-400" />
          </button>
        </div>
      )}

      {/* Badge de Optimización Automática HD */}
      {stats && (
        <div className="mt-1.5 px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 flex items-center gap-1.5 text-[10px] font-mono text-emerald-300 shadow-sm">
          <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
          <span>Optimizada: {stats.optimizedSizeKb} KB</span>
          <span className="text-emerald-400 font-bold">(-{stats.savingsPercent}%)</span>
        </div>
      )}

      {/* Badge de Selección Múltiple con Carátula Idéntica Compartida */}
      {isMultiple && coverBase64 && !isCoverModified && (
        <div className="mt-1.5 px-2 py-0.5 rounded bg-teal-950/60 border border-teal-500/30 flex items-center gap-1.5 text-[10px] font-mono text-teal-300 shadow-sm">
          <Disc className="w-3 h-3 text-teal-400 flex-shrink-0" />
          <span>Carátula común ({selectedCount} pistas)</span>
        </div>
      )}

      {/* Botón Exclusivo e Independiente: Guardar Solo Carátula */}
      {isCoverModified && onSaveCoverOnly && (
        <button
          type="button"
          onClick={onSaveCoverOnly}
          disabled={isSavingCover}
          className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_2px_10px_rgba(52,211,153,0.3)] transition active:translate-y-[1px] disabled:opacity-50"
          title="Guardar exclusivamente la carátula sin modificar el resto de etiquetas"
        >
          {isSavingCover ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>
            {isSavingCover
              ? "Guardando carátula..."
              : isMultiple
              ? `Guardar Carátula (${selectedCount} pistas)`
              : "Guardar Carátula"}
          </span>
        </button>
      )}

      {isMultiple && !stats && !isDigginMode && !isCoverModified && !coverBase64 && (
        <span className="text-[10px] text-amber-400/90 mt-1.5 text-center font-mono font-medium">
          * Ninguna pista seleccionada tiene carátula
        </span>
      )}

      {/* Modal de Previsualización en Tamaño Original (Lightbox) */}
      <FullCoverModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        coverBase64={currentDisplayBase64}
        imageInfo={imageInfo}
      />
    </div>
  );
};
