use std::path::Path;
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use mp4ameta::{Data, FreeformIdent, Img, Tag};
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::traits::TagRepository;

pub struct Mp4Adapter;

impl TagRepository for Mp4Adapter {
    fn can_handle(&self, extension: &str) -> bool {
        let ext = extension.to_ascii_lowercase();
        ext == "m4a" || ext == "mp4" || ext == "aac"
    }

    fn read(&self, path: &Path) -> Result<AudioMetadata, String> {
        let tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::default());
        let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();

        let title = tag.title().map(|s| s.to_string());
        let artist = tag.artist().map(|s| s.to_string());
        let album = tag.album().map(|s| s.to_string());
        let album_artist = tag.album_artist().map(|s| s.to_string());
        let year = tag.year().and_then(|y| y.parse::<u32>().ok());
        let genre = tag.genre().map(|s| s.to_string());

        let (track_opt, total_opt) = tag.track();
        let track_number = track_opt.map(|t| t as u32);
        let total_tracks = total_opt.map(|tot| tot as u32);

        let comment = tag.comment().map(|s| s.to_string());
        let bpm = tag.bpm().map(|b| b as f32);

        // Extract initial key if present in freeform data
        let initial_key = tag.data().find_map(|(ident, d)| {
            let ident_str = format!("{:?}", ident);
            if ident_str.to_lowercase().contains("initialkey") {
                match d {
                    Data::Utf8(s) | Data::Utf16(s) => Some(s.clone()),
                    _ => None,
                }
            } else {
                None
            }
        });

        let mut has_cover = false;
        let mut cover_mime = None;
        let mut cover_base64 = None;

        if let Some((_ident, img)) = tag.images().next() {
            has_cover = true;
            cover_mime = Some(match img.fmt {
                mp4ameta::ImgFmt::Jpeg => "image/jpeg".to_string(),
                mp4ameta::ImgFmt::Png => "image/png".to_string(),
                _ => "image/jpeg".to_string(),
            });
            cover_base64 = Some(BASE64.encode(img.data));
        }

        Ok(AudioMetadata {
            path: path.to_string_lossy().to_string(),
            filename,
            format: "M4A".to_string(),
            title,
            artist,
            album,
            album_artist,
            year,
            genre,
            track_number,
            total_tracks,
            disc_number: None,
            comment,
            bpm,
            initial_key,
            duration_secs: None,
            bitrate_kbps: None,
            sample_rate: None,
            channels: None,
            has_cover,
            cover_mime,
            cover_base64,
        })
    }

    fn write(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String> {
        let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::default());

        if let Some(ref t) = update.title {
            tag.set_title(t);
        }
        if let Some(ref a) = update.artist {
            tag.set_artist(a);
        }
        if let Some(ref alb) = update.album {
            tag.set_album(alb);
        }
        if let Some(ref aa) = update.album_artist {
            tag.set_album_artist(aa);
        }
        if let Some(y) = update.year {
            tag.set_year(y.to_string());
        }
        if let Some(ref g) = update.genre {
            tag.set_genre(g);
        }
        if let Some(t) = update.track_number {
            let tot = update.total_tracks.map(|v| v as u16).unwrap_or(0);
            tag.set_track(t as u16, tot);
        }
        if let Some(ref c) = update.comment {
            tag.set_comment(c);
        }
        if let Some(bpm) = update.bpm {
            tag.set_bpm(bpm.round() as u16);
        }
        if let Some(ref key) = update.initial_key {
            tag.set_data(
                FreeformIdent::new_static("com.apple.iTunes", "initialkey"),
                Data::Utf8(key.clone()),
            );
        }
        if let Some(ref cover_b64) = update.cover_bytes_base64 {
            if cover_b64 == "REMOVE" {
                tag.remove_artworks();
            } else if let Ok(data) = BASE64.decode(cover_b64) {
                tag.remove_artworks();
                tag.add_artwork(Img::jpeg(data));
            }
        }

        tag.write_to_path(path).map_err(|e| e.to_string())
    }
}
