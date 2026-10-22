import React from "react";
import { Activity, Image as ImageIcon } from "lucide-react";
import { AudioMetadata } from "../../types";

export interface ColumnDef {
  key: keyof AudioMetadata | "selection" | "index" | "actions";
  label: string;
  width: string;
  headerAlign?: "left" | "center" | "right";
  renderCell: (track: AudioMetadata, index: number, isAnalyzing?: boolean) => React.ReactNode;
}

export const columns: ColumnDef[] = [
  {
    key: "index",
    label: "#",
    width: "44px",
    headerAlign: "center",
    renderCell: (track, index) => (
      <span className="text-center font-mono text-studio-textMuted text-[11px] block">
        {track.track_number || index + 1}
      </span>
    ),
  },
  {
    key: "title",
    label: "Título",
    width: "1.6fr",
    renderCell: (track) => (
      <div className="truncate pr-2 font-medium flex items-center gap-1.5 text-slate-200">
        {track.has_cover && <ImageIcon className="w-3 h-3 text-studio-textMuted flex-shrink-0" />}
        <span className="truncate">{track.title || <span className="text-slate-600 italic">Sin título</span>}</span>
      </div>
    ),
  },
  {
    key: "artist",
    label: "Artista",
    width: "1.3fr",
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-300">
        {track.artist || <span className="text-slate-600 italic">Desconocido</span>}
      </div>
    ),
  },
  {
    key: "album",
    label: "Álbum",
    width: "1.2fr",
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-400">
        {track.album || <span className="text-slate-600 italic">-</span>}
      </div>
    ),
  },
  {
    key: "bpm",
    label: "BPM",
    width: "75px",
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
    width: "75px",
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
    key: "genre",
    label: "Género",
    width: "100px",
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-400 text-[11px]">{track.genre || "-"}</div>
    ),
  },
  {
    key: "year",
    label: "Año",
    width: "60px",
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono text-slate-400 text-[11px]">{track.year || "-"}</div>
    ),
  },
  {
    key: "format",
    label: "Formato",
    width: "65px",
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
    key: "filename",
    label: "Archivo",
    width: "1.4fr",
    renderCell: (track) => (
      <div className="truncate text-slate-500 font-mono text-[11px]" title={track.filename}>
        {track.filename}
      </div>
    ),
  },
];
