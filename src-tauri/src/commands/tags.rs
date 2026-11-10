use std::path::Path;
use rayon::prelude::*;
use crate::app::BatchTagger;
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::track::BatchOperationReport;
use crate::infrastructure::tags::TagRepositoryRegistry;
use crate::commands::perf::record_save;

#[tauri::command]
pub async fn read_tracks_metadata(paths: Vec<String>) -> Result<Vec<AudioMetadata>, String> {
    tokio::task::spawn_blocking(move || {
        let registry = TagRepositoryRegistry::new();
        let results: Vec<AudioMetadata> = paths
            .par_iter()
            .map(|p| {
                let path = Path::new(p);
                if !crate::infrastructure::fs::is_valid_audio_path(path) || !path.exists() {
                    return AudioMetadata {
                        path: p.clone(),
                        filename: path
                            .file_name()
                            .map(|f| f.to_string_lossy().to_string())
                            .unwrap_or_default(),
                        ..Default::default()
                    };
                }
                registry.read_tags(path).unwrap_or_else(|_| AudioMetadata {
                    path: p.clone(),
                    filename: path
                        .file_name()
                        .map(|f| f.to_string_lossy().to_string())
                        .unwrap_or_default(),
                    ..Default::default()
                })
            })
            .collect();
        Ok(results)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn save_tracks_metadata(
    window: tauri::Window,
    updates: Vec<MetadataUpdate>,
) -> Result<BatchOperationReport, String> {
    tokio::task::spawn_blocking(move || {
        let start = std::time::Instant::now();
        let count = updates.len();
        let tagger = BatchTagger::new();
        let report = tagger.save_all(&updates, Some(&window));
        record_save(count, start.elapsed().as_millis());
        Ok(report)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn read_track_cover(path: String) -> Result<Option<String>, String> {
    tokio::task::spawn_blocking(move || {
        let p = Path::new(&path);
        crate::infrastructure::fs::validate_audio_file_path(p)?;
        let registry = TagRepositoryRegistry::new();
        registry.read_cover_base64(p)
    })
    .await
    .map_err(|e| e.to_string())?
}
