use std::path::Path;
use crate::app::LibraryScanner;
use crate::domain::track::TrackSummary;

#[tauri::command]
pub async fn scan_directory(path: String) -> Result<Vec<TrackSummary>, String> {
    tokio::task::spawn_blocking(move || {
        LibraryScanner::scan(Path::new(&path))
    })
    .await
    .map_err(|e| e.to_string())?
}
