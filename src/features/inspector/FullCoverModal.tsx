import React, { useEffect } from "react";
import { X, ZoomIn, Image as ImageIcon } from "lucide-react";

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in select-none"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl max-h-[90vh] bg-[#070a0e] rounded-xl border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-4 py-2.5 bg-[#0B0F12] border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold text-xs text-white">Previsualización de Carátula</span>
            {imageInfo && (
              <span className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/10 text-[11px] font-mono text-emerald-300">
                {imageInfo.format} · {imageInfo.width}×{imageInfo.height} px · {imageInfo.sizeFormatted}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.08] transition"
            title="Cerrar (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Image Content Container */}
        <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-black/60 min-h-[300px]">
          <img
            src={imgSrc}
            alt="Carátula HD"
            className="max-h-[75vh] max-w-full object-contain rounded-md shadow-2xl ring-1 ring-white/10 transition-transform duration-200"
          />
        </div>

        {/* Footer info */}
        <div className="px-4 py-2 bg-[#0B0F12] border-t border-white/[0.08] flex items-center justify-between text-[11px] text-slate-400 font-mono">
          <span className="flex items-center gap-1">
            <ZoomIn className="w-3.5 h-3.5 text-slate-500" />
            Resolución original sin reescalado
          </span>
          <span>Presiona Esc o haz clic fuera para cerrar</span>
        </div>
      </div>
    </div>
  );
};
