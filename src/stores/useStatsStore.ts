import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { AudioMetadata } from "../types";
import { splitMultiValue } from "../lib/multiValue";

export interface TrackPlayStats {
  playCount: number;
  skipCount: number;
  lastPlayed: number; // Unix timestamp ms
  firstPlayed: number;
  rating?: number;
}

export interface ArtistPlayStats {
  totalPlays: number;
  lastPlayed: number;
}

export interface PlayHistoryItem {
  id: string;
  filePath: string;
  title: string;
  artist: string;
  albumArtist?: string;
  album?: string;
  timestamp: number;
  duration: number;
}

interface StatsState {
  // Map of filePath -> stats
  trackStats: Record<string, TrackPlayStats>;
  // Map of artistName (trimmed lowercase or exact) -> stats
  artistStats: Record<string, ArtistPlayStats>;
  // Recent playback history (limited to last 500 entries)
  history: PlayHistoryItem[];

  // Actions
  recordTrackPlay: (track: AudioMetadata, playedDuration?: number) => void;
  recordTrackSkip: (track: AudioMetadata) => void;
  setTrackRating: (filePath: string, rating: number) => void;
  getTrackPlayCount: (filePath: string) => number;
  getArtistPlayCount: (artistName: string) => number;
  getTopTracksForArtist: (artistName: string, limit?: number) => { filePath: string; playCount: number }[];
  clearAllStats: () => void;
}

export const useStatsStore = create<StatsState>()(
  persist(
    (set, get) => ({
      trackStats: {},
      artistStats: {},
      history: [],

      recordTrackPlay: (track: AudioMetadata, playedDuration?: number) => {
        if (!track || !track.path) return;
        const now = Date.now();
        const path = track.path;
        const singerValues = splitMultiValue(track.album_artist);
        const groupValues = splitMultiValue(track.artist);
        const primaryArtist =
          singerValues[0] || groupValues[0] || "Desconocido";

        set((state) => {
          // 1. Update Track Stats
          const prevTrack = state.trackStats[path] || {
            playCount: 0,
            skipCount: 0,
            firstPlayed: now,
            lastPlayed: now,
          };

          const updatedTrackStats = {
            ...state.trackStats,
            [path]: {
              ...prevTrack,
              playCount: prevTrack.playCount + 1,
              lastPlayed: now,
            },
          };

          // 2. Update Artist Stats (cada cantante y grupo separado por `;`)
          const updatedArtistStats = { ...state.artistStats };
          const counted = new Set<string>();
          for (const singer of singerValues) {
            const key = singer.toLocaleLowerCase();
            if (counted.has(key)) continue;
            counted.add(key);
            const prevSinger = updatedArtistStats[singer] || {
              totalPlays: 0,
              lastPlayed: now,
            };
            updatedArtistStats[singer] = {
              totalPlays: prevSinger.totalPlays + 1,
              lastPlayed: now,
            };
          }
          for (const group of groupValues) {
            const key = group.toLocaleLowerCase();
            if (counted.has(key)) continue;
            counted.add(key);
            const prevGroup = updatedArtistStats[group] || {
              totalPlays: 0,
              lastPlayed: now,
            };
            updatedArtistStats[group] = {
              totalPlays: prevGroup.totalPlays + 1,
              lastPlayed: now,
            };
          }

          // 3. Append to History (Keep last 500)
          const newEntry: PlayHistoryItem = {
            id: `${now}-${Math.random().toString(36).substring(2, 7)}`,
            filePath: path,
            title: track.title || track.filename,
            artist: primaryArtist,
            albumArtist: track.album_artist,
            album: track.album,
            timestamp: now,
            duration: playedDuration || track.duration_secs || 0,
          };

          const updatedHistory = [newEntry, ...state.history.slice(0, 499)];

          return {
            trackStats: updatedTrackStats,
            artistStats: updatedArtistStats,
            history: updatedHistory,
          };
        });
      },

      recordTrackSkip: (track: AudioMetadata) => {
        if (!track || !track.path) return;
        const now = Date.now();
        const path = track.path;

        set((state) => {
          const prevTrack = state.trackStats[path] || {
            playCount: 0,
            skipCount: 0,
            firstPlayed: now,
            lastPlayed: now,
          };

          return {
            trackStats: {
              ...state.trackStats,
              [path]: {
                ...prevTrack,
                skipCount: prevTrack.skipCount + 1,
                lastPlayed: now,
              },
            },
          };
        });
      },

      setTrackRating: (filePath: string, rating: number) => {
        if (!filePath) return;
        const safeRating = Math.max(0, Math.min(5, Math.round(rating * 2) / 2));

        set((state) => {
          const prev = state.trackStats[filePath] || {
            playCount: 0,
            skipCount: 0,
            firstPlayed: Date.now(),
            lastPlayed: Date.now(),
          };

          return {
            trackStats: {
              ...state.trackStats,
              [filePath]: {
                ...prev,
                rating: safeRating,
              },
            },
          };
        });
      },

      getTrackPlayCount: (filePath: string) => {
        return get().trackStats[filePath]?.playCount || 0;
      },

      getArtistPlayCount: (artistName: string) => {
        const cleanName = (artistName || "").trim();
        return get().artistStats[cleanName]?.totalPlays || 0;
      },

      getTopTracksForArtist: (_artistName: string, limit = 10) => {
        const state = get();

        const artistTracks = Object.entries(state.trackStats)
          .map(([filePath, stats]) => ({ filePath, playCount: stats.playCount }))
          .sort((a, b) => b.playCount - a.playCount)
          .slice(0, limit);

        return artistTracks;
      },

      clearAllStats: () => {
        set({ trackStats: {}, artistStats: {}, history: [] });
      },
    }),
    {
      name: "kumbia_tag_local_stats",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
