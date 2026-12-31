pub mod id3_adapter;
pub mod flac_adapter;
pub mod mp4_adapter;
pub mod wma_adapter;

use std::path::Path;
use base64::{engine::general_purpose::{STANDARD, STANDARD_NO_PAD, URL_SAFE, URL_SAFE_NO_PAD}, Engine as _};
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::traits::TagRepository;
use id3_adapter::Id3Adapter;
use flac_adapter::FlacAdapter;
use mp4_adapter::Mp4Adapter;
use wma_adapter::WmaAdapter;

/// Verifica si el nombre de una etiqueta extendida corresponde al nivel de energía DJ (Mixed In Key).
pub fn is_energy_tag_key(key: &str) -> bool {
    matches!(
        key.trim().to_ascii_uppercase().as_str(),
        "ENERGYLEVEL"
            | "ENERGY_LEVEL"
            | "ENERGY"
            | "MIXINKEY_ENERGY"
            | "MIXEDINKEY_ENERGY"
            | "WM/ENERGYLEVEL"
    )
}

/// Lee la calificación (0.5–5.0 estrellas) del texto extendido `RATING` o,
/// si no existe, del primer marco `POPM` con valor (estrellas enteras).
/// Si el `POPM` fue modificado por otro programa (no coincide con el redondeo
/// del texto `RATING`), prevalece el `POPM` para no restaurar una media
/// estrella obsoleta.
pub fn read_id3_rating(tag: &id3::Tag) -> Option<f32> {
    let text_rating = tag
        .extended_texts()
        .find(|text| text.description.trim().eq_ignore_ascii_case("RATING"))
        .and_then(|text| {
            crate::domain::metadata::parse_rating_text(&text.value, false)
        });
    let popm = tag.frames().find_map(|frame| {
        if frame.id() == "POPM" {
            if let id3::frame::Content::Popularimeter(popm) = frame.content() {
                if popm.rating > 0 {
                    return Some(popm.rating);
                }
            }
        }
        None
    });

    match (text_rating, popm) {
        (Some(text), Some(raw)) => {
            if crate::domain::metadata::rating_to_popm(text) == raw {
                Some(text)
            } else {
                crate::domain::metadata::popm_to_rating(raw)
            }
        }
        (Some(text), None) => Some(text),
        (None, Some(raw)) => crate::domain::metadata::popm_to_rating(raw),
        (None, None) => None,
    }
}

#[cfg(test)]
mod rating_tests {
    use super::{read_id3_rating, write_id3_rating};
    use id3::frame::{Content, ExtendedText, Popularimeter};
    use id3::{Frame, Tag, TagLike};

    fn push_popm(tag: &mut Tag, rating: u8) {
        tag.add_frame(Frame::with_content(
            "POPM",
            Content::Popularimeter(Popularimeter {
                user: "Windows Media Player 9 Series".to_string(),
                rating,
                counter: 0,
            }),
        ));
    }

    #[test]
    fn lee_media_estrella_escrita_y_redondea_popm() {
        let mut tag = Tag::new();
        write_id3_rating(&mut tag, 3.5);

        assert_eq!(read_id3_rating(&tag), Some(3.5));
        let popm = tag.frames().find_map(|f| match f.content() {
            Content::Popularimeter(p) if f.id() == "POPM" => Some(p.rating),
            _ => None,
        });
        assert_eq!(popm, Some(196));
    }

    #[test]
    fn ignora_texto_de_media_estrella_obsoleto_si_popm_cambio() {
        let mut tag = Tag::new();
        write_id3_rating(&mut tag, 3.5);
        // Otro programa cambia POPM a 3 estrellas (128) sin tocar TXXX.
        tag.remove("POPM");
        push_popm(&mut tag, 128);

        assert_eq!(read_id3_rating(&tag), Some(3.0));
    }

    #[test]
    fn acepta_texto_rating_sin_popm() {
        let mut tag = Tag::new();
        tag.add_frame(Frame::with_content(
            "TXXX",
            Content::ExtendedText(ExtendedText {
                description: "RATING".to_string(),
                value: "2.5".to_string(),
            }),
        ));

        assert_eq!(read_id3_rating(&tag), Some(2.5));
    }

    #[test]
    fn sobrescribir_estrella_entera_elimina_texto_de_media_estrella() {
        let mut tag = Tag::new();
        write_id3_rating(&mut tag, 4.5);
        assert_eq!(read_id3_rating(&tag), Some(4.5));

        write_id3_rating(&mut tag, 3.0);
        assert_eq!(read_id3_rating(&tag), Some(3.0));
        assert!(tag
            .extended_texts()
            .all(|t| !t.description.eq_ignore_ascii_case("RATING")));

        write_id3_rating(&mut tag, 0.0);
        assert_eq!(read_id3_rating(&tag), None);
        assert!(tag.frames().all(|f| f.id() != "POPM"));
    }
}

/// Escribe o elimina (si `stars <= 0`) la clasificación ID3. Las medias
/// estrellas se guardan con precisión en `TXXX:RATING`; `POPM` conserva
/// siempre la escala canónica de Windows Explorer redondeada a estrella entera.
pub fn write_id3_rating(tag: &mut id3::Tag, stars: f32) {
    use id3::TagLike;
    let existing_rating_texts: Vec<String> = tag
        .extended_texts()
        .filter(|t| t.description.trim().eq_ignore_ascii_case("RATING"))
        .map(|t| t.description.clone())
        .collect();
    for description in existing_rating_texts {
        tag.remove_extended_text(Some(&description), None);
    }
    tag.remove("POPM");

    let Some(normalized) = crate::domain::metadata::normalize_rating(stars) else {
        return;
    };
    let half_units = (normalized * 2.0).round() as u8;
    if half_units % 2 != 0 {
        if let Some(text) = crate::domain::metadata::format_rating_text(normalized) {
            tag.add_frame(id3::frame::Frame::with_content(
                "TXXX",
                id3::frame::Content::ExtendedText(id3::frame::ExtendedText {
                    description: "RATING".to_string(),
                    value: text,
                }),
            ));
        }
    }

    let popm_value = crate::domain::metadata::rating_to_popm(normalized);
    if popm_value > 0 {
        tag.add_frame(id3::frame::Frame::with_content(
            "POPM",
            id3::frame::Content::Popularimeter(id3::frame::Popularimeter {
                user: "Windows Media Player 9 Series".to_string(),
                rating: popm_value,
                counter: 0,
            }),
        ));
    }
}

/// Escribe o elimina (si `energy == 0`) el marco `TXXX:EnergyLevel` en un tag ID3v2.
pub fn write_id3_energy_level(tag: &mut id3::Tag, energy: u8) {
    use id3::TagLike;
    let existing_descs: Vec<String> = tag
        .extended_texts()
        .filter(|t| is_energy_tag_key(&t.description))
        .map(|t| t.description.clone())
        .collect();
    for d in existing_descs {
        tag.remove_extended_text(Some(&d), None);
    }
    if energy > 0 {
        tag.add_frame(id3::frame::ExtendedText {
            description: "EnergyLevel".to_string(),
            value: energy.clamp(1, 10).to_string(),
        });
    }
}

/// Decodifica de forma segura y robusta datos de imagen en base64 enviados desde el frontend.
/// Maneja prefijos Data URL (ej. "data:image/jpeg;base64,..."), saltos de línea, espacios,
/// diferentes alfabetos base64 (estándar, sin padding, URL-safe) y detecta automáticamente
/// el tipo MIME real leyendo los bytes mágicos de la cabecera.
pub fn decode_image_data(raw: &str) -> Result<(Vec<u8>, String), String> {
    // 0. Validación de tamaño máximo de entrada para prevenir saturación de memoria (DoS)
    if raw.len() > crate::infrastructure::fs::MAX_IMAGE_BASE64_BYTES {
        return Err(format!(
            "La imagen en base64 excede el tamaño máximo permitido de {} MB",
            crate::infrastructure::fs::MAX_IMAGE_BASE64_BYTES / (1024 * 1024)
        ));
    }

    // 1. Quitar prefijo data URL si existe (ej. "data:image/png;base64,")
    let b64_clean = if let Some(idx) = raw.find(',') {
        &raw[idx + 1..]
    } else {
        raw
    };

    // 2. Filtrar espacios en blanco, retornos de carro, saltos de línea y comillas accidentales
    let filtered: String = b64_clean
        .chars()
        .filter(|c| !c.is_whitespace() && *c != '"' && *c != '\'')
        .collect();

    if filtered.is_empty() {
        return Err("La cadena base64 de la carátula está vacía".to_string());
    }

    // 3. Probar decodificadores estándar y con variantes de padding
    let bytes = STANDARD
        .decode(&filtered)
        .or_else(|_| STANDARD_NO_PAD.decode(&filtered))
        .or_else(|_| URL_SAFE.decode(&filtered))
        .or_else(|_| URL_SAFE_NO_PAD.decode(&filtered))
        .map_err(|e| format!("Error al decodificar carátula base64: {}", e))?;

    if bytes.len() < 8 {
        return Err("Los datos binarios de la imagen son demasiado pequeños o corruptos".to_string());
    }

    // 4. Detección automática del tipo MIME basada en los números mágicos del archivo
    let mime = if bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47]) {
        "image/png".to_string()
    } else if bytes.starts_with(&[0xFF, 0xD8, 0xFF]) {
        "image/jpeg".to_string()
    } else if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") {
        "image/gif".to_string()
    } else if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        "image/webp".to_string()
    } else {
        "image/jpeg".to_string()
    };

    Ok((bytes, mime))
}

pub struct TagRepositoryRegistry {
    repositories: Vec<Box<dyn TagRepository>>,
}

impl Default for TagRepositoryRegistry {
    fn default() -> Self {
        Self::new()
    }
}

impl TagRepositoryRegistry {
    pub fn new() -> Self {
        Self {
            repositories: vec![
                Box::new(Id3Adapter),
                Box::new(FlacAdapter),
                Box::new(Mp4Adapter),
                Box::new(WmaAdapter),
            ],
        }
    }

    pub fn get_repository_for(&self, extension: &str) -> Option<&dyn TagRepository> {
        self.repositories.iter().find(|repo| repo.can_handle(extension)).map(|b| b.as_ref())
    }

    pub fn read_tags(&self, path: &Path) -> Result<AudioMetadata, String> {
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or_default();
        if let Some(repo) = self.get_repository_for(ext) {
            repo.read(path)
        } else {
            // Fallback default
            let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();
            Ok(AudioMetadata {
                path: path.to_string_lossy().to_string(),
                filename,
                format: ext.to_uppercase(),
                ..Default::default()
            })
        }
    }

    pub fn write_tags(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String> {
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or_default();
        if let Some(repo) = self.get_repository_for(ext) {
            repo.write(path, update)
        } else {
            Err(format!("No tag adapter found for extension: .{}", ext))
        }
    }

    pub fn read_cover_base64(&self, path: &Path) -> Result<Option<String>, String> {
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or_default();
        if let Some(repo) = self.get_repository_for(ext) {
            repo.read_cover_base64(path)
        } else {
            Ok(None)
        }
    }
}
