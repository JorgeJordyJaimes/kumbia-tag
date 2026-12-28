use std::path::Path;
use std::sync::{Arc, OnceLock};
use rayon::prelude::*;
use tauri::Manager;
use tokio::sync::Semaphore;
use base64::Engine as _;
use crate::app::BatchTagger;
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::track::BatchOperationReport;
use crate::infrastructure::tags::TagRepositoryRegistry;
use crate::commands::perf::record_save;

/// Máximo de miniaturas que se decodifican a la vez.
const MAX_CONCURRENT_THUMBNAILS: usize = 2;

fn thumbnail_semaphore() -> &'static Arc<Semaphore> {
    static SEM: OnceLock<Arc<Semaphore>> = OnceLock::new();
    SEM.get_or_init(|| Arc::new(Semaphore::new(MAX_CONCURRENT_THUMBNAILS)))
}

fn dominant_cover_semaphore() -> &'static Arc<Semaphore> {
    static SEM: OnceLock<Arc<Semaphore>> = OnceLock::new();
    SEM.get_or_init(|| Arc::new(Semaphore::new(2)))
}

#[tauri::command]
pub async fn read_tracks_metadata(paths: Vec<String>) -> Result<Vec<AudioMetadata>, String> {
    tokio::task::spawn_blocking(move || {
        let registry = TagRepositoryRegistry::new();
        let results: Vec<AudioMetadata> = paths
            .par_iter()
            .map(|p| {
                let path = Path::new(p);
                if !crate::infrastructure::fs::is_valid_audio_path(path)
                    || !path.exists()
                    || crate::infrastructure::fs::require_within_library(path).is_err()
                {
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
        crate::infrastructure::fs::require_within_library(p)?;
        let registry = TagRepositoryRegistry::new();
        registry.read_cover_base64(p)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn read_track_cover_thumbnail(
    app: tauri::AppHandle,
    path: String,
) -> Result<Option<String>, String> {
    let _permit = thumbnail_semaphore()
        .acquire()
        .await
        .map_err(|e| format!("No se pudo limitar la decodificación de carátulas: {e}"))?;

    let covers_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("covers");

    tokio::task::spawn_blocking(move || {
        let p = Path::new(&path);
        crate::infrastructure::fs::validate_audio_file_path(p)?;
        crate::infrastructure::fs::require_within_library(p)?;
        let registry = TagRepositoryRegistry::new();
        let b64 = registry.read_cover_base64(p)?;
        match b64 {
            Some(b64) => {
                let bytes = base64::engine::general_purpose::STANDARD
                    .decode(&b64)
                    .map_err(|e| e.to_string())?;
                if bytes.len() > crate::infrastructure::fs::MAX_COVER_BYTES {
                    return Err(format!(
                        "La carátula supera el máximo de {} MB",
                        crate::infrastructure::fs::MAX_COVER_BYTES / (1024 * 1024)
                    ));
                }
                crate::infrastructure::cover_thumb::cover_thumbnail_base64(&covers_dir, &bytes)
            }
            None => Ok(None),
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Devuelve la miniatura de la carátula más repetida entre las pistas dadas.
/// Las rutas inválidas o sin carátula se omiten; si ninguna tiene carátula,
/// devuelve `None`. La miniatura resultante se cachea por hash en `covers`.
#[tauri::command]
pub async fn read_dominant_cover_thumbnail(
    app: tauri::AppHandle,
    paths: Vec<String>,
) -> Result<Option<String>, String> {
    let _permit = dominant_cover_semaphore()
        .acquire()
        .await
        .map_err(|e| format!("No se pudo limitar la lectura de carátulas: {e}"))?;

    let covers_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("covers");

    tokio::task::spawn_blocking(move || {
        let registry = TagRepositoryRegistry::new();
        let reads: Vec<Option<(u64, Vec<u8>)>> = paths
            .par_iter()
            .map(|path| {
                let p = Path::new(path);
                if crate::infrastructure::fs::validate_audio_file_path(p).is_err()
                    || crate::infrastructure::fs::require_within_library(p).is_err()
                {
                    return None;
                }
                let b64 = registry.read_cover_base64(p).ok().flatten()?;
                let bytes = base64::engine::general_purpose::STANDARD
                    .decode(&b64)
                    .ok()?;
                if bytes.is_empty()
                    || bytes.len() > crate::infrastructure::fs::MAX_COVER_BYTES
                {
                    return None;
                }
                let hash = crate::infrastructure::cover_thumb::fnv1a64(&bytes);
                Some((hash, bytes))
            })
            .collect();

        let hashes: Vec<u64> = reads
            .iter()
            .filter_map(|entry| entry.as_ref().map(|(hash, _)| *hash))
            .collect();
        let Some(dominant_hash) =
            crate::infrastructure::cover_thumb::dominant_cover_hash(&hashes)
        else {
            return Ok(None);
        };

        let dominant_bytes = reads
            .into_iter()
            .flatten()
            .find(|(hash, _)| *hash == dominant_hash)
            .map(|(_, bytes)| bytes);
        match dominant_bytes {
            Some(bytes) => {
                crate::infrastructure::cover_thumb::cover_thumbnail_base64(&covers_dir, &bytes)
            }
            None => Ok(None),
        }
    })
    .await
    .map_err(|e| e.to_string())?
}
