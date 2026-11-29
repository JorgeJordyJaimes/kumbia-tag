import { convertFileSrc } from "@tauri-apps/api/core";
import { ipc } from "../lib/ipc";

/** Libera la fuente de audio creada por un cargador (p. ej. revoca el blob URL). */
export type AudioSourceCleanup = () => void;

/**
 * MIME de audio deducido de la extensión de la ruta. Es el mismo mapa que usa
 * el reproductor principal para construir blobs; vive aquí para que el estudio
 * de calibración comparta la decisión sin depender del store de reproducción.
 */
export function getAudioMimeType(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "mp3":
      return "audio/mpeg";
    case "flac":
      return "audio/flac";
    case "wav":
      return "audio/wav";
    case "ogg":
      return "audio/ogg";
    case "m4a":
    case "aac":
      return "audio/mp4";
    case "wma":
      return "audio/x-ms-wma";
    case "aiff":
    case "aif":
      return "audio/aiff";
    case "opus":
      return "audio/opus";
    default:
      return "audio/mpeg";
  }
}

/**
 * Carga la pista con la fuente directa del protocolo `asset` de Tauri. Es la
 * vía rápida: no copia el archivo por IPC, solo lo expone al elemento de audio.
 */
export async function loadCalibrationAudio(
  audio: HTMLAudioElement,
  path: string
): Promise<AudioSourceCleanup> {
  audio.src = convertFileSrc(path);
  return () => {};
}

/**
 * Respaldo para cuando el protocolo `asset` no puede reproducir la pista: lee
 * el archivo por IPC, lo envuelve en un Blob con su MIME y entrega una limpieza
 * que revoca el object URL para no retener el archivo en memoria.
 */
export async function loadCalibrationAudioFallback(
  audio: HTMLAudioElement,
  path: string
): Promise<AudioSourceCleanup> {
  const payload = await ipc.library.readAudioFile(path);
  const bytes =
    payload instanceof ArrayBuffer ? new Uint8Array(payload) : new Uint8Array(payload);
  const blob = new Blob([bytes], { type: getAudioMimeType(path) });
  const url = URL.createObjectURL(blob);
  audio.src = url;
  return () => URL.revokeObjectURL(url);
}
