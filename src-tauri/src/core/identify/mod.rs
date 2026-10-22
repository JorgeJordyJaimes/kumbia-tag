use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IdentifyResult {
    pub recording_id: String,
    pub title: String,
    pub artist: String,
    pub album: Option<String>,
    pub year: Option<u32>,
    pub score: f32,
}

pub struct AcoustIdService;

impl AcoustIdService {
    pub async fn lookup_fingerprint(_fingerprint: &str, _duration_secs: u32) -> Result<Vec<IdentifyResult>, String> {
        // AcoustID / MusicBrainz API implementation
        Ok(Vec::new())
    }
}
