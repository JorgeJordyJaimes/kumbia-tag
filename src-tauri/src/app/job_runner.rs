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
    /// Spawns parallel Rayon jobs for audio analysis and returns a channel receiver for streaming progress
    pub fn run_analysis_stream(paths: Vec<String>) -> Receiver<AnalysisProgress> {
        let (tx, rx): (Sender<AnalysisProgress>, Receiver<AnalysisProgress>) = unbounded();
        let total = paths.len();

        std::thread::spawn(move || {
            let analyzer = SymphoniaAudioAnalyzer::new();
            
            // Parallel execution using Rayon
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

        rx
    }
}
