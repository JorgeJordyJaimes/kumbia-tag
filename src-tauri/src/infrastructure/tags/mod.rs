pub mod id3_adapter;
pub mod flac_adapter;
pub mod mp4_adapter;
pub mod wma_adapter;

use std::path::Path;
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::traits::TagRepository;
use id3_adapter::Id3Adapter;
use flac_adapter::FlacAdapter;
use mp4_adapter::Mp4Adapter;
use wma_adapter::WmaAdapter;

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
