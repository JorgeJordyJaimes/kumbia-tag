use serde::{Deserialize, Serialize};
use crate::domain::metadata::AudioMetadata;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrackSummary {
    pub path: String,
    pub filename: String,
    pub extension: String,
    pub file_size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Track {
    pub id: String,
    pub summary: TrackSummary,
    pub metadata: AudioMetadata,
    pub is_dirty: bool,
    pub is_analyzing: bool,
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
