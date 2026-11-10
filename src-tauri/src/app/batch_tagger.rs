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

        // B5: Ordenar por directorio contenedor para maximizar localidad física y evitar head thrashing
        let mut sorted_updates = updates.to_vec();
        sorted_updates.sort_by(|a, b| {
            let p_a = Path::new(&a.path);
            let p_b = Path::new(&b.path);
            let dir_a = p_a.parent().unwrap_or(p_a);
            let dir_b = p_b.parent().unwrap_or(p_b);
            dir_a.cmp(dir_b)
        });

        let total = sorted_updates.len();

        for (i, update) in sorted_updates.iter().enumerate() {
            // B5: Si una pista no tiene ningún campo modificado, no se toca el archivo en disco
            if !update.has_any_change() {
                report.succeeded += 1;
                continue;
            }

            let path = Path::new(&update.path);

            if let Err(e) = crate::infrastructure::fs::validate_audio_file_path(path) {
                report.failed += 1;
                report.errors.push(FileError {
                    path: update.path.clone(),
                    error: format!("Archivo rechazado por seguridad: {}", e),
                });
                continue;
            }

            // En Windows, si el archivo tiene el atributo de 'solo lectura', lo removemos para permitir guardar tags
            if let Ok(metadata) = std::fs::metadata(path) {
                let mut perms = metadata.permissions();
                if perms.readonly() {
                    perms.set_readonly(false);
                    let _ = std::fs::set_permissions(path, perms);
                }
            }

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
                // Limitar eventos de progreso para no saturar el canal IPC
                let is_last = i + 1 == total;
                let should_emit = total <= 20 || (i + 1) % 5 == 0 || is_last;
                if should_emit {
                    let _ = w.emit(
                        "save-metadata-progress",
                        SaveProgressPayload {
                            current: i + 1,
                            total,
                            path: update.path.clone(),
                        },
                    );
                }
            }
        }

        report
    }
}
