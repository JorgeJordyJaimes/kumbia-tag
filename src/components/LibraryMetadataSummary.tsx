import React, { useState } from "react";
import { Image as ImageIcon, ScrollText } from "lucide-react";
import { LYRICS_EXCLUDED_GENRES, type LibraryMetadataStats } from "../lib/libraryMetadataStats";
import {
  LibraryMetadataStatsModal,
  type LibraryMetadataStatsKind,
} from "./LibraryMetadataStatsModal";

interface LibraryMetadataSummaryProps {
  stats: LibraryMetadataStats;
}

type InfoKind = "lyrics" | "cover" | null;

/**
 * Resumen de cobertura de letras e imágenes en la cabecera.
 * Cada indicador muestra el total de pistas con el metadato y, al pasar el
 * cursor o enfocar con el teclado, despliega el detalle rápido. Al hacer clic
 * abre el modal con las estadísticas ampliadas.
 */
export const LibraryMetadataSummary: React.FC<LibraryMetadataSummaryProps> = ({
  stats,
}) => {
  const [openInfo, setOpenInfo] = useState<InfoKind>(null);
  const [expandedInfo, setExpandedInfo] = useState<LibraryMetadataStatsKind | null>(null);
  const total = stats.total;
  const lyricsTotal = stats.lyricsTotal;
  const percent = (count: number, denominator: number = total) =>
    denominator > 0 ? Math.round((count / denominator) * 100) : 0;
  const closeIf = (kind: Exclude<InfoKind, null>) =>
    setOpenInfo((prev) => (prev === kind ? null : prev));
  const openExpanded = (kind: LibraryMetadataStatsKind) => {
    setOpenInfo(null);
    setExpandedInfo(kind);
  };

  const triggerBase =
    "flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 transition-colors focus:outline-none focus-visible:ring-1";
  const cardBase =
    "rounded-lg border border-slate-200 bg-white p-3 text-left font-mono text-[11px] normal-case tracking-normal text-slate-600 shadow-xl dark:border-white/[0.12] dark:bg-[#0B1015] dark:text-slate-300 dark:shadow-[0_16px_40px_rgba(0,0,0,0.85)]";
  const sectionTitle =
    "mb-1.5 font-sans text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";
  const emptyText = "text-[10.5px] text-slate-500 dark:text-slate-400";

  return (
    <>
    <div className="hidden lg:flex items-center gap-1.5">
      <span
        className="mx-0.5 h-3.5 w-px bg-slate-300 dark:bg-white/15"
        aria-hidden="true"
      />

      {/* Letras: total y detalle por género */}
      <div
        className="relative"
        onMouseEnter={() => setOpenInfo("lyrics")}
        onMouseLeave={() => closeIf("lyrics")}
      >
        <button
          type="button"
          aria-label={`Letras: ${stats.withLyrics} de ${lyricsTotal} pistas evaluadas tienen letra`}
          aria-expanded={openInfo === "lyrics"}
          aria-haspopup="dialog"
          onClick={() => openExpanded("lyrics")}
          onFocus={() => setOpenInfo("lyrics")}
          onBlur={() => closeIf("lyrics")}
          className={`${triggerBase} border-sky-500/30 bg-sky-500/10 hover:border-sky-500/55 hover:bg-sky-500/20 focus-visible:ring-sky-400`}
        >
          <ScrollText
            className="h-3 w-3 text-sky-600 dark:text-sky-400"
            aria-hidden="true"
          />
          <span className="font-bold tabular-nums text-sky-700 dark:text-sky-300">
            {stats.withLyrics.toLocaleString()}
          </span>
          <span className="font-sans">con letra</span>
        </button>

        {openInfo === "lyrics" && (
          <div
            role="tooltip"
            className="absolute right-0 top-full z-[70] w-80 max-w-[85vw] pt-2"
          >
            <div className={cardBase}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-sans text-xs font-bold text-slate-800 dark:text-slate-100">
                  <ScrollText
                    className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400"
                    aria-hidden="true"
                  />
                  Letras en la biblioteca
                </span>
                <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-bold tabular-nums text-sky-700 dark:text-sky-300">
                  {percent(stats.withLyrics, lyricsTotal)}%
                </span>
              </div>
              <p className={`mt-1.5 ${emptyText}`}>
                {stats.withLyrics.toLocaleString()} de {lyricsTotal.toLocaleString()} pistas
                evaluadas tienen letra como metadato.
              </p>
              {stats.excludedLyricsTracks > 0 && (
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  Se excluyen {stats.excludedLyricsTracks.toLocaleString()} pista(s) de{" "}
                  {LYRICS_EXCLUDED_GENRES.join(", ")}.
                </p>
              )}

              <div className="mt-2 border-t border-slate-200 pt-2 dark:border-white/[0.08]">
                <div className={sectionTitle}>Géneros con menos letra</div>
                {stats.genresWithLeastLyrics.length === 0 ? (
                  <p className={emptyText}>
                    {lyricsTotal === 0
                      ? "No hay pistas evaluadas."
                      : "Todos los géneros evaluados tienen letra."}
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {stats.genresWithLeastLyrics.map((item) => (
                      <li
                        key={item.genre}
                        className="flex items-center justify-between gap-3"
                      >
                        <span
                          className="truncate text-slate-700 dark:text-slate-200"
                          title={item.genre}
                        >
                          {item.genre}
                        </span>
                        <span className="flex-shrink-0 whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                          <span className="font-bold text-sky-700 dark:text-sky-300">
                            {item.lyricsPercent}%
                          </span>
                          <span className="ml-1">
                            ({item.withLyrics}/{item.total})
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-2 border-t border-slate-200 pt-2 text-[10px] text-sky-700 dark:border-white/[0.08] dark:text-sky-300">
                  Haz clic en el indicador para abrir el análisis completo.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Imágenes: total y detalle por grupo */}
      <div
        className="relative"
        onMouseEnter={() => setOpenInfo("cover")}
        onMouseLeave={() => closeIf("cover")}
      >
        <button
          type="button"
          aria-label={`Imágenes: ${stats.withCover} de ${total} pistas tienen imagen`}
          aria-expanded={openInfo === "cover"}
          aria-haspopup="dialog"
          onClick={() => openExpanded("cover")}
          onFocus={() => setOpenInfo("cover")}
          onBlur={() => closeIf("cover")}
          className={`${triggerBase} border-amber-500/30 bg-amber-500/10 hover:border-amber-500/55 hover:bg-amber-500/20 focus-visible:ring-amber-400`}
        >
          <ImageIcon
            className="h-3 w-3 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <span className="font-bold tabular-nums text-amber-700 dark:text-amber-300">
            {stats.withCover.toLocaleString()}
          </span>
          <span className="font-sans">con imagen</span>
        </button>

        {openInfo === "cover" && (
          <div
            role="tooltip"
            className="absolute right-0 top-full z-[70] w-80 max-w-[85vw] pt-2"
          >
            <div className={cardBase}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-sans text-xs font-bold text-slate-800 dark:text-slate-100">
                  <ImageIcon
                    className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  Imágenes en la biblioteca
                </span>
                <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-bold tabular-nums text-amber-700 dark:text-amber-300">
                  {percent(stats.withCover)}%
                </span>
              </div>
              <p className={`mt-1.5 ${emptyText}`}>
                {stats.withCover.toLocaleString()} de {total.toLocaleString()} pistas
                tienen imagen (carátula).
              </p>

              <div className="mt-2 border-t border-slate-200 pt-2 dark:border-white/[0.08]">
                <div className={sectionTitle}>Grupos con más pistas sin imagen</div>
                {stats.groupsWithMostMissingCover.length === 0 ? (
                  <p className={emptyText}>
                    {total === 0
                      ? "No hay pistas cargadas."
                      : "Todas las pistas tienen imagen."}
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {stats.groupsWithMostMissingCover.map((item) => (
                      <li
                        key={item.group}
                        className="flex items-center justify-between gap-3"
                      >
                        <span
                          className="truncate text-slate-700 dark:text-slate-200"
                          title={item.group}
                        >
                          {item.group}
                        </span>
                        <span className="flex-shrink-0 whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                          <span className="font-bold text-amber-700 dark:text-amber-300">
                            {item.withoutCover}
                          </span>
                          <span className="ml-1">sin imagen</span>
                          <span className="ml-1 opacity-75">(de {item.total})</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-2 border-t border-slate-200 pt-2 text-[10px] text-amber-700 dark:border-white/[0.08] dark:text-amber-300">
                  Haz clic en el indicador para abrir el análisis completo.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    <LibraryMetadataStatsModal
      kind={expandedInfo}
      stats={stats}
      onClose={() => setExpandedInfo(null)}
    />
    </>
  );
};
