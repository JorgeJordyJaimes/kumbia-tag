import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronUp, ChevronDown, Folder } from "lucide-react";

interface MotherFolderItem {
  id: string;
  name: string;
  virtualIndex: number;
  audioCount: number;
}

interface FolderQuickScrubberProps {
  virtualItems: Array<{
    type: string;
    id: string;
    motherPath?: string;
    displayName?: string;
    audioCount?: number;
  }>;
  onScrollToIndex: (index: number) => void;
  scrollElement: HTMLDivElement | null;
}

export const FolderQuickScrubber: React.FC<FolderQuickScrubberProps> = ({
  virtualItems,
  onScrollToIndex,
  scrollElement,
}) => {
  const railRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredFolder, setHoveredFolder] = useState<{
    name: string;
    audioCount: number;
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
        });
      }
    });
    return list;
  }, [virtualItems]);

  // Track scroll position to update slider thumb
  useEffect(() => {
    if (!scrollElement) return;

    const onScroll = () => {
      const maxScroll = scrollElement.scrollHeight - scrollElement.clientHeight;
      if (maxScroll > 0) {
        setScrollProgress(Math.min(1, Math.max(0, scrollElement.scrollTop / maxScroll)));
      }
    };

    scrollElement.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => scrollElement.removeEventListener("scroll", onScroll);
  }, [scrollElement]);

  const scrollToFolderFromY = (clientY: number) => {
    if (!railRef.current || motherFolders.length === 0) return;
    const rect = railRef.current.getBoundingClientRect();
    const relativeY = Math.max(0, Math.min(clientY - rect.top, rect.height));
    const ratio = rect.height > 0 ? relativeY / rect.height : 0;
    const targetFolderIndex = Math.min(
      motherFolders.length - 1,
      Math.floor(ratio * motherFolders.length)
    );
    const folder = motherFolders[targetFolderIndex];
    if (folder) {
      onScrollToIndex(folder.virtualIndex);
      setHoveredFolder({
        name: folder.name,
        audioCount: folder.audioCount,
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
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging || motherFolders.length === 0) return;
    if (!railRef.current) return;
    const rect = railRef.current.getBoundingClientRect();
    const relativeY = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    const ratio = rect.height > 0 ? relativeY / rect.height : 0;
    const targetFolderIndex = Math.min(
      motherFolders.length - 1,
      Math.floor(ratio * motherFolders.length)
    );
    const folder = motherFolders[targetFolderIndex];
    if (folder) {
      setHoveredFolder({
        name: folder.name,
        audioCount: folder.audioCount,
        clientY: e.clientY,
      });
    }
  };

  const handleMouseLeave = () => {
    if (!isDragging) {
      setHoveredFolder(null);
    }
  };

  if (motherFolders.length <= 1) return null;

  return (
    <div
      className="w-7 bg-[#071318] border-l border-teal-500/30 flex flex-col items-center py-1 select-none relative z-30 flex-shrink-0"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Scroll to top button */}
      <button
        type="button"
        onClick={() => {
          if (motherFolders[0]) onScrollToIndex(motherFolders[0].virtualIndex);
        }}
        className="w-5 h-5 flex items-center justify-center text-teal-400 hover:text-white hover:bg-teal-950/80 rounded transition-colors"
        title="Ir al inicio"
      >
        <ChevronUp className="w-3.5 h-3.5" />
      </button>

      {/* Scrub Rail Track */}
      <div
        ref={railRef}
        onMouseDown={handleMouseDown}
        className="flex-1 w-full flex items-center justify-center cursor-pointer py-1 relative group"
        title="Deslizar para saltar rápidamente entre carpetas"
      >
        {/* Track Line */}
        <div className="w-1.5 h-full bg-teal-950/70 rounded-full border border-teal-500/20 group-hover:border-teal-400/50 transition-colors relative">
          {/* Thumb Indicator */}
          <div
            style={{
              top: `${scrollProgress * 92}%`,
            }}
            className="absolute left-1/2 -translate-x-1/2 w-3.5 h-4 bg-emerald-400 hover:bg-emerald-300 rounded shadow-md shadow-emerald-500/40 cursor-grab active:cursor-grabbing border border-white/60 transition-all duration-75 flex items-center justify-center"
          >
            <div className="w-1.5 h-0.5 bg-teal-950 rounded-full" />
          </div>
        </div>
      </div>

      {/* Scroll to bottom button */}
      <button
        type="button"
        onClick={() => {
          const last = motherFolders[motherFolders.length - 1];
          if (last) onScrollToIndex(last.virtualIndex);
        }}
        className="w-5 h-5 flex items-center justify-center text-teal-400 hover:text-white hover:bg-teal-950/80 rounded transition-colors"
        title="Ir al final"
      >
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {/* Floating Preview Tooltip Pill */}
      {hoveredFolder && (
        <div
          style={{
            top: `${Math.max(10, hoveredFolder.clientY - 16)}px`,
          }}
          className="fixed right-10 z-50 bg-[#091b22] text-teal-100 border border-emerald-400/80 rounded-md px-3 py-1.5 shadow-2xl shadow-black pointer-events-none flex items-center gap-2 text-xs font-mono whitespace-nowrap animate-in fade-in zoom-in-95 duration-75"
        >
          <Folder className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="font-bold text-white max-w-xs truncate">{hoveredFolder.name}</span>
          <span className="text-teal-400/60">•</span>
          <span className="text-emerald-300 font-semibold text-[11px]">
            {hoveredFolder.audioCount} temas
          </span>
        </div>
      )}
    </div>
  );
};
