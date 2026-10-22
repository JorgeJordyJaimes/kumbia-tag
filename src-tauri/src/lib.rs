pub mod core;

use std::path::Path;
use tauri::Emitter;
use rayon::prelude::*;
use core::tags::types::{
    AudioAnalysisResult, AudioMetadata, BatchOperationReport, FileError, MetadataUpdate,
    RenamePreview, TrackSummary,
};
use core::tags::UniversalTagHandler;
use core::dsp::DspAnalyzer;
use core::rename::RenameEngine;

#[derive(serde::Serialize, Clone)]
pub struct AnalysisProgressPayload {
    pub current: usize,
    pub total: usize,
    pub path: String,
    pub result: AudioAnalysisResult,
}

// 1. Carga recursiva de archivos en una carpeta
#[tauri::command]
async fn scan_directory(path: String) -> Result<Vec<TrackSummary>, String> {
    tokio::task::spawn_blocking(move || {
        UniversalTagHandler::scan_dir(Path::new(&path))
    })
    .await
    .map_err(|e| e.to_string())?
}

// 2. Lectura de etiquetas detalladas de una lista de archivos (en paralelo con rayon)
#[tauri::command]
async fn read_tracks_metadata(paths: Vec<String>) -> Result<Vec<AudioMetadata>, String> {
    tokio::task::spawn_blocking(move || {
        let handler = UniversalTagHandler::new();
        let results: Vec<AudioMetadata> = paths
            .par_iter()
            .map(|p| {
                handler.read_tags(Path::new(p)).unwrap_or_else(|_| AudioMetadata {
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

// 3. Escritura en bloque de cambios
#[tauri::command]
async fn save_tracks_metadata(updates: Vec<MetadataUpdate>) -> Result<BatchOperationReport, String> {
    tokio::task::spawn_blocking(move || {
        let handler = UniversalTagHandler::new();
        let total = updates.len();
        let mut succeeded = 0;
        let mut failed = 0;
        let mut errors = Vec::new();

        for update in updates {
            match handler.write_tags(Path::new(&update.path), &update) {
                Ok(_) => succeeded += 1,
                Err(err) => {
                    failed += 1;
                    errors.push(FileError {
                        path: update.path.clone(),
                        error: err,
                    });
                }
            }
        }

        Ok(BatchOperationReport {
            total,
            succeeded,
            failed,
            errors,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

// 4. Lanzar análisis DSP en segundo plano reportando progreso vía eventos Tauri
#[tauri::command]
async fn analyze_audio_features(paths: Vec<String>, window: tauri::Window) -> Result<(), String> {
    tokio::task::spawn(async move {
        let total = paths.len();
        for (idx, path) in paths.into_iter().enumerate() {
            let path_clone = path.clone();
            let result = tokio::task::spawn_blocking(move || {
                DspAnalyzer::analyze_file(&path_clone)
            })
            .await
            .unwrap_or_else(|e| AudioAnalysisResult {
                path: path.clone(),
                bpm: None,
                key_camelot: None,
                key_musical: None,
                error: Some(e.to_string()),
            });

            let payload = AnalysisProgressPayload {
                current: idx + 1,
                total,
                path: result.path.clone(),
                result,
            };

            let _ = window.emit("dsp-progress", payload);
        }

        let _ = window.emit("dsp-complete", ());
    });

    Ok(())
}

// 5. Generar previsualización de nombres según plantilla
#[tauri::command]
fn preview_rename(paths: Vec<String>, pattern: String) -> Result<Vec<RenamePreview>, String> {
    let handler = UniversalTagHandler::new();
    let metas: Vec<AudioMetadata> = paths
        .iter()
        .map(|p| {
            handler.read_tags(Path::new(p)).unwrap_or_else(|_| AudioMetadata {
                path: p.clone(),
                filename: Path::new(p)
                    .file_name()
                    .map(|f| f.to_string_lossy().to_string())
                    .unwrap_or_default(),
                ..Default::default()
            })
        })
        .collect();

    Ok(RenameEngine::preview(&metas, &pattern))
}

// 6. Aplicar renombrado en sistema de archivos
#[tauri::command]
async fn execute_rename(previews: Vec<RenamePreview>) -> Result<BatchOperationReport, String> {
    tokio::task::spawn_blocking(move || {
        Ok(RenameEngine::execute(&previews))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            scan_directory,
            read_tracks_metadata,
            save_tracks_metadata,
            analyze_audio_features,
            preview_rename,
            execute_rename,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
