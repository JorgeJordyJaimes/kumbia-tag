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
    #[serde(default)]
    pub energy_level: Option<u8>, // 1..=10 (Mixed In Key EnergyLevel)
    /// Calificación personal de 0.5 a 5 estrellas en pasos de 0.5 (POPM/TXXX
    /// en ID3, RATING en Vorbis/MP4).
    #[serde(default)]
    pub rating: Option<f32>,
    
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

    // Phonographic Cataloging fields (Kumbia Sound)
    pub release_format: Option<String>,           // '45' | 'LP' | 'EP' | 'CASSETE' | 'CD'
    pub physical_side: Option<String>,            // 'A' | 'B' (empty for CD)
    pub vocal_lead: Option<String>,               // Main singer, or 'Instrumental'
    pub real_composer: Option<String>,            // Legal/biographical author name
    pub support_credit: Option<String>,           // Physical label credit
    pub is_compilation: Option<bool>,             // ES_RECOPILATORIO
    pub is_various_artists: Option<bool>,         // ES_VARIOS_ARTISTAS
    pub is_split_release: Option<bool>,           // ES_DISCO_SPLIT
    pub is_reissue: Option<bool>,                 // ES_REEDICION
    pub original_release_catalog: Option<String>, // ALBUM_ORIGINAL_CATALOGO
    pub is_medley: Option<bool>,                  // ES_MOSAICO
    pub is_45_only: Option<bool>,                 // SOLO_EN_45
    pub is_included_in_lp: Option<bool>,          // INCLUIDO_EN_LP
    pub is_extracted_from_lp: Option<bool>,       // EXTRAIDO_DE_LP
    pub related_lp_catalog: Option<String>,       // LP_RELACIONADO
    pub is_unreleased_recording: Option<bool>,    // ES_GRABACION_INEDITA
    pub origin_45_catalog: Option<String>,        // SINGLE_ORIGEN_CATALOGO
    pub agent_notes: Option<String>,              // NOTA_PARA_EL_AGENTE
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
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
    #[serde(default)]
    pub energy_level: Option<u8>,
    /// 0.5..=5.0 estrellas en pasos de 0.5; `Some(0.0)` elimina la clasificación.
    #[serde(default)]
    pub rating: Option<f32>,
    pub cover_bytes_base64: Option<String>,
    pub lyrics: Option<String>,

    // Phonographic Cataloging fields
    pub release_format: Option<String>,
    pub physical_side: Option<String>,
    pub vocal_lead: Option<String>,
    pub real_composer: Option<String>,
    pub support_credit: Option<String>,
    pub is_compilation: Option<bool>,
    pub is_various_artists: Option<bool>,
    pub is_split_release: Option<bool>,
    pub is_reissue: Option<bool>,
    pub original_release_catalog: Option<String>,
    pub is_medley: Option<bool>,
    pub is_45_only: Option<bool>,
    pub is_included_in_lp: Option<bool>,
    pub is_extracted_from_lp: Option<bool>,
    pub related_lp_catalog: Option<String>,
    pub is_unreleased_recording: Option<bool>,
    pub origin_45_catalog: Option<String>,
    pub agent_notes: Option<String>,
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
            || self.energy_level.is_some()
            || self.rating.is_some()
            || self.cover_bytes_base64.is_some()
            || self.lyrics.is_some()
            || self.release_format.is_some()
            || self.physical_side.is_some()
            || self.vocal_lead.is_some()
            || self.real_composer.is_some()
            || self.support_credit.is_some()
            || self.is_compilation.is_some()
            || self.is_various_artists.is_some()
            || self.is_split_release.is_some()
            || self.is_reissue.is_some()
            || self.original_release_catalog.is_some()
            || self.is_medley.is_some()
            || self.is_45_only.is_some()
            || self.is_included_in_lp.is_some()
            || self.is_extracted_from_lp.is_some()
            || self.related_lp_catalog.is_some()
            || self.is_unreleased_recording.is_some()
            || self.origin_45_catalog.is_some()
            || self.agent_notes.is_some()
    }
}

/// Parsea el nivel de energía DJ (1 al 10) desde textos como "6", "06", "Energy 6".
pub fn parse_energy_level(raw: &str) -> Option<u8> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }

    if let Ok(n) = trimmed.parse::<u8>() {
        return (1..=10).contains(&n).then_some(n);
    }

    let lower = trimmed.to_ascii_lowercase();
    if let Some(rest) = lower.strip_prefix("energy") {
        let num_str = rest.trim_start_matches(|c: char| c.is_whitespace() || c == ':' || c == '-').trim();
        if let Ok(n) = num_str.parse::<u8>() {
            return (1..=10).contains(&n).then_some(n);
        }
    }

    None
}

/// Normaliza una calificación a estrellas en pasos de 0.5 dentro de 0.5..=5.0.
/// Valores no finitos o `<= 0` devuelven `None` (sin clasificación).
pub fn normalize_rating(stars: f32) -> Option<f32> {
    if !stars.is_finite() || stars <= 0.0 {
        return None;
    }
    let clamped = stars.clamp(0.5, 5.0);
    Some((clamped * 2.0).round() / 2.0)
}

/// Convierte estrellas (1-5 enteras) al byte POPM canónico que interpreta
/// Windows Explorer: 1→1, 2→64, 3→128, 4→196, 5→255 (0 = sin clasificación).
pub fn stars_to_popm(stars: u8) -> u8 {
    match stars {
        1 => 1,
        2 => 64,
        3 => 128,
        4 => 196,
        5 => 255,
        _ => 0,
    }
}

/// Convierte una calificación (con posibles medias estrellas) al byte POPM de
/// Windows Explorer, redondeando a la estrella entera más cercana. La precisión
/// de las medias estrellas se guarda aparte (TXXX RATING en ID3 o RATING en
/// FLAC/MP4).
pub fn rating_to_popm(stars: f32) -> u8 {
    match normalize_rating(stars) {
        Some(value) => stars_to_popm(value.round() as u8),
        None => 0,
    }
}

/// Convierte un byte POPM a estrellas enteras (1-5). Acepta la escala de Windows
/// (1/64/128/196/255), valores directos 1-5 de otros reproductores y valores
/// intermedios por bandas.
pub fn popm_to_stars(value: u8) -> Option<u8> {
    match value {
        0 => None,
        1..=5 => Some(value),
        6..=32 => Some(1),
        33..=96 => Some(2),
        97..=160 => Some(3),
        161..=224 => Some(4),
        _ => Some(5),
    }
}

/// Lee un byte POPM como calificación en estrellas (entera, en pasos de 0.5).
pub fn popm_to_rating(value: u8) -> Option<f32> {
    popm_to_stars(value).map(|stars| stars as f32)
}

/// Formatea una calificación para etiquetas de texto: `"4"` o `"3.5"`.
pub fn format_rating_text(stars: f32) -> Option<String> {
    let units = (normalize_rating(stars)? * 2.0).round() as u8;
    if units % 2 == 0 {
        Some((units / 2).to_string())
    } else {
        Some(format!("{:.1}", units as f32 / 2.0))
    }
}

/// Parsea el texto de una etiqueta de calificación (`RATING`/`FMPS_RATING`).
/// `fraction = true` interpreta una fracción 0..1; si no, acepta 0.5..5 directo
/// (con medias estrellas) o una escala porcentual 0-100.
pub fn parse_rating_text(raw: &str, fraction: bool) -> Option<f32> {
    let trimmed = raw.trim().replace(',', ".");
    if trimmed.is_empty() {
        return None;
    }
    let value: f32 = trimmed.parse().ok()?;
    if !value.is_finite() || value <= 0.0 {
        return None;
    }
    let stars = if fraction {
        value * 5.0
    } else if value <= 5.0 {
        value
    } else {
        value / 20.0
    };
    let half_units = (stars * 2.0).round().clamp(1.0, 10.0);
    Some(half_units / 2.0)
}

#[cfg(test)]
mod tests {
    use super::{
        format_rating_text, normalize_rating, parse_energy_level, parse_rating_text,
        popm_to_rating, popm_to_stars, rating_to_popm, stars_to_popm,
    };

    #[test]
    fn parsea_niveles_de_energia_validos() {
        assert_eq!(parse_energy_level("5"), Some(5));
        assert_eq!(parse_energy_level(" 08 "), Some(8));
        assert_eq!(parse_energy_level("Energy 10"), Some(10));
        assert_eq!(parse_energy_level("energy: 1"), Some(1));
    }

    #[test]
    fn rechaza_niveles_de_energia_invalidos() {
        assert_eq!(parse_energy_level("0"), None);
        assert_eq!(parse_energy_level("11"), None);
        assert_eq!(parse_energy_level(""), None);
        assert_eq!(parse_energy_level("alto"), None);
    }

    #[test]
    fn mapea_estrellas_a_popm_y_viceversa() {
        for stars in 1..=5u8 {
            assert_eq!(popm_to_stars(stars_to_popm(stars)), Some(stars));
        }
        assert_eq!(stars_to_popm(1), 1);
        assert_eq!(stars_to_popm(2), 64);
        assert_eq!(stars_to_popm(3), 128);
        assert_eq!(stars_to_popm(4), 196);
        assert_eq!(stars_to_popm(5), 255);
        assert_eq!(stars_to_popm(0), 0);
        assert_eq!(popm_to_stars(0), None);
        // Valores directos 1-5 de otros reproductores.
        assert_eq!(popm_to_stars(4), Some(4));
        // Intermedios por bandas.
        assert_eq!(popm_to_stars(25), Some(1));
        assert_eq!(popm_to_stars(51), Some(2));
        assert_eq!(popm_to_stars(150), Some(3));
        assert_eq!(popm_to_stars(204), Some(4));
    }

    #[test]
    fn normaliza_medias_estrellas_y_popm_redondeado() {
        assert_eq!(normalize_rating(0.0), None);
        assert_eq!(normalize_rating(-1.0), None);
        assert_eq!(normalize_rating(f32::NAN), None);
        assert_eq!(normalize_rating(0.5), Some(0.5));
        assert_eq!(normalize_rating(3.5), Some(3.5));
        assert_eq!(normalize_rating(5.0), Some(5.0));
        assert_eq!(normalize_rating(6.0), Some(5.0));
        assert_eq!(normalize_rating(4.3), Some(4.5));

        assert_eq!(rating_to_popm(0.0), 0);
        assert_eq!(rating_to_popm(0.5), 1);
        assert_eq!(rating_to_popm(2.5), 128);
        assert_eq!(rating_to_popm(3.5), 196);
        assert_eq!(rating_to_popm(4.5), 255);
        assert_eq!(popm_to_rating(196), Some(4.0));
        assert_eq!(popm_to_rating(0), None);

        assert_eq!(format_rating_text(4.0).as_deref(), Some("4"));
        assert_eq!(format_rating_text(3.5).as_deref(), Some("3.5"));
        assert_eq!(format_rating_text(0.5).as_deref(), Some("0.5"));
        assert_eq!(format_rating_text(0.0), None);
    }

    #[test]
    fn parsea_textos_de_calificacion_con_medias_estrellas() {
        assert_eq!(parse_rating_text("5", false), Some(5.0));
        assert_eq!(parse_rating_text(" 3 ", false), Some(3.0));
        assert_eq!(parse_rating_text("100", false), Some(5.0));
        assert_eq!(parse_rating_text("80", false), Some(4.0));
        assert_eq!(parse_rating_text("0,8", true), Some(4.0));
        assert_eq!(parse_rating_text("3.5", false), Some(3.5));
        assert_eq!(parse_rating_text("4,5", false), Some(4.5));
        assert_eq!(parse_rating_text("0.5", false), Some(0.5));
        assert_eq!(parse_rating_text("0.7", true), Some(3.5));
        assert_eq!(parse_rating_text("70", false), Some(3.5));
        assert_eq!(parse_rating_text("0", false), None);
        assert_eq!(parse_rating_text("", false), None);
        assert_eq!(parse_rating_text("alta", false), None);
    }
}
