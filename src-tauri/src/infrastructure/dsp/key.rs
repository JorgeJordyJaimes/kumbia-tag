use rustfft::num_complex::Complex;
use rustfft::FftPlanner;
use std::f32::consts::PI;
use crate::domain::musical_key::MusicalKey;

pub struct KeyEstimator;

const NOTE_NAMES: [&str; 12] = [
    "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"
];

const MAJOR_PROFILE: [f32; 12] = [
    6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88
];

const MINOR_PROFILE: [f32; 12] = [
    6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17
];

impl KeyEstimator {
    pub fn estimate(samples: &[f32], sample_rate: u32) -> Option<MusicalKey> {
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

        let min_freq = 65.0f32;
        let max_freq = 2100.0f32;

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
                let midi = 69.0 + 12.0 * (freq / 440.0).log2();
                let note = midi.round() as i32;
                let pitch_class = (((note % 12) + 12) % 12) as usize;

                chroma[pitch_class] += mag;
            }
        }

        let chroma_sum: f32 = chroma.iter().sum();
        if chroma_sum <= 0.0001 {
            return None;
        }
        for val in &mut chroma {
            *val /= chroma_sum;
        }

        let mut best_r = -2.0f32;
        let mut best_note_idx = 0;
        let mut best_is_minor = false;

        for root in 0..12 {
            let r_maj = pearson_correlation(&chroma, &MAJOR_PROFILE, root);
            if r_maj > best_r {
                best_r = r_maj;
                best_note_idx = root;
                best_is_minor = false;
            }

            let r_min = pearson_correlation(&chroma, &MINOR_PROFILE, root);
            if r_min > best_r {
                best_r = r_min;
                best_note_idx = root;
                best_is_minor = true;
            }
        }

        let mode_str = if best_is_minor { "Minor" } else { "Major" };
        let note_str = NOTE_NAMES[best_note_idx];
        let musical_str = format!("{} {}", note_str, mode_str);

        MusicalKey::from_musical(&musical_str)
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
