import { invoke } from "@tauri-apps/api/core";
import type {
  AnalysisProgressPayload,
  AudioMetadata,
  BackendPerfReport,
  BatchOperationReport,
  CalibrationWindowSession,
  FolderStats,
  MetadataUpdate,
  RenamePreview,
  SingleRenameResult,
  TrackSummary,
  VirtualDjDatabaseInfo,
  VirtualDjParseResult,
} from "../types";
import type { LyricsResult } from "../services/lyricsService";

/**
 * Puente IPC tipado entre React y el núcleo nativo de Tauri.
 *
 * Única fuente de verdad para nombres de comandos y forma de los argumentos.
 * Los nombres de los parámetros viajan en camelCase y Tauri los convierte a
 * snake_case en los comandos de Rust.
 */
export const ipc = {
  library: {
    scanDirectory: (path: string) =>
      invoke<TrackSummary[]>("scan_directory", { path }),
    loadLibraryStream: (path: string) =>
      invoke<void>("load_library_stream", { path }),
    reindexLibrary: (path: string) =>
      invoke<void>("reindex_library", { path }),
    cancelLibraryScan: () =>
      invoke<void>("cancel_library_scan"),
    readAudioFile: (path: string) =>
      invoke<ArrayBuffer | number[]>("read_audio_file", { path }),
  },

  tags: {
    readTracksMetadata: (paths: string[]) =>
      invoke<AudioMetadata[]>("read_tracks_metadata", { paths }),
    saveTracksMetadata: (updates: MetadataUpdate[]) =>
      invoke<BatchOperationReport>("save_tracks_metadata", { updates }),
    readTrackCover: (path: string) =>
      invoke<string | null>("read_track_cover", { path }),
    readTrackCoverThumbnail: (path: string) =>
      invoke<string | null>("read_track_cover_thumbnail", { path }),
  },

  lyrics: {
    parse: (content: string, trackDuration?: number) =>
      invoke<LyricsResult>("parse_lyrics", { content, trackDuration }),
  },

  calibration: {
    openWindow: (session: CalibrationWindowSession, destination: "second" | null) =>
      invoke<void>("open_lyrics_calibration_window", { session, destination }),
    getSession: () =>
      invoke<CalibrationWindowSession | null>("get_lyrics_calibration_session"),
    focusWindowIfOpen: () =>
      invoke<boolean>("focus_lyrics_calibration_window"),
  },

  artists: {
    readPortrait: (name: string) =>
      invoke<string | null>("read_artist_portrait", { name }),
    savePortrait: (name: string, dataBase64: string) =>
      invoke<void>("save_artist_portrait", { name, dataBase64 }),
    deletePortrait: (name: string) =>
      invoke<void>("delete_artist_portrait", { name }),
  },

  dsp: {
    analyzeBatch: (paths: string[], precisionMode?: string) =>
      invoke<void>("analyze_batch", { paths, precisionMode }),
    analyzeAudioFeatures: (paths: string[], precisionMode?: string) =>
      invoke<void>("analyze_audio_features", { paths, precisionMode }),
    cancelAnalysis: () =>
      invoke<void>("cancel_analysis"),
  },

  renamer: {
    previewRename: (paths: string[], pattern: string) =>
      invoke<RenamePreview[]>("preview_rename", { paths, pattern }),
    executeRename: (previews: RenamePreview[]) =>
      invoke<BatchOperationReport>("execute_rename", { previews }),
    renameSingleFile: (oldPath: string, newName: string) =>
      invoke<SingleRenameResult>("rename_single_file", { oldPath, newName }),
  },

  virtualdj: {
    detectDatabases: () =>
      invoke<VirtualDjDatabaseInfo[]>("detect_virtualdj_databases"),
    parseDatabase: (xmlPath: string, targetPaths: string[]) =>
      invoke<VirtualDjParseResult>("parse_virtualdj_database", {
        xmlPath,
        targetPaths,
      }),
  },

  perf: {
    exportBackend: () =>
      invoke<BackendPerfReport>("perf_export_backend"),
  },
} as const;

/** Nombres canónicos de los eventos emitidos por el backend. */
export const IPC_EVENTS = {
  libraryFolderStats: "library-folder-stats",
  libraryLoadStarted: "library-load-started",
  libraryLoadBatch: "library-load-batch",
  libraryLoadFinished: "library-load-finished",
  libraryDriveStatus: "library-drive-status",
  libraryPathRemapped: "library-path-remapped",
  dspProgress: "dsp-progress",
  audioAnalyzed: "audio-analyzed",
  dspComplete: "dsp-complete",
  saveMetadataProgress: "save-metadata-progress",
  lyricsCalibrationSaved: "lyrics-calibration-saved",
  lyricsCalibrationClosed: "lyrics-calibration-closed",
  lyricsCalibrationSession: "lyrics-calibration-session",
} as const;

/** Mapa de payloads de eventos, útil para tipar listeners. */
export interface IpcEventPayloads {
  [IPC_EVENTS.libraryFolderStats]: Record<string, FolderStats>;
  [IPC_EVENTS.libraryLoadStarted]: number;
  [IPC_EVENTS.libraryLoadBatch]: {
    tracks: AudioMetadata[];
    current: number;
    total: number;
  };
  [IPC_EVENTS.libraryLoadFinished]: void;
  [IPC_EVENTS.libraryDriveStatus]: { connected: boolean; message: string };
  [IPC_EVENTS.libraryPathRemapped]: string;
  [IPC_EVENTS.dspProgress]: AnalysisProgressPayload;
  [IPC_EVENTS.audioAnalyzed]: AnalysisProgressPayload;
  [IPC_EVENTS.dspComplete]: void;
  [IPC_EVENTS.saveMetadataProgress]: {
    current: number;
    total: number;
    path: string;
  };
  [IPC_EVENTS.lyricsCalibrationSaved]: { path: string; lrc: string };
  [IPC_EVENTS.lyricsCalibrationClosed]: void;
  [IPC_EVENTS.lyricsCalibrationSession]: CalibrationWindowSession;
}
