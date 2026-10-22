use std::path::Path;
use crate::domain::metadata::AudioAnalysisResult;

pub trait AudioAnalyzer: Send + Sync {
    fn analyze(&self, path: &Path) -> AudioAnalysisResult;
}
