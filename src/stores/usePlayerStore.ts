import { create } from "zustand";
import { AudioMetadata } from "../types";
import { convertFileSrc } from "@tauri-apps/api/core";
import { useStatsStore } from "./useStatsStore";
import {
  initEqualizerEngine,
  updateEqualizerGains,
  getAudioFftData,
  resumeAudioContext,
} from "../services/equalizerService";
import { useEqualizerStore } from "./useEqualizerStore";

let hasCountedCurrentPlay = false;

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

  // Respaldo secundario mediante comando Tauri
  const { invoke } = await import("@tauri-apps/api/core");
  const bytes = await invoke<number[]>("read_audio_file", { path: filePath });
  const blob = new Blob([new Uint8Array(bytes)], { type: mime });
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

  // Actions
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
    set({ currentTime: time });

    const state = get();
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

    playTrack: async (track: AudioMetadata, newQueue?: AudioMetadata[]) => {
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
        // reset play count flag
        ...(() => { hasCountedCurrentPlay = false; return {}; })(),
        rating: 0,
      });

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
      set({ isPlaying: false, currentTime: 0 });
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
        set({ currentTime: time });
      }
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

    getFrequencyData: () => {
      return getAudioFftData();
    },
  };
});
