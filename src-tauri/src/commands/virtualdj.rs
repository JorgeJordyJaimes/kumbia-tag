use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VirtualDjDatabaseInfo {
    pub path: String,
    pub exists: bool,
    pub file_size_bytes: u64,
    pub label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VirtualDjTrackMatch {
    pub target_path: String,
    pub vdj_path: String,
    pub bpm: f32,
    pub musical_key: String,
    pub camelot_key: String,
    pub title: Option<String>,
    pub artist: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VirtualDjUnmatchedTrack {
    pub path: String,
    pub filename: String,
    pub extension: String,
    pub folder: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VirtualDjParseResult {
    pub database_path: String,
    pub total_xml_songs: usize,
    pub total_xml_with_bpm: usize,
    pub matched_count: usize,
    pub unmatched_count: usize,
    pub matches: Vec<VirtualDjTrackMatch>,
    pub unmatched_tracks: Vec<VirtualDjUnmatchedTrack>,
}

/// Detecta bases de datos de Virtual DJ en unidades y carpetas del usuario
#[tauri::command]
pub fn detect_virtualdj_databases() -> Vec<VirtualDjDatabaseInfo> {
    let mut results = Vec::new();

    // 1. Escanear unidades montadas de la A: a la Z:
    for letter in b'A'..=b'Z' {
        let drive = letter as char;
        let vdj_path = PathBuf::from(format!("{}:\\VirtualDJ\\database.xml", drive));
        if vdj_path.exists() {
            if let Ok(meta) = fs::metadata(&vdj_path) {
                results.push(VirtualDjDatabaseInfo {
                    path: vdj_path.to_string_lossy().to_string(),
                    exists: true,
                    file_size_bytes: meta.len(),
                    label: format!("Unidad {}: (Disco extraíble / local)", drive),
                });
            }
        }
    }

    // 2. Escanear Documentos de usuario: %USERPROFILE%\Documents\VirtualDJ\database.xml
    if let Ok(userprofile) = std::env::var("USERPROFILE") {
        let doc_path = PathBuf::from(&userprofile).join("Documents").join("VirtualDJ").join("database.xml");
        if doc_path.exists() && !results.iter().any(|r| r.path.eq_ignore_ascii_case(&doc_path.to_string_lossy())) {
            if let Ok(meta) = fs::metadata(&doc_path) {
                results.push(VirtualDjDatabaseInfo {
                    path: doc_path.to_string_lossy().to_string(),
                    exists: true,
                    file_size_bytes: meta.len(),
                    label: "Documentos de Usuario (VirtualDJ)".to_string(),
                });
            }
        }
    }

    // 3. Escanear LocalAppData: %LOCALAPPDATA%\VirtualDJ\database.xml
    if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
        let appdata_path = PathBuf::from(&localappdata).join("VirtualDJ").join("database.xml");
        if appdata_path.exists() && !results.iter().any(|r| r.path.eq_ignore_ascii_case(&appdata_path.to_string_lossy())) {
            if let Ok(meta) = fs::metadata(&appdata_path) {
                results.push(VirtualDjDatabaseInfo {
                    path: appdata_path.to_string_lossy().to_string(),
                    exists: true,
                    file_size_bytes: meta.len(),
                    label: "AppData Local (VirtualDJ)".to_string(),
                });
            }
        }
    }

    results
}

fn unescape_xml(s: &str) -> String {
    s.replace("&apos;", "'")
        .replace("&quot;", "\"")
        .replace("&gt;", ">")
        .replace("&lt;", "<")
        .replace("&amp;", "&")
}

/// Mapea cualquier tonalidad musical de Virtual DJ a notación de la Rueda Camelot
pub fn musical_key_to_camelot(key: &str) -> String {
    let k = key.trim().to_uppercase();
    match k.as_str() {
        // Tonalidades menores (Rueda A)
        "ABM" | "G#M" => "1A".to_string(),
        "EBM" | "D#M" => "2A".to_string(),
        "BBM" | "A#M" => "3A".to_string(),
        "FM" => "4A".to_string(),
        "CM" => "5A".to_string(),
        "GM" => "6A".to_string(),
        "DM" => "7A".to_string(),
        "AM" => "8A".to_string(),
        "EM" => "9A".to_string(),
        "BM" => "10A".to_string(),
        "F#M" | "GBM" => "11A".to_string(),
        "C#M" | "DBM" => "12A".to_string(),

        // Tonalidades mayores (Rueda B)
        "B" => "1B".to_string(),
        "F#" | "GB" => "2B".to_string(),
        "DB" | "C#" => "3B".to_string(),
        "AB" | "G#" => "4B".to_string(),
        "EB" | "D#" => "5B".to_string(),
        "BB" | "A#" => "6B".to_string(),
        "F" => "7B".to_string(),
        "C" => "8B".to_string(),
        "G" => "9B".to_string(),
        "D" => "10B".to_string(),
        "A" => "11B".to_string(),
        "E" => "12B".to_string(),

        other => {
            if (other.ends_with('A') || other.ends_with('B'))
                && other.len() <= 3
                && other[..other.len() - 1].chars().all(|c| c.is_ascii_digit())
            {
                other.to_string()
            } else {
                other.to_string()
            }
        }
    }
}

struct VdjEntry {
    vdj_path: String,
    bpm: f32,
    musical_key: String,
    camelot_key: String,
    title: Option<String>,
    artist: Option<String>,
}

/// Parsea el archivo database.xml de Virtual DJ y cruza con las pistas solicitadas
#[tauri::command]
pub fn parse_virtualdj_database(
    xml_path: String,
    target_paths: Vec<String>,
) -> Result<VirtualDjParseResult, String> {
    let path = Path::new(&xml_path);
    if !path.exists() {
        return Err(format!("El archivo de base de datos no existe: {}", xml_path));
    }

    if !path.is_file() {
        return Err(format!("La ruta de base de datos no es un archivo regular: {}", xml_path));
    }

    let is_xml = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.eq_ignore_ascii_case("xml"))
        .unwrap_or(false);

    if !is_xml {
        return Err("El archivo de base de datos debe tener extensión .xml".to_string());
    }

    let meta = fs::metadata(path).map_err(|e| format!("Error al inspeccionar metadatos de {}: {}", xml_path, e))?;
    if meta.len() > crate::infrastructure::fs::MAX_VDJ_XML_BYTES {
        return Err(format!(
            "El archivo XML excede el tamaño máximo permitido de {} MB",
            crate::infrastructure::fs::MAX_VDJ_XML_BYTES / (1024 * 1024)
        ));
    }

    let content = fs::read_to_string(path).map_err(|e| format!("Error al leer {}: {}", xml_path, e))?;

    let mut total_xml_songs = 0usize;
    let mut total_xml_with_bpm = 0usize;

    let mut relative_map: HashMap<String, VdjEntry> = HashMap::new();
    let mut subfolder_map: HashMap<String, VdjEntry> = HashMap::new();
    let mut filename_map: HashMap<String, VdjEntry> = HashMap::new();

    let mut cursor = 0;
    while let Some(start_song) = content[cursor..].find("<Song ") {
        let abs_start = cursor + start_song;
        let end_song = match content[abs_start..].find("</Song>") {
            Some(e) => abs_start + e + 7,
            None => break,
        };

        cursor = end_song;
        total_xml_songs += 1;

        let block = &content[abs_start..end_song];

        let raw_filepath = match extract_attribute(block, "FilePath=\"") {
            Some(fp) => unescape_xml(&fp),
            None => continue,
        };

        let scan_tag = match block.find("<Scan ") {
            Some(s) => {
                let rest = &block[s..];
                let tag_end = rest.find("/>").or_else(|| rest.find('>')).unwrap_or(rest.len());
                &rest[..tag_end]
            }
            None => continue,
        };

        let raw_bpm_str = extract_attribute(scan_tag, "Bpm=\"");
        let raw_key_str = extract_attribute(scan_tag, "Key=\"");

        if let (Some(b_str), Some(k_str)) = (raw_bpm_str, raw_key_str) {
            if let Ok(raw_b) = b_str.parse::<f64>() {
                if raw_b > 0.0 {
                    let calculated_bpm = (60.0 / raw_b) as f32;
                    let rounded_bpm = (calculated_bpm * 10.0).round() / 10.0;
                    let musical_key = unescape_xml(&k_str);
                    let camelot_key = musical_key_to_camelot(&musical_key);

                    total_xml_with_bpm += 1;

                    let (title, artist) = if let Some(tags_start) = block.find("<Tags ") {
                        let rest = &block[tags_start..];
                        let tag_end = rest.find("/>").or_else(|| rest.find('>')).unwrap_or(rest.len());
                        let tag_block = &rest[..tag_end];
                        (
                            extract_attribute(tag_block, "Title=\"").map(|t| unescape_xml(&t)),
                            extract_attribute(tag_block, "Author=\"").map(|a| unescape_xml(&a)),
                        )
                    } else {
                        (None, None)
                    };

                    let entry = VdjEntry {
                        vdj_path: raw_filepath.clone(),
                        bpm: rounded_bpm,
                        musical_key,
                        camelot_key,
                        title,
                        artist,
                    };

                    let norm_path = raw_filepath.replace('\\', "/").to_lowercase();

                    if let Some(pos) = norm_path.find(":/") {
                        let sub = norm_path[pos + 2..].to_string();
                        relative_map.insert(sub, entry);
                    } else {
                        relative_map.insert(norm_path.clone(), entry);
                    }

                    let parts: Vec<&str> = norm_path.split('/').collect();
                    if parts.len() >= 2 {
                        let two_levels = format!("{}/{}", parts[parts.len() - 2], parts[parts.len() - 1]);
                        let sub_key = norm_path.find(":/").map(|p| &norm_path[p + 2..]).unwrap_or(&norm_path);
                        if let Some(e) = relative_map.get(sub_key) {
                            subfolder_map.insert(two_levels, VdjEntry {
                                vdj_path: e.vdj_path.clone(),
                                bpm: e.bpm,
                                musical_key: e.musical_key.clone(),
                                camelot_key: e.camelot_key.clone(),
                                title: e.title.clone(),
                                artist: e.artist.clone(),
                            });
                        }
                    }

                    if let Some(filename) = parts.last() {
                        let sub_key = norm_path.find(":/").map(|p| &norm_path[p + 2..]).unwrap_or(&norm_path);
                        if let Some(e) = relative_map.get(sub_key) {
                            filename_map.insert(filename.to_string(), VdjEntry {
                                vdj_path: e.vdj_path.clone(),
                                bpm: e.bpm,
                                musical_key: e.musical_key.clone(),
                                camelot_key: e.camelot_key.clone(),
                                title: e.title.clone(),
                                artist: e.artist.clone(),
                            });
                        }
                    }
                }
            }
        }
    }

    // 4. Cruzar con target_paths
    let mut matches = Vec::new();
    let mut unmatched_tracks = Vec::new();
    let mut matched_count = 0usize;
    let mut unmatched_count = 0usize;

    for target in target_paths {
        let norm_target = target.replace('\\', "/").to_lowercase();
        let target_sub = if let Some(pos) = norm_target.find(":/") {
            norm_target[pos + 2..].to_string()
        } else {
            norm_target.clone()
        };

        let parts: Vec<&str> = norm_target.split('/').collect();
        let two_levels = if parts.len() >= 2 {
            format!("{}/{}", parts[parts.len() - 2], parts[parts.len() - 1])
        } else {
            String::new()
        };
        let filename = parts.last().map(|s| s.to_string()).unwrap_or_default();

        let found = relative_map.get(&target_sub)
            .or_else(|| if !two_levels.is_empty() { subfolder_map.get(&two_levels) } else { None })
            .or_else(|| if !filename.is_empty() { filename_map.get(&filename) } else { None });

        if let Some(vdj) = found {
            matched_count += 1;
            matches.push(VirtualDjTrackMatch {
                target_path: target,
                vdj_path: vdj.vdj_path.clone(),
                bpm: vdj.bpm,
                musical_key: vdj.musical_key.clone(),
                camelot_key: vdj.camelot_key.clone(),
                title: vdj.title.clone(),
                artist: vdj.artist.clone(),
            });
        } else {
            unmatched_count += 1;
            let p = Path::new(&target);
            let fname = p.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_else(|| filename.clone());
            let ext = p.extension().map(|e| e.to_string_lossy().to_string()).unwrap_or_default().to_uppercase();
            let folder = p.parent().and_then(|pr| pr.file_name()).map(|f| f.to_string_lossy().to_string()).unwrap_or_default();
            unmatched_tracks.push(VirtualDjUnmatchedTrack {
                path: target,
                filename: fname,
                extension: ext,
                folder,
            });
        }
    }

    Ok(VirtualDjParseResult {
        database_path: xml_path,
        total_xml_songs,
        total_xml_with_bpm,
        matched_count,
        unmatched_count,
        matches,
        unmatched_tracks,
    })
}

fn extract_attribute(source: &str, attr_prefix: &str) -> Option<String> {
    let start_idx = source.find(attr_prefix)?;
    let val_start = start_idx + attr_prefix.len();
    let val_end = source[val_start..].find('"')?;
    Some(source[val_start..val_start + val_end].to_string())
}
