import type { AudioMetadata } from "../../types";
import { isSamePath } from "../../lib/pathMatch";

/** Origen de la canción de referencia para el análisis de letras. */
export type LyricsReferenceSource = "player" | "editor";

/** Canción individual que alimenta las coincidencias y la barra de contexto. */
export interface LyricsReference {
  track: AudioMetadata;
  source: LyricsReferenceSource;
}

/**
 * Resuelve la única canción de referencia del Explorador.
 *
 * Prioridad:
 * 1. La pista activa del reproductor (`currentTrack`), esté sonando o pausada.
 * 2. Si no hay pista en el reproductor, la única pista seleccionada en el
 *    Editor (`selectedPaths` con exactamente un elemento).
 * 3. Si no hay ninguna de las anteriores (o hay selección múltiple), `null`:
 *    no se ejecuta búsqueda de coincidencias.
 *
 * Es una función pura: no guarda estado propio, de modo que el Explorador y
 * cualquier vista que la use observan siempre la misma referencia derivada de
 * las stores existentes.
 */
export function resolveLyricsReference(
  tracks: AudioMetadata[],
  currentTrack: AudioMetadata | null,
  selectedPaths: ReadonlySet<string>
): LyricsReference | null {
  if (currentTrack) {
    const libraryTrack = tracks.find((track) =>
      isSamePath(track.path, currentTrack.path)
    );
    return { track: libraryTrack ?? currentTrack, source: "player" };
  }

  if (selectedPaths.size === 1) {
    const selectedPath = selectedPaths.values().next().value as string | undefined;
    if (selectedPath) {
      const track = tracks.find((candidate) =>
        isSamePath(candidate.path, selectedPath)
      );
      if (track) return { track, source: "editor" };
    }
  }

  return null;
}
