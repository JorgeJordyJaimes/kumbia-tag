export interface TrackSummary {
  path: string;
  filename: string;
  extension: string;
  file_size_bytes: number;
}

export interface FolderStats {
  path: string;
  relative_path: string;
  folder_count: number;
  audio_count: number;
  image_count: number;
  lyrics_count?: number;
}

export interface AudioMetadata {
  path: string;
  filename: string;
  format: string;
  title?: string;
  artist?: string;
  album?: string;
  album_artist?: string;
  year?: number;
  genre?: string;
  track_number?: number;
  total_tracks?: number;
  disc_number?: number;
  total_discs?: number;
  comment?: string;
  catalog_number?: string;
  composer?: string;
  conductor?: string;
  publisher?: string;
  
  // DJ fields
  bpm?: number;
  initial_key?: string; // e.g. "8A" or "Am"
  energy_level?: number; // 1..10 (Mixed In Key EnergyLevel)
  
  // Technical fields
  file_size_bytes?: number;
  duration_secs?: number;
  bitrate_kbps?: number;
  sample_rate?: number;
  channels?: number;
  
  // Cover art
  has_cover: boolean;
  cover_mime?: string;
  cover_base64?: string;

  // Lyrics
  lyrics?: string;
  has_lyrics?: boolean;

  // Phonographic Cataloging fields (Kumbia Sound)
  release_format?: "45" | "LP" | "EP" | "CASSETE" | "CD" | string;
  physical_side?: "A" | "B" | string;
  vocal_lead?: string;
  real_composer?: string;
  support_credit?: string;
  is_compilation?: boolean;
  is_various_artists?: boolean;
  is_split_release?: boolean;
  is_reissue?: boolean;
  original_release_catalog?: string;
  is_medley?: boolean;
  is_45_only?: boolean;
  is_included_in_lp?: boolean;
  is_extracted_from_lp?: boolean;
  related_lp_catalog?: string;
  is_unreleased_recording?: boolean;
  origin_45_catalog?: string;
  agent_notes?: string;
}

export interface MetadataUpdate {
  path: string;
  title?: string;
  artist?: string;
  album?: string;
  album_artist?: string;
  year?: number;
  genre?: string;
  track_number?: number;
  total_tracks?: number;
  disc_number?: number;
  total_discs?: number;
  comment?: string;
  catalog_number?: string;
  composer?: string;
  conductor?: string;
  publisher?: string;
  bpm?: number;
  initial_key?: string;
  energy_level?: number;
  cover_bytes_base64?: string;
  lyrics?: string;

  // Phonographic Cataloging fields
  release_format?: string;
  physical_side?: string;
  vocal_lead?: string;
  real_composer?: string;
  support_credit?: string;
  is_compilation?: boolean;
  is_various_artists?: boolean;
  is_split_release?: boolean;
  is_reissue?: boolean;
  original_release_catalog?: string;
  is_medley?: boolean;
  is_45_only?: boolean;
  is_included_in_lp?: boolean;
  is_extracted_from_lp?: boolean;
  related_lp_catalog?: string;
  is_unreleased_recording?: boolean;
  origin_45_catalog?: string;
  agent_notes?: string;
}

export interface BatchOperationReport {
  total: number;
  succeeded: number;
  failed: number;
  errors: Array<{ path: string; error: string }>;
}

export interface RenamePreview {
  original_path: string;
  current_filename: string;
  new_filename: string;
  new_path: string;
  has_conflict: boolean;
  error?: string;
}

export interface AudioAnalysisResult {
  path: string;
  bpm?: number;
  key_camelot?: string;
  key_musical?: string;
  error?: string;
}

export interface AnalysisProgressPayload {
  current: number;
  total: number;
  path: string;
  result: AudioAnalysisResult;
}

export interface SingleRenameResult {
  new_path: string;
  new_filename: string;
}

export interface SaveProgressPayload {
  current: number;
  total: number;
  path: string;
}

export interface ScanPerfMetrics {
  total_files: number;
  duration_ms: number;
  files_per_second: number;
  chunks_emitted: number;
  avg_tag_read_ms: number;
}

export interface SavePerfMetrics {
  total_files: number;
  duration_ms: number;
  avg_save_per_file_ms: number;
}

export interface DspPerfMetrics {
  total_analyzed: number;
  duration_ms: number;
  avg_bpm_per_file_ms: number;
}

export interface BackendPerfReport {
  last_scan?: ScanPerfMetrics;
  last_save?: SavePerfMetrics;
  last_dsp?: DspPerfMetrics;
}

export interface VirtualDjDatabaseInfo {
  path: string;
  exists: boolean;
  file_size_bytes: number;
  label: string;
}

export interface VirtualDjTrackMatch {
  target_path: string;
  vdj_path: string;
  bpm: number;
  musical_key: string;
  camelot_key: string;
  title?: string;
  artist?: string;
}

export interface VirtualDjUnmatchedTrack {
  path: string;
  filename: string;
  extension: string;
  folder: string;
}

export interface VirtualDjParseResult {
  database_path: string;
  total_xml_songs: number;
  total_xml_with_bpm: number;
  matched_count: number;
  unmatched_count: number;
  matches: VirtualDjTrackMatch[];
  unmatched_tracks: VirtualDjUnmatchedTrack[];
}

/** Elemento de cola que viaja a la ventana independiente de calibración. */
export interface CalibrationWindowQueueItem {
  path: string;
  title: string;
  artist: string;
  hasLyrics: boolean;
  durationSecs?: number;
}

export type CalibrationWindowLineKind =
  | "lyric"
  | "instrumental"
  | "note"
  | "anchor";

/** Línea del borrador que viaja a la ventana independiente. */
export interface CalibrationWindowLine {
  time: number;
  endTime?: number;
  text: string;
  isStanzaStart?: boolean;
  kind?: CalibrationWindowLineKind;
}

export interface CalibrationWindowPlayback {
  currentTime: number;
  rate: number;
  loop: { start: number; end: number } | null;
}

/** Contrato IPC de la sesión que comparte la ventana principal con la secundaria. */
export interface CalibrationWindowSession {
  queue: CalibrationWindowQueueItem[];
  index: number;
  track: AudioMetadata;
  lines: CalibrationWindowLine[];
  mode: "text" | "sync" | "fine";
  activeLineIndex: number;
  playback: CalibrationWindowPlayback;
}
