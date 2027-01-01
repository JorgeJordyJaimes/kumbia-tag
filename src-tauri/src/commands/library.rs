use std::collections::HashMap;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::SystemTime;
use rayon::prelude::*;
use serde::Serialize;
use tauri::ipc::Response;
use tauri::Manager;
use tauri::Emitter;
use walkdir::WalkDir;

use crate::app::{LibraryIndex, LibraryScanner, IndexedTrack};
use crate::domain::metadata::AudioMetadata;
use crate::domain::track::TrackSummary;
use crate::infrastructure::tags::TagRepositoryRegistry;
use crate::infrastructure::fs::is_valid_audio_extension;
use crate::commands::perf::record_scan;

static CANCEL_SCAN: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Clone, Serialize)]
pub struct LibraryBatchPayload {
    pub tracks: Vec<AudioMetadata>,
    pub current: usize,
    pub total: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct DriveStatusPayload {
    pub connected: bool,
    pub message: String,
}

#[tauri::command]
pub async fn cancel_library_scan() -> Result<(), String> {
    CANCEL_SCAN.store(true, Ordering::SeqCst);
    Ok(())
}

/// Indica si una ruta puede usarse como biblioteca.
///
/// Se usa al arrancar para restaurar la última carpeta: si la unidad se
/// desconectó o la carpeta se movió, la interfaz avisa en lugar de intentar
/// escanear una ruta inexistente.
#[tauri::command]
pub fn library_path_exists(path: String) -> bool {
    Path::new(&path).is_dir()
}

#[tauri::command]
pub async fn scan_directory(path: String) -> Result<Vec<TrackSummary>, String> {
    tokio::task::spawn_blocking(move || {
        crate::infrastructure::fs::set_library_root(Path::new(&path))?;
        let scan_res = LibraryScanner::scan(Path::new(&path))?;
        Ok(scan_res.tracks)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Forzar reindexación completa (invalida el índice en SSD y re-escanea todo)
#[tauri::command]
pub async fn reindex_library(path: String, window: tauri::Window) -> Result<(), String> {
    let p = Path::new(&path);
    let _ = LibraryIndex::delete_index(p);
    load_library_stream(path, window).await
}

/// Cargador con índice persistente en SSD (arranque en < 1s) y rescan incremental en segundo plano
#[tauri::command]
pub async fn load_library_stream(path: String, window: tauri::Window) -> Result<(), String> {
    CANCEL_SCAN.store(false, Ordering::SeqCst);
    let _ = crate::infrastructure::fs::set_library_root(Path::new(&path));
    allow_asset_root(&window, Path::new(&path));

    tokio::task::spawn_blocking(move || {
        let root = Path::new(&path);
        let start_time = std::time::Instant::now();

        // 1. Intentar cargar el índice persistente desde el SSD del sistema
        if let Some(cached_index) = LibraryIndex::load(root) {
            let total = cached_index.tracks.len();
            if total > 0 {
                let effective_root = if std::path::Path::new(&cached_index.root_path).exists() {
                    std::path::PathBuf::from(&cached_index.root_path)
                } else {
                    root.to_path_buf()
                };

                if effective_root.exists() {
                    let _ = crate::infrastructure::fs::set_library_root(&effective_root);
                    allow_asset_root(&window, &effective_root);
                }

                if effective_root.to_string_lossy() != path {
                    let _ = window.emit("library-path-remapped", effective_root.to_string_lossy().to_string());
                }

                // Emitir estadísticas de carpetas y arranque inmediato
                let _ = window.emit("library-folder-stats", &cached_index.folder_stats);
                let _ = window.emit("library-load-started", total);

                let sorted_tracks = cached_index.get_sorted_tracks(&effective_root);
                let chunk_size = 500;
                let mut loaded = 0;
                let mut chunks_count = 0;

                for chunk in sorted_tracks.chunks(chunk_size) {
                    if CANCEL_SCAN.load(Ordering::SeqCst) {
                        let _ = window.emit("library-load-finished", ());
                        return Ok(());
                    }
                    loaded += chunk.len();
                    chunks_count += 1;
                    let _ = window.emit(
                        "library-load-batch",
                        LibraryBatchPayload {
                            tracks: chunk.to_vec(),
                            current: loaded,
                            total,
                        },
                    );
                }

                let _ = window.emit("library-load-finished", ());
                record_scan(total, start_time.elapsed().as_millis(), chunks_count);

                // Verificar si la unidad externa está disponible físicamente
                if !effective_root.exists() {
                    let _ = window.emit(
                        "library-drive-status",
                        DriveStatusPayload {
                            connected: false,
                            message: "Unidad externa no conectada (mostrando biblioteca desde índice SSD)".to_string(),
                        },
                    );
                    return Ok(());
                } else {
                    let _ = window.emit(
                        "library-drive-status",
                        DriveStatusPayload {
                            connected: true,
                            message: "Unidad conectada".to_string(),
                        },
                    );
                }

                // 2. Rescan incremental en segundo plano (rápido: solo comprueba tamaño y mtime en disco)
                run_incremental_rescan(&effective_root, cached_index, &window)?;
                return Ok(());
            }
        }

        // 3. Primer escaneo (no existía índice en SSD): escaneo completo con concurrencia adaptativa
        run_full_scan(root, &window, start_time)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Amplía el alcance del protocolo `asset` solo a la raíz elegida.
fn allow_asset_root(window: &tauri::Window, root: &Path) {
    if let Err(err) = window
        .app_handle()
        .asset_protocol_scope()
        .allow_directory(root, true)
    {
        eprintln!(
            "Aviso: no se pudo limitar el protocolo asset a {}: {}",
            root.display(),
            err
        );
    }
}

/// D1: el escaneo masivo no retiene ni emite letras ni carátulas embebidas.
/// Se conservan `has_lyrics`/`has_cover` para que la UI sepa que existen.
fn sanitize_scan_metadata(metas: &mut [AudioMetadata]) {
    for meta in metas.iter_mut() {
        meta.lyrics = None;
        meta.cover_base64 = None;
    }
}

fn run_full_scan(
    root: &Path,
    window: &tauri::Window,
    start_time: std::time::Instant,
) -> Result<(), String> {
    let _ = crate::infrastructure::fs::set_library_root(root);
    allow_asset_root(window, root);
    let scan_res = LibraryScanner::scan(root)?;
    let total = scan_res.tracks.len();

    let _ = window.emit("library-folder-stats", &scan_res.folder_stats);
    let _ = window.emit("library-load-started", total);

    if total == 0 {
        let _ = window.emit("library-load-finished", ());
        record_scan(0, start_time.elapsed().as_millis(), 0);
        return Ok(());
    }

    let registry = TagRepositoryRegistry::new();
    let chunk_size = 200;
    let mut loaded = 0;
    let mut chunks_count = 0;

    let mut index = LibraryIndex::new(root);
    index.folder_stats = scan_res.folder_stats.clone();

    // Concurrencia adaptativa para evitar saturación de discos USB
    let num_cpus = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4);
    let mut pool_threads = 2; // Iniciar seguro con 2 hilos para no trabar USB/HDD

    for (idx, chunk) in scan_res.tracks.chunks(chunk_size).enumerate() {
        if CANCEL_SCAN.load(Ordering::SeqCst) {
            let _ = window.emit("library-load-finished", ());
            let _ = index.save();
            return Ok(());
        }

        let chunk_start = std::time::Instant::now();
        let chunk_paths: Vec<String> = chunk.iter().map(|s| s.path.clone()).collect();

        // Crear pool con la cantidad de hilos adaptativa
        let pool = rayon::ThreadPoolBuilder::new()
            .num_threads(pool_threads)
            .build()
            .map_err(|e| e.to_string())?;

        let metas: Vec<AudioMetadata> = pool.install(|| {
            chunk_paths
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
                .collect()
        });

        // D1: el lote y el índice no retienen letras ni carátulas embebidas.
        let mut metas = metas;
        sanitize_scan_metadata(&mut metas);

        // Heurística de detección de disco tras el primer lote: si pasa de 500 archivos/s es SSD rápido
        if idx == 0 {
            let elapsed_ms = chunk_start.elapsed().as_millis();
            let rate = if elapsed_ms > 0 {
                (chunk.len() as u128 * 1000) / elapsed_ms
            } else {
                1000
            };
            if rate > 500 {
                pool_threads = num_cpus.min(8);
            }
        }

        // Agregar al índice en memoria
        for meta in metas.iter() {
            let p = Path::new(&meta.path);
            let (size, mtime) = if let Ok(m) = p.metadata() {
                let mtime_secs = m.modified()
                    .ok()
                    .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
                    .map(|d| d.as_secs())
                    .unwrap_or(0);
                (m.len(), mtime_secs)
            } else {
                (0, 0)
            };

            let rel = p.strip_prefix(root)
                .map(|r| r.to_string_lossy().to_string())
                .unwrap_or_default();

            index.tracks.insert(
                rel.clone(),
                IndexedTrack {
                    path: meta.path.clone(),
                    relative_path: rel,
                    file_size_bytes: size,
                    mtime_secs: mtime,
                    bpm_analyzed: meta.bpm.is_some() && meta.bpm.unwrap_or(0.0) > 0.0,
                    metadata: meta.clone(),
                },
            );
        }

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

    // Guardar el índice en SSD para arranques futuros instantáneos
    let _ = index.save();
    Ok(())
}

/// Rescan incremental en segundo plano: solo lee etiquetas de archivos nuevos o modificados
fn run_incremental_rescan(
    root: &Path,
    mut cached_index: LibraryIndex,
    window: &tauri::Window,
) -> Result<(), String> {
    let mut current_disk_files: HashMap<String, (u64, u64)> = HashMap::new();
    let mut modified_or_new: Vec<(String, String)> = Vec::new(); // (rel, abs)

    for entry in WalkDir::new(root).into_iter().filter_map(|e| e.ok()) {
        if entry.file_type().is_file() {
            let p = entry.path();
            if let Some(ext) = p.extension().and_then(|s| s.to_str()) {
                if is_valid_audio_extension(&ext.to_lowercase()) {
                    let path_str = p.to_string_lossy().to_string();
                    if let Ok(meta) = entry.metadata() {
                        let size = meta.len();
                        let mtime = meta.modified()
                            .ok()
                            .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
                            .map(|d| d.as_secs())
                            .unwrap_or(0);

                        let rel = p.strip_prefix(root)
                            .map(|r| r.to_string_lossy().to_string())
                            .unwrap_or_else(|_| path_str.clone());

                        current_disk_files.insert(rel.clone(), (size, mtime));

                        if let Some(cached) = cached_index.tracks.get(&rel) {
                            if cached.file_size_bytes != size || cached.mtime_secs != mtime {
                                modified_or_new.push((rel, path_str));
                            }
                        } else {
                            modified_or_new.push((rel, path_str));
                        }
                    }
                }
            }
        }
    }

    // Identificar archivos eliminados del disco
    let removed_keys: Vec<String> = cached_index
        .tracks
        .keys()
        .filter(|k| !current_disk_files.contains_key(*k))
        .cloned()
        .collect();

    let has_changes = !modified_or_new.is_empty() || !removed_keys.is_empty();

    if has_changes {
        for k in removed_keys {
            cached_index.tracks.remove(&k);
        }

        if !modified_or_new.is_empty() {
            let registry = TagRepositoryRegistry::new();
            for (rel, p_str) in modified_or_new {
                let p = Path::new(&p_str);
                let mut meta = registry.read_tags(p).unwrap_or_else(|_| AudioMetadata {
                    path: p_str.clone(),
                    filename: p.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default(),
                    ..Default::default()
                });
                let (size, mtime) = current_disk_files.get(&rel).cloned().unwrap_or((0, 0));
                // D1: No enviar letras completas en streaming masivo
                meta.lyrics = None;
                meta.cover_base64 = None;
                cached_index.tracks.insert(
                    rel.clone(),
                    IndexedTrack {
                        path: p_str,
                        relative_path: rel,
                        file_size_bytes: size,
                        mtime_secs: mtime,
                        bpm_analyzed: meta.bpm.is_some() && meta.bpm.unwrap_or(0.0) > 0.0,
                        metadata: meta,
                    },
                );
            }
        }

        // Guardar el índice actualizado en SSD
        let _ = cached_index.save();

        // Notificar al frontend con los datos actualizados
        let sorted = cached_index.get_sorted_tracks(root);
        let total = sorted.len();
        let _ = window.emit("library-load-started", total);
        let _ = window.emit(
            "library-load-batch",
            LibraryBatchPayload {
                tracks: sorted,
                current: total,
                total,
            },
        );
        let _ = window.emit("library-load-finished", ());
    }

    Ok(())
}

#[tauri::command]
pub async fn read_audio_file(path: String) -> Result<Response, String> {
    let p = Path::new(&path);
    crate::infrastructure::fs::validate_audio_file_path(p)?;
    crate::infrastructure::fs::require_within_library(p)?;

    let meta = tokio::fs::metadata(p)
        .await
        .map_err(|e| format!("Error accediendo a metadatos de '{}': {}", path, e))?;

    if meta.len() > crate::infrastructure::fs::MAX_AUDIO_READ_BYTES {
        return Err(format!(
            "El archivo de audio excede el límite de seguridad de {} MB para carga en memoria",
            crate::infrastructure::fs::MAX_AUDIO_READ_BYTES / (1024 * 1024)
        ));
    }

    let bytes = tokio::fs::read(p)
        .await
        .map_err(|e| format!("Error al leer archivo de audio: {}", e))?;
    Ok(Response::new(bytes))
}

/// Decodifica un WMA/ASF a WAV PCM 16 bits en memoria para que el WebView
/// (que no trae códec WMA) pueda reproducirlo como blob. Solo lee el archivo:
/// no modifica el audio ni sus etiquetas.
#[tauri::command]
pub async fn decode_wma_to_wav(path: String) -> Result<Response, String> {
    let p = Path::new(&path);
    crate::infrastructure::fs::validate_audio_file_path(p)?;
    crate::infrastructure::fs::require_within_library(p)?;

    if !crate::infrastructure::audio::is_wma_path(p) {
        return Err(format!(
            "El archivo '{}' no es un WMA/ASF válido para decodificar",
            path
        ));
    }

    let meta = tokio::fs::metadata(p)
        .await
        .map_err(|e| format!("Error accediendo al archivo WMA '{}': {}", path, e))?;
    if meta.len() > crate::infrastructure::fs::MAX_AUDIO_READ_BYTES {
        return Err(format!(
            "El archivo WMA excede el límite de seguridad de {} MB",
            crate::infrastructure::fs::MAX_AUDIO_READ_BYTES / (1024 * 1024)
        ));
    }

    let path_owned = p.to_path_buf();
    let wav = tauri::async_runtime::spawn_blocking(move || {
        crate::infrastructure::audio::decode_wma_to_wav(&path_owned)
    })
    .await
    .map_err(|e| format!("Error interno al decodificar WMA: {}", e))??;

    Ok(Response::new(wav))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitize_scan_metadata_quita_campos_pesados_y_conserva_flags() {
        let mut metas = vec![AudioMetadata {
            lyrics: Some("[00:01.00] Hola".to_string()),
            cover_base64: Some("AAAA".to_string()),
            has_lyrics: true,
            has_cover: true,
            ..Default::default()
        }];

        sanitize_scan_metadata(&mut metas);

        assert!(metas[0].lyrics.is_none());
        assert!(metas[0].cover_base64.is_none());
        assert!(metas[0].has_lyrics);
        assert!(metas[0].has_cover);
    }

    #[tokio::test]
    async fn read_audio_file_devuelve_bytes_crudos() {
        use tauri::ipc::IpcResponse;

        let stamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!(
            "kumbia-raw-{}-{}",
            std::process::id(),
            stamp
        ));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("dummy.mp3");
        std::fs::write(&path, b"raw-audio").unwrap();
        crate::infrastructure::fs::set_library_root(&dir).unwrap();

        let response = read_audio_file(path.to_string_lossy().to_string())
            .await
            .expect("read_audio_file");
        match response.body().unwrap() {
            tauri::ipc::InvokeResponseBody::Raw(bytes) => {
                assert_eq!(bytes, b"raw-audio");
            }
            _ => panic!("se esperaba un cuerpo Raw"),
        }

        let _ = std::fs::remove_dir_all(&dir);
    }
}
