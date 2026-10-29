use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct FolderStats {
    pub path: String,
    pub relative_path: String,
    pub folder_count: usize,
    pub audio_count: usize,
    pub image_count: usize,
    #[serde(default)]
    pub lyrics_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct AudioMetadata {
    pub path: String,
    pub filename: String,
    pub format: String,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub album_artist: Option<String>,
    pub year: Option<u32>,
    pub genre: Option<String>,
    pub track_number: Option<u32>,
    pub total_tracks: Option<u32>,
    pub disc_number: Option<u32>,
    pub total_discs: Option<u32>,
    pub comment: Option<String>,
    pub catalog_number: Option<String>,
    pub composer: Option<String>,
    pub conductor: Option<String>,
    pub publisher: Option<String>,
    
    // DJ fields
    pub bpm: Option<f32>,
    pub initial_key: Option<String>, // e.g. "8A" or "Am"
    
    // Technical metadata
    pub file_size_bytes: Option<u64>,
    pub duration_secs: Option<f64>,
    pub bitrate_kbps: Option<u32>,
    pub sample_rate: Option<u32>,
    pub channels: Option<u16>,
    
    // Album Art
    pub has_cover: bool,
    pub cover_mime: Option<String>,
    pub cover_base64: Option<String>,

    // Lyrics (LRC synced or plain text)
    pub lyrics: Option<String>,
    #[serde(default)]
    pub has_lyrics: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MetadataUpdate {
    pub path: String,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub album_artist: Option<String>,
    pub year: Option<u32>,
    pub genre: Option<String>,
    pub track_number: Option<u32>,
    pub total_tracks: Option<u32>,
    pub disc_number: Option<u32>,
    pub total_discs: Option<u32>,
    pub comment: Option<String>,
    pub catalog_number: Option<String>,
    pub composer: Option<String>,
    pub conductor: Option<String>,
    pub publisher: Option<String>,
    pub bpm: Option<f32>,
    pub initial_key: Option<String>,
    pub cover_bytes_base64: Option<String>,
    pub lyrics: Option<String>,
}

impl MetadataUpdate {
    pub fn has_any_change(&self) -> bool {
        self.title.is_some()
            || self.artist.is_some()
            || self.album.is_some()
            || self.album_artist.is_some()
            || self.year.is_some()
            || self.genre.is_some()
            || self.track_number.is_some()
            || self.total_tracks.is_some()
            || self.disc_number.is_some()
            || self.total_discs.is_some()
            || self.comment.is_some()
            || self.catalog_number.is_some()
            || self.composer.is_some()
            || self.conductor.is_some()
            || self.publisher.is_some()
            || self.bpm.is_some()
            || self.initial_key.is_some()
            || self.cover_bytes_base64.is_some()
            || self.lyrics.is_some()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AudioAnalysisResult {
    pub path: String,
    pub bpm: Option<f32>,
    pub key_camelot: Option<String>,
    pub key_musical: Option<String>,
    pub error: Option<String>,
}
