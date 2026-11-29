use std::collections::HashSet;
use std::path::Path;
use regex::Regex;
use crate::domain::metadata::AudioMetadata;
use crate::domain::track::{BatchOperationReport, FileError, RenamePreview};
use super::security::validate_safe_rename;

pub struct FileRenamer;

impl FileRenamer {
    /// Formats a pattern string with audio metadata tokens and text formatters
    pub fn format_pattern(pattern: &str, meta: &AudioMetadata) -> String {
        let mut result = pattern.to_string();

        let track_str = meta.track_number.map(|t| t.to_string()).unwrap_or_default();
        let track_padded = meta.track_number.map(|t| format!("{:02}", t)).unwrap_or_else(|| "01".to_string());
        let artist_str = meta.artist.as_deref().unwrap_or("Unknown Artist");
        let title_str = meta.title.as_deref().unwrap_or("Unknown Title");
        let album_str = meta.album.as_deref().unwrap_or("Unknown Album");
        let year_str = meta.year.map(|y| y.to_string()).unwrap_or_default();
        let bpm_str = meta.bpm.map(|b| format!("{:.0}", b)).unwrap_or_default();
        let key_str = meta.initial_key.as_deref().unwrap_or_default();

        result = result.replace("%artist%", artist_str);
        result = result.replace("%title%", title_str);
        result = result.replace("%album%", album_str);
        result = result.replace("%track%", &track_padded);
        result = result.replace("%rawtrack%", &track_str);
        result = result.replace("%year%", &year_str);
        result = result.replace("%bpm%", &bpm_str);
        result = result.replace("%key%", key_str);

        if let Ok(re_upper) = Regex::new(r"\$upper\((.*?)\)") {
            result = re_upper.replace_all(&result, |caps: &regex::Captures| caps[1].to_uppercase()).to_string();
        }
        if let Ok(re_lower) = Regex::new(r"\$lower\((.*?)\)") {
            result = re_lower.replace_all(&result, |caps: &regex::Captures| caps[1].to_lowercase()).to_string();
        }
        if let Ok(re_caps) = Regex::new(r"\$caps\((.*?)\)") {
            result = re_caps.replace_all(&result, |caps: &regex::Captures| {
                title_case(&caps[1])
            }).to_string();
        }

        result = sanitize_filename(&result);
        result.trim().to_string()
    }

    /// Phase 1: Generates the rename plan with full collision and validation checks
    pub fn generate_preview_plan(tracks: &[AudioMetadata], pattern: &str) -> Vec<RenamePreview> {
        let mut previews = Vec::new();
        let mut planned_targets = HashSet::new();

        for track in tracks {
            let path = Path::new(&track.path);
            let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("mp3");
            let parent_dir = path.parent().unwrap_or_else(|| Path::new("."));
            let current_filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();

            let formatted_base = Self::format_pattern(pattern, track);
            let new_filename = if formatted_base.is_empty() {
                current_filename.clone()
            } else {
                format!("{}.{}", formatted_base, ext)
            };

            let new_path_buf = parent_dir.join(&new_filename);
            let new_path = new_path_buf.to_string_lossy().to_string();

            let mut has_conflict = false;
            let mut error = None;

            // Check intra-batch collisions
            if planned_targets.contains(&new_path) && new_path != track.path {
                has_conflict = true;
                error = Some("Colisión en lote: otro archivo produciría el mismo nombre".to_string());
            }

            // Check if file already exists on disk and is not this same file
            if new_path_buf.exists() && new_path != track.path {
                has_conflict = true;
                error = Some("El archivo de destino ya existe en disco".to_string());
            }

            planned_targets.insert(new_path.clone());

            previews.push(RenamePreview {
                original_path: track.path.clone(),
                current_filename,
                new_filename,
                new_path,
                has_conflict,
                error,
            });
        }

        previews
    }

    /// Phase 2: Transactional Execution
    /// Verifies that no collisions exist and validates safety before touching disk.
    pub fn execute_transaction(previews: &[RenamePreview]) -> Result<BatchOperationReport, String> {
        // Pre-flight check 1: Abort transaction if ANY conflict was flagged in preview
        let conflicts: Vec<&RenamePreview> = previews.iter().filter(|p| p.has_conflict).collect();
        if !conflicts.is_empty() {
            return Err(format!(
                "Transacción abortada: se detectaron {} conflictos de nombres para prevenir sobreescritura.",
                conflicts.len()
            ));
        }

        // Pre-flight check 2: Server-side security validation of every operation
        let mut target_set = HashSet::new();
        for item in previews {
            if item.original_path == item.new_path {
                continue;
            }

            let orig = Path::new(&item.original_path);
            let target = Path::new(&item.new_path);

            crate::infrastructure::fs::require_within_library(orig)
                .map_err(|e| format!("Validación de seguridad rechazada para '{}': {}", item.original_path, e))?;

            validate_safe_rename(orig, target)
                .map_err(|e| format!("Validación de seguridad rechazada para '{}': {}", item.original_path, e))?;

            if !target_set.insert(item.new_path.clone()) {
                return Err(format!(
                    "Transacción abortada: múltiples pistas intentan renombrarse al mismo destino '{}'.",
                    item.new_path
                ));
            }
        }

        let mut report = BatchOperationReport {
            total: previews.len(),
            succeeded: 0,
            failed: 0,
            errors: Vec::new(),
        };

        for item in previews {
            if item.original_path == item.new_path {
                report.succeeded += 1;
                continue;
            }

            match std::fs::rename(&item.original_path, &item.new_path) {
                Ok(_) => {
                    report.succeeded += 1;
                }
                Err(e) => {
                    report.failed += 1;
                    report.errors.push(FileError {
                        path: item.original_path.clone(),
                        error: format!("Fallo al renombrar: {}", e),
                    });
                }
            }
        }

        Ok(report)
    }
}

fn title_case(s: &str) -> String {
    let mut c_chars = s.chars();
    match c_chars.next() {
        None => String::new(),
        Some(f) => f.to_uppercase().collect::<String>() + c_chars.as_str().to_lowercase().as_str(),
    }
}

fn sanitize_filename(name: &str) -> String {
    name.replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_")
}
