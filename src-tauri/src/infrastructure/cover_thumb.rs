use std::collections::HashMap;
use std::fs;
use std::io::Cursor;
use std::path::Path;

use base64::{engine::general_purpose::STANDARD, Engine as _};
use image::codecs::jpeg::JpegEncoder;
use image::{GenericImageView, ImageEncoder, ImageReader, Limits};

use crate::infrastructure::fs::MAX_COVER_BYTES;

/// Dimensión máxima (lado mayor) de la miniatura generada.
const THUMB_MAX_DIM: u32 = 256;

/// Tope de dimensión de la imagen de origen (no de la miniatura).
const MAX_COVER_DIMENSION: u32 = 8192;

/// Tope de memoria que el decodificador puede reservar para una carátula.
const MAX_COVER_ALLOC_BYTES: u64 = 128 * 1024 * 1024;

fn cover_limits() -> Limits {
    let mut limits = Limits::default();
    limits.max_image_width = Some(MAX_COVER_DIMENSION);
    limits.max_image_height = Some(MAX_COVER_DIMENSION);
    limits.max_alloc = Some(MAX_COVER_ALLOC_BYTES);
    limits
}

pub fn fnv1a64(bytes: &[u8]) -> u64 {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    for byte in bytes {
        hash ^= *byte as u64;
        hash = hash.wrapping_mul(0x0000_0100_0000_01b3);
    }
    hash
}

/// Elige el hash de carátula más repetido. En caso de empate gana el que
/// apareció primero en la lista, para mantener un resultado estable.
pub fn dominant_cover_hash(hashes: &[u64]) -> Option<u64> {
    if hashes.is_empty() {
        return None;
    }
    let mut counts: HashMap<u64, (usize, usize)> = HashMap::new();
    for (index, hash) in hashes.iter().enumerate() {
        let entry = counts.entry(*hash).or_insert((0, index));
        entry.0 += 1;
    }
    counts
        .into_iter()
        .max_by(|a, b| a.1 .0.cmp(&b.1 .0).then_with(|| b.1 .1.cmp(&a.1 .1)))
        .map(|(hash, _)| hash)
}

/// Genera (o recupera) una miniatura JPEG de la carátula, guardada en
/// `covers_dir/{hash}.jpg`. Si ya existe, devuelve la versión en caché.
///
/// La miniatura se deduce del hash de los bytes originales, así que varias
/// pistas que comparten la misma carátula comparten una única miniatura.
pub fn cover_thumbnail_base64(
    covers_dir: &Path,
    cover_bytes: &[u8],
) -> Result<Option<String>, String> {
    if cover_bytes.is_empty() {
        return Ok(None);
    }

    if cover_bytes.len() > MAX_COVER_BYTES {
        return Err(format!(
            "La carátula supera el máximo de {} MB",
            MAX_COVER_BYTES / (1024 * 1024)
        ));
    }

    fs::create_dir_all(covers_dir).map_err(|e| e.to_string())?;
    let key = format!("{:016x}", fnv1a64(cover_bytes));
    let path = covers_dir.join(format!("{key}.jpg"));

    if path.exists() {
        let cached = fs::read(&path).map_err(|e| e.to_string())?;
        return Ok(Some(STANDARD.encode(cached)));
    }

    let mut reader = ImageReader::new(Cursor::new(cover_bytes))
        .with_guessed_format()
        .map_err(|e| format!("No se pudo detectar el formato de la carátula: {e}"))?;
    reader.limits(cover_limits());
    let img = reader
        .decode()
        .map_err(|e| format!("No se pudo decodificar la carátula: {e}"))?;
    let (width, height) = img.dimensions();

    let thumb = if width.max(height) > THUMB_MAX_DIM {
        let (nw, nh) = if width >= height {
            (THUMB_MAX_DIM, (height * THUMB_MAX_DIM / width).max(1))
        } else {
            ((width * THUMB_MAX_DIM / height).max(1), THUMB_MAX_DIM)
        };
        img.thumbnail(nw, nh)
    } else {
        img
    };
    let rgb = thumb.to_rgb8();
    let (w, h) = rgb.dimensions();
    let mut out = Vec::new();
    JpegEncoder::new_with_quality(&mut out, 82)
        .write_image(rgb.as_raw(), w, h, image::ExtendedColorType::Rgb8)
        .map_err(|e| e.to_string())?;
    fs::write(&path, &out).map_err(|e| e.to_string())?;

    Ok(Some(STANDARD.encode(out)))
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::codecs::png::PngEncoder;
    use image::{Rgb, RgbImage};

    #[test]
    fn hash_estable_y_distinto() {
        assert_eq!(fnv1a64(b"abc"), fnv1a64(b"abc"));
        assert_ne!(fnv1a64(b"abc"), fnv1a64(b"abd"));
    }

    #[test]
    fn elige_la_caratula_mas_repetida_y_desempata_por_orden() {
        assert_eq!(dominant_cover_hash(&[]), None);
        assert_eq!(dominant_cover_hash(&[2, 1, 2, 3, 2, 1]), Some(2));
        assert_eq!(dominant_cover_hash(&[5, 7, 5, 7]), Some(5));
        assert_eq!(dominant_cover_hash(&[9]), Some(9));
    }

    #[test]
    fn genera_miniatura_y_la_cachea() {
        let dir = std::env::temp_dir().join("kumbia-thumb-test");
        let _ = fs::remove_dir_all(&dir);

        let img = RgbImage::from_pixel(4, 4, Rgb([255u8, 0, 0]));
        let mut png = Vec::new();
        PngEncoder::new(&mut png)
            .write_image(img.as_raw(), 4, 4, image::ExtendedColorType::Rgb8)
            .unwrap();

        let first = cover_thumbnail_base64(&dir, &png).unwrap().unwrap();
        assert!(!first.is_empty());
        assert_eq!(fs::read_dir(&dir).unwrap().count(), 1);

        let second = cover_thumbnail_base64(&dir, &png).unwrap().unwrap();
        assert_eq!(first, second);
        assert_eq!(fs::read_dir(&dir).unwrap().count(), 1);

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rechaza_caratulas_por_encima_del_tope() {
        let dir = std::env::temp_dir().join("kumbia-thumb-too-big");
        let _ = fs::remove_dir_all(&dir);

        let oversized = vec![0u8; MAX_COVER_BYTES + 1];
        let result = cover_thumbnail_base64(&dir, &oversized);
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("supera el máximo"));

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn limites_de_caratula_acotados() {
        let limits = cover_limits();
        assert_eq!(limits.max_image_width, Some(MAX_COVER_DIMENSION));
        assert_eq!(limits.max_image_height, Some(MAX_COVER_DIMENSION));
        assert_eq!(limits.max_alloc, Some(MAX_COVER_ALLOC_BYTES));
        assert!(limits.check_dimensions(8000, 8000).is_ok());
        assert!(limits.check_dimensions(9000, 9000).is_err());
    }
}
