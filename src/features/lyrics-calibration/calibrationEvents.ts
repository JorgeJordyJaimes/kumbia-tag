/**
 * Aviso en memoria del guardado de letras calibradas.
 *
 * Deliberadamente no usa `window` ni Tauri: el host integrado lo consume
 * directamente y la Fase 2 (ventana secundaria) podrá emitir el mismo aviso
 * desde el evento nativo reenviado al renderer principal.
 */
export const CALIBRATION_SAVED_EVENT = "kumbia:lyrics-calibration-saved";

export interface CalibrationSavedPayload {
  path: string;
  lrc: string;
}

type CalibrationSavedHandler = (payload: CalibrationSavedPayload) => void;

const listeners = new Set<CalibrationSavedHandler>();

/** Notifica que una pista recibió una letra calibrada guardada. */
export function emitCalibrationSaved(payload: CalibrationSavedPayload): void {
  for (const listener of Array.from(listeners)) {
    try {
      listener(payload);
    } catch (error) {
      console.error("Error en un listener de calibración guardada:", error);
    }
  }
}

/**
 * Suscribe un handler al guardado de calibración. Devuelve la función para
 * desuscribirse; es idempotente para tolerar cleanup dobles de React.
 */
export function onCalibrationSaved(handler: CalibrationSavedHandler): () => void {
  listeners.add(handler);
  return () => {
    listeners.delete(handler);
  };
}
