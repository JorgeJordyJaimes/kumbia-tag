use std::fs;
use std::path::PathBuf;

use base64::{engine::general_purpose::STANDARD, Engine as _};
use tauri::Manager;

/// Tope de seguridad para una foto de artista ya optimizada (2 MB).
const MAX_PORTRAIT_BYTES: usize = 2 * 1024 * 1024;

/// Hash FNV-1a de 64 bits: estable entre ejecuciones y sin dependencias.
fn fnv1a64(value: &str) -> u64 {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    for byte in value.as_bytes() {
        hash ^= *byte as u64;
        hash = hash.wrapping_mul(0x0000_0100_0000_01b3);
    }
    hash
}

/// Convierte el nombre del artista en un slug seguro para el sistema de archivos.
fn artist_slug(name: &str) -> String {
    let mut slug = String::new();
    for ch in name.chars() {
        if ch.is_ascii_alphanumeric() {
            slug.push(ch.to_ascii_lowercase());
        } else if !slug.is_empty() && !slug.ends_with('-') {
            slug.push('-');
        }
        if slug.len() >= 40 {
            break;
        }
    }

    let trimmed = slug.trim_matches('-').to_string();
    if trimmed.is_empty() {
        "artist".to_string()
    } else {
        trimmed
    }
}

fn portrait_file(app: &tauri::AppHandle, name: &str) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("artists");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let filename = format!("{}-{:016x}.webp", artist_slug(name), fnv1a64(name));
    Ok(dir.join(filename))
}

/// Guarda la foto del artista en `AppData/artists/`. No toca el audio ni sus tags.
#[tauri::command]
pub fn save_artist_portrait(
    app: tauri::AppHandle,
    name: String,
    data_base64: String,
) -> Result<(), String> {
    if name.trim().is_empty() {
        return Err("El nombre del artista está vacío".to_string());
    }

    let (bytes, mime) = crate::infrastructure::tags::decode_image_data(&data_base64)?;
    if mime != "image/webp" {
        return Err("La foto del artista debe estar en WebP".to_string());
    }
    if bytes.len() > MAX_PORTRAIT_BYTES {
        return Err("La foto del artista supera el máximo de 2 MB".to_string());
    }

    let path = portrait_file(&app, &name)?;
    fs::write(path, bytes).map_err(|e| e.to_string())
}

/// Devuelve la foto del artista en base64, o `null` si no existe.
#[tauri::command]
pub fn read_artist_portrait(
    app: tauri::AppHandle,
    name: String,
) -> Result<Option<String>, String> {
    let path = portrait_file(&app, &name)?;
    if !path.exists() {
        return Ok(None);
    }
    let bytes = fs::read(path).map_err(|e| e.to_string())?;
    Ok(Some(STANDARD.encode(bytes)))
}

/// Elimina la foto del artista. La cabecera vuelve a la portada del primer disco.
#[tauri::command]
pub fn delete_artist_portrait(app: tauri::AppHandle, name: String) -> Result<(), String> {
    let path = portrait_file(&app, &name)?;
    if path.exists() {
        fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slug_basico_y_con_puntuacion() {
        assert_eq!(artist_slug("Los Mirlos"), "los-mirlos");
        assert_eq!(
            artist_slug("Alberto Silverio Gallardo 'Makuko'"),
            "alberto-silverio-gallardo-makuko"
        );
        assert_eq!(artist_slug("AC/DC"), "ac-dc");
        assert_eq!(artist_slug("  Los   Mirlos  "), "los-mirlos");
    }

    #[test]
    fn slug_vacio_o_solo_simbolos() {
        assert_eq!(artist_slug(""), "artist");
        assert_eq!(artist_slug("..."), "artist");
    }

    #[test]
    fn hash_estable_y_distinto_por_nombre() {
        let a = fnv1a64("Los Mirlos");
        let b = fnv1a64("Los Mirlos");
        let c = fnv1a64("Los Destellos");
        assert_eq!(a, b);
        assert_ne!(a, c);
    }
}
