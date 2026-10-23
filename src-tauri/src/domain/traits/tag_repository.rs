use std::path::Path;
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};

pub trait TagRepository: Send + Sync {
    fn can_handle(&self, extension: &str) -> bool;
    fn read(&self, path: &Path) -> Result<AudioMetadata, String>;
    fn write(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String>;
    fn read_cover_base64(&self, path: &Path) -> Result<Option<String>, String> {
        let _ = path;
        Ok(None)
    }
}
