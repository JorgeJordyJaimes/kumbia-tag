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
    pub samples: Vec<f32>,      // Mono normalized PCM samples (-1.0 to 1.0)
    pub sample_rate: u32,
    pub duration_secs: f64,
}

pub fn decode_audio_mono(path: &Path, max_duration_secs: Option<f64>) -> Result<DecodedAudio, String> {
    let src = File::open(path).map_err(|e| format!("Failed to open file: {}", e))?;
    let mss = MediaSourceStream::new(Box::new(src), Default::default());

    let mut hint = Hint::new();
    if let Some(ext) = path.extension().and_then(|s| s.to_str()) {
        hint.with_extension(ext);
    }

    let meta_opts = MetadataOptions::default();
    let fmt_opts = FormatOptions::default();

    let probed = symphonia::default::get_probe()
        .format(&hint, mss, &fmt_opts, &meta_opts)
        .map_err(|e| format!("Unsupported format or probe error: {}", e))?;

    let mut format = probed.format;

    // Find the first supported audio track
    let track = format
        .tracks()
        .iter()
        .find(|t| t.codec_params.codec != CODEC_TYPE_NULL)
        .ok_or_else(|| "No supported audio track found in file".to_string())?;

    let track_id = track.id;
    let sample_rate = track.codec_params.sample_rate.unwrap_or(44100);
    let channels = track.codec_params.channels.map(|c| c.count()).unwrap_or(2);

    let dec_opts = DecoderOptions::default();
    let mut decoder = symphonia::default::get_codecs()
        .make(&track.codec_params, &dec_opts)
        .map_err(|e| format!("Failed to create audio decoder: {}", e))?;

    let mut mono_samples: Vec<f32> = Vec::new();
    let max_samples = max_duration_secs.map(|d| (d * sample_rate as f64) as usize);

    while let Ok(packet) = format.next_packet() {
        if packet.track_id() != track_id {
            continue;
        }

        match decoder.decode(&packet) {
            Ok(decoded) => {
                match decoded {
                    AudioBufferRef::F32(buf) => {
                        let num_frames = buf.frames();
                        for frame in 0..num_frames {
                            let mut sum = 0.0f32;
                            for ch in 0..channels {
                                sum += buf.chan(ch)[frame];
                            }
                            mono_samples.push(sum / channels as f32);
                        }
                    }
                    AudioBufferRef::S16(buf) => {
                        let num_frames = buf.frames();
                        for frame in 0..num_frames {
                            let mut sum = 0.0f32;
                            for ch in 0..channels {
                                sum += (buf.chan(ch)[frame] as f32) / 32768.0;
                            }
                            mono_samples.push(sum / channels as f32);
                        }
                    }
                    AudioBufferRef::U8(buf) => {
                        let num_frames = buf.frames();
                        for frame in 0..num_frames {
                            let mut sum = 0.0f32;
                            for ch in 0..channels {
                                sum += ((buf.chan(ch)[frame] as f32) - 128.0) / 128.0;
                            }
                            mono_samples.push(sum / channels as f32);
                        }
                    }
                    AudioBufferRef::S24(buf) => {
                        let num_frames = buf.frames();
                        for frame in 0..num_frames {
                            let mut sum = 0.0f32;
                            for ch in 0..channels {
                                sum += (buf.chan(ch)[frame].0 as f32) / 8388608.0;
                            }
                            mono_samples.push(sum / channels as f32);
                        }
                    }
                    AudioBufferRef::S32(buf) => {
                        let num_frames = buf.frames();
                        for frame in 0..num_frames {
                            let mut sum = 0.0f32;
                            for ch in 0..channels {
                                sum += (buf.chan(ch)[frame] as f32) / 2147483648.0;
                            }
                            mono_samples.push(sum / channels as f32);
                        }
                    }
                    AudioBufferRef::F64(buf) => {
                        let num_frames = buf.frames();
                        for frame in 0..num_frames {
                            let mut sum = 0.0f64;
                            for ch in 0..channels {
                                sum += buf.chan(ch)[frame];
                            }
                            mono_samples.push((sum / channels as f64) as f32);
                        }
                    }
                    _ => {}
                }

                if let Some(limit) = max_samples {
                    if mono_samples.len() >= limit {
                        mono_samples.truncate(limit);
                        break;
                    }
                }
            }
            Err(Error::IoError(_)) => break,
            Err(Error::DecodeError(_)) => continue,
            Err(_) => break,
        }
    }

    if mono_samples.is_empty() {
        return Err("No audio frames decoded".to_string());
    }

    let duration_secs = mono_samples.len() as f64 / sample_rate as f64;

    Ok(DecodedAudio {
        samples: mono_samples,
        sample_rate,
        duration_secs,
    })
}
