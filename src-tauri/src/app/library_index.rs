use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{BufReader, BufWriter};
use std::path::{Path, PathBuf};
use std::time::SystemTime;
use serde::{Deserialize, Serialize};
use crate::domain::metadata::{AudioMetadata, FolderStats};

pub const INDEX_SCHEMA_VERSION: u32 = 1;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexedTrack {
    pub path: String,
    pub relative_path: String,
    pub file_size_bytes: u64,
    pub mtime_secs: u64,
    pub metadata: AudioMetadata,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryIndex {
    pub schema_version: u32,
    pub root_path: String,
    pub last_updated_secs: u64,
    pub tracks: HashMap<String, IndexedTrack>,
    pub folder_stats: HashMap<String, FolderStats>,
}

impl LibraryIndex {
    pub fn new(root_path: &Path) -> Self {
        Self {
            schema_version: INDEX_SCHEMA_VERSION,
            root_path: root_path.to_string_lossy().to_string(),
            last_updated_secs: current_timestamp_secs(),
            tracks: HashMap::new(),
            folder_stats: HashMap::new(),
        }
    }

    pub fn get_index_dir() -> PathBuf {
        if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
            PathBuf::from(local_app_data).join("KumbiaTag").join("indices")
        } else {
            PathBuf::from(".").join(".kumbiatag").join("indices")
        }
    }

    pub fn get_index_path(root_path: &Path) -> PathBuf {
        let clean = root_path
            .to_string_lossy()
            .replace([':', '\\', '/', ' ', '.'], "_")
            .to_lowercase();
        let filename = format!("index_{}.json", clean);
        Self::get_index_dir().join(filename)
    }

    pub fn load(root_path: &Path) -> Option<Self> {
        let index_path = Self::get_index_path(root_path);
        if !index_path.exists() {
            return None;
        }

        let file = File::open(&index_path).ok()?;
        let reader = BufReader::new(file);
        let index: Self = serde_json::from_reader(reader).ok()?;

        if index.schema_version != INDEX_SCHEMA_VERSION {
            // Version mismatch, invalidar para reindexar limpio
            return None;
        }

        Some(index)
    }

    pub fn save(&self) -> Result<(), String> {
        let dir = Self::get_index_dir();
        fs::create_dir_all(&dir).map_err(|e| format!("Error creando directorio de índice: {}", e))?;

        let index_path = Self::get_index_path(Path::new(&self.root_path));
        let temp_path = index_path.with_extension("tmp");

        let file = File::create(&temp_path)
            .map_err(|e| format!("Error creando archivo temporal de índice: {}", e))?;
        let writer = BufWriter::new(file);

        serde_json::to_writer(writer, self)
            .map_err(|e| format!("Error serializando índice: {}", e))?;

        // Reemplazo atómico
        fs::rename(&temp_path, &index_path)
            .map_err(|e| format!("Error guardando archivo final de índice: {}", e))?;

        Ok(())
    }

    pub fn delete_index(root_path: &Path) -> Result<(), String> {
        let index_path = Self::get_index_path(root_path);
        if index_path.exists() {
            fs::remove_file(index_path).map_err(|e| format!("Error eliminando índice: {}", e))?;
        }
        Ok(())
    }

    pub fn get_sorted_tracks(&self) -> Vec<AudioMetadata> {
        let mut tracks: Vec<AudioMetadata> = self.tracks.values().map(|t| t.metadata.clone()).collect();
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
        if let Some(record) = self.tracks.get_mut(path) {
            record.metadata = metadata;
            self.last_updated_secs = current_timestamp_secs();
        }
    }
}

fn current_timestamp_secs() -> u64 {
    SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}
