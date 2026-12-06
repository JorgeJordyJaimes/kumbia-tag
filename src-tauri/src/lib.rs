pub mod domain;
pub mod infrastructure;
pub mod app;
pub mod commands;

use commands::{
    scan_directory,
    load_library_stream,
    reindex_library,
    cancel_library_scan,
    read_tracks_metadata,
    save_tracks_metadata,
    analyze_batch,
    analyze_audio_features,
    cancel_analysis,
    preview_rename,
    execute_rename,
    rename_single_file,
    read_track_cover,
    read_track_cover_thumbnail,
    read_audio_file,
    save_artist_portrait,
    read_artist_portrait,
    delete_artist_portrait,
    perf_export_backend,
    detect_virtualdj_databases,
    parse_virtualdj_database,
    parse_lyrics,
    open_lyrics_calibration_window,
    get_lyrics_calibration_session,
    focus_lyrics_calibration_window,
    CalibrationWindowState,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(CalibrationWindowState::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            scan_directory,
            load_library_stream,
            reindex_library,
            cancel_library_scan,
            read_tracks_metadata,
            save_tracks_metadata,
            analyze_batch,
            analyze_audio_features,
            cancel_analysis,
            preview_rename,
            execute_rename,
            rename_single_file,
            read_track_cover,
            read_track_cover_thumbnail,
            read_audio_file,
            save_artist_portrait,
            read_artist_portrait,
            delete_artist_portrait,
            perf_export_backend,
            detect_virtualdj_databases,
            parse_virtualdj_database,
            parse_lyrics,
            open_lyrics_calibration_window,
            get_lyrics_calibration_session,
            focus_lyrics_calibration_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
