import type { AudioMetadata } from "../../types";
import { VARIOS_SIN_CAMBIAR } from "../../components/Input";

/**
 * Devuelve el valor común de un campo entre varias pistas o el marcador
 * de discrepancia cuando los valores no coinciden.
 */
export function getCommonValue<T>(
  tracks: AudioMetadata[],
  getter: (t: AudioMetadata) => T | undefined | null
): string {
  if (tracks.length === 0) return "";
  const first = getter(tracks[0]);
  const firstNorm = first === undefined || first === null ? "" : String(first).trim();
  const allMatch = tracks.every((t) => {
    const val = getter(t);
    const norm = val === undefined || val === null ? "" : String(val).trim();
    return norm === firstNorm;
  });
  return allMatch ? firstNorm : VARIOS_SIN_CAMBIAR;
}

/**
 * Devuelve el valor booleano común entre varias pistas.
 * Ante discrepancia se resuelve como `false`.
 */
export function getCommonBool(
  tracks: AudioMetadata[],
  getter: (t: AudioMetadata) => boolean | undefined | null
): boolean {
  if (tracks.length === 0) return false;
  const first = !!getter(tracks[0]);
  const allMatch = tracks.every((t) => !!getter(t) === first);
  return allMatch ? first : false;
}
