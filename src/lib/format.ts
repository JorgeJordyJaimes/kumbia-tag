/**
 * Formatea una duración en segundos como `M:SS`.
 * Devuelve `--:--` cuando el valor no es válido o es cero.
 */
export function formatDuration(seconds?: number): string {
  if (!seconds || isNaN(seconds) || seconds <= 0) return "--:--";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
