//! Decodificación de audio para formatos que el WebView (Chromium) no
//! reproduce de forma nativa, como Windows Media Audio (`.wma` / `.asf`).
//!
//! En Windows la decodificación se delega a Media Foundation (incluido en
//! Windows 10/11), que decodifica el flujo WMA y lo entrega como PCM 16 bits.
//! El resultado se envuelve en un WAV en memoria para que el elemento
//! `HTMLAudioElement` del frontend pueda reproducirlo como blob; nunca se
//! escribe nada en el archivo de audio original.

use std::path::Path;

#[cfg(windows)]
mod wma_windows;

/// Tamaño de cabecera de un WAV PCM estándar (RIFF + fmt + data).
pub const WAV_HEADER_BYTES: usize = 44;

/// Límite de PCM decodificado en memoria (256 MB, ~24 minutos estéreo 44.1 kHz).
pub const MAX_DECODED_PCM_BYTES: usize = 256 * 1024 * 1024;

/// Comprueba si la ruta corresponde a un contenedor Windows Media Audio/ASF.
pub fn is_wma_path(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| matches!(ext.to_ascii_lowercase().as_str(), "wma" | "asf"))
        .unwrap_or(false)
}

/// Construye un archivo WAV PCM 16 bits little-endian a partir de muestras PCM.
pub fn build_wav_pcm16(pcm: &[u8], channels: u16, sample_rate: u32) -> Result<Vec<u8>, String> {
    if channels == 0 {
        return Err("El audio WMA no tiene canales válidos".to_string());
    }
    if sample_rate == 0 {
        return Err("El audio WMA no tiene una frecuencia de muestreo válida".to_string());
    }
    if pcm.is_empty() {
        return Err("El archivo WMA no contiene audio decodificable".to_string());
    }
    if pcm.len() % 2 != 0 {
        return Err("El PCM decodificado no está alineado a muestras de 16 bits".to_string());
    }

    let block_align = u16::try_from(channels as u32 * 2)
        .map_err(|_| "Demasiados canales en el audio WMA".to_string())?;
    let byte_rate = sample_rate
        .checked_mul(block_align as u32)
        .ok_or_else(|| "Frecuencia de muestreo fuera de rango".to_string())?;
    let data_len = u32::try_from(pcm.len())
        .map_err(|_| "El audio WMA decodificado es demasiado grande".to_string())?;
    let riff_len = 36u32
        .checked_add(data_len)
        .ok_or_else(|| "El audio WMA decodificado es demasiado grande".to_string())?;

    let mut wav = Vec::with_capacity(WAV_HEADER_BYTES + pcm.len());
    wav.extend_from_slice(b"RIFF");
    wav.extend_from_slice(&riff_len.to_le_bytes());
    wav.extend_from_slice(b"WAVE");
    wav.extend_from_slice(b"fmt ");
    wav.extend_from_slice(&16u32.to_le_bytes()); // tamaño del bloque fmt
    wav.extend_from_slice(&1u16.to_le_bytes()); // PCM
    wav.extend_from_slice(&channels.to_le_bytes());
    wav.extend_from_slice(&sample_rate.to_le_bytes());
    wav.extend_from_slice(&byte_rate.to_le_bytes());
    wav.extend_from_slice(&block_align.to_le_bytes());
    wav.extend_from_slice(&16u16.to_le_bytes()); // bits por muestra
    wav.extend_from_slice(b"data");
    wav.extend_from_slice(&data_len.to_le_bytes());
    wav.extend_from_slice(pcm);
    Ok(wav)
}

/// Decodifica un archivo WMA/ASF a WAV PCM 16 bits en memoria.
#[cfg(windows)]
pub fn decode_wma_to_wav(path: &Path) -> Result<Vec<u8>, String> {
    wma_windows::decode_to_wav(path)
}

/// En plataformas no Windows no existe el decodificador WMA nativo.
#[cfg(not(windows))]
pub fn decode_wma_to_wav(_path: &Path) -> Result<Vec<u8>, String> {
    Err("La reproducción de archivos WMA solo está disponible en Windows".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn construye_cabecera_wav_pcm16_valida() {
        let pcm = vec![0u8, 0, 1, 127, 2, 128, 3, 255];
        let wav = build_wav_pcm16(&pcm, 2, 44100).expect("wav");
        assert_eq!(wav.len(), WAV_HEADER_BYTES + pcm.len());
        assert_eq!(&wav[0..4], b"RIFF");
        assert_eq!(&wav[8..12], b"WAVE");
        assert_eq!(&wav[12..16], b"fmt ");
        assert_eq!(u16::from_le_bytes([wav[22], wav[23]]), 2); // canales
        assert_eq!(
            u32::from_le_bytes([wav[24], wav[25], wav[26], wav[27]]),
            44100
        );
        assert_eq!(u32::from_le_bytes([wav[40], wav[41], wav[42], wav[43]]), 8);
        assert_eq!(&wav[44..], &pcm[..]);
        assert_eq!(
            u32::from_le_bytes([wav[4], wav[5], wav[6], wav[7]]) as usize,
            36 + pcm.len()
        );
    }

    #[test]
    fn rechaza_pcm_vacio_o_parametros_invalidos() {
        assert!(build_wav_pcm16(&[], 2, 44100).is_err());
        assert!(build_wav_pcm16(&[0, 0], 0, 44100).is_err());
        assert!(build_wav_pcm16(&[0, 0], 2, 0).is_err());
        assert!(build_wav_pcm16(&[0], 2, 44100).is_err());
    }

    #[test]
    fn identifica_extensiones_wma_y_asf() {
        assert!(is_wma_path(Path::new("C:/Musica/tema.wma")));
        assert!(is_wma_path(Path::new("C:/Musica/TEMA.WMA")));
        assert!(is_wma_path(Path::new("C:/Musica/tema.asf")));
        assert!(!is_wma_path(Path::new("C:/Musica/tema.mp3")));
        assert!(!is_wma_path(Path::new("C:/Musica/wma")));
    }

    #[cfg(windows)]
    #[test]
    fn decodifica_wma_real_con_media_foundation() {
        let fixture = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("tests")
            .join("fixtures")
            .join("tone-1s.wma");
        let wav = decode_wma_to_wav(&fixture).expect("decodificar WMA de prueba");
        assert_eq!(&wav[0..4], b"RIFF");
        assert_eq!(&wav[8..12], b"WAVE");
        let sample_rate = u32::from_le_bytes([wav[24], wav[25], wav[26], wav[27]]);
        assert_eq!(sample_rate, 44100);
        let data_len = u32::from_le_bytes([wav[40], wav[41], wav[42], wav[43]]) as usize;
        assert!(data_len > 44_100, "debe haber alrededor de 1 segundo de PCM");
        assert_eq!(wav.len(), WAV_HEADER_BYTES + data_len);
    }
}
