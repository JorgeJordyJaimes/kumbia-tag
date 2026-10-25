use std::path::Path;
use tauri::Emitter;
use crate::domain::metadata::MetadataUpdate;
use crate::domain::track::{BatchOperationReport, FileError};
use crate::infrastructure::tags::TagRepositoryRegistry;

#[derive(Clone, serde::Serialize)]
pub struct SaveProgressPayload {
    pub current: usize,
    pub total: usize,
    pub path: String,
}

pub struct BatchTagger {
    registry: TagRepositoryRegistry,
}

impl Default for BatchTagger {
    fn default() -> Self {
        Self::new()
    }
}

impl BatchTagger {
    pub fn new() -> Self {
        Self {
            registry: TagRepositoryRegistry::new(),
        }
    }

    pub fn save_all(&self, updates: &[MetadataUpdate], window: Option<&tauri::Window>) -> BatchOperationReport {
        let mut report = BatchOperationReport {
            total: updates.len(),
            succeeded: 0,
            failed: 0,
            errors: Vec::new(),
        };

        for (i, update) in updates.iter().enumerate() {
            let path = Path::new(&update.path);
            match self.registry.write_tags(path, update) {
                Ok(_) => {
                    report.succeeded += 1;
                }
                Err(err) => {
                    report.failed += 1;
                    report.errors.push(FileError {
                        path: update.path.clone(),
                        error: err,
                    });
                }
            }

            if let Some(w) = window {
                let _ = w.emit(
                    "save-metadata-progress",
                    SaveProgressPayload {
                        current: i + 1,
                        total: updates.len(),
                        path: update.path.clone(),
                    },
                );
            }
        }

        report
    }
}
