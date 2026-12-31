import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Info,
  ScrollText,
  X,
} from "lucide-react";
import {
  LYRICS_EXCLUDED_GENRES,
  type AlbumCoverStat,
  type CoverFormatStat,
  type GenreLyricsStat,
  type GroupCoverStat,
  type LibraryMetadataStats,
} from "../lib/libraryMetadataStats";

export type LibraryMetadataStatsKind = "lyrics" | "cover";

interface LibraryMetadataStatsModalProps {
  kind: LibraryMetadataStatsKind | null;
  stats: LibraryMetadataStats;
  onClose: () => void;
}

function formatCount(value: number): string {
  return value.toLocaleString("es-PE");
}

function percentOf(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function toneClasses(percent: number) {
  if (percent >= 100) {
    return {
      bar: "bg-emerald-500",
      text: "text-emerald-700 dark:text-emerald-300",
      badge:
        "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200",
    };
  }
  if (percent >= 50) {
    return {
      bar: "bg-amber-500",
      text: "text-amber-700 dark:text-amber-300",
      badge:
        "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200",
    };
  }
  return {
    bar: "bg-rose-500",
    text: "text-rose-700 dark:text-rose-300",
    badge:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200",
  };
}

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  tone?: "amber" | "sky" | "emerald" | "slate";
}

const StatCard: React.FC<StatCardProps> = ({ label, value, hint, tone = "slate" }) => {
  const toneText =
    tone === "amber"
      ? "text-amber-700 dark:text-amber-300"
      : tone === "sky"
        ? "text-sky-700 dark:text-sky-300"
        : tone === "emerald"
          ? "text-emerald-700 dark:text-emerald-300"
          : "text-slate-900 dark:text-slate-100";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-white/[0.08] dark:bg-white/[0.03]">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${toneText}`}>
        {value}
      </div>
      <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">{hint}</div>
    </div>
  );
};

interface ProgressRowProps {
  title: string;
  subtitle?: string;
  badge?: string;
  percent: number;
  detail: string;
}

const ProgressRow: React.FC<ProgressRowProps> = ({
  title,
  subtitle,
  badge,
  percent,
  detail,
}) => {
  const tone = toneClasses(percent);
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-white/[0.07] dark:bg-white/[0.02]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="truncate text-[11.5px] font-semibold text-slate-800 dark:text-slate-100"
            title={title}
          >
            {title}
          </span>
          {badge && (
            <span className="shrink-0 rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200">
              {badge}
            </span>
          )}
          {subtitle && (
            <span
              className="truncate text-[10px] text-slate-500 dark:text-slate-400"
              title={subtitle}
            >
              · {subtitle}
            </span>
          )}
        </div>
        <span className={`shrink-0 font-mono text-[11px] font-bold tabular-nums ${tone.text}`}>
          {percent}%
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${tone.bar}`}
          style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
        />
      </div>
      <div className="mt-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
        {detail}
      </div>
    </div>
  );
};

function sortCoverMissing<T extends { total: number; withoutCover: number }>(
  a: T,
  b: T,
  label: (item: T) => string
): number {
  if (a.withoutCover !== b.withoutCover) return b.withoutCover - a.withoutCover;
  const ratioA = a.withoutCover / a.total;
  const ratioB = b.withoutCover / b.total;
  if (ratioA !== ratioB) return ratioB - ratioA;
  if (a.total !== b.total) return b.total - a.total;
  return label(a).localeCompare(label(b), "es");
}

function sortCoverBest<T extends { total: number; withCover: number; coverPercent: number }>(
  a: T,
  b: T,
  label: (item: T) => string
): number {
  if (a.coverPercent !== b.coverPercent) return b.coverPercent - a.coverPercent;
  if (a.withCover !== b.withCover) return b.withCover - a.withCover;
  if (a.total !== b.total) return b.total - a.total;
  return label(a).localeCompare(label(b), "es");
}

const MAX_RANKED_ITEMS = 10;

const CoverModalContent: React.FC<{ stats: LibraryMetadataStats }> = ({ stats }) => {
  const total = stats.total;
  const coverPercent = percentOf(stats.withCover, total);
  const groups = stats.groupCoverStats;
  const albums = stats.albumCoverStats;

  const completeGroups = groups.filter((g) => g.withoutCover === 0).length;
  const completeAlbums = albums.filter((a) => a.withoutCover === 0).length;

  const missingGroups = [...groups]
    .filter((g) => g.withoutCover > 0)
    .sort((a, b) => sortCoverMissing(a, b, (item) => item.group))
    .slice(0, MAX_RANKED_ITEMS);
  const bestGroups = [...groups]
    .filter((g) => g.withCover > 0)
    .sort((a, b) => sortCoverBest(a, b, (item) => item.group))
    .slice(0, MAX_RANKED_ITEMS);
  const missingAlbums = [...albums]
    .filter((a) => a.withoutCover > 0)
    .sort((a, b) => sortCoverMissing(a, b, (item) => `${item.album} ${item.group}`))
    .slice(0, MAX_RANKED_ITEMS);
  const bestAlbums = [...albums]
    .filter((a) => a.withCover > 0)
    .sort((a, b) => sortCoverBest(a, b, (item) => `${item.album} ${item.group}`))
    .slice(0, MAX_RANKED_ITEMS);

  const renderGroupList = (items: GroupCoverStat[], emptyText: string) => {
    if (items.length === 0) {
      return <p className="py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">{emptyText}</p>;
    }
    return (
      <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
        {items.map((item) => (
          <ProgressRow
            key={item.group}
            title={item.group}
            percent={item.coverPercent}
            detail={`${formatCount(item.withCover)} con imagen · ${formatCount(item.withoutCover)} sin imagen · ${formatCount(item.total)} pistas`}
          />
        ))}
      </div>
    );
  };

  const renderAlbumList = (items: AlbumCoverStat[], emptyText: string) => {
    if (items.length === 0) {
      return <p className="py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">{emptyText}</p>;
    }
    return (
      <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
        {items.map((item) => (
          <ProgressRow
            key={item.key}
            title={item.album}
            subtitle={item.group}
            badge={item.format}
            percent={item.coverPercent}
            detail={`${formatCount(item.withCover)} con imagen · ${formatCount(item.withoutCover)} sin imagen · ${formatCount(item.total)} pistas`}
          />
        ))}
      </div>
    );
  };

  const renderFormatRows = (formats: CoverFormatStat[]) => {
    if (formats.length === 0) {
      return (
        <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-[11px] text-slate-500 dark:border-white/15 dark:text-slate-400">
          No hay álbumes con formato de publicación identificado en el metadato{" "}
          <code className="font-mono text-[10px] text-slate-700 dark:text-slate-200">release_format</code>.
        </p>
      );
    }
    return (
      <div className="space-y-1.5">
        {formats.map((item) => (
          <ProgressRow
            key={item.format}
            title={item.format}
            percent={item.completionPercent}
            detail={`${formatCount(item.completed)} completos · ${formatCount(item.pending)} pendientes · ${formatCount(item.total)} ${
              item.total === 1 ? "álbum identificado" : "álbumes identificados"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard
          label="Pistas con imagen"
          value={`${formatCount(stats.withCover)} / ${formatCount(total)}`}
          hint={`${coverPercent}% de cobertura`}
          tone="amber"
        />
        <StatCard
          label="Grupos completos"
          value={`${formatCount(completeGroups)} / ${formatCount(groups.length)}`}
          hint={`${formatCount(groups.length - completeGroups)} con pendientes`}
          tone={groups.length > 0 && completeGroups === groups.length ? "emerald" : "slate"}
        />
        <StatCard
          label="Álbumes completos"
          value={`${formatCount(completeAlbums)} / ${formatCount(albums.length)}`}
          hint={`${formatCount(albums.length - completeAlbums)} con pendientes`}
          tone={albums.length > 0 && completeAlbums === albums.length ? "emerald" : "slate"}
        />
        <StatCard
          label="Formatos identificados"
          value={formatCount(stats.formatCoverage.length)}
          hint="Solo con release_format explícito"
          tone="sky"
        />
      </div>

      <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-400">
        {formatCount(stats.withCover)} de {formatCount(total)} pistas tienen imagen (carátula). Un grupo o
        álbum se considera completo cuando todas sus pistas tienen imagen; cada álbum se cuenta una sola vez.
      </p>

      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <ImageIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Grupos
          </h3>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {formatCount(groups.length)} grupos · {formatCount(completeGroups)} completos ·{" "}
            {formatCount(groups.length - completeGroups)} con pendientes
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              Más portadas pendientes
            </div>
            {renderGroupList(missingGroups, "Todos los grupos están completos.")}
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Mayor cobertura
            </div>
            {renderGroupList(bestGroups, "No hay grupos con imágenes.")}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <ImageIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Álbumes
          </h3>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {formatCount(albums.length)} álbumes · {formatCount(completeAlbums)} completos ·{" "}
            {formatCount(albums.length - completeAlbums)} con pendientes
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              Más portadas pendientes
            </div>
            {renderAlbumList(missingAlbums, "Todos los álbumes están completos.")}
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Mayor cobertura
            </div>
            {renderAlbumList(bestAlbums, "No hay álbumes con imágenes.")}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
            <ImageIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Por formato de publicación
          </h3>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {formatCount(stats.formatCoverage.reduce((sum, item) => sum + item.total, 0))}{" "}
            álbumes identificados
          </span>
        </div>
        <p className="mb-2.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
          Solo se contabilizan álbumes con el metadato incrustado{" "}
          <code className="font-mono text-[10px] text-slate-700 dark:text-slate-200">release_format</code>{" "}
          (LP, 45, EP, Mini LP, Cassette, CD). Los álbumes sin formato identificado o con valores
          contradictorios no alteran estos porcentajes.
        </p>
        {renderFormatRows(stats.formatCoverage)}
      </section>
    </div>
  );
};

function sortLeastLyrics(a: GenreLyricsStat, b: GenreLyricsStat): number {
  const ratioA = a.total > 0 ? a.withLyrics / a.total : 0;
  const ratioB = b.total > 0 ? b.withLyrics / b.total : 0;
  if (ratioA !== ratioB) return ratioA - ratioB;
  if (a.withoutLyrics !== b.withoutLyrics) return b.withoutLyrics - a.withoutLyrics;
  if (a.total !== b.total) return b.total - a.total;
  return a.genre.localeCompare(b.genre, "es");
}

function sortMostLyrics(a: GenreLyricsStat, b: GenreLyricsStat): number {
  const ratioA = a.total > 0 ? a.withLyrics / a.total : 0;
  const ratioB = b.total > 0 ? b.withLyrics / b.total : 0;
  if (ratioA !== ratioB) return ratioB - ratioA;
  if (a.withLyrics !== b.withLyrics) return b.withLyrics - a.withLyrics;
  if (a.total !== b.total) return b.total - a.total;
  return a.genre.localeCompare(b.genre, "es");
}

const LyricsModalContent: React.FC<{ stats: LibraryMetadataStats }> = ({ stats }) => {
  const total = stats.lyricsTotal;
  const percent = percentOf(stats.withLyrics, total);
  const genres = stats.genreLyricsStats;
  const completeGenres = genres
    .filter((g) => g.total > 0 && g.withoutLyrics === 0)
    .sort((a, b) => a.genre.localeCompare(b.genre, "es"));
  const incompleteGenres = genres.filter((g) => g.withoutLyrics > 0);
  const leastGenres = [...incompleteGenres].sort(sortLeastLyrics);
  const bestPartialGenres = [...incompleteGenres].sort(sortMostLyrics);

  const renderGenreList = (items: GenreLyricsStat[], emptyText: string) => {
    if (items.length === 0) {
      return <p className="py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">{emptyText}</p>;
    }
    return (
      <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
        {items.map((item) => (
          <ProgressRow
            key={item.genre}
            title={item.genre}
            percent={item.lyricsPercent}
            detail={`${formatCount(item.withLyrics)} con letra · ${formatCount(item.withoutLyrics)} sin letra · ${formatCount(item.total)} pistas`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatCard
          label="Pistas evaluadas"
          value={formatCount(total)}
          hint={`${formatCount(stats.excludedLyricsTracks)} excluidas por género`}
          tone="sky"
        />
        <StatCard
          label="Con letra"
          value={formatCount(stats.withLyrics)}
          hint={`${percent}% de las evaluadas`}
          tone="emerald"
        />
        <StatCard
          label="Sin letra"
          value={formatCount(stats.withoutLyrics)}
          hint={total > 0 ? `${100 - percent}% de las evaluadas` : "Sin pistas evaluadas"}
          tone="amber"
        />
        <StatCard
          label="Géneros evaluados"
          value={formatCount(genres.length)}
          hint={`${formatCount(completeGenres.length)} con el 100 %`}
          tone="slate"
        />
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] leading-relaxed text-sky-900 dark:border-sky-500/25 dark:bg-sky-950/25 dark:text-sky-200">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <span>
          Estadísticas calculadas con el género principal de cada pista y sin duplicar pistas. Se
          excluyen de todos los cálculos los géneros{" "}
          <strong>{LYRICS_EXCLUDED_GENRES.join(", ")}</strong>.
          {stats.excludedLyricsTracks > 0 && (
            <> Se descartaron {formatCount(stats.excludedLyricsTracks)} pista(s) por pertenecer a ellos.</>
          )}
        </span>
      </div>

      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-3 py-6 text-center text-[11.5px] text-slate-500 dark:border-white/15 dark:text-slate-400">
          No hay pistas evaluadas para las estadísticas de letras.
        </p>
      ) : (
        <>
          <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                Géneros con el 100 % de letras
              </h3>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                {formatCount(completeGenres.length)} de {formatCount(genres.length)} géneros
              </span>
            </div>
            {completeGenres.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ningún género evaluado tiene el 100 % de sus pistas con letra.
              </p>
            ) : (
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {completeGenres.map((item) => (
                  <span
                    key={item.genre}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-[10.5px] text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200"
                    title={`${item.genre}: ${item.withLyrics}/${item.total} pistas con letra`}
                  >
                    <span className="truncate font-semibold">{item.genre}</span>
                    <span className="shrink-0 font-mono text-[10px] opacity-80">
                      {formatCount(item.withLyrics)}/{formatCount(item.total)}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </section>

          <div className="grid gap-3 md:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
              <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                Menor porcentaje de letras
              </div>
              {renderGenreList(leastGenres, "Todos los géneros evaluados están al 100 %.")}
            </section>
            <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
              <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                <ScrollText className="h-3 w-3 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                Mayor porcentaje de letras (sin 100 %)
              </div>
              {renderGenreList(bestPartialGenres, "No hay géneros parciales: todos están al 100 %.")}
            </section>
          </div>
        </>
      )}
    </div>
  );
};

export const LibraryMetadataStatsModal: React.FC<LibraryMetadataStatsModalProps> = ({
  kind,
  stats,
  onClose,
}) => {
  useEffect(() => {
    if (!kind) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [kind, onClose]);

  if (!kind || typeof document === "undefined") return null;

  const isCover = kind === "cover";
  const total = isCover ? stats.total : stats.lyricsTotal;
  const covered = isCover ? stats.withCover : stats.withLyrics;
  const overallPercent = percentOf(covered, total);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-black/80 animate-fade-in"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="library-metadata-stats-title"
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-white/[0.12] dark:bg-[#0B1015] dark:text-slate-100"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${
            isCover
              ? "border-amber-200 bg-amber-50/70 dark:border-amber-500/20 dark:bg-amber-950/20"
              : "border-sky-200 bg-sky-50/70 dark:border-sky-500/20 dark:bg-sky-950/20"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                isCover
                  ? "border-amber-300 bg-amber-100 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                  : "border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300"
              }`}
            >
              {isCover ? (
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ScrollText className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="library-metadata-stats-title"
                className="truncate text-sm font-bold text-slate-900 dark:text-white"
              >
                {isCover ? "Imágenes y portadas en la biblioteca" : "Letras en la biblioteca"}
              </h2>
              <p className="text-[11px] text-slate-700 dark:text-slate-400">
                {isCover
                  ? "Cobertura por pistas, grupos, álbumes y formato de publicación identificado."
                  : "Completitud por género, con exclusión de géneros sin letra."}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-lg border px-2 py-1 font-mono text-xs font-bold tabular-nums ${
                isCover
                  ? "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
                  : "border-sky-300 bg-sky-100 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-200"
              }`}
            >
              {overallPercent}%
            </span>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              aria-label="Cerrar estadísticas"
              className="rounded-md p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {isCover ? <CoverModalContent stats={stats} /> : <LyricsModalContent stats={stats} />}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-[10.5px] font-mono text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-slate-400">
          <span>
            {isCover
              ? `${formatCount(stats.withCover)} de ${formatCount(stats.total)} pistas con imagen`
              : `${formatCount(stats.withLyrics)} de ${formatCount(stats.lyricsTotal)} pistas evaluadas con letra`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-200 px-3 py-1 text-[11px] font-medium text-slate-800 transition hover:bg-slate-300 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.12]"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
