import React, { useMemo, useState } from "react";
import {
  ScrollText,
  Play,
  Pause,
  ExternalLink,
  Search,
  FileText,
  Loader2,
  Music2,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import type { AudioMetadata } from "../../types";
import { FormatBadge } from "../../components/FormatBadge";
import { isSamePath } from "../../lib/pathMatch";
import { MIN_LYRIC_SIMILARITY } from "./lyricMatching";
import type { LyricsReference } from "./lyricsReference";
import {
  getStoredLyricsForTrack,
  useLyricReferenceMatches,
} from "./useLyricReferenceMatches";

export interface LyricMatchesViewProps {
  /**
   * Referencia única derivada en `ExplorerView` (reproductor con prioridad,
   * selección única del Editor como respaldo). `null` = no se busca nada.
   */
  reference: LyricsReference | null;
}

function trackTitle(track: AudioMetadata): string {
  return track.title?.trim() || track.filename || "Tema sin título";
}

function excerptFromLyrics(lyrics: string | null): string {
  if (!lyrics) return "";
  return lyrics
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

/**
 * Coincidencias de letra de UNA canción de referencia contra la biblioteca.
 *
 * No agrupa álbumes ni discografías: la referencia se recibe ya resuelta y
 * cualquier navegación por álbum, grupo o cantante solo cambia la entidad de
 * fondo, nunca el conjunto de análisis.
 */
export const LyricMatchesView: React.FC<LyricMatchesViewProps> = ({
  reference,
}) => {
  const tracks = useLibraryStore((s) => s.tracks);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const pause = usePlayerStore((s) => s.pause);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setActiveTab = useNavigationStore((s) => s.setActiveTab);
  const [filterQuery, setFilterQuery] = useState("");

  const referenceTrack = reference?.track ?? null;
  const { referenceLyrics, matches, isLoading, lyricTrackCount } =
    useLyricReferenceMatches(referenceTrack, tracks);

  const filteredMatches = useMemo(() => {
    const query = filterQuery.trim().toLowerCase();
    if (!query) return matches;
    return matches.filter((match) => {
      const track = match.track;
      return (
        trackTitle(track).toLowerCase().includes(query) ||
        (track.artist && track.artist.toLowerCase().includes(query)) ||
        (track.album_artist && track.album_artist.toLowerCase().includes(query)) ||
        (track.album && track.album.toLowerCase().includes(query)) ||
        (getStoredLyricsForTrack(track) ?? "").toLowerCase().includes(query)
      );
    });
  }, [filterQuery, matches]);

  const openTracksInEditor = (paths: string[]) => {
    if (paths.length === 0) return;
    useLibraryStore.setState({ selectedPaths: new Set(paths) });
    setActiveTab("editor");
  };

  const handleEditMatches = () => {
    if (!referenceTrack) return;
    openTracksInEditor([
      referenceTrack.path,
      ...matches.map((match) => match.track.path),
    ]);
  };

  const handleOpenReferenceInEditor = () => {
    if (!referenceTrack) return;
    openTracksInEditor([referenceTrack.path]);
  };

  const handlePlayMatch = (target: AudioMetadata) => {
    const isThisPlaying = isSamePath(currentTrack?.path, target.path) && isPlaying;
    if (isThisPlaying) {
      pause();
      return;
    }
    const queue = referenceTrack
      ? [referenceTrack, ...matches.map((match) => match.track)]
      : matches.map((match) => match.track);
    void playTrack(target, queue);
  };

  const sourceLabel = reference
    ? reference.source === "player"
      ? isPlaying
        ? "En reproducción"
        : "Canción activa"
      : "Selección del Editor"
    : "";

  const referenceTitle = referenceTrack ? trackTitle(referenceTrack) : "";

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 dark:bg-[#070b10] text-slate-900 dark:text-slate-100 p-4 overflow-y-auto">
      {/* Banner Cabecera */}
      <div className="bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] p-4 rounded-xl shadow-sm mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ScrollText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                Coincidencias de Letras
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  {referenceTrack && referenceLyrics
                    ? `${filteredMatches.length} ${filteredMatches.length === 1 ? "coincidencia" : "coincidencias"}`
                    : "Sin referencia"}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Compara la letra de una sola canción de referencia con el resto de la biblioteca para localizar versiones o adaptaciones.
              </p>
            </div>
          </div>

          {/* Buscador de coincidencias por metadatos o letra */}
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              disabled={!referenceTrack || !referenceLyrics}
              placeholder="Buscar versos o palabras en las coincidencias..."
              className="w-full bg-slate-100 dark:bg-black/50 border border-slate-200 dark:border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </div>

        {/* Resumen de cobertura y criterio */}
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/[0.05] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span>
            {lyricTrackCount} de {tracks.length} temas en la biblioteca cuentan con letra.
          </span>
          <span className="text-slate-400 dark:text-slate-500">
            Jaccard de palabras clave (umbral {Math.round(MIN_LYRIC_SIMILARITY * 100)}%) · referencia única por canción
          </span>
        </div>
      </div>

      {/* Sin canción de referencia: no se ejecuta ninguna búsqueda */}
      {!referenceTrack ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 mb-3">
            <Music2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Selecciona una canción de referencia
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mt-1">
            Reproduce una canción o selecciona una sola pista en el Editor para analizar sus coincidencias de letras.
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 max-w-xl mt-2">
            Las coincidencias se calculan siempre sobre una única canción; nunca sobre un álbum, grupo o discografía completa. Sin una referencia válida no se ejecuta ninguna búsqueda.
          </p>
        </div>
      ) : (
        <>
          {/* Tarjeta de la canción de referencia */}
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-gradient-to-br from-white to-emerald-50/60 dark:from-[#0b1016] dark:to-emerald-950/20 p-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <Music2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Canción de referencia
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9px] font-mono font-bold ${
                        reference?.source === "player"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      }`}
                    >
                      {sourceLabel}
                    </span>
                  </div>
                  <h3
                    className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white truncate"
                    title={referenceTitle}
                  >
                    {referenceTitle}
                  </h3>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate flex flex-wrap items-center gap-1.5">
                    <span className="text-sky-700 dark:text-sky-400 font-medium">
                      {referenceTrack.album_artist || referenceTrack.vocal_lead || "Cantante desconocido"}
                    </span>
                    <span>•</span>
                    <span>{referenceTrack.artist || "Grupo no especificado"}</span>
                    {referenceTrack.album && (
                      <>
                        <span>•</span>
                        <span className="text-teal-700 dark:text-teal-400">
                          {referenceTrack.album}
                        </span>
                      </>
                    )}
                    {referenceTrack.year && (
                      <>
                        <span>•</span>
                        <span className="font-mono">{referenceTrack.year}</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 max-w-2xl">
                    Referencia única: las coincidencias se calculan solo con la letra de esta canción. Cambiar entre su álbum, grupo o cantante no modifica el análisis.
                  </p>
                </div>
              </div>

              {matches.length > 0 && (
                <button
                  type="button"
                  onClick={handleEditMatches}
                  className="px-2.5 py-1 rounded bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition active:translate-y-[1px] shrink-0"
                  title="Abrir la canción de referencia y todas sus coincidencias en el Editor"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Editar en Lote ({matches.length + 1})</span>
                </button>
              )}
            </div>
          </div>

          {/* Cargando la letra de la referencia */}
          {isLoading && !referenceLyrics ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl">
              <Loader2 className="w-6 h-6 text-emerald-500 animate-spin mb-3" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Cargando la letra de la canción de referencia…
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1">
                Leyendo la letra de «{referenceTitle}» antes de compararla con la biblioteca.
              </p>
            </div>
          ) : !referenceLyrics ? (
            /* La referencia no tiene letra */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                La canción de referencia no tiene letra
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mt-1">
                «{referenceTitle}» no tiene letra incrustada ni archivo .lrc hermano. Agrega o calibra su letra en el Editor para buscar coincidencias.
              </p>
              <button
                type="button"
                onClick={handleOpenReferenceInEditor}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Abrir en Editor
              </button>
            </div>
          ) : isLoading && filteredMatches.length === 0 ? (
            /* Cargando letras de la biblioteca (solo si aún no hay resultados) */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl">
              <Loader2 className="w-6 h-6 text-emerald-500 animate-spin mb-3" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Comparando con las letras de la biblioteca…
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1">
                Cargando las letras disponibles para buscar coincidencias con «{referenceTitle}».
              </p>
            </div>
          ) : filteredMatches.length === 0 ? (
            /* Sin coincidencias */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {filterQuery.trim()
                  ? "Ninguna coincidencia coincide con la búsqueda"
                  : lyricTrackCount < 2
                    ? "Se requieren al menos 2 temas con letra para comparar"
                    : "No se hallaron coincidencias de letras"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mt-1">
                {filterQuery.trim()
                  ? "Prueba con otro verso, título o artista."
                  : lyricTrackCount < 2
                    ? "La biblioteca solo tiene la letra de la canción de referencia. Agrega letras a otros temas para encontrar versiones."
                    : `Ningún otro tema con letra comparte al menos ${Math.round(MIN_LYRIC_SIMILARITY * 100)}% de palabras clave con «${referenceTitle}».`}
              </p>
            </div>
          ) : (
            <>
              {isLoading && (
                <div className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-1.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Cargando más letras de la biblioteca; pueden aparecer más coincidencias.
                </div>
              )}
              <div className="space-y-3">
                {filteredMatches.map((match, index) => {
                  const track = match.track;
                  const isThisPlaying =
                    isSamePath(currentTrack?.path, track.path) && isPlaying;
                  const similarityPercent = Math.round(match.similarity * 100);
                  const excerpt = excerptFromLyrics(getStoredLyricsForTrack(track));

                  return (
                    <div
                      key={track.path}
                      className="bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl overflow-hidden shadow-sm"
                    >
                      <div className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => handlePlayMatch(track)}
                            className="w-7 h-7 rounded-full bg-emerald-500/10 hover:bg-emerald-500 hover:text-white text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition flex-shrink-0"
                            title={isThisPlaying ? "Pausar este tema" : "Reproducir este tema"}
                            aria-label={isThisPlaying ? "Pausar este tema" : "Reproducir este tema"}
                          >
                            {isThisPlaying ? (
                              <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="w-5 text-right font-mono text-[10px] text-slate-400 tabular-nums">
                                {index + 1}
                              </span>
                              <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                                {trackTitle(track)}
                              </span>
                              <FormatBadge format={track.format} size="xs" />
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                  similarityPercent >= 80
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                                    : "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30"
                                }`}
                              >
                                ~{similarityPercent}% Similitud
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate flex flex-wrap items-center gap-1.5">
                              <span className="text-sky-700 dark:text-sky-400 font-medium">
                                {track.album_artist || track.vocal_lead || "Cantante desconocido"}
                              </span>
                              <span>•</span>
                              <span>{track.artist || "Grupo no especificado"}</span>
                              {track.album && (
                                <>
                                  <span>•</span>
                                  <span className="text-teal-700 dark:text-teal-400">{track.album}</span>
                                </>
                              )}
                              {track.year && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono">{track.year}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 pl-4 flex-shrink-0 text-xs font-mono text-slate-500">
                          {track.bpm ? (
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              {track.bpm.toFixed(1)} BPM
                            </span>
                          ) : null}
                          {track.initial_key && <span>{track.initial_key}</span>}
                        </div>
                      </div>

                      {excerpt && (
                        <div className="px-4 py-2 bg-slate-100/50 dark:bg-[#070a0e] border-t border-slate-200 dark:border-white/[0.04] text-[11px] font-mono text-slate-600 dark:text-slate-400 italic">
                          &ldquo;{excerpt}...&rdquo;
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};
