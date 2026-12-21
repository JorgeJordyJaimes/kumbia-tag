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

/// Lee la calificación (1-5 estrellas) del primer marco `POPM` con valor.
pub fn read_id3_rating(tag: &id3::Tag) -> Option<u8> {
    for frame in tag.frames() {
        if frame.id() == "POPM" {
            if let id3::frame::Content::Popularimeter(popm) = frame.content() {
                if let Some(stars) = crate::domain::metadata::popm_to_stars(popm.rating) {
                    return Some(stars);
                }
            }
        }
    }
    None
}

/// Escribe o elimina (si `stars == 0`) el marco `POPM` con la escala de
/// Windows Explorer para que «Clasificación» muestre las mismas estrellas.
pub fn write_id3_rating(tag: &mut id3::Tag, stars: u8) {
    use id3::TagLike;
    tag.remove("POPM");
    let clamped = stars.min(5);
    if clamped > 0 {
        tag.add_frame(id3::frame::Frame::with_content(
            "POPM",
            id3::frame::Content::Popularimeter(id3::frame::Popularimeter {
                user: "Windows Media Player 9 Series".to_string(),
                rating: crate::domain::metadata::stars_to_popm(clamped),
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
