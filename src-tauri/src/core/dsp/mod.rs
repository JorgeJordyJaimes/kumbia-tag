pub mod decoder;
pub mod bpm;
pub mod key;

use std::path::Path;
use crate::core::tags::types::AudioAnalysisResult;
use decoder::decode_audio_mono;
use bpm::BpmEstimator;
use key::KeyEstimator;

pub struct DspAnalyzer;

impl DspAnalyzer {
    /// Analyzes an audio file for both BPM and Key
    /// Subsamples or reads up to 120 seconds for fast analysis
    pub fn analyze_file(path_str: &str) -> AudioAnalysisResult {
        let path = Path::new(path_str);
        
        let decoded = match decode_audio_mono(path, Some(120.0)) {
            Ok(d) => d,
            Err(e) => {
                return AudioAnalysisResult {
                    path: path_str.to_string(),
                    bpm: None,
                    key_camelot: None,
                    key_musical: None,
                    error: Some(e),
                };
            }
        };

        let bpm = BpmEstimator::estimate(&decoded.samples, decoded.sample_rate);
        let key_res = KeyEstimator::estimate(&decoded.samples, decoded.sample_rate);

        AudioAnalysisResult {
            path: path_str.to_string(),
            bpm,
            key_camelot: key_res.as_ref().map(|k| k.camelot.clone()),
            key_musical: key_res.as_ref().map(|k| k.musical.clone()),
            error: None,
        }
    }
}
