use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MusicBrainzMetadata {
    pub recording_id: String,
    pub title: String,
    pub artist: String,
    pub album: Option<String>,
    pub year: Option<u32>,
}

pub struct MusicBrainzClient;

impl MusicBrainzClient {
    pub async fn fetch_by_recording_id(_recording_id: &str) -> Result<Option<MusicBrainzMetadata>, String> {
        // Will query MusicBrainz API
        Ok(None)
    }
}
