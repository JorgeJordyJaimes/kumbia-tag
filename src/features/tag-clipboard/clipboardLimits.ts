/** Límites del portapapeles de etiquetas para evitar picos de memoria/IPC. */
export const MAX_CLIPBOARD_TRACKS = 500;
export const MAX_PASTE_TARGETS = 500;
export const MAX_CLIPBOARD_BYTES = 64 * 1024 * 1024;

/** Longitud en caracteres de un campo base64 (0 si no hay). */
export function base64Size(value?: string | null): number {
  return value ? value.length : 0;
}

/** Longitud en caracteres de un campo de texto (0 si no hay). */
export function textSize(value?: string | null): number {
  return value ? value.length : 0;
}

export function formatLimitMb(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}
