import { create } from "zustand";
import { AudioMetadata } from "../types";
import {
  parseLrc,
  fetchLyricsFromLrclib,
  LyricsResult,
  findActiveLineIndex,
  formatLinesToLrc,
  LyricLine,
} from "../services/lyricsService";
import { convertFileSrc } from "@tauri-apps/api/core";
import { useStatsStore } from "./useStatsStore";

let hasCountedCurrentPlay = false;

// Audio Engine Singleton
let globalAudio: HTMLAudioElement | null = null;
let currentBlobUrl: string | null = null;
let rafId: number | null = null;
let lastTimeUpdateDispatch = 0;

function startHighPrecisionClock(audio: HTMLAudioElement) {
  if (rafId) cancelAnimationFrame(rafId);

  const tick = () => {
    if (!audio || audio.paused || audio.ended) {
      rafId = null;
      return;
    }

    const time = audio.currentTime;
    const now = performance.now();
    const state = usePlayerStore.getState();
    const { lyrics, activeLyricIndex } = state;

    // 1. Emit exact time to CSS variable on root for 60/120 FPS GPU animations (zero React re-renders)
    document.documentElement.style.setProperty("--song-time", `${time}`);

    // 2. Binary search O(log N) for active lyric index with 150ms anticipation offset
    if (lyrics && lyrics.synced && lyrics.lines.length > 0) {
      const newIdx = findActiveLineIndex(lyrics.lines, time, 0.15);
      if (newIdx !== activeLyricIndex) {
        usePlayerStore.setState({ activeLyricIndex: newIdx, currentTime: time });
        lastTimeUpdateDispatch = now;
      }
    }

    // 3. Throttle scrubber/progress bar re-renders to ~14 FPS (every 70ms) to keep UI responsive
    if (now - lastTimeUpdateDispatch >= 70) {
      lastTimeUpdateDispatch = now;
      usePlayerStore.setState({ currentTime: time });

      // Count play for stats
      if (!hasCountedCurrentPlay && state.currentTrack) {
        if (time >= 30 || (audio.duration > 0 && time >= audio.duration * 0.5)) {
          hasCountedCurrentPlay = true;
          useStatsStore.getState().recordTrackPlay(state.currentTrack, time);
        }
      }
    }

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);
}

function stopHighPrecisionClock() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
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
  const { invoke } = await import("@tauri-apps/api/core");
  const bytes = await invoke<number[]>("read_audio_file", { path: filePath });
  const mime = getAudioMimeType(filePath);
  const blob = new Blob([new Uint8Array(bytes)], { type: mime });
  currentBlobUrl = URL.createObjectURL(blob);
  audio.src = currentBlobUrl;
}

function getOrCreateAudio(): HTMLAudioElement {
  if (!globalAudio) {
    globalAudio = new Audio();
    globalAudio.preload = "auto";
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
  isLoadingLyrics: boolean;
  activeLyricIndex: number;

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
  fetchLyricsOnline: () => Promise<void>;
  saveSyncedLyrics: (lines: LyricLine[]) => Promise<boolean>;
  getFrequencyData: () => Uint8Array | null;
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  const audio = getOrCreateAudio();

  // Audio Event Listeners
  audio.addEventListener("timeupdate", () => {
    const time = audio.currentTime;
    const { lyrics } = get();

    let activeIdx = -1;
    if (lyrics && lyrics.lines.length > 0) {
      // Find the active lyric line for current timestamp
      for (let i = 0; i < lyrics.lines.length; i++) {
        if (lyrics.lines[i].time <= time + 0.25) {
          activeIdx = i;
        } else {
          break;
        }
      }
    }

    set({
      currentTime: time,
      activeLyricIndex: activeIdx,
    });

    const state = get();
    if (!hasCountedCurrentPlay && state.currentTrack) {
      if (time >= 30 || (audio.duration > 0 && time >= audio.duration * 0.5)) {
        hasCountedCurrentPlay = true;
        useStatsStore.getState().recordTrackPlay(state.currentTrack, time);
      }
    }
  });

  const updateDurationAndLyrics = () => {
    const dur = audio.duration || 0;
    set({ duration: dur });

    const { lyrics } = get();
    if (lyrics && !lyrics.synced && lyrics.lines.length > 0 && dur > 0) {
      const intro = Math.min(8, dur * 0.05);
      const outro = Math.min(8, dur * 0.05);
      const vocalDuration = Math.max(1, dur - intro - outro);
      const step = vocalDuration / lyrics.lines.length;
      const remappedLines = lyrics.lines.map((l, i) => ({
        time: intro + i * step,
        text: l.text,
      }));
      set({ lyrics: { ...lyrics, lines: remappedLines } });
    }
  };

  audio.addEventListener("loadedmetadata", updateDurationAndLyrics);
  audio.addEventListener("durationchange", updateDurationAndLyrics);

  audio.addEventListener("play", () => {
    set({ isPlaying: true });
    startHighPrecisionClock(audio);
  });
  audio.addEventListener("pause", () => {
    set({ isPlaying: false });
    stopHighPrecisionClock();
  });

  audio.addEventListener("ended", () => {
    stopHighPrecisionClock();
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

  // Fallback if direct asset protocol fails (e.g. drive letter scope or 403)
  audio.addEventListener("error", async () => {
    const state = get();
    if (state.currentTrack && audio.src && !audio.src.startsWith("blob:")) {
      console.warn("El audio falló con convertFileSrc, intentando respaldo con Blob...", audio.error);
      try {
        await loadViaBlob(state.currentTrack.path, audio);
        await audio.play();
        set({ isPlaying: true });
      } catch (err) {
        console.error("Error en respaldo Blob de audio:", err);
        set({ isPlaying: false });
      }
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
    isLoadingLyrics: false,
    activeLyricIndex: -1,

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
        lyrics: null,
        // reset play count flag
        ...(() => { hasCountedCurrentPlay = false; return {}; })(),
        activeLyricIndex: -1,
        rating: 0,
      });

      // Prepare audio source with robust fallback
      try {
        let src = "";
        try {
          src = convertFileSrc(track.path);
        } catch {
          src = "";
        }

        let success = false;
        if (src) {
          try {
            revokeCurrentBlob();
            audio.src = src;
            audio.currentTime = 0;
            await audio.play();
            success = true;
            set({ isPlaying: true });
          } catch (playErr) {
            console.warn("Fallo reproducción directa, activando Blob fallback:", playErr);
            success = false;
          }
        }

        if (!success) {
          await loadViaBlob(track.path, audio);
          audio.currentTime = 0;
          await audio.play();
          set({ isPlaying: true });
        }
      } catch (err) {
        console.error("No se pudo reproducir el archivo de audio:", err);
        set({ isPlaying: false });
      }

      // Load lyrics: local metadata first, then online fallback if missing
      if (track.lyrics) {
        const parsed = parseLrc(track.lyrics, track.duration_secs);
        set({ lyrics: parsed, isLoadingLyrics: false });
      } else {
        // Try fetching automatically from LRCLIB
        set({ isLoadingLyrics: true });
        try {
          const onlineLyrics = await fetchLyricsFromLrclib(
            track.artist || "",
            track.title || "",
            track.album,
            track.duration_secs
          );
          if (onlineLyrics) {
            set({ lyrics: onlineLyrics, isLoadingLyrics: false });
          } else {
            set({ lyrics: null, isLoadingLyrics: false });
          }
        } catch {
          set({ lyrics: null, isLoadingLyrics: false });
        }
      }
    },

    togglePlay: () => {
      const { isPlaying, currentTrack, queue } = get();
      if (!currentTrack) {
        if (queue.length > 0) {
          get().playTrack(queue[0]);
        }
        return;
      }

      if (isPlaying) {
        audio.pause();
        set({ isPlaying: false });
      } else {
        audio.play().then(() => {
          set({ isPlaying: true });
        }).catch(console.error);
      }
    },

    pause: () => {
      audio.pause();
      stopHighPrecisionClock();
      set({ isPlaying: false });
    },

    stopTrack: () => {
      audio.pause();
      audio.currentTime = 0;
      stopHighPrecisionClock();
      set({ isPlaying: false, currentTime: 0, activeLyricIndex: -1 });
    },

    resume: () => {
      audio.play().then(() => {
        set({ isPlaying: true });
        startHighPrecisionClock(audio);
      }).catch(console.error);
    },

    seek: (time: number) => {
      if (Number.isFinite(time)) {
        audio.currentTime = time;
        const { lyrics } = get();
        const newIdx =
          lyrics?.synced && lyrics.lines.length > 0
            ? findActiveLineIndex(lyrics.lines, time, 0.15)
            : -1;
        set({ currentTime: time, activeLyricIndex: newIdx });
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
        const restoreVol = volume > 0 ? volume : 0.85;
        audio.volume = restoreVol;
        set({ isMuted: false, volume: restoreVol });
      } else {
        audio.volume = 0;
        set({ isMuted: true });
      }
    },

    setRating: (rating: number) => {
      const current = get().currentTrack;
      if (current) {
        useStatsStore.getState().setTrackRating(current.path, rating);
      }
      set({ rating: Math.max(0, Math.min(5, rating)) });
    },

    playNext: () => {
      const { queue, queueIndex, isShuffle, repeatMode, playTrack } = get();
      if (queue.length === 0) return;

      if (isShuffle) {
        const nextIdx = Math.floor(Math.random() * queue.length);
        playTrack(queue[nextIdx]);
        return;
      }

      const nextIdx = queueIndex + 1;
      if (nextIdx < queue.length) {
        playTrack(queue[nextIdx]);
      } else if (repeatMode === "all") {
        playTrack(queue[0]);
      } else {
        set({ isPlaying: false });
      }
    },

    playPrevious: () => {
      const { queue, queueIndex, currentTime, playTrack, seek } = get();
      if (queue.length === 0) return;

      // If more than 3 seconds into the song, restart song
      if (currentTime > 3) {
        seek(0);
        return;
      }

      const prevIdx = queueIndex - 1;
      if (prevIdx >= 0) {
        playTrack(queue[prevIdx]);
      } else {
        playTrack(queue[queue.length - 1]);
      }
    },

    toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),

    toggleRepeat: () => {
      set((state) => {
        const nextMode =
          state.repeatMode === "off" ? "all" : state.repeatMode === "all" ? "one" : "off";
        return { repeatMode: nextMode };
      });
    },

    addToQueue: (tracks: AudioMetadata | AudioMetadata[]) => {
      const newTracks = Array.isArray(tracks) ? tracks : [tracks];
      set((state) => {
        const existingPaths = new Set(state.queue.map((t) => t.path));
        const filtered = newTracks.filter((t) => !existingPaths.has(t.path));
        return { queue: [...state.queue, ...filtered] };
      });
    },

    removeFromQueue: (index: number) => {
      set((state) => {
        const newQueue = state.queue.filter((_, i) => i !== index);
        let newIndex = state.queueIndex;
        if (index < state.queueIndex) {
          newIndex = Math.max(0, state.queueIndex - 1);
        } else if (index === state.queueIndex) {
          if (newIndex >= newQueue.length) {
            newIndex = newQueue.length - 1;
          }
        }
        return {
          queue: newQueue,
          queueIndex: newIndex,
        };
      });
    },

    clearQueue: () => {
      audio.pause();
      revokeCurrentBlob();
      set({
        queue: [],
        queueIndex: -1,
        currentTrack: null,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        lyrics: null,
        activeLyricIndex: -1,
      });
    },

    fetchLyricsOnline: async () => {
      const { currentTrack, duration } = get();
      if (!currentTrack) return;
      set({ isLoadingLyrics: true });
      try {
        const res = await fetchLyricsFromLrclib(
          currentTrack.artist || "",
          currentTrack.title || "",
          currentTrack.album,
          duration || currentTrack.duration_secs
        );
        set({ lyrics: res, isLoadingLyrics: false });
      } catch {
        set({ isLoadingLyrics: false });
      }
    },

    saveSyncedLyrics: async (lines: LyricLine[]) => {
      const { currentTrack } = get();
      if (!currentTrack || lines.length === 0) return false;

      const lrcContent = formatLinesToLrc(lines);
      const parsed = parseLrc(lrcContent, currentTrack.duration_secs);

      // 1. Actualizar estado reactivo de forma inmediata en el reproductor
      set({ lyrics: parsed, activeLyricIndex: 0 });

      // 2. Persistir permanentemente en archivo físico a través de Tauri IPC
      try {
        const { invoke } = await import("@tauri-apps/api/core");
        await invoke("save_tracks_metadata", {
          updates: [
            {
              path: currentTrack.path,
              lyrics: lrcContent,
            },
          ],
        });

        // 3. Actualizar la biblioteca local en Zustand
        const { useLibraryStore } = await import("./useLibraryStore");
        useLibraryStore.getState().updateTracksFromUpdates([
          {
            path: currentTrack.path,
            lyrics: lrcContent,
          },
        ]);
        return true;
      } catch (err) {
        console.error("Error al guardar letras sincronizadas en disco:", err);
        return false;
      }
    },

    getFrequencyData: () => {
      return null;
    },
  };
});
