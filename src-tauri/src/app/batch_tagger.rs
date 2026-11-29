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

        if let Some(w) = window {
            if total > 0 {
                let _ = w.emit(
                    "save-metadata-progress",
                    SaveProgressPayload {
                        current: 0,
                        total,
                        path: String::new(),
                    },
                );
            }
        }

        for (i, update) in sorted_updates.iter().enumerate() {
            // B5: Si una pista no tiene ningún campo modificado, no se toca el archivo en disco
            if !update.has_any_change() {
                report.succeeded += 1;
                emit_save_progress(window, i + 1, total, &update.path);
                continue;
            }

            let path = Path::new(&update.path);

            if let Err(e) = crate::infrastructure::fs::validate_audio_file_path(path) {
                report.failed += 1;
                report.errors.push(FileError {
                    path: update.path.clone(),
                    error: format!("Archivo rechazado por seguridad: {}", e),
                });
                emit_save_progress(window, i + 1, total, &update.path);
                continue;
            }

            if let Err(e) = crate::infrastructure::fs::require_within_library(path) {
                report.failed += 1;
                report.errors.push(FileError {
                    path: update.path.clone(),
                    error: format!("Archivo fuera de la biblioteca cargada: {}", e),
                });
                emit_save_progress(window, i + 1, total, &update.path);
                continue;
            }

            // En Windows, si el archivo tiene el atributo de 'solo lectura', lo removemos para permitir guardar tags
            let was_readonly = std::fs::metadata(path)
                .map(|m| m.permissions().readonly())
                .unwrap_or(false);
            if was_readonly {
                set_readonly(path, false);
            }

            let write_result = self.registry.write_tags(path, update);

            // Restaurar el atributo original aunque la escritura haya fallado.
            if was_readonly {
                set_readonly(path, true);
            }

            match write_result {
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

            emit_save_progress(window, i + 1, total, &update.path);
        }

        report
    }
}

fn set_readonly(path: &Path, readonly: bool) {
    if let Ok(metadata) = std::fs::metadata(path) {
        let mut perms = metadata.permissions();
        if perms.readonly() != readonly {
            perms.set_readonly(readonly);
            let _ = std::fs::set_permissions(path, perms);
        }
    }
}

fn emit_save_progress(window: Option<&tauri::Window>, current: usize, total: usize, path: &str) {
    if let Some(w) = window {
        let is_last = current == total;
        let step = if total > 500 { 5 } else if total > 100 { 2 } else { 1 };
        if current % step == 0 || is_last {
            let _ = w.emit(
                "save-metadata-progress",
                SaveProgressPayload {
                    current,
                    total,
                    path: path.to_string(),
                },
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn restaura_el_atributo_de_solo_lectura() {
        let path = std::env::temp_dir().join(format!(
            "kumbia-readonly-{}.tmp",
            std::process::id()
        ));
        fs::write(&path, b"x").unwrap();

        set_readonly(&path, true);
        assert!(fs::metadata(&path).unwrap().permissions().readonly());

        set_readonly(&path, false);
        assert!(!fs::metadata(&path).unwrap().permissions().readonly());

        let _ = fs::remove_file(&path);
    }
}
