use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AcoustIdResponse {
    pub recording_id: Option<String>,
    pub score: f32,
}

pub struct AcoustIdClient;

impl AcoustIdClient {
    pub async fn lookup(_fingerprint: &str, _duration: u32) -> Result<Option<AcoustIdResponse>, String> {
        // Will query AcoustID API v2
        Ok(None)
    }
}
