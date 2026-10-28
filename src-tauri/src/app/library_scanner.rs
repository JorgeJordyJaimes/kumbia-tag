use std::collections::HashMap;
use std::path::Path;
use serde::{Deserialize, Serialize};
use walkdir::WalkDir;
use crate::domain::metadata::FolderStats;
use crate::domain::track::TrackSummary;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanResult {
    pub tracks: Vec<TrackSummary>,
    pub folder_stats: HashMap<String, FolderStats>,
}

pub struct LibraryScanner;

impl LibraryScanner {
    pub fn scan(dir_path: &Path) -> Result<ScanResult, String> {
        let mut tracks = Vec::new();
        let mut folder_stats: HashMap<String, FolderStats> = HashMap::new();
        let valid_audio = ["mp3", "flac", "m4a", "mp4", "aac", "wav", "ogg", "wma", "aiff", "aif", "opus"];
        let valid_image = ["jpg", "jpeg", "png", "webp", "bmp", "gif"];

        // Ensure root is in folder_stats
        let root_str = dir_path.to_string_lossy().to_string();
        folder_stats.insert(
            root_str.clone(),
            FolderStats {
                path: root_str,
                relative_path: ".".to_string(),
                ..Default::default()
            },
        );

        for entry in WalkDir::new(dir_path)
            .into_iter()
            .filter_map(|e| e.ok())
        {
            let path = entry.path();
            if entry.file_type().is_dir() {
                let dir_str = path.to_string_lossy().to_string();
                let rel = path
                    .strip_prefix(dir_path)
                    .map(|p| p.to_string_lossy().to_string())
                    .unwrap_or_else(|_| {
                        path.file_name()
                            .map(|f| f.to_string_lossy().to_string())
                            .unwrap_or_default()
                    });

                folder_stats.entry(dir_str.clone()).or_insert_with(|| FolderStats {
                    path: dir_str,
                    relative_path: if rel.is_empty() { ".".to_string() } else { rel },
                    ..Default::default()
                });

                if let Some(parent) = path.parent() {
                    let parent_str = parent.to_string_lossy().to_string();
                    if parent_str != path.to_string_lossy().to_string() {
                        let p_stat = folder_stats.entry(parent_str.clone()).or_insert_with(|| {
                            let p_rel = parent
                                .strip_prefix(dir_path)
                                .map(|p| p.to_string_lossy().to_string())
                                .unwrap_or_else(|_| ".".to_string());
                            FolderStats {
                                path: parent_str,
                                relative_path: if p_rel.is_empty() { ".".to_string() } else { p_rel },
                                ..Default::default()
                            }
                        });
                        p_stat.folder_count += 1;
                    }
                }
            } else if entry.file_type().is_file() {
                if let Some(parent) = path.parent() {
                    let parent_str = parent.to_string_lossy().to_string();
                    let p_stat = folder_stats.entry(parent_str.clone()).or_insert_with(|| {
                        let p_rel = parent
                            .strip_prefix(dir_path)
                            .map(|p| p.to_string_lossy().to_string())
                            .unwrap_or_else(|_| ".".to_string());
                        FolderStats {
                            path: parent_str,
                            relative_path: if p_rel.is_empty() { ".".to_string() } else { p_rel },
                            ..Default::default()
                        }
                    });

                    if let Some(ext) = path.extension().and_then(|s| s.to_str()) {
                        let ext_lower = ext.to_lowercase();
                        if valid_audio.contains(&ext_lower.as_str()) {
                            let file_size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
                            let filename = path
                                .file_name()
                                .map(|f| f.to_string_lossy().to_string())
                                .unwrap_or_default();
                            tracks.push(TrackSummary {
                                path: path.to_string_lossy().to_string(),
                                filename,
                                extension: ext_lower,
                                file_size_bytes,
                            });
                            p_stat.audio_count += 1;
                        } else if valid_image.contains(&ext_lower.as_str()) {
                            p_stat.image_count += 1;
                        } else if ext_lower == "lrc" {
                            p_stat.lyrics_count += 1;
                        }
                    }
                }
            }
        }

        // Ordenar con localidad física: carpeta contenedora primero, luego nombre de archivo
        tracks.sort_by(|a, b| {
            let p_a = Path::new(&a.path);
            let p_b = Path::new(&b.path);
            let dir_a = p_a.parent().unwrap_or(p_a);
            let dir_b = p_b.parent().unwrap_or(p_b);
            match dir_a.cmp(dir_b) {
                std::cmp::Ordering::Equal => a.filename.to_lowercase().cmp(&b.filename.to_lowercase()),
                other => other,
            }
        });

        Ok(ScanResult {
            tracks,
            folder_stats,
        })
    }
}
