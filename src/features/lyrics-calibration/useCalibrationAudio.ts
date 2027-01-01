import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CalibrationTransport } from "./types";
import {
  loadCalibrationAudio,
  loadCalibrationAudioFallback,
  type AudioSourceCleanup,
} from "../../services/audioSource";

interface CalibrationAudioState {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  rate: number;
  volume: number;
  error: string | null;
}

const ERROR_LOAD = "No se pudo cargar el audio de la pista.";
const ERROR_PLAY = "No se pudo reproducir el audio de la pista.";

const INITIAL_STATE: CalibrationAudioState = {
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  rate: 1,
  volume: 1,
  error: null,
};

/**
 * Transporte de audio exclusivo del estudio de calibración.
 *
 * Crea su propio `HTMLAudioElement` para no compartir fuente, cola ni
 * estadísticas con el reproductor principal: abrir el estudio nunca debe
 * cortar lo que suena en la biblioteca. La vía normal es el protocolo `asset`
 * de Tauri; si el elemento rechaza la reproducción, se reintenta una vez con
 * un blob leído por IPC.
 *
 * `transport.currentTime` consulta el reloj vivo del elemento, pensado para
 * acciones (marcar, ajustar, registrar tiempos). Los campos `currentTime`,
 * `duration` e `isPlaying` que devuelve el hook son la copia reactiva para
 * renderizar y pueden ir un `timeupdate` (~250 ms) por detrás.
 */
export function useCalibrationAudio(path: string | null): {
  transport: CalibrationTransport;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  rate: number;
  volume: number;
  error: string | null;
} {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pathRef = useRef<string | null>(null);
  const cleanupRef = useRef<AudioSourceCleanup | null>(null);
  const disposedRef = useRef(false);
  const stateRef = useRef<CalibrationAudioState>(INITIAL_STATE);
  const [state, setState] = useState<CalibrationAudioState>(INITIAL_STATE);

  const update = useCallback((partial: Partial<CalibrationAudioState>) => {
    if (disposedRef.current) return;
    stateRef.current = { ...stateRef.current, ...partial };
    setState(stateRef.current);
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    update({ isPlaying: false });
  }, [update]);

  const seek = useCallback(
    (time: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const duration = stateRef.current.duration;
      const target = Math.max(0, duration > 0 ? Math.min(time, duration) : time);
      audio.currentTime = target;
      update({ currentTime: target });
    },
    [update]
  );

  const setRate = useCallback(
    (rate: number) => {
      const audio = audioRef.current;
      if (audio) audio.playbackRate = rate;
      update({ rate });
    },
    [update]
  );

  const setVolume = useCallback(
    (volume: number) => {
      const next = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 1));
      const audio = audioRef.current;
      if (audio) audio.volume = next;
      update({ volume: next });
    },
    [update]
  );

  /** Detiene la pista y la devuelve al inicio, conservando velocidad y volumen. */
  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    update({ isPlaying: false, currentTime: 0 });
  }, [update]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    update({ error: null });

    audio.play().catch(async () => {
      const currentPath = pathRef.current;
      if (!currentPath) {
        update({ isPlaying: false, error: ERROR_PLAY });
        return;
      }
      try {
        // La fuente directa no sirvió: reintenta una sola vez con blob por IPC.
        cleanupRef.current?.();
        cleanupRef.current = null;
        const cleanup = await loadCalibrationAudioFallback(
          audio,
          currentPath,
          () => pathRef.current === currentPath
        );
        if (pathRef.current !== currentPath) {
          // La pista cambió mientras se leía el blob: descarta la fuente vieja
          // y restablece la actual para no reproducir la canción equivocada.
          cleanup();
          const activePath = pathRef.current;
          if (activePath) {
            void loadCalibrationAudio(audio, activePath, () => pathRef.current === activePath);
          } else {
            audio.removeAttribute("src");
            audio.load();
          }
          return;
        }
        cleanupRef.current = cleanup;
        await audio.play();
      } catch {
        update({ isPlaying: false, error: ERROR_PLAY });
      }
    });
  }, [update]);

  // Elemento propio del estudio y sus eventos: vive lo que vive el hook.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audio.volume = stateRef.current.volume;
    audioRef.current = audio;
    disposedRef.current = false;

    const handleTimeUpdate = () => update({ currentTime: audio.currentTime });
    const handleLoadedMetadata = () =>
      update({ duration: Number.isFinite(audio.duration) ? audio.duration : 0 });
    const handleEnded = () =>
      update({ isPlaying: false, currentTime: audio.currentTime });
    const handleError = () => update({ isPlaying: false, error: ERROR_LOAD });
    const handlePlay = () => update({ isPlaying: true, error: null });
    const handlePause = () => update({ isPlaying: false });

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      disposedRef.current = true;
      pathRef.current = null;
      audio.pause();
      cleanupRef.current?.();
      cleanupRef.current = null;
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [update]);

  // Cada pista nueva reemplaza la fuente, libera la anterior y vuelve a cero.
  useEffect(() => {
    const audio = audioRef.current;
    pathRef.current = path;
    if (!audio) return;

    audio.pause();
    cleanupRef.current?.();
    cleanupRef.current = null;
    audio.currentTime = 0;
    update({ currentTime: 0, duration: 0, isPlaying: false, error: null });

    if (!path) {
      audio.removeAttribute("src");
      audio.load();
      return;
    }

    let cancelled = false;
    const cleanup = () => {
      cancelled = true;
    };

    loadCalibrationAudio(audio, path, () => !cancelled && pathRef.current === path)
      .then((release) => {
        if (cancelled || pathRef.current !== path) {
          release();
          return;
        }
        cleanupRef.current = release;
        audio.currentTime = 0;
      })
      .catch(() => {
        if (!cancelled) update({ error: ERROR_LOAD });
      });

    return cleanup;
  }, [path, update]);

  // `currentTime` lee el reloj real del elemento para que las marcas caigan en
  // el instante exacto aunque el último `timeupdate` tenga hasta ~250 ms de
  // retraso. Los campos reactivos del retorno existen solo para pintar.
  const transport = useMemo<CalibrationTransport>(
    () => ({
      get isPlaying() {
        return stateRef.current.isPlaying;
      },
      get currentTime() {
        return audioRef.current?.currentTime ?? stateRef.current.currentTime;
      },
      get duration() {
        return stateRef.current.duration;
      },
      play,
      pause,
      seek,
      setRate,
      stop,
      setVolume,
    }),
    [play, pause, seek, setRate, stop, setVolume]
  );

  return {
    transport,
    currentTime: state.currentTime,
    duration: state.duration,
    isPlaying: state.isPlaying,
    rate: state.rate,
    volume: state.volume,
    error: state.error,
  };
}
