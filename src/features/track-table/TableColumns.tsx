import React from "react";
import { Activity, Image as ImageIcon } from "lucide-react";
import { AudioMetadata } from "../../types";

export interface ColumnDef {
  key: keyof AudioMetadata | "selection" | "index" | "actions";
  label: string;
  defaultWidth: number;
  minWidth?: number;
  headerAlign?: "left" | "center" | "right";
  renderCell: (
    track: AudioMetadata,
    index: number,
    isAnalyzing?: boolean,
    extra?: {
      isRenaming?: boolean;
      renameValue?: string;
      renameError?: string | null;
      onRenameChange?: (val: string) => void;
      onRenameKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
      onRenameBlur?: () => void;
      renameInputRef?: React.RefObject<HTMLInputElement>;
      onFilenameClick?: (e: React.MouseEvent) => void;
    }
  ) => React.ReactNode;
}

export const columns: ColumnDef[] = [
  {
    key: "filename",
    label: "Archivo",
    defaultWidth: 220,
    minWidth: 110,
    renderCell: (track, _idx, _analyzing, extra) => {
      // Cover icon: vibrant contrasting amber when present, blank space when absent
      const coverIcon = track.has_cover ? (
        <span title="Contiene carátula incrustada" className="flex-shrink-0 flex items-center">
          <ImageIcon className="w-3.5 h-3.5 text-amber-400 fill-amber-400/25" />
        </span>
      ) : (
        <span className="w-3.5 h-3.5 flex-shrink-0" />
      );

      if (extra?.isRenaming) {
        return (
          <div className="pr-2 w-full flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {coverIcon}
            <input
              ref={extra.renameInputRef}
              type="text"
              value={extra.renameValue ?? track.filename}
              onChange={(e) => extra.onRenameChange?.(e.target.value)}
              onKeyDown={extra.onRenameKeyDown}
              onBlur={extra.onRenameBlur}
              className={`w-full ${
                extra.renameError
                  ? "bg-red-950/70 text-red-200 border-red-500 shadow-red-500/30"
                  : "bg-[#09161d] text-emerald-200 border-emerald-400 shadow-emerald-500/20"
              } border rounded px-1.5 py-0.5 text-xs font-mono outline-none shadow-md`}
              title={extra.renameError ?? "Presiona Enter para renombrar o Escape para cancelar"}
              autoFocus
            />
          </div>
        );
      }
      return (
        <div
          onClick={(e) => extra?.onFilenameClick?.(e)}
          className="truncate text-slate-300 font-mono text-[11px] pr-2 select-text hover:text-white cursor-text flex items-center gap-1.5"
          title={`${track.filename} (Clic pausado para renombrar)`}
        >
          {coverIcon}
          <span className="truncate">{track.filename}</span>
        </div>
      );
    },
  },
  {
    key: "artist",
    label: "Grupo",
    defaultWidth: 170,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-300">
        {track.artist || <span className="text-slate-600 italic">Desconocido</span>}
      </div>
    ),
  },
  {
    key: "title",
    label: "Título",
    defaultWidth: 200,
    minWidth: 90,
    renderCell: (track) => (
      <div className="truncate pr-2 font-medium text-slate-200">
        {track.title || <span className="text-slate-600 italic">Sin título</span>}
      </div>
    ),
  },
  {
    key: "album",
    label: "Álbum",
    defaultWidth: 170,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-400">
        {track.album || <span className="text-slate-600 italic">-</span>}
      </div>
    ),
  },
  {
    key: "track_number",
    label: "Pista",
    defaultWidth: 65,
    minWidth: 50,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono text-slate-400 text-[11px]">
        {track.track_number ? (
          track.total_tracks ? `${track.track_number}/${track.total_tracks}` : track.track_number
        ) : (
          <span className="text-slate-600">-</span>
        )}
      </div>
    ),
  },
  {
    key: "album_artist",
    label: "Cantante",
    defaultWidth: 140,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-300 text-[11px]" title={track.album_artist}>
        {track.album_artist || <span className="text-slate-600 italic">-</span>}
      </div>
    ),
  },
  {
    key: "year",
    label: "Año",
    defaultWidth: 65,
    minWidth: 50,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono text-slate-400 text-[11px]">{track.year || "-"}</div>
    ),
  },
  {
    key: "genre",
    label: "Género",
    defaultWidth: 110,
    minWidth: 60,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-400 text-[11px]">{track.genre || "-"}</div>
    ),
  },
  {
    key: "composer",
    label: "Compositor",
    defaultWidth: 140,
    minWidth: 70,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-400 text-[11px]" title={track.composer}>
        {track.composer || <span className="text-slate-600 italic">-</span>}
      </div>
    ),
  },
  {
    key: "catalog_number",
    label: "Catálogo",
    defaultWidth: 110,
    minWidth: 70,
    renderCell: (track) => (
      <div className="truncate pr-2 font-mono text-amber-400/90 text-[11px]">
        {track.catalog_number || <span className="text-slate-600 italic">-</span>}
      </div>
    ),
  },
  {
    key: "publisher",
    label: "Sello",
    defaultWidth: 130,
    minWidth: 70,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-400 text-[11px]" title={track.publisher}>
        {track.publisher || <span className="text-slate-600 italic">-</span>}
      </div>
    ),
  },
  {
    key: "bpm",
    label: "BPM",
    defaultWidth: 75,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track, _idx, isAnalyzing) => (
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
    ),
  },
  {
    key: "initial_key",
    label: "Key",
    defaultWidth: 70,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track, _idx, isAnalyzing) => (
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
    ),
  },
  {
    key: "format",
    label: "Formato",
    defaultWidth: 75,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        <span className="text-[10px] uppercase px-1 py-0.5 bg-studio-card rounded text-studio-textMuted border border-studio-border">
          {track.format}
        </span>
      </div>
    ),
  },
  {
    key: "comment",
    label: "Comentario",
    defaultWidth: 180,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-500 text-[11px]" title={track.comment}>
        {track.comment || "-"}
      </div>
    ),
  },
];

export const DEFAULT_COLUMN_KEYS = columns.map((c) => String(c.key));

export const DEFAULT_COLUMN_WIDTHS: Record<string, number> = columns.reduce(
  (acc, col) => {
    acc[String(col.key)] = col.defaultWidth;
    return acc;
  },
  {} as Record<string, number>
);
