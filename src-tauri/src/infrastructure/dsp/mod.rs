pub mod decoder;
pub mod tempo;
pub mod key;

use std::path::Path;
use crate::domain::metadata::AudioAnalysisResult;
use crate::domain::traits::AudioAnalyzer;
use decoder::decode_audio_mono;
use tempo::TempoEstimator;
use key::KeyEstimator;

pub struct SymphoniaAudioAnalyzer;

impl Default for SymphoniaAudioAnalyzer {
    fn default() -> Self {
        Self::new()
    }
}

impl SymphoniaAudioAnalyzer {
    pub fn new() -> Self {
        Self
    }
}

impl AudioAnalyzer for SymphoniaAudioAnalyzer {
    fn analyze(&self, path: &Path) -> AudioAnalysisResult {
        let path_str = path.to_string_lossy().to_string();

        // Ventana central de 60s tras 30s de intro, decimada a ~11 kHz
        let decoded = match decode_audio_mono(path, Some(30.0), Some(60.0)) {
            Ok(d) => d,
            Err(e) => {
                return AudioAnalysisResult {
                    path: path_str,
                    bpm: None,
                    key_camelot: None,
                    key_musical: None,
                    error: Some(e),
                };
            }
        };

        let bpm = TempoEstimator::estimate(&decoded.samples, decoded.sample_rate);
        let key_res = KeyEstimator::estimate(&decoded.samples, decoded.sample_rate);

        AudioAnalysisResult {
            path: path_str,
            bpm,
            key_camelot: key_res.as_ref().map(|k| k.camelot.clone()),
            key_musical: key_res.as_ref().map(|k| k.musical.clone()),
            error: None,
        }
    }
}
