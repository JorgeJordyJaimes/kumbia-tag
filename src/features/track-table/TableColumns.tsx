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
      className="inline-flex items-center justify-center rounded-md px-1.5 py-[2px] bg-emerald-500/[0.10] text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-500/20 dark:ring-emerald-400/15 font-mono text-[10px] font-semibold leading-none"
    >
      Sí
    </span>
  );
}

function getEnergyBadgeStyle(level: number): string {
  if (level <= 3) {
    return "bg-sky-500/[0.10] text-sky-700 dark:text-sky-300 ring-sky-500/20 dark:ring-sky-400/15";
  }
  if (level <= 5) {
    return "bg-emerald-500/[0.10] text-emerald-700 dark:text-emerald-300 ring-emerald-500/20 dark:ring-emerald-400/15";
  }
  if (level <= 7) {
    return "bg-amber-500/[0.10] text-amber-700 dark:text-amber-300 ring-amber-500/20 dark:ring-amber-400/15";
  }
  return "bg-rose-500/[0.10] text-rose-700 dark:text-rose-300 ring-rose-500/20 dark:ring-rose-400/15";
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
          <ImageIcon className="w-3.5 h-3.5 text-amber-500/80 dark:text-amber-300/75 fill-amber-400/15" />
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
          <ScrollText className="w-3.5 h-3.5 text-sky-600/80 dark:text-sky-300/75 fill-sky-400/10" />
        </span>
      ) : (
        <span className="w-3.5 h-3.5 flex-shrink-0" />
      );

      if (extra?.isRenaming) {
        return (
          <div className="w-full flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1 flex-shrink-0 opacity-80">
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
              className={`kt-cell-editor-input ${
                extra.renameError ? "kt-cell-editor-input--error" : ""
              }`}
              title={extra.renameError ?? "Presiona Enter para renombrar o Escape para cancelar"}
              aria-invalid={extra.renameError ? true : undefined}
              autoFocus
            />
          </div>
        );
      }
      return (
        <div
          onClick={(e) => extra?.onFilenameClick?.(e)}
          className="truncate text-slate-700 dark:text-slate-300 font-mono text-[11px] select-text hover:text-slate-900 dark:hover:text-white cursor-text flex items-center gap-1.5"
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
      <div className="truncate text-slate-700 dark:text-slate-300 font-sans text-xs font-medium" title={track.album_artist}>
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
      <div className="truncate text-slate-800 dark:text-slate-200 font-sans text-xs font-medium">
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
          className={`truncate font-sans text-xs tracking-[-0.01em] ${
            isPlaying ? "text-emerald-700 dark:text-emerald-300 font-semibold" : "text-slate-900 dark:text-slate-50 font-semibold"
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
      <div className="truncate text-slate-700 dark:text-slate-300 font-sans text-xs" title={track.album}>
        {track.album || <EmptyCell />}
      </div>
    ),
  },
  {
    key: "track_number",
    label: "Pista",
    defaultWidth: 68,
    minWidth: 50,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono text-slate-500 dark:text-slate-400 text-[11px] tabular-nums">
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
    defaultWidth: 68,
    minWidth: 50,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono text-slate-500 dark:text-slate-400 text-[11px] tabular-nums">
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
      <div className="truncate">
        {track.genre ? (
          <span className="inline-block max-w-full truncate rounded-md px-1.5 py-[2px] bg-purple-500/[0.08] dark:bg-purple-400/[0.08] text-purple-700 dark:text-purple-300 ring-1 ring-inset ring-purple-500/15 dark:ring-purple-400/15 font-sans text-[10.5px] font-medium leading-none align-middle">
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
      <div className="truncate text-slate-500 dark:text-slate-400 text-[11px]" title={track.composer}>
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
      <div className="truncate text-slate-700 dark:text-slate-300 text-xs" title={track.conductor}>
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
      <div className="truncate font-mono text-amber-700 dark:text-amber-300/85 text-[11px] font-medium tracking-[0.01em]">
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
      <div className="truncate text-slate-700 dark:text-slate-300 font-sans text-xs font-medium" title={track.publisher}>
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
          <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-800 dark:text-slate-100">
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
                }}
                className="inline-block rounded-md px-1.5 py-[2px] font-mono text-[10px] font-semibold tabular-nums border leading-none"
              >
                {track.initial_key}
              </span>
            ) : (
              <span className="inline-block rounded-md px-1.5 py-[2px] font-mono text-[10px] font-semibold tabular-nums leading-none bg-slate-500/[0.08] text-slate-700 dark:text-slate-300 ring-1 ring-inset ring-slate-500/15 dark:ring-slate-400/15">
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
    defaultWidth: 84,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        {track.energy_level ? (
          <span
            title={`Nivel de energía: ${track.energy_level}/10 (Etiqueta EnergyLevel)`}
            className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-[2px] font-mono text-[10px] font-semibold tabular-nums leading-none ring-1 ring-inset ${getEnergyBadgeStyle(track.energy_level)}`}
          >
            <Zap className="w-2.5 h-2.5 opacity-85" />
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
    defaultWidth: 96,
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
              className="inline-flex items-center justify-center gap-0.5 rounded-md px-1.5 py-[2px] text-[10.5px] font-semibold tabular-nums leading-none text-amber-700 dark:text-amber-300 bg-amber-500/[0.10] ring-1 ring-inset ring-amber-500/20 dark:ring-amber-400/15"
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
    defaultWidth: 98,
    minWidth: 55,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        {track.format ? (
          <FormatBadge
            format={track.format}
            bitrateKbps={track.bitrate_kbps}
            size="xs"
            className="kt-format-badge"
          />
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
              className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded-md text-[10px] font-medium leading-none bg-sky-500/[0.08] dark:bg-sky-400/[0.08] text-sky-700 dark:text-sky-300 ring-1 ring-inset ring-sky-500/15 dark:ring-sky-400/15"
            >
              <ScrollText className="w-3 h-3 text-sky-500/80 dark:text-sky-300/80" />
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
      <div className="truncate text-slate-500 dark:text-slate-400 text-[11px]" title={track.comment}>
        {track.comment || <EmptyCell />}
      </div>
    ),
  },
  // Columnas Fonográficas Avanzadas (Kumbia Sound)
  {
    key: "release_format",
    label: "Formato",
    defaultWidth: 88,
    minWidth: 50,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono">
        {track.release_format ? (
          <span className="inline-block rounded-md px-1.5 py-[2px] bg-emerald-500/[0.09] dark:bg-emerald-400/[0.08] text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-500/20 dark:ring-emerald-400/15 font-mono text-[10px] font-semibold leading-none">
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
    defaultWidth: 68,
    minWidth: 45,
    headerAlign: "center",
    renderCell: (track) => (
      <div className="text-center font-mono font-semibold text-[11px] text-slate-700 dark:text-slate-200">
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
        <div className="truncate font-mono text-amber-700 dark:text-amber-300/85 text-[11px] font-medium tracking-[0.01em]" title={val || undefined}>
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
        <div className="truncate text-xs text-slate-700 dark:text-slate-300" title={val}>
          {val ? (
            val.toLowerCase() === "instrumental" ? (
              <span className="text-amber-700 dark:text-amber-300/85 font-medium italic">Instrumental</span>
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
        <div className="truncate text-xs text-slate-700 dark:text-slate-300" title={val}>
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
        <div className="truncate text-xs text-slate-500 dark:text-slate-400" title={val}>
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
      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400 font-mono" title={track.agent_notes}>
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
