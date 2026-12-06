import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { useLibraryStore } from "../../stores/useLibraryStore";
import { usePlayerStore } from "../../stores/usePlayerStore";
import { saveLyricsForTrack } from "../../services/lyricsPersistence";
import { isSamePath } from "../../lib/pathMatch";
import { countOrphanEndLines } from "./calibrationUtils";
import { hasSecondScreen, openCalibrationWindow } from "./calibrationWindow";
import { useCalibrationAudio } from "./useCalibrationAudio";
import { LyricsCalibrationWorkspace } from "./LyricsCalibrationWorkspace";
import { emitCalibrationSaved } from "./calibrationEvents";
import { loadCalibrationEntry } from "./openCalibration";
import type { CalibrationWindowSession } from "../../types";

/**
 * Host integrado del estudio de calibración.
 *
 * Monta la superficie en un portal a pantalla completa sobre el layout
 * principal, sin desmontar `TrackTable` ni `MetadataEditor`: la tabla y el
 * editor conservan sus cambios sin guardar mientras el estudio está abierto.
 *
 * El audio es propio del estudio (`useCalibrationAudio`), así que abrir o
 * cerrar el portal no altera la pista, la cola ni las estadísticas del
 * reproductor principal. Tras un guardado correcto, el host avisa al editor
 * (`emitCalibrationSaved`) y refresca biblioteca y reproductor con la letra.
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
  const [secondScreenAvailable, setSecondScreenAvailable] = useState(false);
  const savingRef = useRef(false);
  const openingWindowRef = useRef(false);

  const { transport, currentTime, duration, isPlaying, rate, error: audioError } =
    useCalibrationAudio(session?.track.path ?? null);

  useEffect(() => {
    let cancelled = false;
    void hasSecondScreen().then((available) => {
      if (!cancelled) setSecondScreenAvailable(available);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleClose = useCallback(() => {
    if (dirty && !window.confirm("Hay cambios sin guardar. ¿Cerrar el estudio?")) return;
    close();
  }, [close, dirty]);

  const handleSave = useCallback(async (): Promise<boolean> => {
    const { session, dirty, lines } = useLyricsCalibrationStore.getState();
    if (!session) return false;
    if (!dirty) return true;
    if (savingRef.current) return false;

    // Un final sin inicio no se serializa en LRC. Se bloquea el guardado para
    // que «Cerrar huecos» o un inicio manual no se pierdan en silencio.
    const orphanEnds = countOrphanEndLines(lines);
    if (orphanEnds > 0) {
      setError(
        `Hay ${orphanEnds} ${
          orphanEnds === 1 ? "línea" : "líneas"
        } con final pero sin inicio. Usa «Cerrar huecos» o marca su inicio antes de guardar.`
      );
      return false;
    }

    savingRef.current = true;
    setIsSaving(true);
    try {
      const result = await saveLyricsForTrack(session.track.path, lines);
      if (!result.ok) {
        setError(result.error ?? "No se pudo guardar la letra");
        return false;
      }

      markSaved();
      setError(null);

      // El archivo ya está escrito. Un fallo al refrescar la interfaz no debe
      // convertir el guardado en un error ni bloquear «Guardar y siguiente».
      try {
        emitCalibrationSaved({ path: session.track.path, lrc: result.lrc });
        useLibraryStore
          .getState()
          .updateTracksFromUpdates([{ path: session.track.path, lyrics: result.lrc }]);
        if (isSamePath(usePlayerStore.getState().currentTrack?.path, session.track.path)) {
          usePlayerStore
            .getState()
            .syncTrackMetadata({ path: session.track.path, lyrics: result.lrc });
        }
      } catch (sideEffectError) {
        console.error(
          "La letra se guardó, pero falló la actualización de la interfaz:",
          sideEffectError
        );
      }
      return true;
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

  /** Transfiere la sesión a la ventana independiente y cierra la integrada. */
  const handleOpenWindow = useCallback(async () => {
    const current = useLyricsCalibrationStore.getState();
    if (!current.session || openingWindowRef.current) return;

    openingWindowRef.current = true;
    try {
      current.commitTextEdit();
      transport.pause();

      const payload: CalibrationWindowSession = {
        queue: current.session.queue,
        index: current.session.index,
        // La ventana no usa carátula ni letra embebida: se leen bajo demanda.
        track: {
          ...current.session.track,
          cover_base64: undefined,
          lyrics: undefined,
        },
        lines: current.lines,
        mode: current.mode,
        activeLineIndex: current.activeLineIndex,
        playback: {
          ...current.session.playback,
          currentTime: transport.currentTime,
          rate,
        },
      };

      await openCalibrationWindow(
        payload,
        secondScreenAvailable ? "second" : null
      );
      close();
    } catch (windowError) {
      setError(String(windowError));
    } finally {
      openingWindowRef.current = false;
    }
  }, [close, rate, secondScreenAvailable, setError, transport]);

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
      onOpenWindow={handleOpenWindow}
      windowLabel={
        secondScreenAvailable ? "Abrir en segunda pantalla" : "Abrir en ventana"
      }
    />,
    document.body
  );
}
