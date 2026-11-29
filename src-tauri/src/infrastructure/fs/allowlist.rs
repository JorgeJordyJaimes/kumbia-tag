use std::path::{Path, PathBuf};
use std::sync::RwLock;

/// Número máximo de raíces recordadas. Se conservan las últimas cargadas para
/// que una cola antigua siga pudiendo reproducirse tras cambiar de carpeta.
const MAX_ROOTS: usize = 8;

static LIBRARY_ROOTS: RwLock<Vec<PathBuf>> = RwLock::new(Vec::new());

/// Registra una raíz de biblioteca ya resuelta (canónica). Es idempotente.
pub fn set_library_root(root: &Path) -> Result<(), String> {
    let canonical = std::fs::canonicalize(root)
        .map_err(|e| format!("No se pudo resolver la raíz de la biblioteca: {e}"))?;

    if !canonical.is_dir() {
        return Err("La raíz de la biblioteca debe ser un directorio".to_string());
    }

    let mut roots = LIBRARY_ROOTS
        .write()
        .map_err(|_| "No se pudo bloquear la allowlist de bibliotecas".to_string())?;

    if !roots.iter().any(|known| known == &canonical) {
        roots.push(canonical);
        if roots.len() > MAX_ROOTS {
            roots.remove(0);
        }
    }

    Ok(())
}

/// Comprueba que la ruta exista y, tras resolver enlaces, quede dentro de una
/// raíz de biblioteca registrada.
pub fn is_within_library(path: &Path) -> bool {
    let Ok(candidate) = std::fs::canonicalize(path) else {
        return false;
    };
    let Ok(roots) = LIBRARY_ROOTS.read() else {
        return false;
    };
    roots.iter().any(|root| candidate.starts_with(root))
}

pub fn require_within_library(path: &Path) -> Result<(), String> {
    if is_within_library(path) {
        Ok(())
    } else {
        Err(format!(
            "La ruta no pertenece a la biblioteca cargada: {}",
            path.display()
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn acepta_rutas_dentro_de_la_raiz_y_rechaza_fuera() {
        let stamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let base = std::env::temp_dir().join(format!(
            "kumbia-allow-{}-{}",
            std::process::id(),
            stamp
        ));
        let inside = base.join("album").join("a.mp3");
        std::fs::create_dir_all(inside.parent().unwrap()).unwrap();
        std::fs::write(&inside, b"x").unwrap();

        let outside = std::env::temp_dir().join(format!(
            "kumbia-out-{}-{}",
            std::process::id(),
            stamp
        ));
        std::fs::write(&outside, b"x").unwrap();

        set_library_root(&base).unwrap();

        assert!(is_within_library(&inside));
        assert!(!is_within_library(&outside));
        assert!(require_within_library(&outside).is_err());

        let _ = std::fs::remove_dir_all(&base);
        let _ = std::fs::remove_file(&outside);
    }
}
