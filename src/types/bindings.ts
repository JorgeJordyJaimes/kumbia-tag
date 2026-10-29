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
  cover_bytes_base64?: string;
  lyrics?: string;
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
