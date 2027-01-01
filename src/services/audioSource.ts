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
 * Indica si la ruta corresponde a un archivo WMA/ASF, que el WebView no
 * puede decodificar por sí mismo y requiere traducirse a WAV con Media Foundation.
 */
export function isWmaPath(path: string): boolean {
  const ext = path.split(".").pop()?.toLowerCase();
  return ext === "wma" || ext === "asf";
}

/**
 * Pide al backend la decodificación de un WMA/ASF a WAV PCM y devuelve un
 * object URL listo para un `HTMLAudioElement`. El blob vive solo en memoria.
 */
export async function fetchDecodedWmaWavUrl(
  path: string
): Promise<{ url: string; cleanup: AudioSourceCleanup }> {
  const payload = await ipc.library.decodeWmaToWav(path);
  const bytes =
    payload instanceof ArrayBuffer ? new Uint8Array(payload) : new Uint8Array(payload);
  const blob = new Blob([bytes], { type: "audio/wav" });
  const url = URL.createObjectURL(blob);
  return { url, cleanup: () => URL.revokeObjectURL(url) };
}

/**
 * Carga la pista con la fuente directa del protocolo `asset` de Tauri. Es la
 * vía rápida: no copia el archivo por IPC, solo lo expone al elemento de audio.
 * Para WMA/ASF decodifica a WAV porque Chromium/WebView2 no trae ese códec.
 */
export async function loadCalibrationAudio(
  audio: HTMLAudioElement,
  path: string,
  isStillWanted?: () => boolean
): Promise<AudioSourceCleanup> {
  if (isWmaPath(path)) {
    const { url, cleanup } = await fetchDecodedWmaWavUrl(path);
    if (isStillWanted && !isStillWanted()) {
      cleanup();
      return () => {};
    }
    audio.src = url;
    return cleanup;
  }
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
  path: string,
  isStillWanted?: () => boolean
): Promise<AudioSourceCleanup> {
  if (isWmaPath(path)) {
    const { url, cleanup } = await fetchDecodedWmaWavUrl(path);
    if (isStillWanted && !isStillWanted()) {
      cleanup();
      return () => {};
    }
    audio.src = url;
    return cleanup;
  }
  const payload = await ipc.library.readAudioFile(path);
  const bytes =
    payload instanceof ArrayBuffer ? new Uint8Array(payload) : new Uint8Array(payload);
  const blob = new Blob([bytes], { type: getAudioMimeType(path) });
  const url = URL.createObjectURL(blob);
  audio.src = url;
  return () => URL.revokeObjectURL(url);
}
