import React from "react";
import { Image as ImageIcon, ScrollText, Star, Zap } from "lucide-react";
import { AudioMetadata } from "../../types";
import { FormatBadge } from "../../components/FormatBadge";
import { getCamelotColor } from "./camelotColors";
import { formatMultiValue } from "../../lib/multiValue";
import { formatRatingValue } from "../../lib/rating";

/** Guion único y uniforme para cualquier campo vacío de la tabla. */
export const EMPTY_CELL_SYMBOL = "–";

/** Placeholder normalizado para celdas sin dato (mismo glifo, tamaño y color en todas las columnas). */
export const EmptyCell: React.FC<{ title?: string }> = ({ title = "Sin dato" }) => (
  <span
    data-empty-cell="true"
    className="font-mono text-[11px] leading-none text-slate-500 dark:text-slate-400 select-none"
    title={title}
    aria-label={title}
  >
    {EMPTY_CELL_SYMBOL}
  </span>
);

/** Bandera booleana: "Sí" cuando está marcada en los metadatos; guion normalizado cuando no. */
function renderBooleanFlag(value: boolean | undefined, label: string): React.ReactNode {
  if (!value) return <EmptyCell title={`${label}: no marcado`} />;
  return (
    <span
      title={`${label}: Sí`}
      aria-label={`${label}: Sí`}
      className="inline-flex items-center justify-center rounded px-1.5 py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 font-mono text-[10px] font-bold leading-none"
    >
      Sí
    </span>
  );
}

function getEnergyBadgeStyle(level: number): string {
  if (level <= 3) {
    return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40";
  }
  if (level <= 5) {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40";
  }
  if (level <= 7) {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40";
  }
  return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40";
}

export interface ColumnDef {
  key: keyof AudioMetadata | "selection" | "index" | "actions";
  label: string;
  defaultWidth: number;
  minWidth?: number;
  headerAlign?: "left" | "center" | "right";
  renderCell: (
    track: AudioMetadata,
    index: number,
    extra?: {
      isRenaming?: boolean;
      renameValue?: string;
      renameError?: string | null;
      onRenameChange?: (val: string) => void;
      onRenameKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
      onRenameBlur?: () => void;
      renameInputRef?: React.RefObject<HTMLInputElement>;
      onFilenameClick?: (e: React.MouseEvent) => void;
      isPlaying?: boolean;
      isSelected?: boolean;
    }
  ) => React.ReactNode;
}

export const columns: ColumnDef[] = [
  {
    key: "filename",
    label: "Archivo",
    defaultWidth: 220,
    minWidth: 110,
    renderCell: (track, _idx, extra) => {
      // Icono de carátula: ámbar enjoyado cuando existe, o espacio reservado
      const coverIcon = track.has_cover ? (
        <span title="Contiene carátula incrustada" className="flex-shrink-0 flex items-center">
          <ImageIcon className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20 drop-shadow-[0_0_4px_rgba(245,158,11,0.5)]" />
        </span>
      ) : (
        <span className="w-3.5 h-3.5 flex-shrink-0" />
      );

      // Icono de letra: cian/sky enjoyado cuando contiene letra incrustada
      const hasLyrics = Boolean(
        track.has_lyrics || (track.lyrics && track.lyrics.trim().length > 0)
      );
      const lyricsIcon = hasLyrics ? (
        <span title="Contiene letra incrustada en metadatos (USLT/SYLT/LRC)" className="flex-shrink-0 flex items-center">
          <ScrollText className="w-3.5 h-3.5 text-sky-400 fill-sky-400/20 drop-shadow-[0_0_4px_rgba(56,189,248,0.6)]" />
        </span>
      ) : (
        <span className="w-3.5 h-3.5 flex-shrink-0" />
      );

      if (extra?.isRenaming) {
        return (
          <div className="pr-2 w-full flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1 flex-shrink-0">
              {coverIcon}
              {lyricsIcon}
            </div>
            <input
              ref={extra.renameInputRef}
              type="text"
              value={extra.renameValue ?? track.filename}
              onChange={(e) => extra.onRenameChange?.(e.target.value)}
              onKeyDown={extra.onRenameKeyDown}
              onBlur={extra.onRenameBlur}
              className={`w-full ${
                extra.renameError
                  ? "bg-red-950/80 text-red-200 ring-1 ring-red-500 shadow-red-500/30"
                  : "bg-black/90 text-emerald-200 ring-1 ring-emerald-500 shadow-[0_0_12px_rgba(52,211,153,0.3)]"
              } rounded-md px-2 py-0.5 text-xs font-mono outline-none`}
              title={extra.renameError ?? "Presiona Enter para renombrar o Escape para cancelar"}
              autoFocus
            />
          </div>
        );
      }
      return (
        <div
          onClick={(e) => extra?.onFilenameClick?.(e)}
          className="truncate text-slate-700 dark:text-slate-300 font-mono text-[11px] pr-2 select-text hover:text-slate-900 dark:hover:text-white cursor-text flex items-center gap-1.5"
          title={`${track.filename} (Clic pausado para renombrar)`}
        >
          {coverIcon}
          {lyricsIcon}
          {track.filename ? (
            <span className="truncate">{track.filename}</span>
          ) : (
            <EmptyCell title="Sin nombre de archivo" />
          )}
        </div>
      );
    },
  },
  {
    key: "album_artist",
    label: "Cantante",
    defaultWidth: 150,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-sky-700 dark:text-sky-400 font-sans text-xs font-medium" title={track.album_artist}>
        {formatMultiValue(track.album_artist) || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "artist",
    label: "Grupo",
    defaultWidth: 170,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-800 dark:text-slate-200 font-medium font-sans text-xs">
        {track.artist || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "title",
    label: "Título",
    defaultWidth: 200,
    minWidth: 90,
    renderCell: (track, _idx, extra) => {
      const isPlaying = extra?.isPlaying;
      return (
        <div
          className={`truncate pr-2 font-sans text-xs tracking-[-0.015em] ${
            isPlaying ? "text-emerald-600 dark:text-emerald-400 font-semibold" : "text-slate-900 dark:text-slate-50 font-semibold"
          }`}
        >
          {track.title || <EmptyCell />}
        </div>
      );
    },
  },
  {
    key: "album",
    label: "Álbum",
    defaultWidth: 170,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-teal-700 dark:text-teal-300 font-sans text-xs font-medium" title={track.album}>
        {track.album || <EmptyCell />}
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
      <div className="text-center font-mono text-slate-600 dark:text-slate-400 text-[11px] tabular-nums">
        {track.track_number ? (
          track.total_tracks ? `${track.track_number}/${track.total_tracks}` : track.track_number
        ) : (
          <EmptyCell />
        )}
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
      <div className="text-center font-mono text-slate-600 dark:text-slate-400 text-[11px] tabular-nums">
        {track.year ? track.year : <EmptyCell />}
      </div>
    ),
  },
  {
    key: "genre",
    label: "Género",
    defaultWidth: 110,
    minWidth: 60,
    renderCell: (track) => (
      <div className="truncate pr-2">
        {track.genre ? (
          <span className="rounded px-1.5 py-0.5 bg-purple-100 dark:bg-purple-400/10 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-400/25 font-sans text-[10.5px] font-semibold">
            {formatMultiValue(track.genre)}
          </span>
        ) : (
          <EmptyCell />
        )}
      </div>
    ),
  },
  {
    key: "composer",
    label: "Compositor",
    defaultWidth: 140,
    minWidth: 70,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-600 dark:text-slate-400 text-[11px]" title={track.composer}>
        {formatMultiValue(track.composer) || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "conductor",
    label: "Director",
    defaultWidth: 150,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-700 dark:text-slate-300 text-xs" title={track.conductor}>
        {formatMultiValue(track.conductor) || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "catalog_number",
    label: "Catálogo",
    defaultWidth: 110,
    minWidth: 70,
    renderCell: (track) => (
      <div className="truncate pr-2 font-mono text-amber-800 dark:text-amber-400/90 text-[11px] font-semibold">
        {track.catalog_number || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "publisher",
    label: "Sello",
    defaultWidth: 130,
    minWidth: 70,
    renderCell: (track) => (
      <div className="truncate pr-2 text-orange-700 dark:text-orange-400 font-semibold font-sans text-xs" title={track.publisher}>
        {formatMultiValue(track.publisher) || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "bpm",
    label: "BPM",
    defaultWidth: 75,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        {track.bpm ? (
          <span className="font-mono text-[11px] font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {track.bpm.toFixed(1)}
          </span>
        ) : (
          <EmptyCell />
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
    renderCell: (track) => {
      const camelot = getCamelotColor(track.initial_key);
      return (
        <div className="text-center font-mono">
          {track.initial_key ? (
            camelot ? (
              <span
                style={{
                  color: camelot.text,
                  backgroundColor: camelot.bg,
                  borderColor: camelot.border,
                  boxShadow: `0 0 8px ${camelot.glow}`,
                }}
                className="inline-block rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums border"
              >
                {track.initial_key}
              </span>
            ) : (
              <span className="inline-block rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums bg-sky-400/10 text-sky-400 border border-sky-400/25">
                {track.initial_key}
              </span>
            )
          ) : (
            <EmptyCell />
          )}
        </div>
      );
    },
  },
  {
    key: "energy_level",
    label: "Energía",
    defaultWidth: 72,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        {track.energy_level ? (
          <span
            title={`Nivel de energía: ${track.energy_level}/10 (Etiqueta EnergyLevel)`}
            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums border ${getEnergyBadgeStyle(track.energy_level)}`}
          >
            <Zap className="w-2.5 h-2.5 fill-current" />
            <span>{track.energy_level}</span>
          </span>
        ) : (
          <EmptyCell />
        )}
      </div>
    ),
  },
  {
    key: "rating",
    label: "Estrellas",
    defaultWidth: 84,
    minWidth: 68,
    headerAlign: "center",
    renderCell: (track) => {
      const ratingText = formatRatingValue(track.rating);
      const hasRating = ratingText.length > 0;
      return (
        <div className="text-center font-mono">
          {hasRating ? (
            <span
              title={`Clasificación: ${ratingText} de 5 estrellas`}
              aria-label={`${ratingText} de 5 estrellas`}
              className="inline-flex items-center justify-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30"
            >
              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span>{ratingText}</span>
            </span>
          ) : (
            <EmptyCell />
          )}
        </div>
      );
    },
  },
  {
    key: "format",
    label: "Extensión",
    defaultWidth: 75,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        {track.format ? (
          <FormatBadge format={track.format} bitrateKbps={track.bitrate_kbps} size="xs" />
        ) : (
          <EmptyCell />
        )}
      </div>
    ),
  },
  {
    key: "lyrics",
    label: "Letra",
    defaultWidth: 70,
    minWidth: 50,
    headerAlign: "center",
    renderCell: (track) => {
      const hasLyrics = Boolean(
        track.has_lyrics || (track.lyrics && track.lyrics.trim().length > 0)
      );
      return (
        <div className="text-center font-mono">
          {hasLyrics ? (
            <span
              title={track.lyrics ? `${track.lyrics.slice(0, 120)}...` : "Letra incrustada"}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-100 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-500/40 text-sky-800 dark:text-sky-300 shadow-sm"
            >
              <ScrollText className="w-3 h-3 text-sky-400" />
              <span>LRC</span>
            </span>
          ) : (
            <EmptyCell />
          )}
        </div>
      );
    },
  },
  {
    key: "comment",
    label: "Comentario",
    defaultWidth: 180,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-slate-500 text-[11px]" title={track.comment}>
        {track.comment || <EmptyCell />}
      </div>
    ),
  },
  // Columnas Fonográficas Avanzadas (Kumbia Sound)
  {
    key: "release_format",
    label: "Formato",
    defaultWidth: 70,
    minWidth: 50,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        {track.release_format ? (
          <span className="rounded px-1.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-bold text-[10.5px]">
            {track.release_format}
          </span>
        ) : (
          <EmptyCell />
        )}
      </div>
    ),
  },
  {
    key: "physical_side",
    label: "Lado",
    defaultWidth: 55,
    minWidth: 45,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono font-bold text-xs text-sky-600 dark:text-sky-400">
        {track.physical_side || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "is_compilation",
    label: "Recopilatorio",
    defaultWidth: 132,
    minWidth: 78,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center">{renderBooleanFlag(track.is_compilation, "Recopilatorio")}</div>
    ),
  },
  {
    key: "is_various_artists",
    label: "Varios Artistas",
    defaultWidth: 136,
    minWidth: 82,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center">{renderBooleanFlag(track.is_various_artists, "Varios Artistas")}</div>
    ),
  },
  {
    key: "is_split_release",
    label: "Disco Split",
    defaultWidth: 118,
    minWidth: 72,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center">{renderBooleanFlag(track.is_split_release, "Disco Split")}</div>
    ),
  },
  {
    key: "is_reissue",
    label: "Reedición",
    defaultWidth: 112,
    minWidth: 68,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center">{renderBooleanFlag(track.is_reissue, "Reedición")}</div>
    ),
  },
  {
    key: "is_medley",
    label: "Mosaico",
    defaultWidth: 106,
    minWidth: 65,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center">{renderBooleanFlag(track.is_medley, "Mosaico")}</div>
    ),
  },
  {
    key: "is_unreleased_recording",
    label: "Grabación inédita",
    defaultWidth: 162,
    minWidth: 92,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center">
        {renderBooleanFlag(track.is_unreleased_recording, "Grabación inédita")}
      </div>
    ),
  },
  {
    key: "origin_45_catalog",
    label: "Catálogo de referencia",
    defaultWidth: 190,
    minWidth: 100,
    renderCell: (track) => {
      // Solo aplica cuando la grabación no es inédita; si lo es o falta el
      // código, se muestra el guion vacío normalizado.
      const val = track.is_unreleased_recording
        ? ""
        : (track.origin_45_catalog || "").trim();
      return (
        <div className="truncate pr-2 font-mono text-amber-800 dark:text-amber-400/90 text-[11px] font-semibold" title={val || undefined}>
          {val || <EmptyCell />}
        </div>
      );
    },
  },
  {
    key: "vocal_lead",
    label: "Voz",
    defaultWidth: 120,
    minWidth: 70,
    renderCell: (track) => {
      const val = track.album_artist || track.vocal_lead;
      return (
        <div className="truncate pr-2 text-xs text-slate-700 dark:text-slate-300" title={val}>
          {val ? (
            val.toLowerCase() === "instrumental" ? (
              <span className="text-amber-500 font-semibold italic">Instrumental</span>
            ) : (
              <span>{formatMultiValue(val)}</span>
            )
          ) : (
            <EmptyCell />
          )}
        </div>
      );
    },
  },
  {
    key: "real_composer",
    label: "Compositor Real",
    defaultWidth: 150,
    minWidth: 80,
    renderCell: (track) => {
      const val = track.real_composer || track.composer;
      return (
        <div className="truncate pr-2 text-xs text-slate-700 dark:text-slate-300" title={val}>
          {formatMultiValue(val) || <EmptyCell />}
        </div>
      );
    },
  },
  {
    key: "support_credit",
    label: "Crédito Soporte",
    defaultWidth: 140,
    minWidth: 80,
    renderCell: (track) => {
      const val = track.support_credit || track.composer;
      return (
        <div className="truncate pr-2 text-xs text-slate-500" title={val}>
          {formatMultiValue(val) || <EmptyCell />}
        </div>
      );
    },
  },
  {
    key: "agent_notes",
    label: "Notas IA",
    defaultWidth: 160,
    minWidth: 80,
    renderCell: (track) => (
      <div className="truncate pr-2 text-[11px] text-teal-600 dark:text-teal-400 font-mono" title={track.agent_notes}>
        {track.agent_notes || <EmptyCell />}
      </div>
    ),
  },
];

/**
 * Mueve `sourceKey` a la posición de `targetKey` en el orden de columnas.
 * Devuelve una copia; si alguna clave falta o son la misma, devuelve el
 * orden sin cambios.
 */
export function moveColumnKey(
  order: readonly string[],
  sourceKey: string,
  targetKey: string
): string[] {
  const next = [...order];
  const sourceIdx = next.indexOf(sourceKey);
  const targetIdx = next.indexOf(targetKey);
  if (sourceIdx === -1 || targetIdx === -1 || sourceIdx === targetIdx) {
    return next;
  }
  next.splice(sourceIdx, 1);
  next.splice(targetIdx, 0, sourceKey);
  return next;
}

export const DEFAULT_COLUMN_KEYS = columns.map((c) => String(c.key));

/** Columnas de metadatos avanzados añadidas en la migración de visibilidad v1. */
export const ADVANCED_FLAG_COLUMN_KEYS = [
  "is_compilation",
  "is_various_artists",
  "is_split_release",
  "is_reissue",
  "is_medley",
  "is_unreleased_recording",
  "origin_45_catalog",
] as const;

export const DEFAULT_COLUMN_WIDTHS: Record<string, number> = columns.reduce(
  (acc, col) => {
    acc[String(col.key)] = col.defaultWidth;
    return acc;
  },
  {} as Record<string, number>
);
