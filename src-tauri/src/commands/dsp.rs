use tauri::Emitter;
use crate::app::DspJobRunner;

#[tauri::command]
pub async fn analyze_batch(paths: Vec<String>, window: tauri::Window) -> Result<(), String> {
    tokio::task::spawn(async move {
        let receiver = DspJobRunner::run_analysis_stream(paths);

        // Process streamed results without blocking UI
        while let Ok(progress) = receiver.recv() {
            let _ = window.emit("dsp-progress", &progress);
            let _ = window.emit("audio-analyzed", &progress);
        }

        let _ = window.emit("dsp-complete", ());
    });

    Ok(())
}

// Backward-compatible alias for frontend
#[tauri::command]
pub async fn analyze_audio_features(paths: Vec<String>, window: tauri::Window) -> Result<(), String> {
    analyze_batch(paths, window).await
}
