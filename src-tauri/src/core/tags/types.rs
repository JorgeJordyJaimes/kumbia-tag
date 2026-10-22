use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrackSummary {
    pub path: String,
    pub filename: String,
    pub extension: String,
    pub file_size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct AudioMetadata {
    pub path: String,
    pub filename: String,
    pub format: String,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub album_artist: Option<String>,
    pub year: Option<u32>,
    pub genre: Option<String>,
    pub track_number: Option<u32>,
    pub total_tracks: Option<u32>,
    pub disc_number: Option<u32>,
    pub comment: Option<String>,
    
    // DJ specific fields
    pub bpm: Option<f32>,
    pub initial_key: Option<String>, // e.g. "8A" or "Am"
    
    // Technical metadata
    pub duration_secs: Option<f64>,
    pub bitrate_kbps: Option<u32>,
    pub sample_rate: Option<u32>,
    pub channels: Option<u16>,
    
    // Visual metadata
    pub has_cover: bool,
    pub cover_mime: Option<String>,
    pub cover_base64: Option<String>, // For thumbnail preview in inspector
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MetadataUpdate {
    pub path: String,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub album_artist: Option<String>,
    pub year: Option<u32>,
    pub genre: Option<String>,
    pub track_number: Option<u32>,
    pub total_tracks: Option<u32>,
    pub comment: Option<String>,
    pub bpm: Option<f32>,
    pub initial_key: Option<String>,
    pub cover_bytes_base64: Option<String>, // New cover art to write, or "REMOVE"
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct BatchOperationReport {
    pub total: usize,
    pub succeeded: usize,
    pub failed: usize,
    pub errors: Vec<FileError>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileError {
    pub path: String,
    pub error: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RenamePreview {
    pub original_path: String,
    pub current_filename: String,
    pub new_filename: String,
    pub new_path: String,
    pub has_conflict: bool,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AudioAnalysisResult {
    pub path: String,
    pub bpm: Option<f32>,
    pub key_camelot: Option<String>,
    pub key_musical: Option<String>,
    pub error: Option<String>,
}
