use std::path::Path;
use rayon::prelude::*;
use crate::app::BatchTagger;
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::track::BatchOperationReport;
use crate::infrastructure::tags::TagRepositoryRegistry;

#[tauri::command]
pub async fn read_tracks_metadata(paths: Vec<String>) -> Result<Vec<AudioMetadata>, String> {
    tokio::task::spawn_blocking(move || {
        let registry = TagRepositoryRegistry::new();
        let results: Vec<AudioMetadata> = paths
            .par_iter()
            .map(|p| {
                registry.read_tags(Path::new(p)).unwrap_or_else(|_| AudioMetadata {
                    path: p.clone(),
                    filename: Path::new(p)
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
        let tagger = BatchTagger::new();
        Ok(tagger.save_all(&updates, Some(&window)))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn read_track_cover(path: String) -> Result<Option<String>, String> {
    tokio::task::spawn_blocking(move || {
        let registry = TagRepositoryRegistry::new();
        registry.read_cover_base64(Path::new(&path))
    })
    .await
    .map_err(|e| e.to_string())?
}
