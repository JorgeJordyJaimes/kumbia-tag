import React, { useState, useMemo } from "react";
import {
  ScrollText,
  Play,
  Pause,
  ExternalLink,
  Search,
  FileText,
} from "lucide-react";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { useNavigationStore } from "../../stores/useNavigationStore";
import { AudioMetadata } from "../../types";
import { FormatBadge } from "../../components/FormatBadge";

export function normalizeLyrics(raw: string): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/\[.*?\]/g, " ") // remove [Coro], [Estrofa]
    .replace(/\(.*?\)/g, " ") // remove (bis), (x2)
    .replace(/[.,;:!?"'()\-—_\n\r\t]/g, " ") // remove punctuation and newlines
    .replace(/\s+/g, " ")
    .trim();
}

function extractWordTokens(text: string): Set<string> {
  const stopWords = new Set([
    "la", "el", "de", "que", "y", "en", "un", "una", "los", "las", "por", "con",
    "se", "me", "te", "mi", "tu", "su", "nos", "del", "al", "es", "son", "fue",
    "para", "pero", "como", "mas", "ya", "o", "si", "lo", "le", "les", "ha", "hay"
  ]);
  const words = text.split(" ").filter((w) => w.length >= 3 && !stopWords.has(w));
  return new Set(words);
}

function calculateLyricsSimilarity(textA: string, textB: string): number {
  const normA = normalizeLyrics(textA);
  const normB = normalizeLyrics(textB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1.0;

  // Si uno contiene al otro casi por completo
  if (normA.length > 40 && normB.includes(normA)) return 0.95;
  if (normB.length > 40 && normA.includes(normB)) return 0.95;

  const tokensA = extractWordTokens(normA);
  const tokensB = extractWordTokens(normB);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection++;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

export interface LyricCluster {
  id: string;
  maxSimilarity: number;
  tracks: AudioMetadata[];
  sharedSample: string;
}

export const LyricMatchesView: React.FC = () => {
  const tracks = useLibraryStore((s) => s.tracks);
  const { playTrack, currentTrack, isPlaying } = usePlayerStore();
  const { setActiveTab } = useNavigationStore();
  const [filterQuery, setFilterQuery] = useState("");

  // 1. Filtrar pistas con letra disponible
  const tracksWithLyrics = useMemo(() => {
    return tracks.filter((t) => t.lyrics && t.lyrics.trim().length > 15);
  }, [tracks]);

  // 2. Agrupar pistas que compartan similitud de letras (>= 45% palabras clave o subfrases)
  const clusters = useMemo(() => {
    if (tracksWithLyrics.length < 2) return [];

    const visited = new Set<string>();
    const result: LyricCluster[] = [];

    for (let i = 0; i < tracksWithLyrics.length; i++) {
      const trackA = tracksWithLyrics[i];
      if (visited.has(trackA.path)) continue;

      const clusterTracks: AudioMetadata[] = [trackA];
      let maxSim = 0;
      let sharedSample = trackA.lyrics ? trackA.lyrics.slice(0, 150) : "";

      for (let j = i + 1; j < tracksWithLyrics.length; j++) {
        const trackB = tracksWithLyrics[j];
        if (visited.has(trackB.path)) continue;

        const sim = calculateLyricsSimilarity(trackA.lyrics || "", trackB.lyrics || "");
        if (sim >= 0.45) {
          clusterTracks.push(trackB);
          visited.add(trackB.path);
          if (sim > maxSim) maxSim = sim;
        }
      }

      if (clusterTracks.length > 1) {
        visited.add(trackA.path);
        result.push({
          id: `cluster-${trackA.path}`,
          maxSimilarity: Math.round((maxSim || 0.85) * 100),
          tracks: clusterTracks,
          sharedSample,
        });
      }
    }

    // Ordenar de mayor similitud a menor
    return result.sort((a, b) => b.maxSimilarity - a.maxSimilarity);
  }, [tracksWithLyrics]);

  // 3. Filtrar grupos según búsqueda del usuario
  const filteredClusters = useMemo(() => {
    if (!filterQuery.trim()) return clusters;
    const q = filterQuery.toLowerCase();
    return clusters.filter((c) => {
      const matchTrack = c.tracks.some(
        (t) =>
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist && t.artist.toLowerCase().includes(q)) ||
          (t.album_artist && t.album_artist.toLowerCase().includes(q)) ||
          (t.album && t.album.toLowerCase().includes(q)) ||
          (t.lyrics && t.lyrics.toLowerCase().includes(q))
      );
      return matchTrack || c.sharedSample.toLowerCase().includes(q);
    });
  }, [clusters, filterQuery]);

  const handleEditCluster = (clusterTracks: AudioMetadata[]) => {
    useLibraryStore.setState({ selectedPaths: new Set(clusterTracks.map((t) => t.path)) });
    setActiveTab("editor");
  };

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
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Detector Fonográfico de Versiones por Letra
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  {clusters.length} grupos detectados
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Localiza temas que comparten la misma letra o versos adaptados, identificando versiones encubiertas aunque hayan cambiado de título, cantante o sello discográfico.
              </p>
            </div>
          </div>

          {/* Buscador de estrofas o palabras */}
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Buscar versos o palabras en letras..."
              className="w-full bg-slate-100 dark:bg-black/50 border border-slate-200 dark:border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Resumen de cobertura */}
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/[0.05] flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
          <span>
            {tracksWithLyrics.length} de {tracks.length} temas en la biblioteca cuentan con letra incrustada.
          </span>
          <span className="text-slate-400 dark:text-slate-500">
            Algoritmo de n-gramas difusos con normalización de acentos y puntuación
          </span>
        </div>
      </div>

      {/* Lista de Grupos de Versiones */}
      {filteredClusters.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {tracksWithLyrics.length < 2
              ? "Se requieren al menos 2 temas con letra para comparar"
              : "No se hallaron coincidencias de letras"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1">
            {tracksWithLyrics.length < 2
              ? "Puedes importar archivos .txt o .lrc desde el Editor en el campo 'Letra de la Canción' o arrastrarlos directamente sobre el recuadro."
              : "Ninguno de los temas analizados comparte letras o estrofas similares con los filtros actuales."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredClusters.map((cluster, cIdx) => (
            <div
              key={cluster.id}
              className="bg-white dark:bg-[#0b1016] border border-slate-200 dark:border-white/[0.08] rounded-xl overflow-hidden shadow-sm"
            >
              {/* Cabecera del Grupo */}
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-black/40 border-b border-slate-200 dark:border-white/[0.06] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold font-mono text-xs flex items-center justify-center">
                    {cIdx + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Posible Versión Compartida ({cluster.tracks.length} temas)
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      cluster.maxSimilarity >= 80
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                        : "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30"
                    }`}
                  >
                    ~{cluster.maxSimilarity}% Similitud
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleEditCluster(cluster.tracks)}
                  className="px-2.5 py-1 rounded bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition active:translate-y-[1px]"
                  title="Abrir todos estos temas en el Editor para compararlos o unificarlos"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Editar en Lote</span>
                </button>
              </div>

              {/* Fragmento de Letra Compartida */}
              <div className="px-4 py-2 bg-slate-100/50 dark:bg-[#070a0e] border-b border-slate-200 dark:border-white/[0.04] text-[11px] font-mono text-slate-600 dark:text-slate-400 italic">
                &ldquo;{cluster.sharedSample.replace(/\s+/g, " ").slice(0, 180)}...&rdquo;
              </div>

              {/* Lista de Temas Coincidentes */}
              <div className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {cluster.tracks.map((t) => {
                  const isThisPlaying = currentTrack?.path === t.path && isPlaying;
                  return (
                    <div
                      key={t.path}
                      className="px-4 py-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/[0.02] transition"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => playTrack(t, cluster.tracks)}
                          className="w-7 h-7 rounded-full bg-emerald-500/10 hover:bg-emerald-500 hover:text-white text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition flex-shrink-0"
                          title="Reproducir este tema"
                        >
                          {isThisPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                              {t.title || t.filename}
                            </span>
                            <FormatBadge format={t.format} size="xs" />
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                            <span className="text-sky-700 dark:text-sky-400 font-medium">
                              {t.album_artist || t.vocal_lead || "Cantante desconocido"}
                            </span>
                            <span>•</span>
                            <span>{t.artist || "Grupo no especificado"}</span>
                            {t.album && (
                              <>
                                <span>•</span>
                                <span className="text-teal-700 dark:text-teal-400">{t.album}</span>
                              </>
                            )}
                            {t.year && (
                              <>
                                <span>•</span>
                                <span className="font-mono">{t.year}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pl-4 flex-shrink-0 text-xs font-mono text-slate-500">
                        {t.bpm ? (
                          <span className="text-amber-600 dark:text-amber-400 font-bold">
                            {t.bpm.toFixed(1)} BPM
                          </span>
                        ) : null}
                        {t.initial_key && <span>{t.initial_key}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
