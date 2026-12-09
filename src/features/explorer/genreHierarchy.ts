import type { AudioMetadata } from "../../types";
import { splitMultiValue } from "../../lib/multiValue";

/** Papel de un género dentro de una pista o entidad. */
export type GenreRole = "primary" | "secondary" | null;

export interface GenreRoleSplit {
  /** Pistas donde el género seleccionado es el primero de la lista. */
  primary: AudioMetadata[];
  /** Pistas donde el género aparece después del primero. */
  secondary: AudioMetadata[];
}

/** Posición del género seleccionado dentro del campo multivalor de una pista. */
function genreIndexOf(track: AudioMetadata, selectedGenre: string): number {
  const genres = splitMultiValue(track.genre);
  // Se prioriza la coincidencia exacta (la misma que usa la faceta) y solo se
  // recurre a la comparación sin mayúsculas si no existe.
  const exact = genres.indexOf(selectedGenre);
  if (exact >= 0) return exact;
  const targetLower = selectedGenre.toLocaleLowerCase();
  return genres.findIndex((genre) => genre.toLocaleLowerCase() === targetLower);
}

/**
 * Papel del género en una pista: `primary` cuando es el primero de la lista,
 * `secondary` cuando aparece después y `null` cuando la pista no lo contiene.
 */
export function genreRoleOfTrack(
  track: AudioMetadata,
  selectedGenre: string
): GenreRole {
  const target = selectedGenre.trim();
  if (!target) return null;

  const index = genreIndexOf(track, target);
  if (index === 0) return "primary";
  if (index > 0) return "secondary";
  return null;
}

/**
 * Papel del género en una entidad (cantante, grupo, álbum, género, año…).
 * Basta con que una de sus pistas lo tenga como principal para considerar que
 * la entidad pertenece al bloque principal; si solo aparece como
 * complementario en todas sus pistas, va al bloque complementario.
 */
export function genreRoleOfGroup(
  tracks: AudioMetadata[],
  selectedGenre: string
): GenreRole {
  let hasSecondary = false;

  for (const track of tracks) {
    const role = genreRoleOfTrack(track, selectedGenre);
    if (role === "primary") return "primary";
    if (role === "secondary") hasSecondary = true;
  }

  return hasSecondary ? "secondary" : null;
}

/**
 * Todas las pistas que contienen el género seleccionado, sin importar la
 * posición que ocupe en su lista de géneros y sin repetir ninguna pista.
 */
export function tracksWithGenre(
  tracks: AudioMetadata[],
  selectedGenre: string
): AudioMetadata[] {
  const target = selectedGenre.trim();
  if (!target) return [];

  const seen = new Set<string>();
  const result: AudioMetadata[] = [];

  for (const track of tracks) {
    if (seen.has(track.path)) continue;
    if (genreRoleOfTrack(track, target) === null) continue;
    seen.add(track.path);
    result.push(track);
  }

  return result;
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
  const primary: AudioMetadata[] = [];
  const secondary: AudioMetadata[] = [];

  for (const track of tracks) {
    const role = genreRoleOfTrack(track, selectedGenre);
    if (role === "primary") primary.push(track);
    else if (role === "secondary") secondary.push(track);
  }

  return { primary, secondary };
}
