use rustfft::num_complex::Complex;
use rustfft::FftPlanner;
use std::f32::consts::PI;

pub struct BpmEstimator;

impl BpmEstimator {
    /// Estimate BPM from mono PCM samples
    pub fn estimate(samples: &[f32], sample_rate: u32) -> Option<f32> {
        if samples.len() < (sample_rate as usize * 3) {
            return None; // Need at least 3 seconds
        }

        // Downsample or use standard STFT parameters
        let fft_size = 1024;
        let hop_size = 512;
        let num_frames = (samples.len() - fft_size) / hop_size;

        if num_frames < 10 {
            return None;
        }

        let mut planner = FftPlanner::new();
        let fft = planner.plan_fft_forward(fft_size);

        // Precompute Hann window
        let hann_window: Vec<f32> = (0..fft_size)
            .map(|i| 0.5 * (1.0 - (2.0 * PI * i as f32 / (fft_size as f32 - 1.0)).cos()))
            .collect();

        let mut previous_spectrum = vec![0.0f32; fft_size / 2];
        let mut onset_envelope = Vec::with_capacity(num_frames);

        let mut buffer = vec![Complex { re: 0.0, im: 0.0 }; fft_size];

        for f in 0..num_frames {
            let start = f * hop_size;
            for i in 0..fft_size {
                buffer[i] = Complex {
                    re: samples[start + i] * hann_window[i],
                    im: 0.0,
                };
            }

            fft.process(&mut buffer);

            // Compute spectral flux: sum of max(0, current_mag - prev_mag)
            let mut flux = 0.0f32;
            for i in 0..(fft_size / 2) {
                let mag = (buffer[i].re * buffer[i].re + buffer[i].im * buffer[i].im).sqrt();
                let diff = mag - previous_spectrum[i];
                if diff > 0.0 {
                    flux += diff;
                }
                previous_spectrum[i] = mag;
            }

            onset_envelope.push(flux);
        }

        // Normalize onset envelope by subtracting moving average
        let avg_window = 16;
        let mut filtered_envelope = vec![0.0f32; onset_envelope.len()];
        for i in 0..onset_envelope.len() {
            let start = i.saturating_sub(avg_window);
            let end = (i + avg_window).min(onset_envelope.len());
            let mean: f32 = onset_envelope[start..end].iter().sum::<f32>() / (end - start) as f32;
            filtered_envelope[i] = (onset_envelope[i] - mean).max(0.0);
        }

        // Frame rate of onset envelope
        let env_rate = sample_rate as f32 / hop_size as f32;

        // Search BPM range: 70 - 180 BPM
        let min_bpm = 70.0f32;
        let max_bpm = 180.0f32;

        let min_lag = (60.0 * env_rate / max_bpm).floor() as usize;
        let max_lag = (60.0 * env_rate / min_bpm).ceil() as usize;

        if max_lag >= filtered_envelope.len() / 2 {
            return None;
        }

        // Autocorrelation function (ACF)
        let mut acf = vec![0.0f32; max_lag + 1];
        let n = filtered_envelope.len();

        for lag in min_lag..=max_lag {
            let mut sum = 0.0f32;
            let count = n - lag;
            for i in 0..count {
                sum += filtered_envelope[i] * filtered_envelope[i + lag];
            }
            acf[lag] = sum / (count as f32);
        }

        // Find peak lag
        let mut best_lag = min_lag;
        let mut max_val = acf[min_lag];

        for lag in min_lag..=max_lag {
            if acf[lag] > max_val {
                max_val = acf[lag];
                best_lag = lag;
            }
        }

        if max_val <= 0.00001 {
            return None;
        }

        // Check for octave bias (double / half tempo harmonic preference)
        let half_lag = best_lag / 2;
        if half_lag >= min_lag && acf[half_lag] > max_val * 0.85 {
            // Strong evidence that best_lag was sub-harmonic (half-tempo)
            best_lag = half_lag;
        }

        let calculated_bpm = 60.0 * env_rate / (best_lag as f32);
        Some((calculated_bpm * 10.0).round() / 10.0) // Round to 1 decimal place
    }
}
