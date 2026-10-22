use std::path::Path;
use crate::domain::metadata::AudioMetadata;
use crate::domain::track::{BatchOperationReport, RenamePreview};
use crate::infrastructure::fs::FileRenamer;
use crate::infrastructure::tags::TagRepositoryRegistry;

#[tauri::command]
pub fn preview_rename(paths: Vec<String>, pattern: String) -> Result<Vec<RenamePreview>, String> {
    let registry = TagRepositoryRegistry::new();
    let metas: Vec<AudioMetadata> = paths
        .iter()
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
