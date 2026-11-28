/** Duración de la entrada de la nota, en segundos. */
export const NOTE_ENTRY_SECONDS = 0.3;

export interface NoteAnimationParams {
  periodMs: number;
  amplitude: number;
}

export interface NoteVisual {
  opacity: number;
  scale: number;
}

/**
 * Parámetros del latido. Sin BPM válido usa 4 s y amplitud 0.04.
 * Un BPM válido está entre 0 y 300.
 */
export function getNoteAnimationParams(
  bpm?: number | null
): NoteAnimationParams {
  const valid =
    typeof bpm === "number" && Number.isFinite(bpm) && bpm > 0 && bpm <= 300;
  return valid
    ? { periodMs: 60000 / bpm, amplitude: 0.06 }
    : { periodMs: 4000, amplitude: 0.04 };
}

const easeOutCubic = (progress: number) => 1 - Math.pow(1 - progress, 3);

/**
 * Escala y opacidad de la nota para un instante de la canción.
 * La entrada ocupa los primeros 300 ms desde `since`; después late con una
 * seno de período `60000 / BPM`. Es determinista: no usa el reloj del sistema.
 */
export function getNoteVisual(
  songTime: number,
  since: number,
  bpm?: number | null
): NoteVisual {
  const { periodMs, amplitude } = getNoteAnimationParams(bpm);
  const periodSeconds = periodMs / 1000;
  const elapsed = Math.max(0, songTime - since);

  const entryProgress = Math.min(1, elapsed / NOTE_ENTRY_SECONDS);
  const entryEase = easeOutCubic(entryProgress);
  const entryScale = 0.85 + 0.15 * entryEase;

  const phase = (elapsed % periodSeconds) / periodSeconds;
  const beat = 1 + amplitude * 0.5 * (1 - Math.cos(2 * Math.PI * phase));

  return {
    opacity: entryEase,
    scale: entryScale * beat,
  };
}
