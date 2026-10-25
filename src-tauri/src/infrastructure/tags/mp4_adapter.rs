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

        let (disc_opt, total_disc_opt) = tag.disc();
        let disc_number = disc_opt.map(|d| d as u32);
        let total_discs = total_disc_opt.map(|td| td as u32);

        let comment = tag.comment().map(|s| s.to_string());
        let composer = tag.composer().map(|s| s.to_string());
        let bpm = tag.bpm().map(|b| b as f32);

        // Extract freeform fields
        let mut initial_key = None;
        let mut catalog_number = None;
        let mut conductor = None;
        let mut publisher = None;

        for (ident, d) in tag.data() {
            let ident_str = format!("{:?}", ident).to_lowercase();
            if ident_str.contains("initialkey") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    initial_key = Some(s.clone());
                }
            } else if ident_str.contains("catalognumber") || ident_str.contains("catalog") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    catalog_number = Some(s.clone());
                }
            } else if ident_str.contains("conductor") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    conductor = Some(s.clone());
                }
            } else if ident_str.contains("label") || ident_str.contains("publisher") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    publisher = Some(s.clone());
                }
            }
        }

        let mut has_cover = false;
        let mut cover_mime = None;

        if let Some((_ident, img)) = tag.images().next() {
            has_cover = true;
            cover_mime = Some(match img.fmt {
                mp4ameta::ImgFmt::Jpeg => "image/jpeg".to_string(),
                mp4ameta::ImgFmt::Png => "image/png".to_string(),
                _ => "image/jpeg".to_string(),
            });
        }

        let mut lyrics = tag.lyrics().map(|s| s.to_string());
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
            format: "M4A".to_string(),
            title,
            artist,
            album,
            album_artist,
            year,
            genre,
            track_number,
            total_tracks,
            disc_number,
            total_discs,
            comment,
            catalog_number,
            composer,
            conductor,
            publisher,
            bpm,
            initial_key,
            duration_secs: Some(tag.duration().as_secs_f64()),
            bitrate_kbps: None,
            sample_rate: None,
            channels: None,
            has_cover,
            cover_mime,
            cover_base64: None,
            has_lyrics: lyrics.as_ref().map_or(false, |l| !l.trim().is_empty()),
            lyrics,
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
        if let Some(d) = update.disc_number {
            let td = update.total_discs.map(|v| v as u16).unwrap_or(0);
            tag.set_disc(d as u16, td);
        }
        if let Some(ref c) = update.comment {
            tag.set_comment(c);
        }
        if let Some(ref comp) = update.composer {
            tag.set_composer(comp);
        }
        if let Some(ref cat) = update.catalog_number {
            tag.set_data(
                FreeformIdent::new_static("com.apple.iTunes", "CATALOGNUMBER"),
                Data::Utf8(cat.clone()),
            );
        }
        if let Some(ref cond) = update.conductor {
            tag.set_data(
                FreeformIdent::new_static("com.apple.iTunes", "CONDUCTOR"),
                Data::Utf8(cond.clone()),
            );
        }
        if let Some(ref publ) = update.publisher {
            tag.set_data(
                FreeformIdent::new_static("com.apple.iTunes", "LABEL"),
                Data::Utf8(publ.clone()),
            );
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
                if let Some(parent) = path.parent() {
                    let _ = std::fs::remove_file(parent.join("cover.jpg"));
                    let _ = std::fs::remove_file(parent.join("folder.jpg"));
                    let _ = std::fs::remove_file(parent.join("cover.png"));
                    let _ = std::fs::remove_file(parent.join("folder.png"));
                }
            } else {
                let (data, mime) = super::decode_image_data(cover_b64)?;
                tag.remove_artworks();
                if mime == "image/png" {
                    tag.add_artwork(Img::png(data.clone()));
                } else {
                    tag.add_artwork(Img::jpeg(data.clone()));
                }
                if let Some(parent) = path.parent() {
                    let ext = if mime == "image/png" { "png" } else { "jpg" };
                    let cover_path = parent.join(format!("cover.{}", ext));
                    let folder_path = parent.join(format!("folder.{}", ext));
                    let _ = std::fs::write(&cover_path, &data);
                    let _ = std::fs::write(&folder_path, &data);
                }
            }
        }
        if let Some(ref l) = update.lyrics {
            tag.set_lyrics(l);
            let lrc_path = path.with_extension("lrc");
            let _ = std::fs::write(&lrc_path, l);
        }

        tag.write_to_path(path).map_err(|e| e.to_string())
    }

    fn read_cover_base64(&self, path: &Path) -> Result<Option<String>, String> {
        let tag = Tag::read_from_path(path).map_err(|e| e.to_string())?;
        if let Some((_ident, img)) = tag.images().next() {
            return Ok(Some(BASE64.encode(img.data)));
        }
        Ok(None)
    }
}
