import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { saveLyricsForTrack } from "../../services/lyricsPersistence";
import { useCalibrationAudio } from "./useCalibrationAudio";
import { LyricsCalibrationWorkspace } from "./LyricsCalibrationWorkspace";
import { loadCalibrationEntry } from "./openCalibration";

/**
 * Host integrado del estudio de calibración.
 *
 * Monta la superficie en un portal a pantalla completa sobre el layout
 * principal, sin desmontar `TrackTable` ni `MetadataEditor`: la tabla y el
 * editor conservan sus cambios sin guardar mientras el estudio está abierto.
 *
 * El audio es propio del estudio (`useCalibrationAudio`), así que abrir o
 * cerrar el portal no altera la pista, la cola ni las estadísticas del
 * reproductor principal. Task 11 añade el evento de guardado y la
 * actualización de la biblioteca/editor.
 */
export function LyricsCalibrationHost() {
  const isOpen = useLyricsCalibrationStore((s) => s.isOpen);
  const session = useLyricsCalibrationStore((s) => s.session);
  const dirty = useLyricsCalibrationStore((s) => s.dirty);
  const error = useLyricsCalibrationStore((s) => s.error);
  const close = useLyricsCalibrationStore((s) => s.close);
  const markSaved = useLyricsCalibrationStore((s) => s.markSaved);
  const setError = useLyricsCalibrationStore((s) => s.setError);

  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  const { transport, currentTime, duration, isPlaying, rate, error: audioError } =
    useCalibrationAudio(session?.track.path ?? null);

  const handleClose = useCallback(() => {
    if (dirty && !window.confirm("Hay cambios sin guardar. ¿Cerrar el estudio?")) return;
    close();
  }, [close, dirty]);

  const handleSave = useCallback(async (): Promise<boolean> => {
    const { session, dirty, lines } = useLyricsCalibrationStore.getState();
    if (!session) return false;
    if (!dirty) return true;
    if (savingRef.current) return false;

    savingRef.current = true;
    setIsSaving(true);
    try {
      const result = await saveLyricsForTrack(session.track.path, lines);
      if (result.ok) {
        markSaved();
        setError(null);
        return true;
      }
      setError(result.error ?? "No se pudo guardar la letra");
      return false;
    } catch (saveError) {
      // El servicio ya devuelve `ok: false` en fallos esperados; esto cubre
      // cualquier rechazo inesperado sin cerrar el estudio.
      setError(String(saveError));
      return false;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }, [markSaved, setError]);

  // La cola del workspace pide cambiar de pista: se lee bajo demanda y se
  // reemplaza la sesión conservando el estudio abierto.
  const handleNavigate = useCallback((index: number) => {
    const current = useLyricsCalibrationStore.getState().session;
    if (current) void loadCalibrationEntry(current.queue, index);
  }, []);

  if (!isOpen || !session) return null;

  return createPortal(
    <LyricsCalibrationWorkspace
      session={session}
      transport={transport}
      currentTime={currentTime}
      duration={duration}
      isPlaying={isPlaying}
      rate={rate}
      isSaving={isSaving}
      error={error ?? audioError}
      onSave={handleSave}
      onClose={handleClose}
      onNavigate={handleNavigate}
    />,
    document.body
  );
}
