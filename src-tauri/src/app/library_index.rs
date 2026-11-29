use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{BufReader, BufWriter, Write};
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;
use std::time::SystemTime;
use serde::{Deserialize, Serialize};
use crate::domain::metadata::{AudioMetadata, FolderStats};

pub const INDEX_SCHEMA_VERSION: u32 = 3;

/// Tope del archivo de índice para no deserializar un JSON desproporcionado.
const MAX_INDEX_BYTES: u64 = 256 * 1024 * 1024;

/// Serializa los guardados del índice dentro del proceso: el temporal es fijo.
static INDEX_SAVE_LOCK: Mutex<()> = Mutex::new(());

fn is_safe_relative_path(value: &str) -> bool {
    if value.trim().is_empty() {
        return false;
    }
    let path = Path::new(value);
    !path.is_absolute()
        && path
            .components()
            .all(|component| matches!(component, Component::Normal(_) | Component::CurDir))
}

fn is_safe_relative_root(value: &str) -> bool {
    value.is_empty() || is_safe_relative_path(value)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VolumeInfo {
    pub serial_hex: String,
    pub label: String,
    pub drive_root: String,
}

#[cfg(target_os = "windows")]
pub fn get_volume_info(path: &Path) -> Option<VolumeInfo> {
    let path_str = path.to_string_lossy();
    let drive_root = if path_str.len() >= 2 && path_str.as_bytes()[1] == b':' {
        format!("{}:\\", &path_str[0..1].to_uppercase())
    } else {
        return None;
    };

    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;

    let wide_root: Vec<u16> = OsStr::new(&drive_root)
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();

    let mut vol_name = [0u16; 261];
    let mut fs_name = [0u16; 261];
    let mut serial: u32 = 0;
    let mut max_comp_len: u32 = 0;
    let mut flags: u32 = 0;

    extern "system" {
        fn GetVolumeInformationW(
            lpRootPathName: *const u16,
            lpVolumeNameBuffer: *mut u16,
            nVolumeNameSize: u32,
            lpVolumeSerialNumber: *mut u32,
            lpMaximumComponentLength: *mut u32,
            lpFileSystemFlags: *mut u32,
            lpFileSystemNameBuffer: *mut u16,
            nFileSystemNameSize: u32,
        ) -> i32;
    }

    let success = unsafe {
        GetVolumeInformationW(
            wide_root.as_ptr(),
            vol_name.as_mut_ptr(),
            vol_name.len() as u32,
            &mut serial,
            &mut max_comp_len,
            &mut flags,
            fs_name.as_mut_ptr(),
            fs_name.len() as u32,
        )
    };

    if success != 0 {
        let label_len = vol_name.iter().position(|&c| c == 0).unwrap_or(vol_name.len());
        let label = String::from_utf16_lossy(&vol_name[..label_len]);
        Some(VolumeInfo {
            serial_hex: format!("{:08X}", serial),
            label,
            drive_root,
        })
    } else {
        None
    }
}

#[cfg(not(target_os = "windows"))]
pub fn get_volume_info(_path: &Path) -> Option<VolumeInfo> {
    None
}

#[cfg(target_os = "windows")]
pub fn find_drive_by_volume_serial(target_serial: &str) -> Option<String> {
    extern "system" {
        fn GetLogicalDrives() -> u32;
    }
    let mask = unsafe { GetLogicalDrives() };
    for i in 0..26 {
        if (mask & (1 << i)) != 0 {
            let letter = (b'A' + i) as char;
            let drive_path = PathBuf::from(format!("{}:\\", letter));
            if let Some(info) = get_volume_info(&drive_path) {
                if info.serial_hex.eq_ignore_ascii_case(target_serial) {
                    return Some(format!("{}:\\", letter));
                }
            }
        }
    }
    None
}

#[cfg(not(target_os = "windows"))]
pub fn find_drive_by_volume_serial(_target_serial: &str) -> Option<String> {
    None
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexedTrack {
    pub path: String,
    pub relative_path: String,
    pub file_size_bytes: u64,
    pub mtime_secs: u64,
    pub metadata: AudioMetadata,
    #[serde(default)]
    pub bpm_analyzed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryIndex {
    pub schema_version: u32,
    pub root_path: String,
    pub volume_serial: Option<String>,
    pub volume_label: Option<String>,
    #[serde(default)]
    pub relative_root: String,
    pub last_updated_secs: u64,
    pub tracks: HashMap<String, IndexedTrack>,
    pub folder_stats: HashMap<String, FolderStats>,
}

impl LibraryIndex {
    pub fn new(root_path: &Path) -> Self {
        let vol_info = get_volume_info(root_path);
        let relative_root = if let Some(ref vol) = vol_info {
            let drive_root_path = Path::new(&vol.drive_root);
            root_path
                .strip_prefix(drive_root_path)
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default()
        } else {
            String::new()
        };

        Self {
            schema_version: INDEX_SCHEMA_VERSION,
            root_path: root_path.to_string_lossy().to_string(),
            volume_serial: vol_info.as_ref().map(|v| v.serial_hex.clone()),
            volume_label: vol_info.as_ref().map(|v| v.label.clone()),
            relative_root,
            last_updated_secs: current_timestamp_secs(),
            tracks: HashMap::new(),
            folder_stats: HashMap::new(),
        }
    }

    pub fn get_index_dir() -> PathBuf {
        if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
            PathBuf::from(local_app_data).join("KumbiaTag").join("indices")
        } else {
            std::env::temp_dir().join("KumbiaTag").join("indices")
        }
    }

    /// Deriva la clave y nombre de archivo del índice según el volumen o ruta
    pub fn get_index_filename(root_path: &Path) -> String {
        if let Some(vol) = get_volume_info(root_path) {
            let drive_root_path = Path::new(&vol.drive_root);
            let subpath = root_path
                .strip_prefix(drive_root_path)
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default();
            let clean_sub = subpath
                .replace([':', '\\', '/', ' ', '.'], "_")
                .to_lowercase();
            let slug = if clean_sub.is_empty() { "root".to_string() } else { clean_sub };
            format!("index_vol_{}_{}.json", vol.serial_hex.to_lowercase(), slug)
        } else {
            let clean = root_path
                .to_string_lossy()
                .replace([':', '\\', '/', ' ', '.'], "_")
                .to_lowercase();
            format!("index_{}.json", clean)
        }
    }

    pub fn get_index_path(root_path: &Path) -> PathBuf {
        Self::get_index_dir().join(Self::get_index_filename(root_path))
    }

    /// Intenta cargar un archivo de índice con respaldo .bak automático
    fn load_file(path: &Path) -> Option<Self> {
        if !path.exists() {
            return None;
        }

        let open_bounded = |candidate: &Path| -> Option<File> {
            let metadata = fs::metadata(candidate).ok()?;
            if metadata.len() > MAX_INDEX_BYTES {
                return None;
            }
            File::open(candidate).ok()
        };

        // 1. Intentar archivo principal
        if let Some(file) = open_bounded(path) {
            let reader = BufReader::new(file);
            if let Ok(index) = serde_json::from_reader::<_, Self>(reader) {
                return Some(index);
            }
        }

        // 2. Fallback a copia de seguridad .bak
        let bak_path = path.with_extension("json.bak");
        if bak_path.exists() {
            if let Some(file) = open_bounded(&bak_path) {
                let reader = BufReader::new(file);
                if let Ok(index) = serde_json::from_reader::<_, Self>(reader) {
                    eprintln!("Aviso: índice corrupto restaurado desde {}", bak_path.display());
                    return Some(index);
                }
            }
        }

        None
    }

    /// Carga el índice con soporte de volumen, remapeo de letra y migración v1
    pub fn load(root_path: &Path) -> Option<Self> {
        let dir = Self::get_index_dir();
        let target_filename = Self::get_index_filename(root_path);
        let index_path = dir.join(&target_filename);

        // 1. Cargar directamente por volumen o ruta exacta
        if let Some(mut index) = Self::load_file(&index_path) {
            if index.schema_version < INDEX_SCHEMA_VERSION && root_path.exists() {
                return None;
            }
            index.normalize_tracks_and_version(root_path);
            return Some(index);
        }

        // 2. Migración: buscar si existe un índice antiguo v1 por letra de unidad (ej. index_f__musica.json)
        let clean_path = root_path
            .to_string_lossy()
            .replace([':', '\\', '/', ' ', '.'], "_")
            .to_lowercase();
        let legacy_path = dir.join(format!("index_{}.json", clean_path));
        if legacy_path.exists() && legacy_path != index_path {
            if let Some(mut legacy_index) = Self::load_file(&legacy_path) {
                // Actualizar metadatos de volumen y guardar con la clave nueva
                let vol_info = get_volume_info(root_path);
                legacy_index.volume_serial = vol_info.as_ref().map(|v| v.serial_hex.clone());
                legacy_index.volume_label = vol_info.as_ref().map(|v| v.label.clone());
                legacy_index.schema_version = INDEX_SCHEMA_VERSION;
                legacy_index.normalize_tracks_and_version(root_path);
                let _ = legacy_index.save();
                return Some(legacy_index);
            }
        }

        // 3. Remapeo de unidad: si la ruta solicitada no existe, buscar en los índices existentes
        // si alguno coincide con el volumen de una unidad conectada con otra letra
        if !root_path.exists() {
            if let Ok(entries) = fs::read_dir(&dir) {
                for entry in entries.filter_map(|e| e.ok()) {
                    let p = entry.path();
                    let name = p.file_name().and_then(|n| n.to_str()).unwrap_or_default();
                    if name.starts_with("index_vol_") && name.ends_with(".json") {
                        if let Some(mut candidate) = Self::load_file(&p) {
                            if let Some(ref serial) = candidate.volume_serial {
                                if let Some(current_drive) = find_drive_by_volume_serial(serial) {
                                    if !is_safe_relative_root(&candidate.relative_root) {
                                        continue;
                                    }
                                    let new_root = Path::new(&current_drive).join(&candidate.relative_root);
                                    if new_root.exists() {
                                        candidate.root_path = new_root.to_string_lossy().to_string();
                                        candidate.normalize_tracks_and_version(&new_root);
                                        return Some(candidate);
                                    }
                                }
                            }
                            // Si la unidad no está conectada en ninguna letra, devolver el candidato para modo desconectado
                            if candidate.root_path == root_path.to_string_lossy() {
                                candidate.normalize_tracks_and_version(root_path);
                                return Some(candidate);
                            }
                        }
                    }
                }
            }
        }

        None
    }

    /// Normaliza pistas relativas y asegura coherencia tras cargar
    fn normalize_tracks_and_version(&mut self, current_root: &Path) {
        self.schema_version = INDEX_SCHEMA_VERSION;
        let mut normalized_tracks: HashMap<String, IndexedTrack> = HashMap::with_capacity(self.tracks.len());

        for (_, mut track) in self.tracks.drain() {
            if track.relative_path.is_empty() {
                // Calcular ruta relativa desde la ruta original o actual
                let p = Path::new(&track.path);
                if let Ok(rel) = p.strip_prefix(current_root) {
                    track.relative_path = rel.to_string_lossy().to_string();
                } else if let Ok(rel) = p.strip_prefix(Path::new(&self.root_path)) {
                    track.relative_path = rel.to_string_lossy().to_string();
                } else {
                    track.relative_path = track.metadata.filename.clone();
                }
            }

            // Clave única en el hashmap: la ruta relativa
            if !is_safe_relative_path(&track.relative_path) {
                continue;
            }
            let key = track.relative_path.clone();
            normalized_tracks.insert(key, track);
        }

        self.tracks = normalized_tracks;
    }

    /// Guarda el índice atómicamente con copia de seguridad .bak
    pub fn save(&self) -> Result<(), String> {
        let _guard = INDEX_SAVE_LOCK
            .lock()
            .map_err(|_| "No se pudo bloquear el guardado del índice".to_string())?;

        let dir = Self::get_index_dir();
        fs::create_dir_all(&dir).map_err(|e| format!("Error creando directorio de índice: {}", e))?;

        let index_path = Self::get_index_path(Path::new(&self.root_path));
        let bak_path = index_path.with_extension("json.bak");
        let temp_path = index_path.with_extension("json.tmp");

        // 1. Respaldar índice anterior válido a .bak si existe y no está vacío
        if index_path.exists() {
            if let Ok(meta) = fs::metadata(&index_path) {
                if meta.len() > 0 {
                    let _ = fs::copy(&index_path, &bak_path);
                }
            }
        }

        // 2. Escribir a archivo temporal asegurando sincronización al disco
        {
            let file = File::create(&temp_path)
                .map_err(|e| format!("Error creando archivo temporal de índice: {}", e))?;
            let mut writer = BufWriter::new(file);

            serde_json::to_writer(&mut writer, self)
                .map_err(|e| format!("Error serializando índice: {}", e))?;

            writer.flush()
                .map_err(|e| format!("Error vaciando búfer de índice: {}", e))?;

            let file_ref = writer.get_ref();
            let _ = file_ref.sync_all();
        }

        // 3. Reemplazo atómico final
        fs::rename(&temp_path, &index_path)
            .map_err(|e| format!("Error guardando archivo final de índice: {}", e))?;

        Ok(())
    }

    pub fn delete_index(root_path: &Path) -> Result<(), String> {
        let index_path = Self::get_index_path(root_path);
        if index_path.exists() {
            fs::remove_file(&index_path).map_err(|e| format!("Error eliminando índice: {}", e))?;
        }
        let bak_path = index_path.with_extension("json.bak");
        if bak_path.exists() {
            let _ = fs::remove_file(bak_path);
        }
        Ok(())
    }

    /// Reconstruye rutas absolutas basándose en la raíz actual montada y ordena por localidad física
    pub fn get_sorted_tracks(&self, current_root: &Path) -> Vec<AudioMetadata> {
        let mut tracks: Vec<AudioMetadata> = self.tracks.values()
            .filter(|t| is_safe_relative_path(&t.relative_path))
            .map(|t| {
            let mut m = t.metadata.clone();
            if !t.relative_path.is_empty() {
                let remapped = current_root.join(&t.relative_path);
                m.path = remapped.to_string_lossy().to_string();
                if let Some(fname) = remapped.file_name() {
                    m.filename = fname.to_string_lossy().to_string();
                }
            }
            m
        }).collect();

        // Ordenar con localidad física: carpeta contenedora primero, luego nombre de archivo
        tracks.sort_by(|a, b| {
            let p_a = Path::new(&a.path);
            let p_b = Path::new(&b.path);
            let dir_a = p_a.parent().unwrap_or(p_a);
            let dir_b = p_b.parent().unwrap_or(p_b);
            match dir_a.cmp(dir_b) {
                std::cmp::Ordering::Equal => a.filename.to_lowercase().cmp(&b.filename.to_lowercase()),
                other => other,
            }
        });

        tracks
    }

    pub fn update_track_metadata(&mut self, path: &str, metadata: AudioMetadata) {
        // Buscar por ruta relativa o coincidencia de clave
        if let Some(record) = self.tracks.get_mut(path) {
            record.metadata = metadata;
            self.last_updated_secs = current_timestamp_secs();
        } else {
            // Buscar por coincidencia con el nombre de archivo o path absoluto
            for record in self.tracks.values_mut() {
                if record.path == path || record.relative_path == path {
                    record.metadata = metadata;
                    self.last_updated_secs = current_timestamp_secs();
                    break;
                }
            }
        }
    }
}

fn current_timestamp_secs() -> u64 {
    SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rechaza_rutas_relativas_peligrosas() {
        assert!(is_safe_relative_path("Cumbia/tema.mp3"));
        assert!(is_safe_relative_path("tema.mp3"));
        assert!(!is_safe_relative_path("../fuera.mp3"));
        assert!(!is_safe_relative_path("album/../../fuera.mp3"));
        assert!(!is_safe_relative_path("/fuera.mp3"));
        assert!(!is_safe_relative_path(""));
        assert!(is_safe_relative_root(""));
        assert!(is_safe_relative_root("Musica"));
    }
}
