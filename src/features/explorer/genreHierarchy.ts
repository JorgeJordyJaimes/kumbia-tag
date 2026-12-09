import type { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";

export interface GenreRoleSplit {
  /** Pistas donde el género seleccionado es el primero de la lista. */
  primary: AudioMetadata[];
  /** Pistas donde el género aparece después del primero. */
  secondary: AudioMetadata[];
}

/**
 * Separa las pistas según el papel del género seleccionado en su lista de
 * géneros. La app guarda los géneros multivalor separados por `;` y conserva
 * el orden: el primero es el principal y los siguientes son complementarios.
 * La comparación ignora mayúsculas y espacios sobrantes.
 *
 * Una pista sin el género seleccionado no entra en ninguno de los dos grupos.
 */
export function splitTracksByGenreRole(
  tracks: AudioMetadata[],
  selectedGenre: string
): GenreRoleSplit {
  const target = selectedGenre.trim();
  if (!target) return { primary: [], secondary: [] };
  const targetLower = target.toLocaleLowerCase();

  const primary: AudioMetadata[] = [];
  const secondary: AudioMetadata[] = [];

  for (const track of tracks) {
    const genres = splitMultiValue(track.genre);
    // Se prioriza la coincidencia exacta (la misma que usa la faceta) y solo
    // se recurre a la comparación sin mayúsculas si no existe.
    let index = genres.indexOf(target);
    if (index < 0) {
      index = genres.findIndex(
        (genre) => genre.toLocaleLowerCase() === targetLower
      );
    }
    if (index === 0) primary.push(track);
    else if (index > 0) secondary.push(track);
  }

  return { primary, secondary };
}
