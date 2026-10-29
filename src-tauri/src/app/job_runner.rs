use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use crossbeam_channel::{unbounded, Receiver, Sender};
use rayon::prelude::*;
use serde::Serialize;
use crate::domain::metadata::AudioAnalysisResult;
use crate::infrastructure::dsp::SymphoniaAudioAnalyzer;

pub static CANCEL_DSP: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Clone, Serialize)]
pub struct AnalysisProgress {
    pub current: usize,
    pub total: usize,
    pub path: String,
    pub result: AudioAnalysisResult,
}

pub struct DspJobRunner;

impl DspJobRunner {
    /// Cancela la ejecución de análisis DSP en curso
    pub fn cancel() {
        CANCEL_DSP.store(true, Ordering::SeqCst);
    }

    /// Ejecuta análisis DSP en paralelo acotando la concurrencia a (núcleos - 1)
    /// para blindar los 60 FPS de la interfaz gráfica y evitar saturación de CPU.
    pub fn run_analysis_stream(
        paths: Vec<String>,
        precision_mode: Option<String>,
    ) -> Receiver<AnalysisProgress> {
        CANCEL_DSP.store(false, Ordering::SeqCst);
        let (tx, rx): (Sender<AnalysisProgress>, Receiver<AnalysisProgress>) = unbounded();
        let total = paths.len();

        std::thread::spawn(move || {
            let num_cpus = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4);
            // C1: Dejar siempre al menos 1 hilo de CPU libre para el hilo principal de la UI / WebView2
            let pool_threads = if num_cpus <= 4 {
                (num_cpus.saturating_sub(1)).max(1)
            } else {
                num_cpus.saturating_sub(1)
            };

            let pool = rayon::ThreadPoolBuilder::new()
                .num_threads(pool_threads)
                .thread_name(|idx| format!("kumbia-dsp-{}", idx))
                .build()
                .unwrap_or_else(|_| rayon::ThreadPoolBuilder::new().num_threads(2).build().unwrap());

            let analyzer = SymphoniaAudioAnalyzer::new();

            // R2-4: Configurar ventana según el modo de precisión
            let (skip_secs, max_duration_secs) = match precision_mode.as_deref() {
                Some("fast") => (Some(15.0), Some(30.0)),
                Some("full") => (Some(0.0), None),
                _ => (Some(30.0), Some(60.0)), // "standard" por defecto
            };

            // Ejecución paralela controlada sin competir con la UI y con cancelación inmediata
            pool.install(|| {
                paths.par_iter().enumerate().for_each(|(idx, path)| {
                    if CANCEL_DSP.load(Ordering::SeqCst) {
                        return;
                    }
                    let res = analyzer.analyze_with_window(Path::new(path), skip_secs, max_duration_secs);
                    if CANCEL_DSP.load(Ordering::SeqCst) {
                        return;
                    }
                    let progress = AnalysisProgress {
                        current: idx + 1,
                        total,
                        path: path.clone(),
                        result: res,
                    };
                    let _ = tx.send(progress);
                });
            });
        });

        rx
    }
}
