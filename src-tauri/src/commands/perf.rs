use serde::Serialize;
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize, Default)]
pub struct BackendPerfReport {
    pub last_scan: Option<ScanPerfMetrics>,
    pub last_save: Option<SavePerfMetrics>,
    pub last_dsp: Option<DspPerfMetrics>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ScanPerfMetrics {
    pub total_files: usize,
    pub duration_ms: u128,
    pub files_per_second: f64,
    pub chunks_emitted: usize,
    pub avg_tag_read_ms: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct SavePerfMetrics {
    pub total_files: usize,
    pub duration_ms: u128,
    pub avg_save_per_file_ms: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct DspPerfMetrics {
    pub total_analyzed: usize,
    pub duration_ms: u128,
    pub avg_bpm_per_file_ms: f64,
}

static PERF_DATA: Mutex<Option<BackendPerfReport>> = Mutex::new(None);

pub fn record_scan(total_files: usize, duration_ms: u128, chunks: usize) {
    let fps = if duration_ms > 0 {
        (total_files as f64) / (duration_ms as f64 / 1000.0)
    } else {
        0.0
    };
    let avg_tag = if total_files > 0 {
        (duration_ms as f64) / (total_files as f64)
    } else {
        0.0
    };

    if let Ok(mut guard) = PERF_DATA.lock() {
        let report = guard.get_or_insert_with(BackendPerfReport::default);
        report.last_scan = Some(ScanPerfMetrics {
            total_files,
            duration_ms,
            files_per_second: (fps * 10.0).round() / 10.0,
            chunks_emitted: chunks,
            avg_tag_read_ms: (avg_tag * 100.0).round() / 100.0,
        });
    }
}

pub fn record_save(total_files: usize, duration_ms: u128) {
    let avg = if total_files > 0 {
        (duration_ms as f64) / (total_files as f64)
    } else {
        0.0
    };

    if let Ok(mut guard) = PERF_DATA.lock() {
        let report = guard.get_or_insert_with(BackendPerfReport::default);
        report.last_save = Some(SavePerfMetrics {
            total_files,
            duration_ms,
            avg_save_per_file_ms: (avg * 10.0).round() / 10.0,
        });
    }
}

pub fn record_dsp(total_analyzed: usize, duration_ms: u128) {
    let avg = if total_analyzed > 0 {
        (duration_ms as f64) / (total_analyzed as f64)
    } else {
        0.0
    };

    if let Ok(mut guard) = PERF_DATA.lock() {
        let report = guard.get_or_insert_with(BackendPerfReport::default);
        report.last_dsp = Some(DspPerfMetrics {
            total_analyzed,
            duration_ms,
            avg_bpm_per_file_ms: (avg * 10.0).round() / 10.0,
        });
    }
}

#[tauri::command]
pub fn perf_export_backend() -> Result<BackendPerfReport, String> {
    let guard = PERF_DATA.lock().map_err(|e| e.to_string())?;
    Ok(guard.clone().unwrap_or_default())
}
