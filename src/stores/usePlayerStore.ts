import { create } from "zustand";
import { AudioMetadata } from "../types";
import { convertFileSrc } from "@tauri-apps/api/core";
import {
  parseLrc,
  parseLrcNative,
  fetchLyricsFromLrclib,
  LyricsResult,
  findActiveLineIndex,
  formatLinesToLrc,
  LyricLine,
} from "../services/lyricsService";
import { useStatsStore } from "./useStatsStore";
import { ipc } from "../lib/ipc";
import { saveLyricsForTrack } from "../services/lyricsPersistence";
import {
  initEqualizerEngine,
  updateEqualizerGains,
  getAudioFftData,
  resumeAudioContext,
} from "../services/equalizerService";
import { useEqualizerStore } from "./useEqualizerStore";
import { isSamePath } from "../lib/pathMatch";

let hasCountedCurrentPlay = false;
let lyricsFetchController: AbortController | null = null;
let lyricsFetchToken = 0;
const LYRICS_FETCH_TIMEOUT_MS = 15_000;

function cancelPendingLyricsFetch() {
  lyricsFetchToken += 1;
  if (lyricsFetchController) {
    lyricsFetchController.abort();
    lyricsFetchController = null;
  }
}

// Audio Engine Singleton
let globalAudio: HTMLAudioElement | null = null;
let currentBlobUrl: string | null = null;

function ensureEqualizerAttached(audio: HTMLAudioElement) {
  try {
    if (initEqualizerEngine(audio)) {
      resumeAudioContext();
      const { gains, isEnabled, preamp } = useEqualizerStore.getState();
      updateEqualizerGains(gains, isEnabled, preamp);
    }
  } catch (err) {
    console.warn("No se pudo adjuntar ecualizador a elemento de audio:", err);
  }
}

function revokeCurrentBlob() {
  if (currentBlobUrl) {
    URL.revokeObjectURL(currentBlobUrl);
    currentBlobUrl = null;
  }
}

function getAudioMimeType(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase();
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

async function loadViaBlob(filePath: string, audio: HTMLAudioElement): Promise<void> {
  revokeCurrentBlob();
  const mime = getAudioMimeType(filePath);

  // Intentar lectura binaria instantánea con plugin-fs (evita serializar megabytes en JSON)
  try {
    const { readFile } = await import("@tauri-apps/plugin-fs");
    const uint8 = await readFile(filePath);
    const blob = new Blob([uint8], { type: mime });
    currentBlobUrl = URL.createObjectURL(blob);
    audio.src = currentBlobUrl;
    return;
  } catch (fsErr) {
    console.warn("Lectura binaria con plugin-fs falló, intentando read_audio_file:", fsErr);
  }

  // Respaldo secundario mediante comando Tauri (respuesta binaria cruda).
  const payload = await ipc.library.readAudioFile(filePath);
  const bytes =
    payload instanceof ArrayBuffer
      ? new Uint8Array(payload)
      : new Uint8Array(payload);
  const blob = new Blob([bytes], { type: mime });
  currentBlobUrl = URL.createObjectURL(blob);
  audio.src = currentBlobUrl;
}

function getOrCreateAudio(): HTMLAudioElement {
  if (!globalAudio) {
    globalAudio = new Audio();
    globalAudio.preload = "auto";
    globalAudio.crossOrigin = "anonymous";
  }
  return globalAudio;
}

interface PlayerState {
  currentTrack: AudioMetadata | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  rating: number; // 0 to 5
  queue: AudioMetadata[];
  queueIndex: number;
  isShuffle: boolean;
  repeatMode: "off" | "all" | "one";
  lyrics: LyricsResult | null;
  activeLyricIndex: number;
  isLoadingLyrics: boolean;
  viewMode: "info" | "karaoke";
  karaokeStageMode: "normal" | "edit" | "tap_record";
  isRecordingTapSync: boolean;

  // Actions
  setViewMode: (mode: "info" | "karaoke") => void;
  setKaraokeStageMode: (mode: "normal" | "edit" | "tap_record") => void;
  setIsRecordingTapSync: (isRecording: boolean) => void;
  seekAndPlay: (time: number) => void;
  updateLyricLinesDraft: (lines: LyricLine[]) => void;
  fetchLyricsOnline: () => Promise<void>;
  saveSyncedLyrics: (lines: LyricLine[], targetPath?: string) => Promise<boolean>;
  loadLyricsForTrack: (track: AudioMetadata) => Promise<void>;
  syncTrackMetadata: (updatedTrack: Partial<AudioMetadata> & { path: string }) => void;
  playTrack: (track: AudioMetadata, newQueue?: AudioMetadata[]) => Promise<void>;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  stopTrack: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setRating: (rating: number) => void;
  playNext: () => void;
  playPrevious: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addToQueue: (tracks: AudioMetadata | AudioMetadata[]) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  getFrequencyData: () => Uint8Array | null;
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  const audio = getOrCreateAudio();

  // Audio Event Listeners (ligeros, sin bucles intensivos)
  audio.addEventListener("timeupdate", () => {
    const time = audio.currentTime;
    const state = get();
    let newIdx = state.activeLyricIndex;

    if (state.lyrics && state.lyrics.lines.length > 0) {
      newIdx = findActiveLineIndex(state.lyrics.lines, time, 0.15);
    }

    if (newIdx !== state.activeLyricIndex) {
      set({ currentTime: time, activeLyricIndex: newIdx });
    } else {
      set({ currentTime: time });
    }

    if (!hasCountedCurrentPlay && state.currentTrack) {
      if (time >= 30 || (audio.duration > 0 && time >= audio.duration * 0.5)) {
        hasCountedCurrentPlay = true;
        useStatsStore.getState().recordTrackPlay(state.currentTrack, time);
      }
    }
  });

  const updateDuration = () => {
    const dur = audio.duration || 0;
    set({ duration: dur });
  };

  audio.addEventListener("loadedmetadata", updateDuration);
  audio.addEventListener("durationchange", updateDuration);

  audio.addEventListener("play", () => {
    set({ isPlaying: true });
  });
  audio.addEventListener("pause", () => {
    set({ isPlaying: false });
  });

  audio.addEventListener("ended", () => {
    const currentState = get();
    if (!hasCountedCurrentPlay && currentState.currentTrack) {
      hasCountedCurrentPlay = true;
      useStatsStore.getState().recordTrackPlay(currentState.currentTrack, audio.duration || 0);
    }
    const { repeatMode, playNext } = get();
    if (repeatMode === "one") {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } else {
      playNext();
    }
  });

  // Listener de errores para telemetría sin carreras de revocación de blob
  audio.addEventListener("error", () => {
    const state = get();
    if (state.currentTrack && audio.error) {
      console.warn("Aviso en elemento de audio:", audio.error.message, "código:", audio.error.code);
    }
  });

  // Restore saved volume
  const rawVol = parseFloat(localStorage.getItem("kumbia_player_volume") || "0.85");
  const savedVolume = isNaN(rawVol) || rawVol <= 0 ? 0.85 : Math.min(1, rawVol);
  audio.volume = savedVolume;

  return {
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: savedVolume,
    isMuted: false,
    rating: 0,
    queue: [],
    queueIndex: -1,
    isShuffle: false,
    repeatMode: "off",
    lyrics: null,
    activeLyricIndex: -1,
    isLoadingLyrics: false,
    viewMode: "info",
    karaokeStageMode: "normal",
    isRecordingTapSync: false,

    playTrack: async (track: AudioMetadata, newQueue?: AudioMetadata[]) => {
      cancelPendingLyricsFetch();
      const state = get();
      const queue = newQueue || (state.queue.length > 0 ? state.queue : [track]);
      let qIdx = queue.findIndex((t) => t.path === track.path);
      if (qIdx === -1) {
        queue.push(track);
        qIdx = queue.length - 1;
      }

      set({
        currentTrack: track,
        queue,
        queueIndex: qIdx,
        currentTime: 0,
        activeLyricIndex: -1,
        isLoadingLyrics: false,
        // reset play count flag
        ...(() => { hasCountedCurrentPlay = false; return {}; })(),
        rating: 0,
      });

      // Cargar letra sincronizada en segundo plano sin bloquear reproducción
      get().loadLyricsForTrack(track);

      // Prepare audio source with robust fallback
      try {
        audio.pause();
        revokeCurrentBlob();
        ensureEqualizerAttached(audio);

        let src = "";
        try {
          src = convertFileSrc(track.path);
        } catch {
          src = "";
        }

        let success = false;
        if (src) {
          try {
            audio.src = src;
            await audio.play();
            success = true;
            set({ isPlaying: true });
          } catch (playErr) {
            console.warn("Fallo reproducción directa, activando respaldo binario rápido...", playErr);
            success = false;
          }
        }

        if (!success) {
          await loadViaBlob(track.path, audio);
          await audio.play();
          set({ isPlaying: true });
        }
      } catch (err) {
        console.error("No se pudo reproducir el archivo de audio:", err);
        set({ isPlaying: false });
      }
    },

    togglePlay: () => {
      const { isPlaying } = get();
      if (isPlaying) {
        audio.pause();
        set({ isPlaying: false });
      } else {
        ensureEqualizerAttached(audio);
        audio.play().then(() => {
          set({ isPlaying: true });
        }).catch(console.error);
      }
    },

    pause: () => {
      audio.pause();
      set({ isPlaying: false });
    },

    stopTrack: () => {
      audio.pause();
      audio.currentTime = 0;
      set({ isPlaying: false, currentTime: 0, activeLyricIndex: -1 });
    },

    resume: () => {
      ensureEqualizerAttached(audio);
      resumeAudioContext();
      audio.play().then(() => {
        set({ isPlaying: true });
      }).catch(console.error);
    },

    seek: (time: number) => {
      if (Number.isFinite(time)) {
        audio.currentTime = time;
        const { lyrics } = get();
        const newIdx =
          lyrics && lyrics.lines.length > 0
            ? findActiveLineIndex(lyrics.lines, time, 0.15)
            : -1;
        set({ currentTime: time, activeLyricIndex: newIdx });
      }
    },

    seekAndPlay: (time: number) => {
      if (Number.isFinite(time)) {
        const validTime = Math.max(0, time);
        audio.currentTime = validTime;
        const { lyrics } = get();
        const newIdx =
          lyrics && lyrics.lines.length > 0
            ? findActiveLineIndex(lyrics.lines, validTime, 0.15)
            : -1;
        set({ currentTime: validTime, activeLyricIndex: newIdx });
        ensureEqualizerAttached(audio);
        resumeAudioContext();
        audio
          .play()
          .then(() => {
            set({ isPlaying: true });
          })
          .catch(console.error);
      }
    },

    updateLyricLinesDraft: (lines: LyricLine[]) => {
      const { currentTrack, currentTime } = get();
      const hasSynced = lines.some((l) => l.time >= 0);
      const lrcContent = formatLinesToLrc(lines);
      const parsed: LyricsResult = {
        synced: hasSynced,
        lines,
        raw: lrcContent,
      };
      const activeIdx = findActiveLineIndex(lines, currentTime, 0.15);
      set({ lyrics: parsed, activeLyricIndex: activeIdx });
      if (currentTrack) {
        currentTrack.lyrics = lrcContent;
        currentTrack.has_lyrics = hasSynced;
      }
    },

    setIsRecordingTapSync: (isRecording: boolean) => {
      set({ isRecordingTapSync: isRecording });
    },

    setVolume: (volume: number) => {
      const vol = Math.max(0, Math.min(1, volume));
      audio.volume = vol;
      localStorage.setItem("kumbia_player_volume", vol.toString());
      set({ volume: vol, isMuted: vol === 0 });
    },

    toggleMute: () => {
      const { isMuted, volume } = get();
      if (isMuted) {
        audio.volume = volume;
        set({ isMuted: false });
      } else {
        audio.volume = 0;
        set({ isMuted: true });
      }
    },

    setRating: (rating: number) => {
      set({ rating: Math.max(0, Math.min(5, rating)) });
    },

    playNext: () => {
      const { queue, queueIndex, isShuffle, playTrack } = get();
      if (queue.length === 0) return;

      if (isShuffle) {
        const nextIdx = Math.floor(Math.random() * queue.length);
        playTrack(queue[nextIdx], queue);
      } else {
        const nextIdx = (queueIndex + 1) % queue.length;
        playTrack(queue[nextIdx], queue);
      }
    },

    playPrevious: () => {
      const { queue, queueIndex, playTrack } = get();
      if (queue.length === 0) return;

      const prevIdx = queueIndex <= 0 ? queue.length - 1 : queueIndex - 1;
      playTrack(queue[prevIdx], queue);
    },

    toggleShuffle: () => {
      set((state) => ({ isShuffle: !state.isShuffle }));
    },

    toggleRepeat: () => {
      const modes: ("off" | "all" | "one")[] = ["off", "all", "one"];
      const current = get().repeatMode;
      const nextIdx = (modes.indexOf(current) + 1) % modes.length;
      set({ repeatMode: modes[nextIdx] });
    },

    addToQueue: (tracks: AudioMetadata | AudioMetadata[]) => {
      const newTracks = Array.isArray(tracks) ? tracks : [tracks];
      set((state) => ({
        queue: [...state.queue, ...newTracks],
      }));
    },

    removeFromQueue: (index: number) => {
      set((state) => {
        const newQueue = state.queue.filter((_, i) => i !== index);
        let newIdx = state.queueIndex;
        if (index < state.queueIndex) {
          newIdx = Math.max(0, state.queueIndex - 1);
        } else if (index === state.queueIndex) {
          newIdx = Math.min(newIdx, newQueue.length - 1);
        }
        return {
          queue: newQueue,
          queueIndex: newIdx,
        };
      });
    },

    clearQueue: () => {
      set({
        queue: [],
        queueIndex: -1,
      });
    },

    setViewMode: (mode: "info" | "karaoke") => {
      set({ viewMode: mode });
    },

    setKaraokeStageMode: (mode: "normal" | "edit" | "tap_record") => {
      set({ karaokeStageMode: mode });
    },

    loadLyricsForTrack: async (track: AudioMetadata) => {
      // 1. Si la pista ya tiene la letra en memoria
      if (track.lyrics && track.lyrics.trim().length > 0) {
        const parsed = await parseLrcNative(track.lyrics, track.duration_secs);
        set({ lyrics: parsed, activeLyricIndex: 0 });
        return;
      }

      // 2. Si tiene etiqueta de letra pero no se leyó en la carga masiva, leer bajo demanda
      if (track.has_lyrics) {
        try {
          const metas = await ipc.tags.readTracksMetadata([track.path]);
          if (metas && metas[0] && metas[0].lyrics) {
            const parsed = await parseLrcNative(metas[0].lyrics, track.duration_secs);
            track.lyrics = metas[0].lyrics;
            set({ lyrics: parsed, activeLyricIndex: 0 });
            return;
          }
        } catch (err) {
          console.warn("No se pudo cargar letra bajo demanda:", err);
        }
      }

      // 3. Si no tiene letra local, resetear estado
      set({ lyrics: null, activeLyricIndex: -1 });
    },

    syncTrackMetadata: (updatedTrack: Partial<AudioMetadata> & { path: string }) => {
      const { currentTrack, queue, currentTime } = get();

      // Limpiar campos undefined o null para nunca sobreescribir datos válidos en memoria
      const cleanUpdate: Record<string, any> = {};
      for (const [k, v] of Object.entries(updatedTrack)) {
        if (v !== undefined && v !== null) {
          cleanUpdate[k] = v;
        }
      }

      // Actualizar también la cola si contiene esta pista
      const hasInQueue = queue.some((t) => isSamePath(t.path, updatedTrack.path));
      const nextQueue = hasInQueue
        ? queue.map((t) => (isSamePath(t.path, updatedTrack.path) ? { ...t, ...cleanUpdate } : t))
        : queue;

      if (!currentTrack || !isSamePath(currentTrack.path, updatedTrack.path)) {
        if (hasInQueue) {
          set({ queue: nextQueue });
        }
        return;
      }

      const mergedTrack: AudioMetadata = {
        ...currentTrack,
        ...cleanUpdate,
      };

      // Si las letras cambiaron con contenido de texto no vacío
      const lyricsChanged =
        typeof updatedTrack.lyrics === "string" &&
        updatedTrack.lyrics.trim().length > 0 &&
        updatedTrack.lyrics !== currentTrack.lyrics;

      let nextLyrics = get().lyrics;
      if (lyricsChanged) {
        nextLyrics = parseLrc(updatedTrack.lyrics!, mergedTrack.duration_secs);
      }

      set({
        currentTrack: mergedTrack,
        queue: nextQueue,
        ...(lyricsChanged
          ? {
              lyrics: nextLyrics,
              activeLyricIndex:
                nextLyrics && nextLyrics.lines.length > 0
                  ? findActiveLineIndex(nextLyrics.lines, currentTime, 0.15)
                  : -1,
            }
          : {}),
      });
    },

    fetchLyricsOnline: async () => {
      const { currentTrack } = get();
      if (!currentTrack) return;

      cancelPendingLyricsFetch();
      const controller = new AbortController();
      const requestToken = ++lyricsFetchToken;
      lyricsFetchController = controller;
      const sourcePath = currentTrack.path;
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        LYRICS_FETCH_TIMEOUT_MS
      );

      set({ isLoadingLyrics: true });
      try {
        const artist = currentTrack.artist || currentTrack.album_artist || "";
        const title = currentTrack.title || currentTrack.filename || "";
        const album = currentTrack.album || undefined;
        const result = await fetchLyricsFromLrclib(
          artist,
          title,
          album,
          currentTrack.duration_secs,
          controller.signal
        );

        if (controller.signal.aborted) return;

        // La pista pudo cambiar durante la espera: no aplicar ni escribir en otra.
        const latestTrack = get().currentTrack;
        if (!isSamePath(latestTrack?.path, sourcePath)) {
          console.warn(
            "Se descartó la letra descargada porque cambió la pista activa."
          );
          return;
        }

        if (!result || result.lines.length === 0) {
          alert(
            `No se encontraron letras en línea para "${title}" de "${artist}".`
          );
          return;
        }

        const alreadyHasLyrics = Boolean(
          latestTrack?.lyrics?.trim() || get().lyrics?.lines.length
        );
        if (
          alreadyHasLyrics &&
          !window.confirm(
            `Ya existe una letra para "${title}". ¿Reemplazarla por la descargada?`
          )
        ) {
          return;
        }

        set({ lyrics: result, activeLyricIndex: 0 });
        // Solo persistir si la respuesta trae timestamps y sigue siendo la pista origen.
        if (result.synced) {
          await get().saveSyncedLyrics(result.lines, sourcePath);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Error al buscar letras en línea:", err);
      } finally {
        window.clearTimeout(timeoutId);
        if (requestToken === lyricsFetchToken) {
          lyricsFetchController = null;
          set({ isLoadingLyrics: false });
        }
      }
    },

    saveSyncedLyrics: async (lines: LyricLine[], targetPath?: string) => {
      const { currentTrack, currentTime } = get();
      if (!currentTrack || lines.length === 0) return false;

      // Nunca escribir la letra de una pista en otra si el destino no coincide.
      if (targetPath && !isSamePath(currentTrack.path, targetPath)) {
        console.warn(
          "Se rechazó el guardado de letras: la pista activa no coincide con la consultada."
        );
        return false;
      }

      const lrcContent = formatLinesToLrc(lines);
      const parsed = await parseLrcNative(lrcContent, currentTrack.duration_secs);

      // El parseo es asíncrono: la pista pudo cambiar durante la espera.
      if (!isSamePath(get().currentTrack?.path, currentTrack.path)) {
        console.warn(
          "Se descartó el guardado de letras porque la pista activa cambió."
        );
        return false;
      }

      // 1. Actualizar estado reactivo de forma inmediata en el reproductor preservando la posición actual
      const activeIdx = findActiveLineIndex(parsed.lines, currentTime, 0.15);
      set({ lyrics: parsed, activeLyricIndex: activeIdx >= 0 ? activeIdx : 0 });
      currentTrack.lyrics = lrcContent;
      currentTrack.has_lyrics = true;

      // 2. Persistir permanentemente en archivo físico a través del servicio
      const result = await saveLyricsForTrack(currentTrack.path, lines);
      if (!result.ok) {
        console.error(
          "Error al guardar letras sincronizadas en disco:",
          result.error
        );
        return false;
      }

      // 3. Actualizar la biblioteca local en Zustand
      const { useLibraryStore } = await import("./useLibraryStore");
      useLibraryStore.getState().updateTracksFromUpdates([
        {
          path: currentTrack.path,
          lyrics: lrcContent,
        },
      ]);
      return true;
    },

    getFrequencyData: () => {
      return getAudioFftData();
    },
  };
});
