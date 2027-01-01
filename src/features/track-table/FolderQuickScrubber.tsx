import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronUp, ChevronDown, Folder, ScrollText, ImageIcon } from "lucide-react";

interface MotherFolderItem {
  id: string;
  name: string;
  virtualIndex: number;
  audioCount: number;
  imageCount: number;
  lyricsCount: number;
}

interface FolderQuickScrubberProps {
  virtualItems: Array<{
    type: string;
    id: string;
    motherPath?: string;
    displayName?: string;
    audioCount?: number;
    imageCount?: number;
    lyricsCount?: number;
  }>;
  onScrollToIndex: (
    index: number,
    align?: "start" | "center" | "end"
  ) => void;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

export const FolderQuickScrubber: React.FC<FolderQuickScrubberProps> = ({
  virtualItems,
  onScrollToIndex,
  scrollRef,
}) => {
  const railRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dragMoveRef = useRef<((event: MouseEvent) => void) | null>(null);
  const dragUpRef = useRef<(() => void) | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredFolder, setHoveredFolder] = useState<{
    name: string;
    audioCount: number;
    imageCount: number;
    lyricsCount: number;
    clientY: number;
  } | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Extract all mother folders with their virtual index
  const motherFolders: MotherFolderItem[] = useMemo(() => {
    const list: MotherFolderItem[] = [];
    virtualItems.forEach((item, idx) => {
      if (item.type === "mother_header") {
        list.push({
          id: item.id,
          name: (item.displayName || "Carpeta").replace(/\\$/, ""),
          virtualIndex: idx,
          audioCount: item.audioCount || 0,
          imageCount: item.imageCount || 0,
          lyricsCount: item.lyricsCount || 0,
        });
      }
    });
    return list;
  }, [virtualItems]);

  // Track scroll position to update slider thumb. Se recalcula también
  // cuando cambia la lista virtual (búsqueda, filtros, plegado) para no
  // quedar desincronizado con el nuevo scrollHeight.
  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (!scrollElement) return;

    const updateProgress = () => {
      const maxScroll = scrollElement.scrollHeight - scrollElement.clientHeight;
      setScrollProgress(
        maxScroll > 0
          ? Math.min(1, Math.max(0, scrollElement.scrollTop / maxScroll))
          : 0
      );
    };

    scrollElement.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
    return () => scrollElement.removeEventListener("scroll", updateProgress);
  }, [scrollRef, virtualItems]);

  // Evitar que un tooltip de carpeta quede obsoleto si la lista cambia.
  useEffect(() => {
    setHoveredFolder(null);
  }, [virtualItems]);

  // Limpiar listeners globales si el componente se desmonta durante un arrastre.
  useEffect(() => {
    return () => {
      if (dragMoveRef.current) {
        window.removeEventListener("mousemove", dragMoveRef.current);
      }
      if (dragUpRef.current) {
        window.removeEventListener("mouseup", dragUpRef.current);
      }
    };
  }, []);

  const getFolderFromY = (clientY: number) => {
    if (!railRef.current || motherFolders.length === 0) return null;
    const rect = railRef.current.getBoundingClientRect();
    const relativeY = Math.max(0, Math.min(clientY - rect.top, rect.height));
    const ratio = rect.height > 0 ? relativeY / rect.height : 0;
    const targetFolderIndex = Math.min(
      motherFolders.length - 1,
      Math.floor(ratio * motherFolders.length)
    );
    return motherFolders[targetFolderIndex] || null;
  };

  const scrollToFolderFromY = (clientY: number) => {
    const folder = getFolderFromY(clientY);
    if (folder) {
      // La carpeta elegida en la barra navegadora debe quedar al inicio
      // (parte superior) de la tabla, no centrada a mitad del listado.
      onScrollToIndex(folder.virtualIndex, "start");
      setHoveredFolder({
        name: folder.name,
        audioCount: folder.audioCount,
        imageCount: folder.imageCount,
        lyricsCount: folder.lyricsCount,
        clientY,
      });
    }
  };

  const previewFolderFromY = (clientY: number) => {
    const folder = getFolderFromY(clientY);
    if (folder) {
      setHoveredFolder({
        name: folder.name,
        audioCount: folder.audioCount,
        imageCount: folder.imageCount,
        lyricsCount: folder.lyricsCount,
        clientY,
      });
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    scrollToFolderFromY(e.clientY);

    const onMouseMove = (moveEvent: MouseEvent) => {
      scrollToFolderFromY(moveEvent.clientY);
    };

    const onMouseUp = () => {
      setIsDragging(false);
      setHoveredFolder(null);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      dragMoveRef.current = null;
      dragUpRef.current = null;
    };

    dragMoveRef.current = onMouseMove;
    dragUpRef.current = onMouseUp;
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleMouseEnter = (e: React.MouseEvent) => {
    previewFolderFromY(e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) {
      previewFolderFromY(e.clientY);
    }
  };

  const handleMouseLeave = () => {
    if (!isDragging) {
      setHoveredFolder(null);
    }
  };

  if (motherFolders.length <= 1) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className="absolute right-1 top-8 bottom-3 w-6 flex flex-col items-center justify-between py-1 z-20 select-none pointer-events-auto"
    >
      {/* Scroll to top button */}
      <button
        type="button"
        onClick={() => {
          if (virtualItems.length > 0) onScrollToIndex(0, "start");
        }}
        className="w-5 h-5 flex items-center justify-center text-teal-600 dark:text-teal-400 hover:text-teal-900 dark:hover:text-white hover:bg-teal-100/60 dark:hover:bg-teal-950/80 rounded transition-colors"
        aria-label="Ir al inicio"
      >
        <ChevronUp className="w-3.5 h-3.5" />
      </button>

      {/* Scrub Rail Track */}
      <div
        ref={railRef}
        onMouseDown={handleMouseDown}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="flex-1 w-full flex items-center justify-center my-1 cursor-pointer group py-2"
        aria-label="Deslizar para saltar rápidamente entre carpetas"
      >
        {/* Track Line */}
        <div className="w-1.5 h-full bg-slate-200 dark:bg-teal-950/70 rounded-full border border-slate-300 dark:border-teal-500/20 group-hover:border-teal-500/50 transition-colors relative">
          {/* Thumb Indicator */}
          <div
            style={{
              top: `${scrollProgress * 92}%`,
            }}
            className="absolute left-1/2 -translate-x-1/2 w-3.5 h-4 bg-emerald-500 hover:bg-emerald-400 dark:bg-emerald-400 dark:hover:bg-emerald-300 rounded shadow-md shadow-emerald-500/30 dark:shadow-emerald-500/40 cursor-grab active:cursor-grabbing border border-white dark:border-white/60 transition-all duration-75 flex items-center justify-center"
          >
            <div className="w-1.5 h-0.5 bg-white dark:bg-teal-950 rounded-full" />
          </div>
        </div>
      </div>

      {/* Scroll to bottom button */}
      <button
        type="button"
        onClick={() => {
          if (virtualItems.length > 0) {
            onScrollToIndex(virtualItems.length - 1, "end");
          }
        }}
        className="w-5 h-5 flex items-center justify-center text-teal-600 dark:text-teal-400 hover:text-teal-900 dark:hover:text-white hover:bg-teal-100/60 dark:hover:bg-teal-950/80 rounded transition-colors"
        aria-label="Ir al final"
      >
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {/* Floating Preview Tooltip Pill. Absolute dentro del contenedor del
          scrubber: un `fixed` se resolvería contra un ancestro transformado
          y la píldora acabaría fuera de pantalla cerca del final del rail. */}
      {hoveredFolder &&
        (() => {
          const containerRect = rootRef.current?.getBoundingClientRect();
          const relativeTop = containerRect
            ? hoveredFolder.clientY - containerRect.top - 16
            : hoveredFolder.clientY - 16;
          const maxTop = containerRect
            ? Math.max(0, containerRect.height - 44)
            : Number.MAX_SAFE_INTEGER;
          return (
            <div
              style={{
                top: `${Math.min(Math.max(relativeTop, 0), maxTop)}px`,
              }}
              className="absolute right-8 z-50 max-w-[min(420px,calc(100vw-80px))] bg-white dark:bg-[#091b22] text-slate-800 dark:text-teal-100 border border-slate-300 dark:border-emerald-400/80 rounded-md px-3 py-1.5 shadow-xl shadow-slate-400/20 dark:shadow-2xl dark:shadow-black pointer-events-none flex items-center gap-2 text-xs font-mono whitespace-nowrap"
            >
          <Folder className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          <span className="font-bold text-slate-900 dark:text-white max-w-[180px] truncate">{hoveredFolder.name}</span>
          <span className="text-slate-400 dark:text-teal-400/60">•</span>
          <span className="text-emerald-700 dark:text-emerald-300 font-semibold text-[11px]">
            {hoveredFolder.audioCount} temas
          </span>
          {hoveredFolder.imageCount > 0 && (
            <>
              <span className="text-slate-400 dark:text-teal-400/60">•</span>
              <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1 text-[11px]">
                <ImageIcon className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                {hoveredFolder.imageCount}
              </span>
            </>
          )}
          {hoveredFolder.lyricsCount > 0 && (
            <>
              <span className="text-slate-400 dark:text-teal-400/60">•</span>
              <span className="text-sky-700 dark:text-sky-300 flex items-center gap-1 text-[11px]">
                <ScrollText className="w-3 h-3 text-sky-500 dark:text-sky-400" />
                {hoveredFolder.lyricsCount}
              </span>
            </>
          )}
            </div>
          );
        })()}
    </div>
  );
};
