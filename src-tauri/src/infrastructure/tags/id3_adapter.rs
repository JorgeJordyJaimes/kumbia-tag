use std::path::Path;
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use id3::{Tag, TagLike, Version};
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::traits::TagRepository;

pub struct Id3Adapter;

impl TagRepository for Id3Adapter {
    fn can_handle(&self, extension: &str) -> bool {
        extension.eq_ignore_ascii_case("mp3")
    }

    fn read(&self, path: &Path) -> Result<AudioMetadata, String> {
        let tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());
        let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();

        let title = tag.title().map(|s| s.to_string());
        let artist = tag.artist().map(|s| s.to_string());
        let album = tag.album().map(|s| s.to_string());
        let album_artist = tag.album_artist().map(|s| s.to_string());
        let year = tag.year().map(|y| y as u32).or_else(|| {
            tag.date_recorded().map(|d| d.year as u32)
        });
        let genre = tag.genre().map(|s| s.to_string());
        let track_number = tag.track();
        let total_tracks = tag.total_tracks();
        let disc_number = tag.disc();
        let comment = tag.comments().next().map(|c| c.text.to_string());

        // Extract DJ specific tags: TBPM and TKEY
        let bpm = tag.get("TBPM")
            .and_then(|f| f.content().text())
            .and_then(|t| t.trim().parse::<f32>().ok());

        let initial_key = tag.get("TKEY")
            .and_then(|f| f.content().text())
            .map(|t| t.trim().to_string());

        let mut has_cover = false;
        let mut cover_mime = None;
        let mut cover_base64 = None;

        if let Some(pic) = tag.pictures().next() {
            has_cover = true;
            cover_mime = Some(pic.mime_type.clone());
            cover_base64 = Some(BASE64.encode(&pic.data));
        }

        Ok(AudioMetadata {
            path: path.to_string_lossy().to_string(),
            filename,
            format: "MP3".to_string(),
            title,
            artist,
            album,
            album_artist,
            year,
            genre,
            track_number,
            total_tracks,
            disc_number,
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
        let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());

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
            tag.set_year(y as i32);
        }
        if let Some(ref g) = update.genre {
            tag.set_genre(g);
        }
        if let Some(t) = update.track_number {
            tag.set_track(t);
        }
        if let Some(tot) = update.total_tracks {
            tag.set_total_tracks(tot);
        }
        if let Some(ref c) = update.comment {
            tag.add_frame(id3::frame::Comment {
                lang: "eng".to_string(),
                description: "".to_string(),
                text: c.clone(),
            });
        }
        if let Some(bpm) = update.bpm {
            tag.set_text("TBPM", format!("{:.1}", bpm));
        }
        if let Some(ref key) = update.initial_key {
            tag.set_text("TKEY", key);
        }
        if let Some(ref cover_b64) = update.cover_bytes_base64 {
            if cover_b64 == "REMOVE" {
                tag.remove_all_pictures();
            } else if let Ok(data) = BASE64.decode(cover_b64) {
                tag.remove_all_pictures();
                tag.add_frame(id3::frame::Picture {
                    mime_type: "image/jpeg".to_string(),
                    picture_type: id3::frame::PictureType::CoverFront,
                    description: "Cover".to_string(),
                    data,
                });
            }
        }

        tag.write_to_path(path, Version::Id3v24).map_err(|e| e.to_string())
    }
}
