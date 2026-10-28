use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use rayon::prelude::*;
use serde::Serialize;
use tauri::Emitter;
use crate::app::LibraryScanner;
use crate::domain::metadata::AudioMetadata;
use crate::domain::track::TrackSummary;
use crate::infrastructure::tags::TagRepositoryRegistry;
use crate::commands::perf::record_scan;

static CANCEL_SCAN: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Clone, Serialize)]
pub struct LibraryBatchPayload {
    pub tracks: Vec<AudioMetadata>,
    pub current: usize,
    pub total: usize,
}

#[tauri::command]
pub async fn cancel_library_scan() -> Result<(), String> {
    CANCEL_SCAN.store(true, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
pub async fn scan_directory(path: String) -> Result<Vec<TrackSummary>, String> {
    tokio::task::spawn_blocking(move || {
        let scan_res = LibraryScanner::scan(Path::new(&path))?;
        Ok(scan_res.tracks)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Progressive streaming loader with live track count updates and folder stats
#[tauri::command]
pub async fn load_library_stream(path: String, window: tauri::Window) -> Result<(), String> {
    CANCEL_SCAN.store(false, Ordering::SeqCst);

    tokio::task::spawn_blocking(move || {
        let start_time = std::time::Instant::now();
        let scan_res = LibraryScanner::scan(Path::new(&path))?;
        let total = scan_res.tracks.len();

        // Emit folder statistics so UI can group and display accurate folder/audio/image counts
        let _ = window.emit("library-folder-stats", &scan_res.folder_stats);
        let _ = window.emit("library-load-started", total);

        if total == 0 {
            let _ = window.emit("library-load-finished", ());
            record_scan(0, start_time.elapsed().as_millis(), 0);
            return Ok(());
        }

        let registry = TagRepositoryRegistry::new();
        let chunk_size = 200; // Optimal chunk size: fast streaming without flooding React render loop
        let mut loaded = 0;
        let mut chunks_count = 0;

        for chunk in scan_res.tracks.chunks(chunk_size) {
            // Check for user-initiated abort/cancel
            if CANCEL_SCAN.load(Ordering::SeqCst) {
                let _ = window.emit("library-load-finished", ());
                return Ok(());
            }

            let chunk_paths: Vec<String> = chunk.iter().map(|s| s.path.clone()).collect();
            let metas: Vec<AudioMetadata> = chunk_paths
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

            loaded += metas.len();
            chunks_count += 1;
            let _ = window.emit(
                "library-load-batch",
                LibraryBatchPayload {
                    tracks: metas,
                    current: loaded,
                    total,
                },
            );
        }

        let _ = window.emit("library-load-finished", ());
        record_scan(total, start_time.elapsed().as_millis(), chunks_count);
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn read_audio_file(path: String) -> Result<Vec<u8>, String> {
    tokio::fs::read(&path)
        .await
        .map_err(|e| format!("Error al leer archivo de audio: {}", e))
}
