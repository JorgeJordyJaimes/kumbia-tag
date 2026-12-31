use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use id3::TagLike;
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::traits::TagRepository;

pub struct WmaAdapter;

const ASF_HEADER_OBJECT_GUID: [u8; 16] = [
    0x30, 0x26, 0xB2, 0x75, 0x8E, 0x66, 0xCF, 0x11, 0xA6, 0xD9, 0x00, 0xAA, 0x00, 0x62, 0xCE, 0x6C,
];

const ASF_FILE_PROPERTIES_OBJECT_GUID: [u8; 16] = [
    0xA1, 0xDC, 0xAB, 0x8C, 0x47, 0xA9, 0xCF, 0x11, 0x8E, 0xE4, 0x00, 0xC0, 0x0C, 0x20, 0x53, 0x65,
];

const ASF_CONTENT_DESCRIPTION_OBJECT_GUID: [u8; 16] = [
    0x33, 0x26, 0xB2, 0x75, 0x8E, 0x66, 0xCF, 0x11, 0xA6, 0xD9, 0x00, 0xAA, 0x00, 0x62, 0xCE, 0x6C,
];

const ASF_EXTENDED_CONTENT_DESCRIPTION_OBJECT_GUID: [u8; 16] = [
    0x40, 0xA4, 0xD0, 0xD2, 0x07, 0xE3, 0xD2, 0x11, 0x97, 0xF0, 0x00, 0xA0, 0xC9, 0x5E, 0xA8, 0x50,
];

fn decode_utf16le(bytes: &[u8]) -> String {
    let u16s: Vec<u16> = bytes
        .chunks_exact(2)
        .map(|chunk| u16::from_le_bytes([chunk[0], chunk[1]]))
        .collect();
    let s = String::from_utf16_lossy(&u16s);
    s.trim_end_matches('\0').trim().to_string()
}

impl TagRepository for WmaAdapter {
    fn can_handle(&self, extension: &str) -> bool {
        matches!(extension.to_ascii_lowercase().as_str(), "wma" | "asf")
    }

    fn read(&self, path: &Path) -> Result<AudioMetadata, String> {
        let filename = path
            .file_name()
            .map(|f| f.to_string_lossy().to_string())
            .unwrap_or_default();

        let mut file = File::open(path).map_err(|e| format!("Error al abrir archivo WMA: {}", e))?;
        let mut header_buf = [0u8; 30];
        let bytes_read = file.read(&mut header_buf).map_err(|e| e.to_string())?;

        // Fallback: Si no tiene cabecera ASF estándar, intentar ID3
        if bytes_read < 30 || header_buf[..16] != ASF_HEADER_OBJECT_GUID {
            if let Ok(tag) = id3::Tag::read_from_path(path) {
                return Ok(AudioMetadata {
                    path: path.to_string_lossy().to_string(),
                    filename,
                    format: "WMA".to_string(),
                    title: tag.title().map(|s| s.to_string()),
                    artist: tag.artist().map(|s| s.to_string()),
                    album: tag.album().map(|s| s.to_string()),
                    album_artist: tag.album_artist().map(|s| s.to_string()),
                    year: tag.year().map(|y| y as u32),
                    genre: tag.genre().map(|s| s.to_string()),
                    track_number: tag.track(),
                    total_tracks: tag.total_tracks(),
                    comment: tag.comments().next().map(|c| c.text.to_string()),
                    energy_level: tag.extended_texts().find_map(|t| {
                        if super::is_energy_tag_key(&t.description) {
                            crate::domain::metadata::parse_energy_level(&t.value)
                        } else {
                            None
                        }
                    }),
                    rating: super::read_id3_rating(&tag),
                    has_cover: tag.pictures().next().is_some(),
                    ..Default::default()
                });
            }

            return Ok(AudioMetadata {
                path: path.to_string_lossy().to_string(),
                filename,
                format: "WMA".to_string(),
                ..Default::default()
            });
        }

        let header_size = u64::from_le_bytes(header_buf[16..24].try_into().unwrap());
        let read_limit = std::cmp::min(header_size as usize, 10 * 1024 * 1024); // Máx 10MB para carátulas incrustadas
        let mut full_header = vec![0u8; read_limit];
        file.seek(SeekFrom::Start(0)).map_err(|e| e.to_string())?;
        file.read_exact(&mut full_header).map_err(|e| e.to_string())?;

        let mut title: Option<String> = None;
        let mut artist: Option<String> = None;
        let mut album: Option<String> = None;
        let mut album_artist: Option<String> = None;
        let mut year: Option<u32> = None;
        let mut genre: Option<String> = None;
        let mut track_number: Option<u32> = None;
        let mut comment: Option<String> = None;
        let mut composer: Option<String> = None;
        let mut publisher: Option<String> = None;
        let mut catalog_number: Option<String> = None;
        let mut bpm: Option<f32> = None;
        let mut initial_key: Option<String> = None;
        let mut energy_level: Option<u8> = None;
        let mut rating: Option<f32> = None;
        let mut duration_secs: Option<f64> = None;
        let mut bitrate_kbps: Option<u32> = None;
        let mut has_cover = false;
        let mut cover_base64: Option<String> = None;
        let mut lyrics: Option<String> = None;

        let mut offset = 30usize;
        while offset + 24 <= full_header.len() {
            let obj_guid = &full_header[offset..offset + 16];
            let obj_size = u64::from_le_bytes(full_header[offset + 16..offset + 24].try_into().unwrap()) as usize;
            if obj_size < 24 || offset + obj_size > full_header.len() {
                break;
            }

            let payload = &full_header[offset + 24..offset + obj_size];

            // 1. File Properties Object (Duración, Bitrate)
            if obj_guid == ASF_FILE_PROPERTIES_OBJECT_GUID && payload.len() >= 80 {
                let play_duration_raw = u64::from_le_bytes(payload[40..48].try_into().unwrap());
                duration_secs = Some((play_duration_raw as f64) / 10_000_000.0);

                let max_bitrate_raw = u32::from_le_bytes(payload[76..80].try_into().unwrap());
                if max_bitrate_raw > 0 {
                    bitrate_kbps = Some(max_bitrate_raw / 1000);
                }
            }

            // 2. Content Description Object (Título, Autor/Grupo, Comentario)
            if obj_guid == ASF_CONTENT_DESCRIPTION_OBJECT_GUID && payload.len() >= 10 {
                let title_len = u16::from_le_bytes(payload[0..2].try_into().unwrap()) as usize;
                let author_len = u16::from_le_bytes(payload[2..4].try_into().unwrap()) as usize;
                let copyright_len = u16::from_le_bytes(payload[4..6].try_into().unwrap()) as usize;
                let desc_len = u16::from_le_bytes(payload[6..8].try_into().unwrap()) as usize;
                let _rating_len = u16::from_le_bytes(payload[8..10].try_into().unwrap()) as usize;

                let mut pos = 10;
                if pos + title_len <= payload.len() {
                    let val = decode_utf16le(&payload[pos..pos + title_len]);
                    if !val.is_empty() {
                        title = Some(val);
                    }
                    pos += title_len;
                }
                if pos + author_len <= payload.len() {
                    let val = decode_utf16le(&payload[pos..pos + author_len]);
                    if !val.is_empty() {
                        artist = Some(val);
                    }
                    pos += author_len;
                }
                pos += copyright_len;
                if pos + desc_len <= payload.len() {
                    let val = decode_utf16le(&payload[pos..pos + desc_len]);
                    if !val.is_empty() {
                        comment = Some(val);
                    }
                }
            }

            // 3. Extended Content Description Object (Álbum, Cantante, Año, Género, Pista, Carátula)
            if obj_guid == ASF_EXTENDED_CONTENT_DESCRIPTION_OBJECT_GUID && payload.len() >= 2 {
                let count = u16::from_le_bytes(payload[0..2].try_into().unwrap()) as usize;
                let mut pos = 2;

                for _ in 0..count {
                    if pos + 2 > payload.len() {
                        break;
                    }
                    let name_len = u16::from_le_bytes(payload[pos..pos + 2].try_into().unwrap()) as usize;
                    pos += 2;
                    if pos + name_len > payload.len() {
                        break;
                    }
                    let name = decode_utf16le(&payload[pos..pos + name_len]).to_uppercase();
                    pos += name_len;

                    if pos + 4 > payload.len() {
                        break;
                    }
                    let val_type = u16::from_le_bytes(payload[pos..pos + 2].try_into().unwrap());
                    let val_len = u16::from_le_bytes(payload[pos + 2..pos + 4].try_into().unwrap()) as usize;
                    pos += 4;
                    if pos + val_len > payload.len() {
                        break;
                    }
                    let val_bytes = &payload[pos..pos + val_len];
                    pos += val_len;

                    match name.as_str() {
                        "WM/ALBUMTITLE" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    album = Some(s);
                                }
                            }
                        }
                        "WM/ALBUMARTIST" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    album_artist = Some(s);
                                }
                            }
                        }
                        "WM/YEAR" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if let Ok(y) = s.parse::<u32>() {
                                    year = Some(y);
                                }
                            } else if val_type == 3 && val_bytes.len() >= 4 {
                                year = Some(u32::from_le_bytes(val_bytes[..4].try_into().unwrap()));
                            }
                        }
                        "WM/GENRE" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    genre = Some(s);
                                }
                            }
                        }
                        "WM/TRACKNUMBER" | "WM/TRACK" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if let Ok(n) = s.parse::<u32>() {
                                    track_number = Some(n);
                                }
                            } else if val_type == 3 && val_bytes.len() >= 4 {
                                track_number = Some(u32::from_le_bytes(val_bytes[..4].try_into().unwrap()));
                            } else if val_type == 5 && val_bytes.len() >= 2 {
                                track_number = Some(u16::from_le_bytes(val_bytes[..2].try_into().unwrap()) as u32);
                            }
                        }
                        "WM/COMPOSER" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    composer = Some(s);
                                }
                            }
                        }
                        "WM/PUBLISHER" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    publisher = Some(s);
                                }
                            }
                        }
                        "WM/CATALOGNO" | "WM/CATALOGNUMBER" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    catalog_number = Some(s);
                                }
                            }
                        }
                        "WM/BEATSPERMINUTE" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if let Ok(b) = s.parse::<f32>() {
                                    bpm = Some(b);
                                }
                            } else if val_type == 3 && val_bytes.len() >= 4 {
                                bpm = Some(u32::from_le_bytes(val_bytes[..4].try_into().unwrap()) as f32);
                            }
                        }
                        "WM/INITIALKEY" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    initial_key = Some(s);
                                }
                            }
                        }
                        "WM/ENERGYLEVEL" | "ENERGYLEVEL" | "ENERGY_LEVEL" | "ENERGY" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                energy_level = crate::domain::metadata::parse_energy_level(&s);
                            } else if val_type == 3 && val_bytes.len() >= 4 {
                                let n = u32::from_le_bytes(val_bytes[..4].try_into().unwrap());
                                if (1..=10).contains(&n) {
                                    energy_level = Some(n as u8);
                                }
                            }
                        }
                        "WM/SHAREDUSERRATING" | "WM/RATING" | "SHAREDUSERRATING" => {
                            let numeric = match val_type {
                                3 if val_bytes.len() >= 4 => {
                                    Some(u32::from_le_bytes(val_bytes[..4].try_into().unwrap()))
                                }
                                5 if val_bytes.len() >= 2 => {
                                    Some(u16::from_le_bytes(val_bytes[..2].try_into().unwrap()) as u32)
                                }
                                0 => decode_utf16le(val_bytes).parse::<u32>().ok(),
                                _ => None,
                            };
                            if let Some(value) = numeric {
                                rating = if value == 0 {
                                    None
                                } else if value <= 12 {
                                    Some(1.0)
                                } else if value <= 37 {
                                    Some(2.0)
                                } else if value <= 62 {
                                    Some(3.0)
                                } else if value <= 87 {
                                    Some(4.0)
                                } else {
                                    Some(5.0)
                                };
                            }
                        }
                        "WM/LYRICS" | "WM/SUBTITLE" | "LYRICS" => {
                            if val_type == 0 {
                                let s = decode_utf16le(val_bytes);
                                if !s.is_empty() {
                                    lyrics = Some(s);
                                }
                            }
                        }
                        "WM/PICTURE" => {
                            // Estructura binaria de WM/Picture:
                            // byte 0: tipo de imagen
                            // bytes 1..5: tamaño en bytes (u32 LE)
                            // MIME string (UTF-16LE null-terminated)
                            // Desc string (UTF-16LE null-terminated)
                            // Datos binarios de la imagen
                            if val_type == 1 && val_bytes.len() >= 5 {
                                has_cover = true;
                                let data_len = u32::from_le_bytes(val_bytes[1..5].try_into().unwrap()) as usize;
                                let mut p = 5;
                                while p + 1 < val_bytes.len() && (val_bytes[p] != 0 || val_bytes[p + 1] != 0) {
                                    p += 2;
                                }
                                p += 2;
                                while p + 1 < val_bytes.len() && (val_bytes[p] != 0 || val_bytes[p + 1] != 0) {
                                    p += 2;
                                }
                                p += 2;

                                if p + data_len <= val_bytes.len() && data_len > 0 {
                                    cover_base64 = Some(BASE64.encode(&val_bytes[p..p + data_len]));
                                }
                            }
                        }
                        _ => {}
                    }
                }
            }

            offset += obj_size;
        }

        if lyrics.is_none() {
            let lrc_path = path.with_extension("lrc");
            if lrc_path.exists() {
                if let Ok(content) = std::fs::read_to_string(&lrc_path) {
                    lyrics = Some(content);
                }
            }
        }

        Ok(AudioMetadata {
            path: path.to_string_lossy().to_string(),
            filename,
            format: "WMA".to_string(),
            title,
            artist,
            album,
            album_artist,
            year,
            genre,
            track_number,
            comment,
            composer,
            publisher,
            catalog_number,
            bpm,
            initial_key,
            energy_level,
            rating,
            duration_secs,
            bitrate_kbps,
            has_cover,
            cover_base64,
            lyrics,
            file_size_bytes: std::fs::metadata(path).ok().map(|m| m.len()),
            ..Default::default()
        })
    }

    fn write(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String> {


        // Para archivos WMA con tags ID3 embebidos de respaldo
        if let Ok(mut tag) = id3::Tag::read_from_path(path) {
            if let Some(ref t) = update.title { tag.set_title(t); }
            if let Some(ref a) = update.artist { tag.set_artist(a); }
            if let Some(ref alb) = update.album { tag.set_album(alb); }
            if let Some(ref aa) = update.album_artist { tag.set_album_artist(aa); }
            if let Some(y) = update.year { tag.set_year(y as i32); }
            if let Some(ref g) = update.genre { tag.set_genre(g); }
            if let Some(bpm) = update.bpm { tag.set_text("TBPM", format!("{:.1}", bpm)); }
            if let Some(ref k) = update.initial_key { tag.set_text("TKEY", k); }
            if let Some(energy) = update.energy_level {
                super::write_id3_energy_level(&mut tag, energy);
            }
            if let Some(stars) = update.rating {
                super::write_id3_rating(&mut tag, stars);
            }
            if let Some(ref c) = update.comment { tag.set_text("COMM", c); }
            if let Some(ref l) = update.lyrics { tag.set_text("USLT", l); }
            if let Some(ref cat) = update.catalog_number { tag.set_text("TCAT", cat); }
            if let Some(ref cover_b64) = update.cover_bytes_base64 {
                if cover_b64 == "REMOVE" {
                    tag.remove_all_pictures();
                } else if let Ok((data, mime)) = super::decode_image_data(cover_b64) {
                    tag.remove_all_pictures();
                    let pic_frame = id3::frame::Frame::with_content(
                        "APIC",
                        id3::frame::Content::Picture(id3::frame::Picture {
                            mime_type: mime.clone(),
                            picture_type: id3::frame::PictureType::CoverFront,
                            description: String::new(),
                            data: data.clone(),
                        }),
                    ).set_encoding(Some(id3::Encoding::Latin1));
                    tag.add_frame(pic_frame);

                }
            }
            let _ = tag.write_to_path(path, id3::Version::Id3v23);
        }
        Ok(())
    }

    fn read_cover_base64(&self, path: &Path) -> Result<Option<String>, String> {
        let meta = self.read(path)?;
        Ok(meta.cover_base64)
    }
}
