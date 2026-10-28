use std::path::Path;
use crossbeam_channel::{unbounded, Receiver, Sender};
use rayon::prelude::*;
use serde::Serialize;
use crate::domain::metadata::AudioAnalysisResult;
use crate::domain::traits::AudioAnalyzer;
use crate::infrastructure::dsp::SymphoniaAudioAnalyzer;

#[derive(Debug, Clone, Serialize)]
pub struct AnalysisProgress {
    pub current: usize,
    pub total: usize,
    pub path: String,
    pub result: AudioAnalysisResult,
}

pub struct DspJobRunner;

impl DspJobRunner {
    /// Ejecuta análisis DSP en paralelo acotando la concurrencia a (núcleos - 1)
    /// para blindar los 60 FPS de la interfaz gráfica y evitar saturación de CPU.
    pub fn run_analysis_stream(paths: Vec<String>) -> Receiver<AnalysisProgress> {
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

            // Ejecución paralela controlada sin competir con la UI
            pool.install(|| {
                paths.par_iter().enumerate().for_each(|(idx, path)| {
                    let res = analyzer.analyze(Path::new(path));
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
