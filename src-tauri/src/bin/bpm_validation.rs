use std::path::{Path, PathBuf};
use std::time::Instant;
use walkdir::WalkDir;
use kumbia_tag_lib::infrastructure::dsp::decoder::decode_audio_mono;
use kumbia_tag_lib::infrastructure::dsp::tempo::TempoEstimator;
use kumbia_tag_lib::infrastructure::tags::TagRepositoryRegistry;

#[allow(dead_code)]
struct ValidationResult {
    filename: String,
    genre: String,
    tag_bpm: Option<f32>,
    full_bpm: Option<f32>,
    window_bpm: Option<f32>,
    full_time_ms: u128,
    window_time_ms: u128,
    diff: f32,
    octave_match: bool,
    within_1_bpm: bool,
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let target_dir = if args.len() > 1 {
        PathBuf::from(&args[1])
    } else if Path::new("F:\\Musica").exists() {
        PathBuf::from("F:\\Musica")
    } else {
        PathBuf::from(".")
    };

    println!("============================================================");
    println!("  R2-4: VALIDACION DE PRECISION DE BPM (VENTANA VS COMPLETA)");
    println!("  Directorio objetivo: {}", target_dir.display());
    println!("============================================================");

    let valid_exts = ["mp3", "flac", "m4a", "wav"];
    let mut files: Vec<PathBuf> = Vec::new();

    for entry in WalkDir::new(&target_dir).into_iter().filter_map(|e| e.ok()) {
        if entry.file_type().is_file() {
            let p = entry.path();
            if let Some(ext) = p.extension().and_then(|e| e.to_str()) {
                if valid_exts.contains(&ext.to_lowercase().as_str()) {
                    files.push(p.to_path_buf());
                    if files.len() >= 60 {
                        break;
                    }
                }
            }
        }
    }

    if files.is_empty() {
        eprintln!("No se encontraron archivos de audio en {}", target_dir.display());
        return;
    }

    println!("Analizando muestra de {} pistas...\n", files.len());
    let registry = TagRepositoryRegistry::new();
    let mut results: Vec<ValidationResult> = Vec::new();

    for (idx, path) in files.iter().enumerate() {
        let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();
        let meta = registry.read_tags(path).ok();
        let tag_bpm = meta.as_ref().and_then(|m| m.bpm);
        let genre = meta.as_ref().and_then(|m| m.genre.clone()).unwrap_or_else(|| "Desconocido".to_string());

        // 1. Análisis completo (canción entera)
        let t0 = Instant::now();
        let full_audio = decode_audio_mono(path, Some(0.0), None).ok();
        let full_bpm = full_audio.as_ref().and_then(|a| TempoEstimator::estimate(&a.samples, a.sample_rate));
        let full_time = t0.elapsed().as_millis();

        // 2. Análisis optimizado (ventana 60s central con salto de intro 30s)
        let t1 = Instant::now();
        let window_audio = decode_audio_mono(path, Some(30.0), Some(60.0)).ok();
        let window_bpm = window_audio.as_ref().and_then(|a| TempoEstimator::estimate(&a.samples, a.sample_rate));
        let window_time = t1.elapsed().as_millis();

        let (diff, within_1_bpm, octave_match) = match (full_bpm, window_bpm) {
            (Some(f), Some(w)) => {
                let _d = (f - w).abs();
                let ratio = if w > 0.0 { f / w } else { 1.0 };
                let is_octave = (ratio > 1.95 && ratio < 2.05) || (ratio > 0.48 && ratio < 0.52);
                let corrected_w = if ratio > 1.95 && ratio < 2.05 {
                    w * 2.0
                } else if ratio > 0.48 && ratio < 0.52 {
                    w / 2.0
                } else {
                    w
                };
                let effective_diff = (f - corrected_w).abs();
                (effective_diff, effective_diff <= 1.0, is_octave)
            }
            _ => (999.0, false, false),
        };

        print!("[{:02}/{:02}] {:<40} | Full: {:>5.1} BPM ({:>4}ms) | Win: {:>5.1} BPM ({:>4}ms) | Diff: {:>4.1}",
            idx + 1, files.len(),
            if filename.len() > 40 { &filename[..40] } else { &filename },
            full_bpm.unwrap_or(0.0), full_time,
            window_bpm.unwrap_or(0.0), window_time,
            diff
        );
        if octave_match {
            print!(" (OCTAVA)");
        }
        if within_1_bpm {
            println!(" [OK]");
        } else {
            println!(" [DISCREPANCIA]");
        }

        results.push(ValidationResult {
            filename,
            genre,
            tag_bpm,
            full_bpm,
            window_bpm,
            full_time_ms: full_time,
            window_time_ms: window_time,
            diff,
            octave_match,
            within_1_bpm,
        });
    }

    let total = results.len();
    let ok_count = results.iter().filter(|r| r.within_1_bpm).count();
    let octave_count = results.iter().filter(|r| r.octave_match).count();
    let exact_count = results.iter().filter(|r| r.diff < 0.2).count();
    let accuracy_pct = (ok_count as f64 / total as f64) * 100.0;
    let avg_full_time: f64 = results.iter().map(|r| r.full_time_ms as f64).sum::<f64>() / total as f64;
    let avg_win_time: f64 = results.iter().map(|r| r.window_time_ms as f64).sum::<f64>() / total as f64;
    let speedup = avg_full_time / avg_win_time.max(1.0);

    println!("\n============================================================");
    println!("  RESUMEN DE VALIDACION DE PRECISION (R2-4)");
    println!("============================================================");
    println!("  Pistas analizadas:              {}", total);
    println!("  Coincidencia exacta (< 0.2 BPM): {} ({:.1}%)", exact_count, (exact_count as f64 / total as f64) * 100.0);
    println!("  Dentro de +-1.0 BPM:            {} ({:.1}%)", ok_count, accuracy_pct);
    println!("  Casos con salto de octava (x2):  {} ({:.1}%)", octave_count, (octave_count as f64 / total as f64) * 100.0);
    println!("  Tiempo promedio Canción Completa: {:.1} ms", avg_full_time);
    println!("  Tiempo promedio Ventana 60s:     {:.1} ms", avg_win_time);
    println!("  Aceleración (Speedup):          {:.2}x", speedup);
    println!("  Criterio de aceptación >= 95%:   {}", if accuracy_pct >= 95.0 { "CUMPLIDO ✓" } else { "FALLO ✗" });
    println!("============================================================\n");
}
