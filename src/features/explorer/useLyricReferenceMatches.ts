import { useEffect, useMemo, useState } from "react";
import type { AudioMetadata } from "../../types";
import { ipc } from "../../lib/ipc";
import { isSamePath } from "../../lib/pathMatch";
import { findLyricMatches, type LyricMatch } from "./lyricMatching";

const LYRIC_FETCH_CHUNK = 16;

/**
 * Caché de proceso para letras leídas bajo demanda. El escaneo masivo de la
 * biblioteca elimina el texto de las letras para ahorrar memoria (solo deja
 * `has_lyrics`), así que el Explorador las carga cuando las necesita.
 */
const corpusLyricsCache = new Map<string, string | null>();

function cacheKey(path: string): string {
  return path.replace(/\\/g, "/").toLowerCase();
}

function cachedLyrics(path: string | undefined): string | null {
  if (!path) return null;
  return corpusLyricsCache.get(cacheKey(path)) ?? null;
}

/**
 * Letra conocida de una pista: primero la copia en memoria de la biblioteca
 * (incluye ediciones recientes) y después la caché de lectura bajo demanda.
 * Si la pista ya no declara `has_lyrics`, no se resucita una letra cacheada.
 */
export function getStoredLyricsForTrack(
  track: AudioMetadata | null | undefined
): string | null {
  if (!track) return null;
  const inline = track.lyrics?.trim();
  if (inline) return inline;
  if (!track.has_lyrics) return null;
  return cachedLyrics(track.path)?.trim() || null;
}

function hasLyricSource(track: AudioMetadata): boolean {
  return Boolean(track.lyrics?.trim()) || Boolean(track.has_lyrics);
}

export interface LyricReferenceMatchesState {
  referenceLyrics: string | null;
  matches: LyricMatch[];
  isLoading: boolean;
  lyricTrackCount: number;
}

/**
 * Carga las letras necesarias (referencia + pistas con `has_lyrics`) y calcula
 * las coincidencias de la canción de referencia contra la biblioteca.
 *
 * La lista de candidatos son todas las pistas con letra, una a una; el álbum o
 * artista que se esté navegando en el Explorador no interviene.
 */
export function useLyricReferenceMatches(
  referenceTrack: AudioMetadata | null,
  tracks: AudioMetadata[]
): LyricReferenceMatchesState {
  const [corpusVersion, setCorpusVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [resolvedReferenceKey, setResolvedReferenceKey] = useState<string | null>(
    null
  );

  const lyricTrackCount = useMemo(() => {
    let count = 0;
    for (const track of tracks) {
      if (hasLyricSource(track) || cachedLyrics(track.path)?.trim()) count++;
    }
    return count;
    // `corpusVersion` refresca el conteo cuando llegan letras del IPC.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks, corpusVersion]);

  useEffect(() => {
    if (!referenceTrack) {
      setLoading(false);
      setResolvedReferenceKey(null);
      return;
    }

    const referenceKey = cacheKey(referenceTrack.path);
    let cancelled = false;

    const fetchPaths = async (paths: string[]): Promise<void> => {
      for (let index = 0; index < paths.length; index += LYRIC_FETCH_CHUNK) {
        const chunk = paths.slice(index, index + LYRIC_FETCH_CHUNK);
        try {
          const metas = await ipc.tags.readTracksMetadata(chunk);
          if (cancelled) return;
          for (const meta of metas) {
            if (!meta?.path) continue;
            const lyrics = meta.lyrics?.trim() ? meta.lyrics : null;
            corpusLyricsCache.set(cacheKey(meta.path), lyrics);
          }
          // Rutas del lote sin respuesta también quedan resueltas como ausentes.
          for (const chunkPath of chunk) {
            if (!corpusLyricsCache.has(cacheKey(chunkPath))) {
              corpusLyricsCache.set(cacheKey(chunkPath), null);
            }
          }
        } catch {
          if (cancelled) return;
          for (const chunkPath of chunk) {
            corpusLyricsCache.set(cacheKey(chunkPath), null);
          }
        }
        if (cancelled) return;
        setCorpusVersion((version) => version + 1);
      }
    };

    const run = async () => {
      const knownReference = getStoredLyricsForTrack(referenceTrack);
      const referenceNeedsFetch =
        !knownReference &&
        Boolean(referenceTrack.has_lyrics) &&
        !corpusLyricsCache.has(referenceKey);

      if (!knownReference && !referenceNeedsFetch) {
        setLoading(false);
        setResolvedReferenceKey(referenceKey);
        return;
      }

      setLoading(true);
      try {
        if (referenceNeedsFetch) {
          await fetchPaths([referenceTrack.path]);
          if (cancelled) return;
        }

        setResolvedReferenceKey(referenceKey);

        if (!getStoredLyricsForTrack(referenceTrack)) {
          return;
        }

        const pathsToLoad: string[] = [];
        const seen = new Set<string>();
        for (const track of tracks) {
          if (isSamePath(track.path, referenceTrack.path)) continue;
          if (!hasLyricSource(track)) continue;
          const key = cacheKey(track.path);
          if (seen.has(key)) continue;
          seen.add(key);
          if (track.lyrics?.trim()) continue;
          if (corpusLyricsCache.has(key)) continue;
          pathsToLoad.push(track.path);
        }

        if (pathsToLoad.length > 0) {
          await fetchPaths(pathsToLoad);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [referenceTrack, tracks]);

  const referenceLyrics = getStoredLyricsForTrack(referenceTrack);
  const referenceKey = referenceTrack ? cacheKey(referenceTrack.path) : null;
  const awaitingReference = Boolean(
    referenceTrack &&
      !referenceLyrics &&
      referenceTrack.has_lyrics &&
      resolvedReferenceKey !== referenceKey
  );

  // Candidatas con letra declarada cuya lectura aún no está en la caché:
  // mantiene el estado de carga desde el primer render, sin un parpadeo de
  // «sin coincidencias» antes de que el efecto solicite las letras.
  const hasPendingCorpus = useMemo(() => {
    if (!referenceTrack || !referenceLyrics) return false;
    return tracks.some((track) => {
      if (isSamePath(track.path, referenceTrack.path)) return false;
      if (!hasLyricSource(track)) return false;
      if (track.lyrics?.trim()) return false;
      return !corpusLyricsCache.has(cacheKey(track.path));
    });
    // `corpusVersion` reevalúa cuando la caché recibe resultados del IPC.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referenceTrack, referenceLyrics, tracks, corpusVersion]);

  const matches = useMemo(() => {
    if (!referenceTrack || !referenceLyrics) return [];
    const candidates: Array<{ track: AudioMetadata; lyrics: string }> = [];
    for (const track of tracks) {
      if (isSamePath(track.path, referenceTrack.path)) continue;
      if (!hasLyricSource(track)) continue;
      const lyrics = getStoredLyricsForTrack(track);
      if (lyrics) candidates.push({ track, lyrics });
    }
    return findLyricMatches(referenceLyrics, referenceTrack.path, candidates);
    // `corpusVersion` fuerza recalcular cuando llegan letras del IPC.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referenceTrack, referenceLyrics, tracks, corpusVersion]);

  return {
    referenceLyrics,
    matches,
    isLoading: loading || awaitingReference || hasPendingCorpus,
    lyricTrackCount,
  };
}
