use std::collections::HashSet;
use std::path::{Path, PathBuf};
use regex::Regex;
use crate::core::tags::types::{AudioMetadata, BatchOperationReport, FileError, RenamePreview};

pub struct RenameEngine;

impl RenameEngine {
    /// Formats a pattern string using the provided audio metadata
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

        // 1. Replace tokens
        result = result.replace("%artist%", artist_str);
        result = result.replace("%title%", title_str);
        result = result.replace("%album%", album_str);
        result = result.replace("%track%", &track_padded);
        result = result.replace("%rawtrack%", &track_str);
        result = result.replace("%year%", &year_str);
        result = result.replace("%bpm%", &bpm_str);
        result = result.replace("%key%", key_str);

        // 2. Evaluate functions: $upper(...), $lower(...), $caps(...)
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

        // Clean forbidden characters in filenames (Windows / POSIX): \ / : * ? " < > |
        result = sanitize_filename(&result);

        result.trim().to_string()
    }

    /// Generates preview of renaming for multiple tracks and checks for collisions
    pub fn preview(tracks: &[AudioMetadata], pattern: &str) -> Vec<RenamePreview> {
        let mut previews = Vec::new();
        let mut target_paths = HashSet::new();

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

            // Check if multiple tracks in this batch generate the exact same path
            if target_paths.contains(&new_path) && new_path != track.path {
                has_conflict = true;
                error = Some("Batch collision: another file has the same target name".to_string());
            }

            // Check if target file already exists on disk and is not this same file
            if new_path_buf.exists() && new_path != track.path {
                has_conflict = true;
                error = Some("Target file already exists on disk".to_string());
            }

            target_paths.insert(new_path.clone());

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

    /// Executes the renaming physically on disk
    pub fn execute(previews: &[RenamePreview]) -> BatchOperationReport {
        let mut report = BatchOperationReport {
            total: previews.len(),
            succeeded: 0,
            failed: 0,
            errors: Vec::new(),
        };

        for item in previews {
            if item.has_conflict {
                report.failed += 1;
                report.errors.push(FileError {
                    path: item.original_path.clone(),
                    error: item.error.clone().unwrap_or_else(|| "Conflict detected".to_string()),
                });
                continue;
            }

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
                        error: format!("Rename failed: {}", e),
                    });
                }
            }
        }

        report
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
