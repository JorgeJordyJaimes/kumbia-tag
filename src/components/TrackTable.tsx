import React, { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { AudioMetadata } from "../types";
import { Activity, Image as ImageIcon } from "lucide-react";

interface TrackTableProps {
  tracks: AudioMetadata[];
  selectedPaths: Set<string>;
  onToggleSelect: (path: string, isShift: boolean, isCtrl: boolean) => void;
  onSelectAll: (all: boolean) => void;
  analyzingPaths: Set<string>;
  onRowDoubleClick?: (track: AudioMetadata) => void;
}

export const TrackTable: React.FC<TrackTableProps> = ({
  tracks,
  selectedPaths,
  onToggleSelect,
  onSelectAll,
  analyzingPaths,
  onRowDoubleClick,
}) => {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: tracks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36, // Row height: 36px
    overscan: 20,
  });

  const allSelected = tracks.length > 0 && selectedPaths.size === tracks.length;
  const someSelected = selectedPaths.size > 0 && !allSelected;

  return (
    <div className="flex-1 flex flex-col h-full bg-studio-bg overflow-hidden select-none">
      {/* Table Header */}
      <div className="grid grid-cols-[38px_44px_1.5fr_1.2fr_1.2fr_75px_75px_100px_60px_65px_1.5fr] bg-studio-card border-b border-studio-border text-xs text-studio-textMuted font-mono px-2 py-2 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={allSelected}
            ref={(input) => {
              if (input) input.indeterminate = someSelected;
            }}
            onChange={(e) => onSelectAll(e.target.checked)}
            className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-emerald-500 cursor-pointer"
          />
        </div>
        <div className="text-center font-bold">#</div>
        <div className="truncate font-sans font-semibold text-slate-300">Título</div>
        <div className="truncate font-sans font-semibold text-slate-300">Artista</div>
        <div className="truncate font-sans font-semibold text-slate-300">Álbum</div>
        <div className="text-center text-emerald-400 font-bold">BPM</div>
        <div className="text-center text-sky-400 font-bold">Key</div>
        <div className="truncate">Género</div>
        <div className="text-center">Año</div>
        <div className="text-center">Formato</div>
        <div className="truncate">Nombre de Archivo</div>
      </div>

      {/* Table Body (Virtualized) */}
      <div
        ref={parentRef}
        className="flex-1 overflow-y-auto overflow-x-hidden relative"
      >
        {tracks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-studio-textMuted text-xs gap-2">
            <p>No hay pistas en la lista.</p>
            <p className="text-[11px] text-slate-500 font-mono">Selecciona una carpeta en el panel izquierdo para cargar archivos de audio.</p>
          </div>
        ) : (
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const track = tracks[virtualRow.index];
              const isSelected = selectedPaths.has(track.path);
              const isAnalyzing = analyzingPaths.has(track.path);

              return (
                <div
                  key={track.path}
                  onClick={(e) => onToggleSelect(track.path, e.shiftKey, e.ctrlKey || e.metaKey)}
                  onDoubleClick={() => onRowDoubleClick && onRowDoubleClick(track)}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className={`grid grid-cols-[38px_44px_1.5fr_1.2fr_1.2fr_75px_75px_100px_60px_65px_1.5fr] items-center px-2 text-xs border-b border-studio-border/50 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-emerald-500/15 border-emerald-500/30 text-white"
                      : virtualRow.index % 2 === 0
                      ? "bg-studio-bg hover:bg-studio-hover"
                      : "bg-studio-card/30 hover:bg-studio-hover"
                  }`}
                >
                  {/* Checkbox */}
                  <div
                    className="flex items-center justify-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(track.path, false, true)}
                      className="w-3.5 h-3.5 rounded bg-studio-bg border-studio-border accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {/* Track Number */}
                  <div className="text-center font-mono text-studio-textMuted text-[11px]">
                    {track.track_number || virtualRow.index + 1}
                  </div>

                  {/* Title */}
                  <div className="truncate pr-2 font-medium flex items-center gap-1.5 text-slate-200">
                    {track.has_cover && (
                      <ImageIcon className="w-3 h-3 text-studio-textMuted flex-shrink-0" />
                    )}
                    <span className="truncate">{track.title || <span className="text-slate-600 italic">Sin título</span>}</span>
                  </div>

                  {/* Artist */}
                  <div className="truncate pr-2 text-slate-300">
                    {track.artist || <span className="text-slate-600 italic">Desconocido</span>}
                  </div>

                  {/* Album */}
                  <div className="truncate pr-2 text-slate-400">
                    {track.album || <span className="text-slate-600 italic">-</span>}
                  </div>

                  {/* BPM Badge */}
                  <div className="text-center font-mono">
                    {isAnalyzing ? (
                      <Activity className="w-3.5 h-3.5 mx-auto text-emerald-400 animate-pulse" />
                    ) : track.bpm ? (
                      <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold">
                        {track.bpm.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-slate-600">-</span>
                    )}
                  </div>

                  {/* Musical Key Badge */}
                  <div className="text-center font-mono">
                    {isAnalyzing ? (
                      <Activity className="w-3.5 h-3.5 mx-auto text-sky-400 animate-pulse" />
                    ) : track.initial_key ? (
                      <span className="inline-block px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/30 text-[11px] font-semibold">
                        {track.initial_key}
                      </span>
                    ) : (
                      <span className="text-slate-600">-</span>
                    )}
                  </div>

                  {/* Genre */}
                  <div className="truncate pr-2 text-slate-400 text-[11px]">
                    {track.genre || "-"}
                  </div>

                  {/* Year */}
                  <div className="text-center font-mono text-slate-400 text-[11px]">
                    {track.year || "-"}
                  </div>

                  {/* Format */}
                  <div className="text-center font-mono">
                    <span className="text-[10px] uppercase px-1 py-0.5 bg-studio-card rounded text-studio-textMuted">
                      {track.format}
                    </span>
                  </div>

                  {/* Filename */}
                  <div className="truncate text-slate-500 font-mono text-[11px]" title={track.filename}>
                    {track.filename}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
