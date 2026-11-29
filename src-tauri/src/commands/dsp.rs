use tauri::Emitter;
use crate::app::DspJobRunner;
use crate::commands::perf::record_dsp;

#[tauri::command]
pub fn cancel_analysis() {
    DspJobRunner::cancel();
}

#[tauri::command]
pub async fn analyze_batch(
    paths: Vec<String>,
    window: tauri::Window,
    precision_mode: Option<String>,
) -> Result<(), String> {
    for p in &paths {
        let path = std::path::Path::new(p);
        crate::infrastructure::fs::validate_audio_file_path(path)?;
        crate::infrastructure::fs::require_within_library(path)?;
    }

    tokio::task::spawn(async move {
        let start = std::time::Instant::now();
        let total = paths.len();
        let receiver = DspJobRunner::run_analysis_stream(paths, precision_mode);

        // Process streamed results without blocking UI
        while let Ok(progress) = receiver.recv() {
            let _ = window.emit("dsp-progress", &progress);
            let _ = window.emit("audio-analyzed", &progress);
        }

        let _ = window.emit("dsp-complete", ());
        record_dsp(total, start.elapsed().as_millis());
    });

    Ok(())
}

// Backward-compatible alias for frontend
#[tauri::command]
pub async fn analyze_audio_features(
    paths: Vec<String>,
    window: tauri::Window,
    precision_mode: Option<String>,
) -> Result<(), String> {
    analyze_batch(paths, window, precision_mode).await
}
