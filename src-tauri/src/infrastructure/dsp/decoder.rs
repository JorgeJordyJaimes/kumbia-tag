use std::fs::File;
use std::path::Path;
use symphonia::core::audio::{AudioBufferRef, Signal};
use symphonia::core::codecs::{DecoderOptions, CODEC_TYPE_NULL};
use symphonia::core::errors::Error;
use symphonia::core::formats::FormatOptions;
use symphonia::core::io::MediaSourceStream;
use symphonia::core::meta::MetadataOptions;
use symphonia::core::probe::Hint;

pub struct DecodedAudio {
    pub samples: Vec<f32>,
    pub sample_rate: u32,
    pub duration_secs: f64,
}

/// Tope duro de audio decodificado por pista, incluso en modo `full`.
/// 3 minutos bastan para BPM/tonalidad y acotan el heap por hilo.
const MAX_ANALYSIS_SECONDS: f64 = 180.0;

/// Tope absoluto de frames: protege frente a un header con sample rate enorme.
const MAX_ANALYSIS_FRAMES: usize = 12_000_000;

fn sane_sample_rate(value: Option<u32>) -> u32 {
    value.unwrap_or(44100).clamp(8000, 384000)
}

fn sane_channels(value: Option<usize>) -> usize {
    value.unwrap_or(2).clamp(1, 8)
}

fn analysis_limit_seconds(requested: Option<f64>) -> f64 {
    requested
        .unwrap_or(MAX_ANALYSIS_SECONDS)
        .max(0.0)
        .min(MAX_ANALYSIS_SECONDS)
}

fn effective_max_frames(sample_rate: u32, requested: Option<f64>) -> usize {
    ((analysis_limit_seconds(requested) * sample_rate as f64) as usize)
        .min(MAX_ANALYSIS_FRAMES)
}

/// Decodifica audio a mono y aplica decimación a ~11 kHz en una ventana central de audio
/// Optimizaciones C1-C2 y R2-4:
/// 1. Salto de intro (skip_secs, por defecto 30s) para analizar el cuerpo central de la pista.
/// 2. Ventana acotada (max_duration_secs, por defecto 60s) en lugar de la canción entera.
/// 3. Regla de pistas cortas (R2-4): si el audio dura < 70s o el salto produce < 10s de audio,
///    decodifica automáticamente desde el inicio (skip = 0).
/// 4. Decimación anti-aliasing a ~11 kHz (reduce el volumen de cálculo FFT un 75% manteniendo precisión rítmica).
pub fn decode_audio_mono(
    path: &Path,
    skip_secs: Option<f64>,
    max_duration_secs: Option<f64>,
) -> Result<DecodedAudio, String> {
    let skip = skip_secs.unwrap_or(0.0);
    let result = decode_audio_mono_raw(path, skip_secs, max_duration_secs);

    if skip > 0.0 {
        match &result {
            Ok(d) if d.duration_secs >= 10.0 => return result,
            _ => {
                // Fallback para pistas cortas (< 70s): analizar desde el inicio
                return decode_audio_mono_raw(path, Some(0.0), max_duration_secs);
            }
        }
    }

    result
}

fn decode_audio_mono_raw(
    path: &Path,
    skip_secs: Option<f64>,
    max_duration_secs: Option<f64>,
) -> Result<DecodedAudio, String> {
    let src = File::open(path).map_err(|e| format!("Error al abrir archivo de audio: {}", e))?;
    let mss = MediaSourceStream::new(Box::new(src), Default::default());

    let mut hint = Hint::new();
    if let Some(ext) = path.extension().and_then(|s| s.to_str()) {
        hint.with_extension(ext);
    }

    let meta_opts = MetadataOptions::default();
    let fmt_opts = FormatOptions::default();

    let probed = symphonia::default::get_probe()
        .format(&hint, mss, &fmt_opts, &meta_opts)
        .map_err(|e| format!("Formato no soportado o error de sonda: {}", e))?;

    let mut format = probed.format;

    let track = format
        .tracks()
        .iter()
        .find(|t| t.codec_params.codec != CODEC_TYPE_NULL)
        .ok_or_else(|| "No se encontró pista de audio soportada".to_string())?;

    let track_id = track.id;
    let original_sample_rate = sane_sample_rate(track.codec_params.sample_rate);
    let channels = sane_channels(track.codec_params.channels.map(|c| c.count()));

    let dec_opts = DecoderOptions::default();
    let mut decoder = symphonia::default::get_codecs()
        .make(&track.codec_params, &dec_opts)
        .map_err(|e| format!("Error creando decodificador de audio: {}", e))?;

    let mut mono_samples: Vec<f32> = Vec::new();

    let skip_target = skip_secs.unwrap_or(0.0);
    let skip_frames = (skip_target * original_sample_rate as f64) as usize;
    let mut skipped_frames = 0;

    // Incluso el modo `full` se acota: una pista no puede reservar sin límite.
    let max_frames = effective_max_frames(original_sample_rate, max_duration_secs);

    while let Ok(packet) = format.next_packet() {
        if packet.track_id() != track_id {
            continue;
        }

        match decoder.decode(&packet) {
            Ok(decoded) => {
                let frames_in_packet = decoded.frames();

                // Si aún estamos en la intro y podemos saltar el paquete completo
                if skipped_frames + frames_in_packet <= skip_frames {
                    skipped_frames += frames_in_packet;
                    continue;
                }

                // Decodificar a mono con salvaguarda de límites de canales por buffer
                match decoded {
                    AudioBufferRef::F32(buf) => {
                        let actual_channels = buf.spec().channels.count().min(channels).max(1);
                        for frame in 0..frames_in_packet {
                            if skipped_frames < skip_frames {
                                skipped_frames += 1;
                                continue;
                            }
                            let mut sum = 0.0f32;
                            for ch in 0..actual_channels {
                                sum += buf.chan(ch)[frame];
                            }
                            mono_samples.push(sum / actual_channels as f32);
                        }
                    }
                    AudioBufferRef::S16(buf) => {
                        let actual_channels = buf.spec().channels.count().min(channels).max(1);
                        for frame in 0..frames_in_packet {
                            if skipped_frames < skip_frames {
                                skipped_frames += 1;
                                continue;
                            }
                            let mut sum = 0.0f32;
                            for ch in 0..actual_channels {
                                sum += (buf.chan(ch)[frame] as f32) / 32768.0;
                            }
                            mono_samples.push(sum / actual_channels as f32);
                        }
                    }
                    AudioBufferRef::U8(buf) => {
                        let actual_channels = buf.spec().channels.count().min(channels).max(1);
                        for frame in 0..frames_in_packet {
                            if skipped_frames < skip_frames {
                                skipped_frames += 1;
                                continue;
                            }
                            let mut sum = 0.0f32;
                            for ch in 0..actual_channels {
                                sum += ((buf.chan(ch)[frame] as f32) - 128.0) / 128.0;
                            }
                            mono_samples.push(sum / actual_channels as f32);
                        }
                    }
                    AudioBufferRef::S24(buf) => {
                        let actual_channels = buf.spec().channels.count().min(channels).max(1);
                        for frame in 0..frames_in_packet {
                            if skipped_frames < skip_frames {
                                skipped_frames += 1;
                                continue;
                            }
                            let mut sum = 0.0f32;
                            for ch in 0..actual_channels {
                                sum += (buf.chan(ch)[frame].0 as f32) / 8388608.0;
                            }
                            mono_samples.push(sum / actual_channels as f32);
                        }
                    }
                    AudioBufferRef::S32(buf) => {
                        let actual_channels = buf.spec().channels.count().min(channels).max(1);
                        for frame in 0..frames_in_packet {
                            if skipped_frames < skip_frames {
                                skipped_frames += 1;
                                continue;
                            }
                            let mut sum = 0.0f32;
                            for ch in 0..actual_channels {
                                sum += (buf.chan(ch)[frame] as f32) / 2147483648.0;
                            }
                            mono_samples.push(sum / actual_channels as f32);
                        }
                    }
                    AudioBufferRef::F64(buf) => {
                        let actual_channels = buf.spec().channels.count().min(channels).max(1);
                        for frame in 0..frames_in_packet {
                            if skipped_frames < skip_frames {
                                skipped_frames += 1;
                                continue;
                            }
                            let mut sum = 0.0f64;
                            for ch in 0..actual_channels {
                                sum += buf.chan(ch)[frame];
                            }
                            mono_samples.push((sum / actual_channels as f64) as f32);
                        }
                    }
                    _ => {}
                }

                if mono_samples.len() >= max_frames {
                    mono_samples.truncate(max_frames);
                    break;
                }
            }
            Err(Error::IoError(_)) => break,
            Err(Error::DecodeError(_)) => continue,
            Err(_) => break,
        }
    }

    if mono_samples.is_empty() {
        return Err("No se pudieron decodificar cuadros de audio".to_string());
    }

    // Decimación anti-aliasing a ~11 kHz
    let factor = if original_sample_rate >= 40000 {
        4
    } else if original_sample_rate >= 20000 {
        2
    } else {
        1
    };

    let target_sample_rate = original_sample_rate / factor;
    let num_decimated = mono_samples.len() / factor as usize;
    let mut decimated_samples = Vec::with_capacity(num_decimated);
    let factor_inv = 1.0 / factor as f32;

    for chunk in mono_samples.chunks_exact(factor as usize) {
        let sum: f32 = chunk.iter().sum();
        decimated_samples.push(sum * factor_inv);
    }

    let duration_secs = decimated_samples.len() as f64 / target_sample_rate as f64;

    Ok(DecodedAudio {
        samples: decimated_samples,
        sample_rate: target_sample_rate,
        duration_secs,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn limita_la_ventana_incluso_en_modo_full() {
        assert_eq!(analysis_limit_seconds(None), MAX_ANALYSIS_SECONDS);
        assert_eq!(analysis_limit_seconds(Some(60.0)), 60.0);
        assert_eq!(analysis_limit_seconds(Some(9999.0)), MAX_ANALYSIS_SECONDS);
        assert_eq!(analysis_limit_seconds(Some(-1.0)), 0.0);
        assert_eq!(
            effective_max_frames(44100, None),
            (44100.0 * MAX_ANALYSIS_SECONDS) as usize
        );
        assert_eq!(
            effective_max_frames(384000, None),
            MAX_ANALYSIS_FRAMES
        );
    }

    #[test]
    fn normaliza_sample_rate_y_canales() {
        assert_eq!(sane_sample_rate(Some(0)), 8000);
        assert_eq!(sane_sample_rate(Some(999999)), 384000);
        assert_eq!(sane_sample_rate(None), 44100);
        assert_eq!(sane_channels(Some(0)), 1);
        assert_eq!(sane_channels(Some(99)), 8);
        assert_eq!(sane_channels(None), 2);
    }
}
