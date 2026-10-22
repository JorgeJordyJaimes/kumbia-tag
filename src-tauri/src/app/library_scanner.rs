use std::path::Path;
use walkdir::WalkDir;
use crate::domain::track::TrackSummary;

pub struct LibraryScanner;

impl LibraryScanner {
    pub fn scan(dir_path: &Path) -> Result<Vec<TrackSummary>, String> {
        let mut tracks = Vec::new();
        let valid_extensions = ["mp3", "flac", "m4a", "mp4", "aac", "wav", "ogg"];

        for entry in WalkDir::new(dir_path)
            .into_iter()
            .filter_map(|e| e.ok())
            .filter(|e| e.file_type().is_file())
        {
            let path = entry.path();
            if let Some(ext) = path.extension().and_then(|s| s.to_str()) {
                let ext_lower = ext.to_lowercase();
                if valid_extensions.contains(&ext_lower.as_str()) {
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

        tracks.sort_by(|a, b| a.filename.to_lowercase().cmp(&b.filename.to_lowercase()));
        Ok(tracks)
    }
}
