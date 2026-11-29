use std::path::Path;

pub const SUPPORTED_AUDIO_EXTENSIONS: &[&str] = &[
    "mp3", "flac", "m4a", "mp4", "aac", "wav", "wave", "wma", "asf", "aiff", "aif",
];

pub const MAX_AUDIO_READ_BYTES: u64 = 350 * 1024 * 1024; // 350 MB límite para lectura en memoria
pub const MAX_IMAGE_BASE64_BYTES: usize = 25 * 1024 * 1024; // 25 MB límite de base64 (~18MB binario)
pub const MAX_COVER_BYTES: usize = 16 * 1024 * 1024; // 16 MB límite de la carátula embebida
pub const MAX_VDJ_XML_BYTES: u64 = 250 * 1024 * 1024; // 250 MB límite para base de datos XML

/// Comprueba si la extensión corresponde a un formato de audio soportado
pub fn is_valid_audio_extension(ext: &str) -> bool {
    let lower = ext.to_ascii_lowercase();
    SUPPORTED_AUDIO_EXTENSIONS.iter().any(|&e| e == lower)
}

/// Comprueba si una ruta tiene formato de audio válido
pub fn is_valid_audio_path(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .map(is_valid_audio_extension)
        .unwrap_or(false)
}

/// Valida de forma estricta que una ruta de archivo de audio sea segura y existente
pub fn validate_audio_file_path(path: &Path) -> Result<(), String> {
    let path_str = path.to_string_lossy();
    if path_str.contains('\0') {
        return Err("Ruta inválida: contiene bytes nulos".to_string());
    }

    if !path.exists() {
        return Err(format!("El archivo no existe: {}", path.display()));
    }

    if !path.is_file() {
        return Err(format!("La ruta especificada no es un archivo regular: {}", path.display()));
    }

    if !is_valid_audio_path(path) {
        return Err(format!(
            "Formato de archivo no permitido. Solo se admiten archivos de audio ({})",
            SUPPORTED_AUDIO_EXTENSIONS.join(", ")
        ));
    }

    Ok(())
}

/// Valida que una operación de renombrado sea segura:
/// 1. El archivo origen debe existir, ser regular y tener extensión de audio válida.
/// 2. El archivo destino debe residir en el mismo directorio contenedor (previene traversal y cross-directory).
/// 3. El archivo destino debe tener extensión de audio válida.
/// 4. El archivo destino no debe sobreescribir un archivo existente distinto.
pub fn validate_safe_rename(original_path: &Path, new_path: &Path) -> Result<(), String> {
    validate_audio_file_path(original_path)?;

    let orig_parent = original_path
        .parent()
        .ok_or_else(|| "No se pudo determinar el directorio origen".to_string())?;

    let new_parent = new_path
        .parent()
        .ok_or_else(|| "No se pudo determinar el directorio destino".to_string())?;

    // Prevenir directory traversal y cross-directory file moving
    if orig_parent != new_parent {
        return Err("Operación no permitida: el archivo renombrado debe permanecer en el mismo directorio".to_string());
    }

    let new_filename = new_path
        .file_name()
        .and_then(|f| f.to_str())
        .ok_or_else(|| "Nombre de archivo destino inválido".to_string())?;

    let clean_trimmed = new_filename.trim();
    if clean_trimmed.is_empty() {
        return Err("El nuevo nombre de archivo no puede estar vacío".to_string());
    }

    if clean_trimmed.contains(['\\', '/', ':', '*', '?', '"', '<', '>', '|']) {
        return Err("El nombre de archivo contiene caracteres prohibidos: \\ / : * ? \" < > |".to_string());
    }

    if !is_valid_audio_path(new_path) {
        return Err(format!(
            "La extensión del archivo destino no es válida ({})",
            SUPPORTED_AUDIO_EXTENSIONS.join(", ")
        ));
    }

    if new_path.exists() && new_path != original_path {
        return Err(format!(
            "El archivo destino ya existe en el disco: {}",
            new_path.display()
        ));
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn acepta_los_formatos_con_adaptador() {
        for ext in ["mp3", "flac", "m4a", "mp4", "aac", "wav", "wave", "wma", "asf", "aiff", "aif"] {
            assert!(is_valid_audio_extension(ext), "debería aceptar .{ext}");
        }
    }

    #[test]
    fn rechaza_ogg_y_opus_tras_la_decision_de_alcance() {
        assert!(!is_valid_audio_extension("ogg"));
        assert!(!is_valid_audio_extension("opus"));
        assert!(!is_valid_audio_extension("txt"));
    }

    #[test]
    fn valida_rutas_por_extension_sin_tocar_disco() {
        assert!(is_valid_audio_path(Path::new("C:/Musica/tema.flac")));
        assert!(!is_valid_audio_path(Path::new("C:/Musica/tema.ogg")));
    }
}
