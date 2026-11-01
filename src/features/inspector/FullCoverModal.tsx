import React, { useState, useEffect, useRef } from "react";
import { X, ZoomIn, ZoomOut, Image as ImageIcon } from "lucide-react";

interface FullCoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  coverBase64: string | null;
  imageInfo?: {
    format: string;
    width: number;
    height: number;
    sizeFormatted: string;
  } | null;
}

export const FullCoverModal: React.FC<FullCoverModalProps> = ({
  isOpen,
  onClose,
  coverBase64,
  imageInfo,
}) => {
  const [naturalDim, setNaturalDim] = useState<{ width: number; height: number }>({
    width: imageInfo?.width || 0,
    height: imageInfo?.height || 0,
  });
  const [isZoomed100, setIsZoomed100] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sincronizar dimensiones cuando imageInfo cambia
  useEffect(() => {
    if (imageInfo && imageInfo.width > 0 && imageInfo.height > 0) {
      setNaturalDim({ width: imageInfo.width, height: imageInfo.height });
    }
  }, [imageInfo]);

  // Resetear zoom al abrir o cambiar imagen
  useEffect(() => {
    if (isOpen) {
      setIsZoomed100(false);
    }
  }, [isOpen, coverBase64]);

  // Manejo de atajo Esc para cerrar
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !coverBase64) return null;

  const imgSrc = coverBase64.startsWith("data:")
    ? coverBase64
    : `data:image/jpeg;base64,${coverBase64}`;

  // Verificar si la imagen sobrepasa la pantalla actual
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1920;
  const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 1080;
  const isImageLargerThanViewport =
    naturalDim.width > viewportWidth * 0.92 || naturalDim.height > viewportHeight * 0.88;

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth && img.naturalHeight) {
      setNaturalDim({ width: img.naturalWidth, height: img.naturalHeight });
    }
  };

  const toggleZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsZoomed100((prev) => !prev);
  };

  const formatText = imageInfo?.format || "HD";
  const sizeText = imageInfo?.sizeFormatted || "";
  const resolutionText =
    naturalDim.width > 0 && naturalDim.height > 0
      ? `${naturalDim.width} × ${naturalDim.height} px`
      : "";

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm p-4 sm:p-8 animate-fade-in select-none ${
        isZoomed100
          ? "overflow-auto block cursor-zoom-out"
          : "overflow-hidden flex items-center justify-center cursor-default"
      }`}
      onClick={onClose}
    >
      {/* Botón Flotante Superior Derecho para Cerrar */}
      <button
        type="button"
        onClick={onClose}
        className="fixed top-5 right-5 z-[110] p-2.5 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white border border-white/15 shadow-2xl backdrop-blur-md transition-all duration-150 hover:scale-105 active:scale-95"
        title="Cerrar (Esc o clic fuera)"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Píldora Flotante Superior con Metadatos Técnicos y Botón 100% Original */}
      <div
        className="fixed top-5 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/75 border border-white/15 backdrop-blur-md shadow-2xl text-xs font-mono text-white/90"
        onClick={(e) => e.stopPropagation()}
      >
        <ImageIcon className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
        <span className="font-semibold text-emerald-400">{formatText}</span>
        {resolutionText && (
          <>
            <span className="text-white/30">·</span>
            <span className="text-white font-medium">{resolutionText}</span>
          </>
        )}
        {sizeText && (
          <>
            <span className="text-white/30">·</span>
            <span className="text-slate-300">{sizeText}</span>
          </>
        )}

        {isImageLargerThanViewport && (
          <>
            <span className="text-white/30">·</span>
            <button
              type="button"
              onClick={toggleZoom}
              className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] text-sky-300 hover:text-sky-200 transition font-sans"
              title={isZoomed100 ? "Ajustar al tamaño de la pantalla" : "Ver en escala 1:1 original"}
            >
              {isZoomed100 ? (
                <>
                  <ZoomOut className="w-3 h-3" />
                  <span>Ajustar</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3 h-3" />
                  <span>100% Original</span>
                </>
              )}
            </button>
          </>
        )}
      </div>

      {/* Imagen Principal Traída al Frente en su Tamaño Original */}
      <div
        className={`relative transition-all duration-200 ${
          isZoomed100
            ? "m-auto min-h-full flex items-center justify-center p-6"
            : "flex items-center justify-center"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={imgSrc}
          alt="Carátula Original"
          onLoad={handleImageLoad}
          onClick={isImageLargerThanViewport ? toggleZoom : undefined}
          style={
            isZoomed100 && naturalDim.width > 0
              ? { width: `${naturalDim.width}px`, height: `${naturalDim.height}px` }
              : undefined
          }
          className={`rounded-lg shadow-[0_25px_80px_rgba(0,0,0,0.95)] ring-1 ring-white/15 transition-all select-none ${
            isZoomed100
              ? "max-w-none max-h-none cursor-zoom-out"
              : isImageLargerThanViewport
              ? "max-w-[92vw] max-h-[88vh] object-contain cursor-zoom-in hover:brightness-105"
              : "object-contain cursor-default"
          }`}
          title={
            isImageLargerThanViewport
              ? isZoomed100
                ? "Clic para ajustar a pantalla"
                : "Clic para ver en tamaño 100% original (1:1)"
              : "Carátula en resolución nativa"
          }
        />
      </div>

      {/* Píldora Flotante Inferior de Ayuda / Estado */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[110] px-3.5 py-1 rounded-full bg-black/60 border border-white/10 backdrop-blur-md shadow-lg text-[11px] text-slate-400 font-sans pointer-events-none text-center">
        {isImageLargerThanViewport
          ? isZoomed100
            ? "Modo 1:1 Nativo · Clic en la imagen para ajustar · Clic fuera o Esc para cerrar"
            : "Ajustado a pantalla · Clic en la imagen para ver en 100% original · Esc para cerrar"
          : "Tamaño original 1:1 nativo · Clic fuera o Esc para cerrar"}
      </div>
    </div>
  );
};
