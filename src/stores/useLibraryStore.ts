import { create } from "zustand";
import { AudioMetadata, AudioFormatFilter, MetadataUpdate, FolderStats, MediaFilter } from "../types";

interface LibraryState {
  currentPath: string;
  tracks: AudioMetadata[];
  folderStats: Record<string, FolderStats>;
  selectedPaths: Set<string>;
  formatFilter: AudioFormatFilter;
  mediaFilter: MediaFilter;
  searchQuery: string;
  isLoading: boolean;
  loadingProgress: { current: number; total: number } | null;

  // Actions
  setCurrentPath: (path: string) => void;
  setTracks: (tracks: AudioMetadata[]) => void;
  setFolderStats: (stats: Record<string, FolderStats>) => void;
  setIsLoading: (loading: boolean) => void;
  startLoading: (total?: number) => void;
  appendTracksBatch: (batch: AudioMetadata[], current: number, total: number) => void;
  finishLoading: () => void;
  setFormatFilter: (filter: AudioFormatFilter) => void;
  setMediaFilter: (filter: MediaFilter) => void;
  setSearchQuery: (query: string) => void;
  toggleSelect: (path: string, isShift: boolean, isCtrl: boolean) => void;
  selectAll: (select: boolean) => void;
  clearSelection: () => void;
  updateTracksFromUpdates: (updates: MetadataUpdate[]) => void;
  updateSingleTrackFeatures: (path: string, bpm?: number, keyCamelot?: string) => void;
  renameTrack: (oldPath: string, newPath: string, newFilename: string) => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  currentPath: "",
  tracks: [],
  folderStats: {},
  selectedPaths: new Set<string>(),
  formatFilter: "TODOS",
  mediaFilter: "all",
  searchQuery: "",
  isLoading: false,
  loadingProgress: null,

  setCurrentPath: (path) => set({ currentPath: path }),
  setTracks: (tracks) => set({ tracks }),
  setFolderStats: (folderStats) => set({ folderStats }),
  setIsLoading: (isLoading) => set({ isLoading }),

  startLoading: (total = 0) =>
    set({
      isLoading: true,
      tracks: [],
      folderStats: {},
      selectedPaths: new Set(),
      formatFilter: "TODOS",
      mediaFilter: "all",
      loadingProgress: { current: 0, total },
    }),

  appendTracksBatch: (batch, current, total) =>
    set((state) => {
      const existing = new Set(state.tracks.map((t) => t.path));
      const filtered = batch.filter((t) => !existing.has(t.path));
      return {
        tracks: [...state.tracks, ...filtered],
        loadingProgress: { current, total },
      };
    }),

  finishLoading: () =>
    set({
      isLoading: false,
      loadingProgress: null,
    }),

  setFormatFilter: (formatFilter) => set({ formatFilter }),
  setMediaFilter: (mediaFilter) => set({ mediaFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  toggleSelect: (path, isShift, isCtrl) => {
    const { tracks, selectedPaths, formatFilter, mediaFilter, searchQuery } = get();

    const visibleTracks = tracks.filter((t) => {
      const matchFormat =
        formatFilter === "TODOS" || t.format.toUpperCase() === formatFilter.toUpperCase();
      if (!matchFormat) return false;

      if (mediaFilter === "with_images" && !t.has_cover) return false;
      if (mediaFilter === "no_cover" && t.has_cover) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.artist && t.artist.toLowerCase().includes(q)) ||
        (t.album && t.album.toLowerCase().includes(q)) ||
        (t.filename && t.filename.toLowerCase().includes(q)) ||
        (t.initial_key && t.initial_key.toLowerCase().includes(q)) ||
        (t.genre && t.genre.toLowerCase().includes(q)) ||
        (t.catalog_number && t.catalog_number.toLowerCase().includes(q)) ||
        (t.comment && t.comment.toLowerCase().includes(q))
      );
    });

    const next = new Set(selectedPaths);

    if (isShift && next.size > 0) {
      const lastSelected = Array.from(next).pop();
      const startIdx = visibleTracks.findIndex((t) => t.path === lastSelected);
      const endIdx = visibleTracks.findIndex((t) => t.path === path);
      if (startIdx !== -1 && endIdx !== -1) {
        const [low, high] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
        for (let i = low; i <= high; i++) {
          next.add(visibleTracks[i].path);
        }
      } else {
        next.add(path);
      }
    } else if (isCtrl) {
      if (next.has(path)) next.delete(path);
      else next.add(path);
    } else {
      next.clear();
      next.add(path);
    }

    set({ selectedPaths: next });
  },

  selectAll: (select) => {
    const { tracks, formatFilter, mediaFilter, searchQuery } = get();
    if (!select) {
      set({ selectedPaths: new Set() });
      return;
    }

    const visiblePaths = tracks
      .filter((t) => {
        const matchFormat =
          formatFilter === "TODOS" || t.format.toUpperCase() === formatFilter.toUpperCase();
        if (!matchFormat) return false;

        if (mediaFilter === "with_images" && !t.has_cover) return false;
        if (mediaFilter === "no_cover" && t.has_cover) return false;

        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist && t.artist.toLowerCase().includes(q)) ||
          (t.album && t.album.toLowerCase().includes(q)) ||
          (t.filename && t.filename.toLowerCase().includes(q)) ||
          (t.catalog_number && t.catalog_number.toLowerCase().includes(q))
        );
      })
      .map((t) => t.path);

    set({ selectedPaths: new Set(visiblePaths) });
  },

  clearSelection: () => set({ selectedPaths: new Set() }),

  updateTracksFromUpdates: (updates) => {
    set((state) => ({
      tracks: state.tracks.map((track) => {
        const update = updates.find((u) => u.path === track.path);
        if (!update) return track;
        return {
          ...track,
          title: update.title ?? track.title,
          artist: update.artist ?? track.artist,
          album: update.album ?? track.album,
          album_artist: update.album_artist ?? track.album_artist,
          year: update.year ?? track.year,
          genre: update.genre ?? track.genre,
          track_number: update.track_number ?? track.track_number,
          total_tracks: update.total_tracks ?? track.total_tracks,
          disc_number: update.disc_number ?? track.disc_number,
          total_discs: update.total_discs ?? track.total_discs,
          comment: update.comment ?? track.comment,
          catalog_number: update.catalog_number ?? track.catalog_number,
          composer: update.composer ?? track.composer,
          conductor: update.conductor ?? track.conductor,
          publisher: update.publisher ?? track.publisher,
          bpm: update.bpm ?? track.bpm,
          initial_key: update.initial_key ?? track.initial_key,
          cover_base64:
            update.cover_bytes_base64 === "REMOVE"
              ? undefined
              : update.cover_bytes_base64 ?? track.cover_base64,
          has_cover:
            update.cover_bytes_base64 === "REMOVE"
              ? false
              : !!(update.cover_bytes_base64 ?? track.has_cover),
        };
      }),
    }));
  },

  updateSingleTrackFeatures: (path, bpm, keyCamelot) => {
    set((state) => ({
      tracks: state.tracks.map((t) => {
        if (t.path === path) {
          return {
            ...t,
            bpm: bpm ?? t.bpm,
            initial_key: keyCamelot ?? t.initial_key,
          };
        }
        return t;
      }),
    }));
  },

  renameTrack: (oldPath, newPath, newFilename) => {
    set((state) => {
      const selected = new Set(state.selectedPaths);
      if (selected.has(oldPath)) {
        selected.delete(oldPath);
        selected.add(newPath);
      }
      return {
        selectedPaths: selected,
        tracks: state.tracks.map((t) => {
          if (t.path === oldPath) {
            return {
              ...t,
              path: newPath,
              filename: newFilename,
            };
          }
          return t;
        }),
      };
    });
  },
}));
