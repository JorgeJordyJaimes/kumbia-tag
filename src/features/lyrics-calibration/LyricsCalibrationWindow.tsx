import { useCallback, useEffect, useRef, useState } from "react";
import { useLyricsCalibrationStore } from "../../stores/useLyricsCalibrationStore";
import { useThemeStore } from "../../stores/useThemeStore";
import { saveLyricsForTrack } from "../../services/lyricsPersistence";
import { countOrphanEndLines } from "./calibrationUtils";
import {
  closeCurrentCalibrationWindow,
  emitCalibrationClosedToMain,
  emitCalibrationSavedToMain,
  getCalibrationWindowSession,
  onCalibrationWindowCloseRequested,
  onCalibrationWindowSession,
} from "./calibrationWindow";
import { LyricsCalibrationWorkspace } from "./LyricsCalibrationWorkspace";
import { loadCalibrationEntry } from "./openCalibration";
import { useCalibrationAudio } from "./useCalibrationAudio";
import type { CalibrationSession } from "./types";

/**
 * Host de la ventana independiente de calibración.
 *
 * La ventana se abre con `?calibration=1` y recibe la sesión desde Rust. Usa el
 * mismo store y workspace que la vista integrada, pero su propio audio y sin
 * el resto de la aplicación montada.
 */
export function LyricsCalibrationWindow() {
  const theme = useThemeStore((state) => state.theme);
  const session = useLyricsCalibrationStore((state) => state.session);
  const error = useLyricsCalibrationStore((state) => state.error);
  const markSaved = useLyricsCalibrationStore((state) => state.markSaved);
  const setError = useLyricsCalibrationStore((state) => state.setError);

  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);
  const restoredRef = useRef(false);
  const restoredPathRef = useRef<string | null>(null);

  const { transport, currentTime, duration, isPlaying, rate, error: audioError } =
    useCalibrationAudio(session?.track.path ?? null);

  // Sesión inicial entregada por la ventana principal.
  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (!cancelled && !useLyricsCalibrationStore.getState().session) {
        setBootstrapError(
          "La sesión no llegó después de 8 segundos. Cierra la ventana y vuelve a abrirla."
        );
      }
    }, 8000);

    void getCalibrationWindowSession()
      .then((loaded) => {
        if (cancelled) return;
        if (!loaded) {
          setBootstrapError("No se recibió la sesión de calibración.");
          return;
        }
        useLyricsCalibrationStore
          .getState()
          .open(loaded as CalibrationSession, "window");
        setReady(true);
      })
      .catch((loadError) => {
        if (!cancelled) setBootstrapError(String(loadError));
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, []);

  // Si la ventana ya existe y la principal envía otra sesión, se reemplaza.
  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    void onCalibrationWindowSession((next) => {
      useLyricsCalibrationStore
        .getState()
        .replaceSession(next as CalibrationSession);
    }).then((stop) => {
      if (cancelled) stop();
      else unlisten = stop;
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  // Restaura tiempo y velocidad cuando el audio ya conoce su duración.
  useEffect(() => {
    if (!session) return;
    if (restoredPathRef.current !== session.track.path) {
      restoredPathRef.current = session.track.path;
      restoredRef.current = false;
    }
    if (restoredRef.current || duration <= 0) return;

    restoredRef.current = true;
    transport.seek(session.playback.currentTime);
    transport.setRate?.(session.playback.rate);
  }, [duration, session, transport]);

  // Confirmación de cierre y aviso a la ventana principal.
  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    void onCalibrationWindowCloseRequested(() => {
      const { dirty } = useLyricsCalibrationStore.getState();
      const canClose =
        !dirty ||
        window.confirm(
          "Hay cambios sin guardar en la letra. ¿Cerrar la ventana de calibración?"
        );
      if (canClose) void emitCalibrationClosedToMain();
      return canClose;
    }).then((stop) => {
      if (cancelled) stop();
      else unlisten = stop;
    });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  const handleSave = useCallback(async (): Promise<boolean> => {
    const current = useLyricsCalibrationStore.getState();
    if (!current.session) return false;
    if (!current.dirty) return true;
    if (savingRef.current) return false;

    const orphanEnds = countOrphanEndLines(current.lines);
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
      const result = await saveLyricsForTrack(
        current.session.track.path,
        current.lines
      );
      if (!result.ok) {
        setError(result.error ?? "No se pudo guardar la letra");
        return false;
      }

      markSaved();
      setError(null);
      await emitCalibrationSavedToMain({
        path: current.session.track.path,
        lrc: result.lrc,
      });
      return true;
    } catch (saveError) {
      setError(String(saveError));
      return false;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }, [markSaved, setError]);

  const handleClose = useCallback(() => {
    void closeCurrentCalibrationWindow();
  }, []);

  const handleNavigate = useCallback((index: number) => {
    const current = useLyricsCalibrationStore.getState().session;
    if (current) void loadCalibrationEntry(current.queue, index);
  }, []);

  const screenClass =
    "fixed inset-0 flex items-center justify-center bg-slate-50 px-6 text-center font-sans text-slate-900 dark:bg-[#050505] dark:text-slate-100";

  if (bootstrapError) {
    return (
      <div className={screenClass} data-theme={theme}>
        <div className="max-w-md">
          <p className="text-sm font-semibold text-red-600 dark:text-red-300">
            No se pudo abrir la ventana de calibración
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {bootstrapError}
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="mt-4 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-white/[0.08] dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-[#18212a]"
          >
            Cerrar ventana
          </button>
        </div>
      </div>
    );
  }

  if (!ready || !session) {
    return (
      <div className={screenClass} data-theme={theme}>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Cargando estudio de calibración…
        </p>
      </div>
    );
  }

  return (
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
    />
  );
}
