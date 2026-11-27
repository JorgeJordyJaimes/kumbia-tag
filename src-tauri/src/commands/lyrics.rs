use crate::domain::lyrics::{parse_lrc, ParsedLyrics};

/// Parsea LRC o letra plana en el núcleo nativo. El frontend lo usa como
/// motor principal al cargar letras y conserva `parseLrc` como respaldo.
#[tauri::command]
pub fn parse_lyrics(content: String, track_duration: Option<f64>) -> ParsedLyrics {
    parse_lrc(&content, track_duration)
}
