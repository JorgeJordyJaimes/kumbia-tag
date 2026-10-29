import { create } from "zustand";
import { AudioMetadata, AudioFormatFilter, MetadataUpdate, FolderStats, MediaFilter } from "../types";

interface LibraryState {
  currentPath: string;
  tracks: AudioMetadata[];
  folderStats: Record<string, FolderStats>;
  selectedPaths: Set<string>;
  selectionAnchorPath: string | null;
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
  setFormatFilter: (filter: AudioFormatFilter | string) => void;
  toggleFormatFilter: (format: string, availableFormats?: string[]) => void;
  setMediaFilter: (filter: MediaFilter) => void;
  setSearchQuery: (query: string) => void;
  toggleSelect: (
    path: string,
    isShift?: boolean,
    isCtrl?: boolean,
    orderedPaths?: string[]
  ) => void;
  selectAll: (select: boolean) => void;
  clearSelection: () => void;
  invertSelection: () => void;
  updateTracksFromUpdates: (updates: MetadataUpdate[]) => void;
  updateSingleTrackFeatures: (path: string, bpm?: number, keyCamelot?: string) => void;
  updateSingleTrackCover: (path: string, coverBase64: string | null) => void;
  renameTrack: (oldPath: string, newPath: string, newFilename: string) => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  currentPath: "",
  tracks: [],
  folderStats: {},
  selectedPaths: new Set<string>(),
  selectionAnchorPath: null,
  formatFilter: ["TODOS"],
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
      selectionAnchorPath: null,
      formatFilter: ["TODOS"],
      mediaFilter: "all",
      loadingProgress: { current: 0, total },
    }),

  appendTracksBatch: (batch, current, total) =>
    set((state) => ({
      tracks: state.tracks.length === 0 ? batch : state.tracks.concat(batch),
      loadingProgress: { current, total },
    })),

  finishLoading: () =>
    set({
      isLoading: false,
      loadingProgress: null,
    }),

  setFormatFilter: (formatFilter) => {
    if (!formatFilter) {
      set({ formatFilter: ["TODOS"] });
    } else if (typeof formatFilter === "string") {
      set({ formatFilter: [formatFilter.toUpperCase()] });
    } else if (formatFilter.length === 0) {
      set({ formatFilter: ["TODOS"] });
    } else {
      set({ formatFilter: formatFilter.map((f) => f.toUpperCase()) });
    }
  },
  toggleFormatFilter: (format, availableFormats = []) => {
    const { formatFilter } = get();
    const upper = format.toUpperCase();
    if (upper === "TODOS") {
      set({ formatFilter: ["TODOS"] });
      return;
    }

    const isAll = formatFilter.length === 0 || formatFilter.includes("TODOS");
    if (isAll) {
      set({ formatFilter: [upper] });
      return;
    }

    const exists = formatFilter.map((f) => f.toUpperCase()).includes(upper);
    let next: string[];
    if (exists) {
      next = formatFilter.filter((f) => f.toUpperCase() !== upper);
      if (next.length === 0) {
        next = ["TODOS"];
      }
    } else {
      next = [...formatFilter, upper];
      if (
        availableFormats.length > 0 &&
        availableFormats.every((af) => next.map((n) => n.toUpperCase()).includes(af.toUpperCase()))
      ) {
        next = ["TODOS"];
      }
    }
    set({ formatFilter: next });
  },
  setMediaFilter: (mediaFilter) => set({ mediaFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  toggleSelect: (path, isShift = false, isCtrl = false, orderedPaths) => {
    const { tracks, selectedPaths, selectionAnchorPath, formatFilter, searchQuery } = get();

    // 1. Shift range selection
    if (isShift) {
      const anchor =
        selectionAnchorPath ?? (selectedPaths.size > 0 ? Array.from(selectedPaths)[0] : path);

      const pathsToUse =
        orderedPaths && orderedPaths.length > 0
          ? orderedPaths
          : tracks
              .filter((t) => {
                const matchFormat =
                  formatFilter.length === 0 ||
                  formatFilter.includes("TODOS") ||
                  formatFilter.some((f) => f.toUpperCase() === t.format?.toUpperCase());
                if (!matchFormat) return false;

                if (!searchQuery.trim()) return true;
                const q = searchQuery.toLowerCase();
                return (
                  (t.title && t.title.toLowerCase().includes(q)) ||
                  (t.artist && t.artist.toLowerCase().includes(q)) ||
                  (t.album && t.album.toLowerCase().includes(q)) ||
                  (t.album_artist && t.album_artist.toLowerCase().includes(q)) ||
                  (t.conductor && t.conductor.toLowerCase().includes(q)) ||
                  (t.composer && t.composer.toLowerCase().includes(q)) ||
                  (t.publisher && t.publisher.toLowerCase().includes(q)) ||
                  (t.catalog_number && t.catalog_number.toLowerCase().includes(q)) ||
                  (t.genre && t.genre.toLowerCase().includes(q)) ||
                  (t.year && t.year.toString().includes(q)) ||
                  (t.comment && t.comment.toLowerCase().includes(q)) ||
                  (t.bpm && t.bpm.toString().includes(q)) ||
                  (t.initial_key && t.initial_key.toLowerCase().includes(q)) ||
                  (t.lyrics && t.lyrics.toLowerCase().includes(q)) ||
                  (t.filename && t.filename.toLowerCase().includes(q))
                );
              })
              .map((t) => t.path);

      const startIdx = pathsToUse.indexOf(anchor);
      const endIdx = pathsToUse.indexOf(path);

      if (startIdx !== -1 && endIdx !== -1) {
        const [low, high] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
        const range = pathsToUse.slice(low, high + 1);

        if (isCtrl) {
          const next = new Set(selectedPaths);
          for (const p of range) next.add(p);
          set({ selectedPaths: next });
        } else {
          set({ selectedPaths: new Set(range) });
        }
      } else {
        const next = isCtrl ? new Set(selectedPaths) : new Set<string>();
        next.add(path);
        set({ selectedPaths: next, selectionAnchorPath: path });
      }
      return;
    }

    // 2. Ctrl toggle selection
    if (isCtrl) {
      const next = new Set(selectedPaths);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      set({ selectedPaths: next, selectionAnchorPath: path });
      return;
    }

    // 3. Normal single click selection
    set({
      selectedPaths: new Set([path]),
      selectionAnchorPath: path,
    });
  },

  selectAll: (select) => {
    const { tracks, formatFilter, searchQuery } = get();
    if (!select) {
      set({ selectedPaths: new Set(), selectionAnchorPath: null });
      return;
    }

    const visiblePaths = tracks
      .filter((t) => {
        const matchFormat =
          formatFilter.length === 0 ||
          formatFilter.includes("TODOS") ||
          formatFilter.some((f) => f.toUpperCase() === t.format?.toUpperCase());
        if (!matchFormat) return false;

        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist && t.artist.toLowerCase().includes(q)) ||
          (t.album && t.album.toLowerCase().includes(q)) ||
          (t.album_artist && t.album_artist.toLowerCase().includes(q)) ||
          (t.conductor && t.conductor.toLowerCase().includes(q)) ||
          (t.composer && t.composer.toLowerCase().includes(q)) ||
          (t.publisher && t.publisher.toLowerCase().includes(q)) ||
          (t.catalog_number && t.catalog_number.toLowerCase().includes(q)) ||
          (t.genre && t.genre.toLowerCase().includes(q)) ||
          (t.year && t.year.toString().includes(q)) ||
          (t.comment && t.comment.toLowerCase().includes(q)) ||
          (t.bpm && t.bpm.toString().includes(q)) ||
          (t.initial_key && t.initial_key.toLowerCase().includes(q)) ||
          (t.lyrics && t.lyrics.toLowerCase().includes(q)) ||
          (t.filename && t.filename.toLowerCase().includes(q))
        );
      })
      .map((t) => t.path);

    set({ selectedPaths: new Set(visiblePaths) });
  },

  clearSelection: () => set({ selectedPaths: new Set(), selectionAnchorPath: null }),

  invertSelection: () => {
    const { tracks, formatFilter, searchQuery, selectedPaths } = get();
    const visiblePaths = tracks
      .filter((t) => {
        const matchFormat =
          formatFilter.length === 0 ||
          formatFilter.includes("TODOS") ||
          formatFilter.some((f) => f.toUpperCase() === t.format?.toUpperCase());
        if (!matchFormat) return false;

        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist && t.artist.toLowerCase().includes(q)) ||
          (t.album && t.album.toLowerCase().includes(q)) ||
          (t.album_artist && t.album_artist.toLowerCase().includes(q)) ||
          (t.conductor && t.conductor.toLowerCase().includes(q)) ||
          (t.composer && t.composer.toLowerCase().includes(q)) ||
          (t.publisher && t.publisher.toLowerCase().includes(q)) ||
          (t.catalog_number && t.catalog_number.toLowerCase().includes(q)) ||
          (t.genre && t.genre.toLowerCase().includes(q)) ||
          (t.year && t.year.toString().includes(q)) ||
          (t.comment && t.comment.toLowerCase().includes(q)) ||
          (t.bpm && t.bpm.toString().includes(q)) ||
          (t.initial_key && t.initial_key.toLowerCase().includes(q)) ||
          (t.lyrics && t.lyrics.toLowerCase().includes(q)) ||
          (t.filename && t.filename.toLowerCase().includes(q))
        );
      })
      .map((t) => t.path);

    const next = new Set<string>();
    for (const p of visiblePaths) {
      if (!selectedPaths.has(p)) {
        next.add(p);
      }
    }
    set({ selectedPaths: next });
  },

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
          lyrics: update.lyrics !== undefined ? update.lyrics : track.lyrics,
          has_lyrics:
            update.lyrics !== undefined
              ? Boolean(update.lyrics && update.lyrics.trim().length > 0)
              : track.has_lyrics,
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

  updateSingleTrackCover: (path, coverBase64) => {
    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.path === path
          ? {
              ...t,
              cover_base64: coverBase64 ?? undefined,
              has_cover: !!coverBase64,
            }
          : t
      ),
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
        selectionAnchorPath:
          state.selectionAnchorPath === oldPath ? newPath : state.selectionAnchorPath,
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
