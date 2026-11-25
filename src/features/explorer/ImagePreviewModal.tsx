import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface ImagePreviewModalProps {
  isOpen: boolean;
  src: string | null;
  title: string;
  onClose: () => void;
}

/**
 * Previsualización simple de una imagen local (por ejemplo, el retrato del
 * artista). Cierra con Esc o clic fuera. No modifica nada.
 */
export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  isOpen,
  src,
  title,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !src || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        title="Cerrar (Esc)"
        aria-label="Cerrar previsualización"
        className="absolute right-5 top-5 z-10 rounded-full border border-white/20 bg-slate-900/90 p-2.5 text-white shadow-2xl transition hover:bg-slate-800 active:scale-95"
      >
        <X className="h-5 w-5" />
      </button>

      <figure
        className="flex max-h-full max-w-full flex-col items-center gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src={src}
          alt={title}
          className="max-h-[80vh] max-w-[85vw] rounded-2xl object-contain shadow-2xl ring-1 ring-white/10"
        />
        <figcaption className="font-mono text-xs text-slate-300">
          {title}
        </figcaption>
      </figure>
    </div>,
    document.body
  );
};
