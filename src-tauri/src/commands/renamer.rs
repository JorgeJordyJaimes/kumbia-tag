use std::path::Path;
use serde::Serialize;
use crate::domain::metadata::AudioMetadata;
use crate::domain::track::{BatchOperationReport, RenamePreview};
use crate::infrastructure::fs::FileRenamer;
use crate::infrastructure::tags::TagRepositoryRegistry;

#[derive(Serialize)]
pub struct SingleRenameResult {
    pub new_path: String,
    pub new_filename: String,
}

#[tauri::command]
pub fn preview_rename(paths: Vec<String>, pattern: String) -> Result<Vec<RenamePreview>, String> {
    let registry = TagRepositoryRegistry::new();
    let metas: Vec<AudioMetadata> = paths
        .iter()
        .map(|p| {
            if crate::infrastructure::fs::require_within_library(Path::new(p)).is_err() {
                return AudioMetadata {
                    path: p.clone(),
                    filename: Path::new(p)
                        .file_name()
                        .map(|f| f.to_string_lossy().to_string())
                        .unwrap_or_default(),
                    ..Default::default()
                };
            }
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

    Ok(FileRenamer::generate_preview_plan(&metas, &pattern))
}

#[tauri::command]
pub async fn execute_rename(previews: Vec<RenamePreview>) -> Result<BatchOperationReport, String> {
    tokio::task::spawn_blocking(move || {
        FileRenamer::execute_transaction(&previews)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn rename_single_file(
    old_path: String,
    new_name: String,
) -> Result<SingleRenameResult, String> {
    tokio::task::spawn_blocking(move || {
        let old = Path::new(&old_path);
        if !old.exists() {
            return Err("El archivo de origen no existe en el disco.".to_string());
        }
        crate::infrastructure::fs::require_within_library(old)?;

        let parent = old
            .parent()
            .ok_or_else(|| "No se pudo obtener el directorio contenedor.".to_string())?;

        let clean_name = new_name.trim();
        if clean_name.is_empty() {
            return Err("El nombre de archivo no puede estar vacío.".to_string());
        }

        if clean_name.contains(['\\', '/', ':', '*', '?', '"', '<', '>', '|']) {
            return Err("El nombre contiene caracteres no permitidos: \\ / : * ? \" < > |".to_string());
        }

        let old_ext = old.extension().and_then(|e| e.to_str()).unwrap_or("");
        let final_filename = if !old_ext.is_empty()
            && !clean_name.to_lowercase().ends_with(&format!(".{}", old_ext.to_lowercase()))
        {
            format!("{}.{}", clean_name, old_ext)
        } else {
            clean_name.to_string()
        };

        let new_path = parent.join(&final_filename);

        crate::infrastructure::fs::validate_safe_rename(old, &new_path)?;

        if new_path != old {
            std::fs::rename(old, &new_path)
                .map_err(|e| format!("Error del sistema al renombrar: {}", e))?;
        }

        Ok(SingleRenameResult {
            new_path: new_path.to_string_lossy().to_string(),
            new_filename: final_filename,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}
