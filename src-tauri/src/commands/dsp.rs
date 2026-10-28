use tauri::Emitter;
use crate::app::DspJobRunner;
use crate::commands::perf::record_dsp;

#[tauri::command]
pub async fn analyze_batch(paths: Vec<String>, window: tauri::Window) -> Result<(), String> {
    tokio::task::spawn(async move {
        let start = std::time::Instant::now();
        let total = paths.len();
        let receiver = DspJobRunner::run_analysis_stream(paths);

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
pub async fn analyze_audio_features(paths: Vec<String>, window: tauri::Window) -> Result<(), String> {
    analyze_batch(paths, window).await
}
