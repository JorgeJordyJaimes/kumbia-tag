pub mod types;
pub mod mp3;
pub mod flac;
pub mod mp4;

use std::path::Path;
use types::{AudioMetadata, MetadataUpdate, TrackSummary};
use mp3::Mp3Handler;
use flac::FlacHandler;
use mp4::Mp4Handler;
use walkdir::WalkDir;

pub trait AudioTagHandler {
    fn read_tags(&self, path: &Path) -> Result<AudioMetadata, String>;
    fn write_tags(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String>;
}

pub struct UniversalTagHandler;

impl UniversalTagHandler {
    pub fn new() -> Self {
        Self
    }

    pub fn scan_dir(dir_path: &Path) -> Result<Vec<TrackSummary>, String> {
        let mut tracks = Vec::new();

        for entry in WalkDir::new(dir_path)
            .into_iter()
            .filter_map(|e| e.ok())
            .filter(|e| e.file_type().is_file())
        {
            let path = entry.path();
            if let Some(ext) = path.extension().and_then(|s| s.to_str()) {
                let ext_lower = ext.to_lowercase();
                if ["mp3", "flac", "m4a", "mp4", "aac", "wav", "ogg"].contains(&ext_lower.as_str()) {
                    let file_size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
                    let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();
                    tracks.push(TrackSummary {
                        path: path.to_string_lossy().to_string(),
                        filename,
                        extension: ext_lower,
                        file_size_bytes,
                    });
                }
            }
        }

        // Sort by filename naturally
        tracks.sort_by(|a, b| a.filename.to_lowercase().cmp(&b.filename.to_lowercase()));
        Ok(tracks)
    }

    pub fn read_tags(&self, path: &Path) -> Result<AudioMetadata, String> {
        let ext = path.extension()
            .and_then(|e| e.to_str())
            .map(|s| s.to_lowercase())
            .unwrap_or_default();

        match ext.as_str() {
            "mp3" => Mp3Handler::read(path),
            "flac" => FlacHandler::read(path),
            "m4a" | "mp4" | "aac" => Mp4Handler::read(path),
            _ => {
                // Fallback basic metadata
                let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();
                Ok(AudioMetadata {
                    path: path.to_string_lossy().to_string(),
                    filename,
                    format: ext.to_uppercase(),
                    ..Default::default()
                })
            }
        }
    }

    pub fn write_tags(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String> {
        let ext = path.extension()
            .and_then(|e| e.to_str())
            .map(|s| s.to_lowercase())
            .unwrap_or_default();

        match ext.as_str() {
            "mp3" => Mp3Handler::write(path, update),
            "flac" => FlacHandler::write(path, update),
            "m4a" | "mp4" | "aac" => Mp4Handler::write(path, update),
            _ => Err(format!("Unsupported format for writing: {}", ext)),
        }
    }
}
