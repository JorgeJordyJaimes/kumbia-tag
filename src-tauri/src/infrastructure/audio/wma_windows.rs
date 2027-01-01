//! Decodificador WMA/ASF basado en Windows Media Foundation.
//!
//! Media Foundation está incluido en Windows 10/11 y aporta el decodificador
//! de Windows Media Audio sin depender de binarios externos (ffmpeg, etc.).
//! El flujo se decodifica siempre a PCM 16 bits en memoria.

use std::os::windows::ffi::OsStrExt;
use std::path::Path;
use std::ptr::null_mut;

use windows::core::PCWSTR;
use windows::Win32::Foundation::RPC_E_CHANGED_MODE;
use windows::Win32::Media::MediaFoundation::{
    IMFMediaType, IMFSample, MFAudioFormat_PCM, MFCreateFile, MFCreateMediaType,
    MFCreateSourceReaderFromByteStream, MFMediaType_Audio, MFShutdown, MFStartup,
    MF_ACCESSMODE_READ, MF_FILEFLAGS_NONE, MF_MT_AUDIO_AVG_BYTES_PER_SECOND,
    MF_MT_AUDIO_BITS_PER_SAMPLE, MF_MT_AUDIO_BLOCK_ALIGNMENT, MF_MT_AUDIO_NUM_CHANNELS,
    MF_MT_AUDIO_SAMPLES_PER_SECOND, MF_MT_MAJOR_TYPE, MF_MT_SUBTYPE, MF_OPENMODE_FAIL_IF_NOT_EXIST,
    MF_SOURCE_READERF_CURRENTMEDIATYPECHANGED, MF_SOURCE_READERF_ENDOFSTREAM,
    MF_SOURCE_READERF_ERROR, MF_SOURCE_READER_FIRST_AUDIO_STREAM, MFSTARTUP_FULL, MF_VERSION,
};
use windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_MULTITHREADED};

use super::{build_wav_pcm16, MAX_DECODED_PCM_BYTES};

struct MediaFoundationGuard {
    com_initialized: bool,
    mf_started: bool,
}

impl Drop for MediaFoundationGuard {
    fn drop(&mut self) {
        if self.mf_started {
            unsafe {
                let _ = MFShutdown();
            }
        }
        if self.com_initialized {
            unsafe {
                CoUninitialize();
            }
        }
    }
}

fn initialize_media_foundation() -> Result<MediaFoundationGuard, String> {
    let mut guard = MediaFoundationGuard {
        com_initialized: false,
        mf_started: false,
    };

    let hr = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) };
    if hr.is_ok() {
        guard.com_initialized = true;
    } else if hr != RPC_E_CHANGED_MODE {
        return Err(format!("No se pudo inicializar COM para WMA: {}", hr));
    }

    unsafe { MFStartup(MF_VERSION, MFSTARTUP_FULL) }
        .map_err(|e| format!("No se pudo inicializar Windows Media Foundation: {}", e))?;
    guard.mf_started = true;
    Ok(guard)
}

fn wide_path(path: &Path) -> Vec<u16> {
    path.as_os_str()
        .encode_wide()
        .chain(std::iter::once(0))
        .collect()
}

/// Decodifica el archivo WMA/ASF y devuelve un WAV PCM 16 bits completo.
pub fn decode_to_wav(path: &Path) -> Result<Vec<u8>, String> {
    let _mf = initialize_media_foundation()?;
    let wide = wide_path(path);

    let stream_index = MF_SOURCE_READER_FIRST_AUDIO_STREAM.0 as u32;
    let byte_stream = unsafe {
        MFCreateFile(
            MF_ACCESSMODE_READ,
            MF_OPENMODE_FAIL_IF_NOT_EXIST,
            MF_FILEFLAGS_NONE,
            PCWSTR(wide.as_ptr()),
        )
    }
    .map_err(|e| format!("No se pudo abrir el archivo WMA: {}", e))?;

    let reader = unsafe { MFCreateSourceReaderFromByteStream(&byte_stream, None) }
        .map_err(|e| format!("No se pudo crear el lector de medios para WMA: {}", e))?;

    let native_type = unsafe { reader.GetNativeMediaType(stream_index, 0) }
        .map_err(|e| format!("El archivo no contiene una pista de audio WMA válida: {}", e))?;

    let (channels, sample_rate) = unsafe {
        let channels = native_type
            .GetUINT32(&MF_MT_AUDIO_NUM_CHANNELS)
            .unwrap_or(2);
        let sample_rate = native_type
            .GetUINT32(&MF_MT_AUDIO_SAMPLES_PER_SECOND)
            .unwrap_or(44_100);
        (channels, sample_rate)
    };
    if channels == 0 || channels > u16::MAX as u32 / 2 {
        return Err(format!("Número de canales WMA no soportado: {}", channels));
    }

    let output_type = configure_pcm_output(&reader, stream_index, channels, sample_rate)?;
    let actual_channels = unsafe {
        output_type
            .GetUINT32(&MF_MT_AUDIO_NUM_CHANNELS)
            .unwrap_or(channels)
    };
    let actual_sample_rate = unsafe {
        output_type
            .GetUINT32(&MF_MT_AUDIO_SAMPLES_PER_SECOND)
            .unwrap_or(sample_rate)
    };

    let mut pcm: Vec<u8> = Vec::new();
    loop {
        // En windows-rs 0.62 el parámetro de flags es `*mut u32`.
        let mut flags_raw: u32 = 0;
        let mut sample: Option<IMFSample> = None;

        unsafe {
            reader.ReadSample(
                stream_index,
                0,
                None,
                Some(&mut flags_raw),
                None,
                Some(&mut sample as *mut Option<IMFSample>),
            )
        }
        .map_err(|e| format!("Error al decodificar el audio WMA: {}", e))?;

        let flags = flags_raw as i32;
        if flags & MF_SOURCE_READERF_ERROR.0 != 0 {
            return Err("Media Foundation informó un error al decodificar el WMA".to_string());
        }

        if let Some(sample) = sample {
            append_sample(&sample, &mut pcm)?;
        }

        if flags & MF_SOURCE_READERF_ENDOFSTREAM.0 != 0 {
            break;
        }

        // Si el tipo de salida cambia en mitad del flujo, se mantiene el PCM
        // ya escrito; el decodificador WMA no suele cambiar de formato.
        let _ = flags & MF_SOURCE_READERF_CURRENTMEDIATYPECHANGED.0;
    }

    build_wav_pcm16(
        &pcm,
        u16::try_from(actual_channels).unwrap_or(2),
        actual_sample_rate,
    )
}

fn configure_pcm_output(
    reader: &windows::Win32::Media::MediaFoundation::IMFSourceReader,
    stream_index: u32,
    channels: u32,
    sample_rate: u32,
) -> Result<IMFMediaType, String> {
    let output_type = unsafe { MFCreateMediaType() }
        .map_err(|e| format!("No se pudo crear el tipo PCM de salida: {}", e))?;

    unsafe {
        output_type
            .SetGUID(&MF_MT_MAJOR_TYPE, &MFMediaType_Audio)
            .map_err(|e| format!("No se pudo configurar el tipo mayor PCM: {}", e))?;
        output_type
            .SetGUID(&MF_MT_SUBTYPE, &MFAudioFormat_PCM)
            .map_err(|e| format!("No se pudo configurar el subtipo PCM: {}", e))?;
        output_type
            .SetUINT32(&MF_MT_AUDIO_NUM_CHANNELS, channels)
            .map_err(|e| format!("No se pudieron configurar los canales PCM: {}", e))?;
        output_type
            .SetUINT32(&MF_MT_AUDIO_SAMPLES_PER_SECOND, sample_rate)
            .map_err(|e| format!("No se pudo configurar la frecuencia PCM: {}", e))?;
        output_type
            .SetUINT32(&MF_MT_AUDIO_BITS_PER_SAMPLE, 16)
            .map_err(|e| format!("No se pudo configurar los bits PCM: {}", e))?;
        let block_align = channels
            .checked_mul(2)
            .ok_or_else(|| "Alineación PCM inválida".to_string())?;
        let avg_bytes = sample_rate
            .checked_mul(block_align)
            .ok_or_else(|| "Tasa PCM inválida".to_string())?;
        output_type
            .SetUINT32(&MF_MT_AUDIO_BLOCK_ALIGNMENT, block_align)
            .map_err(|e| format!("No se pudo configurar la alineación PCM: {}", e))?;
        output_type
            .SetUINT32(&MF_MT_AUDIO_AVG_BYTES_PER_SECOND, avg_bytes)
            .map_err(|e| format!("No se pudo configurar el bitrate PCM: {}", e))?;
    }

    unsafe { reader.SetCurrentMediaType(stream_index, None, &output_type) }
        .map_err(|e| format!("No se pudo activar la salida PCM para WMA: {}", e))?;

    let current = unsafe { reader.GetCurrentMediaType(stream_index) }.unwrap_or(output_type);
    Ok(current)
}

fn append_sample(sample: &IMFSample, pcm: &mut Vec<u8>) -> Result<(), String> {
    let buffer = unsafe { sample.ConvertToContiguousBuffer() }
        .map_err(|e| format!("No se pudo obtener el búfer PCM del WMA: {}", e))?;
    let current_length = unsafe { buffer.GetCurrentLength() }
        .map_err(|e| format!("No se pudo medir el búfer PCM del WMA: {}", e))?;
    if current_length == 0 {
        return Ok(());
    }

    let mut data: *mut u8 = null_mut();
    let mut locked_length: u32 = 0;
    unsafe { buffer.Lock(&mut data, None, Some(&mut locked_length)) }
        .map_err(|e| format!("No se pudo bloquear el búfer PCM del WMA: {}", e))?;

    let copy_result = if data.is_null() || locked_length == 0 {
        Ok(())
    } else {
        let length = locked_length as usize;
        if pcm.len() + length > MAX_DECODED_PCM_BYTES {
            Err("El audio WMA decodificado excede el límite de memoria permitido".to_string())
        } else {
            let slice = unsafe { std::slice::from_raw_parts(data, length) };
            pcm.extend_from_slice(slice);
            Ok(())
        }
    };

    let unlock_result = unsafe { buffer.Unlock() }
        .map_err(|e| format!("No se pudo liberar el búfer PCM del WMA: {}", e));
    copy_result?;
    unlock_result?;
    Ok(())
}
