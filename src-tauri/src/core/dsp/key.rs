use rustfft::num_complex::Complex;
use rustfft::FftPlanner;
use std::f32::consts::PI;

pub struct KeyEstimator;

#[derive(Debug, Clone)]
pub struct KeyResult {
    pub musical: String, // e.g. "A Minor"
    pub camelot: String, // e.g. "8A"
}

// Note names for pitch classes 0..11:
const NOTE_NAMES: [&str; 12] = [
    "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"
];

// Krumhansl-Schmuckler key profiles
const MAJOR_PROFILE: [f32; 12] = [
    6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88
];

const MINOR_PROFILE: [f32; 12] = [
    6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17
];

// Camelot mapping:
// Major:
// C=8B, G=9B, D=10B, A=11B, E=12B, B=1B, F#=2B, C#=3B, G#=4B, D#=5B, A#=6B, F=7B
// Minor:
// A=8A, E=9A, B=10A, F#=11A, C#=12A, G#=1A, D#=2A, A#=3A, F=4A, C=5A, G=6A, D=7A
fn get_camelot(note_idx: usize, is_minor: bool) -> &'static str {
    if !is_minor {
        match note_idx {
            0 => "8B",   // C
            1 => "3B",   // C# / Db
            2 => "10B",  // D
            3 => "5B",   // D# / Eb
            4 => "12B",  // E
            5 => "7B",   // F
            6 => "2B",   // F#
            7 => "9B",   // G
            8 => "4B",   // G# / Ab
            9 => "11B",  // A
            10 => "6B",  // A# / Bb
            11 => "1B",  // B
            _ => "8B",
        }
    } else {
        match note_idx {
            0 => "5A",   // C min
            1 => "12A",  // C# min
            2 => "7A",   // D min
            3 => "2A",   // D# min
            4 => "9A",   // E min
            5 => "4A",   // F min
            6 => "11A",  // F# min
            7 => "6A",   // G min
            8 => "1A",   // G# min
            9 => "8A",   // A min
            10 => "3A",  // A# min
            11 => "10A", // B min
            _ => "8A",
        }
    }
}

impl KeyEstimator {
    pub fn estimate(samples: &[f32], sample_rate: u32) -> Option<KeyResult> {
        if samples.len() < (sample_rate as usize * 3) {
            return None;
        }

        let fft_size = 4096;
        let hop_size = 2048;
        let num_frames = (samples.len() - fft_size) / hop_size;

        if num_frames < 4 {
            return None;
        }

        let mut planner = FftPlanner::new();
        let fft = planner.plan_fft_forward(fft_size);

        let hann_window: Vec<f32> = (0..fft_size)
            .map(|i| 0.5 * (1.0 - (2.0 * PI * i as f32 / (fft_size as f32 - 1.0)).cos()))
            .collect();

        let mut chroma = [0.0f32; 12];
        let mut buffer = vec![Complex { re: 0.0, im: 0.0 }; fft_size];

        let min_freq = 65.0f32;  // C2
        let max_freq = 2100.0f32; // ~C7

        for f in 0..num_frames {
            let start = f * hop_size;
            for i in 0..fft_size {
                buffer[i] = Complex {
                    re: samples[start + i] * hann_window[i],
                    im: 0.0,
                };
            }

            fft.process(&mut buffer);

            for i in 1..(fft_size / 2) {
                let freq = (i as f32 * sample_rate as f32) / fft_size as f32;
                if freq < min_freq || freq > max_freq {
                    continue;
                }

                let mag = (buffer[i].re * buffer[i].re + buffer[i].im * buffer[i].im).sqrt();
                // MIDI note calculation: 69 + 12 * log2(freq / 440)
                let midi = 69.0 + 12.0 * (freq / 440.0).log2();
                let note = midi.round() as i32;
                let pitch_class = (((note % 12) + 12) % 12) as usize;

                chroma[pitch_class] += mag;
            }
        }

        // Normalize chroma
        let chroma_sum: f32 = chroma.iter().sum();
        if chroma_sum <= 0.0001 {
            return None;
        }
        for val in &mut chroma {
            *val /= chroma_sum;
        }

        // Correlate with 24 keys (12 Major, 12 Minor)
        let mut best_r = -2.0f32;
        let mut best_note_idx = 0;
        let mut best_is_minor = false;

        for root in 0..12 {
            // Test Major
            let r_maj = pearson_correlation(&chroma, &MAJOR_PROFILE, root);
            if r_maj > best_r {
                best_r = r_maj;
                best_note_idx = root;
                best_is_minor = false;
            }

            // Test Minor
            let r_min = pearson_correlation(&chroma, &MINOR_PROFILE, root);
            if r_min > best_r {
                best_r = r_min;
                best_note_idx = root;
                best_is_minor = true;
            }
        }

        let mode_str = if best_is_minor { "Minor" } else { "Major" };
        let note_str = NOTE_NAMES[best_note_idx];
        let musical = format!("{} {}", note_str, mode_str);
        let camelot = get_camelot(best_note_idx, best_is_minor).to_string();

        Some(KeyResult {
            musical,
            camelot,
        })
    }
}

fn pearson_correlation(chroma: &[f32; 12], profile: &[f32; 12], shift: usize) -> f32 {
    let mut shifted_profile = [0.0f32; 12];
    for i in 0..12 {
        shifted_profile[(i + shift) % 12] = profile[i];
    }

    let mean_x = chroma.iter().sum::<f32>() / 12.0;
    let mean_y = shifted_profile.iter().sum::<f32>() / 12.0;

    let mut num = 0.0f32;
    let mut den_x = 0.0f32;
    let mut den_y = 0.0f32;

    for i in 0..12 {
        let diff_x = chroma[i] - mean_x;
        let diff_y = shifted_profile[i] - mean_y;
        num += diff_x * diff_y;
        den_x += diff_x * diff_x;
        den_y += diff_y * diff_y;
    }

    let denom = (den_x * den_y).sqrt();
    if denom == 0.0 {
        0.0
    } else {
        num / denom
    }
}
