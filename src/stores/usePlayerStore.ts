import { create } from "zustand";
import { AudioMetadata } from "../types";
import { parseLrc, fetchLyricsFromLrclib, LyricsResult } from "../services/lyricsService";
import { convertFileSrc } from "@tauri-apps/api/core";

// Audio Engine Singletons
let globalAudio: HTMLAudioElement | null = null;
let audioContext: AudioContext | null = null;
let analyserNode: AnalyserNode | null = null;
let audioSourceNode: MediaElementAudioSourceNode | null = null;
let freqDataArray: Uint8Array | null = null;

function getOrCreateAudio(): HTMLAudioElement {
  if (!globalAudio) {
    globalAudio = new Audio();
    globalAudio.preload = "auto";
  }
  return globalAudio;
}

function initWebAudio(audio: HTMLAudioElement) {
  if (audioContext) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    audioContext = new AudioCtx();
    analyserNode = audioContext.createAnalyser();
    analyserNode.fftSize = 128; // 64 frequency bins for crisp visualizer
    analyserNode.smoothingTimeConstant = 0.8;

    audioSourceNode = audioContext.createMediaElementSource(audio);
    audioSourceNode.connect(analyserNode);
    analyserNode.connect(audioContext.destination);

    freqDataArray = new Uint8Array(analyserNode.frequencyBinCount);
  } catch (e) {
    // MediaElementSource might throw if already connected or restricted
    console.warn("Web Audio API visualizer init:", e);
  }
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
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setRating: (rating: number) => void;
  playNext: () => void;
  playPrevious: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addToQueue: (tracks: AudioMetadata | AudioMetadata[]) => void;
  clearQueue: () => void;
  fetchLyricsOnline: () => Promise<void>;
  getFrequencyData: () => Uint8Array | null;
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  const audio = getOrCreateAudio();

  // Audio Event Listeners
  audio.addEventListener("timeupdate", () => {
    const time = audio.currentTime;
    const { lyrics } = get();

    let activeIdx = -1;
    if (lyrics && lyrics.synced && lyrics.lines.length > 0) {
      // Find the active lyric line for current timestamp
      for (let i = 0; i < lyrics.lines.length; i++) {
        if (lyrics.lines[i].time <= time + 0.2) {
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
  });

  audio.addEventListener("loadedmetadata", () => {
    set({
      duration: audio.duration || 0,
    });
  });

  audio.addEventListener("durationchange", () => {
    set({
      duration: audio.duration || 0,
    });
  });

  audio.addEventListener("play", () => set({ isPlaying: true }));
  audio.addEventListener("pause", () => set({ isPlaying: false }));

  audio.addEventListener("ended", () => {
    const { repeatMode, playNext } = get();
    if (repeatMode === "one") {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } else {
      playNext();
    }
  });

  // Restore saved volume
  const savedVolume = parseFloat(localStorage.getItem("kumbia_player_volume") || "0.85");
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
        activeLyricIndex: -1,
        rating: 0,
      });

      // Prepare audio source
      try {
        let src = "";
        try {
          src = convertFileSrc(track.path);
        } catch {
          src = track.path;
        }

        audio.src = src;
        initWebAudio(audio);

        if (audioContext && audioContext.state === "suspended") {
          await audioContext.resume();
        }

        await audio.play();
        set({ isPlaying: true });
      } catch (err) {
        console.error("Error playing audio track:", err);
      }

      // Load lyrics: local metadata first, then online fallback if missing
      if (track.lyrics) {
        const parsed = parseLrc(track.lyrics);
        set({ lyrics: parsed, isLoadingLyrics: false });
      } else {
        // Try fetching automatically from LRCLIB
        set({ isLoadingLyrics: true });
        try {
          const onlineLyrics = await fetchLyricsFromLrclib(
            track.artist || "",
            track.title || "",
            track.album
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
      } else {
        if (audioContext && audioContext.state === "suspended") {
          audioContext.resume().catch(() => {});
        }
        audio.play().catch(console.error);
      }
    },

    pause: () => {
      audio.pause();
    },

    resume: () => {
      if (audioContext && audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
      }
      audio.play().catch(console.error);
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
        audio.volume = volume > 0 ? volume : 0.8;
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

    clearQueue: () => {
      audio.pause();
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
      const { currentTrack } = get();
      if (!currentTrack) return;
      set({ isLoadingLyrics: true });
      try {
        const res = await fetchLyricsFromLrclib(
          currentTrack.artist || "",
          currentTrack.title || "",
          currentTrack.album
        );
        set({ lyrics: res, isLoadingLyrics: false });
      } catch {
        set({ isLoadingLyrics: false });
      }
    },

    getFrequencyData: () => {
      if (analyserNode && freqDataArray) {
        analyserNode.getByteFrequencyData(freqDataArray as any);
        return freqDataArray;
      }
      return null;
    },
  };
});
