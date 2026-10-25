use std::path::Path;
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use metaflac::{BlockType, Tag};
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::traits::TagRepository;

pub struct FlacAdapter;

impl TagRepository for FlacAdapter {
    fn can_handle(&self, extension: &str) -> bool {
        extension.eq_ignore_ascii_case("flac")
    }

    fn read(&self, path: &Path) -> Result<AudioMetadata, String> {
        let tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());
        let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();
        let vorbis = tag.vorbis_comments();

        let title = vorbis.and_then(|v| v.get("TITLE")).and_then(|v| v.first().cloned());
        let artist = vorbis.and_then(|v| v.get("ARTIST")).and_then(|v| v.first().cloned());
        let album = vorbis.and_then(|v| v.get("ALBUM")).and_then(|v| v.first().cloned());
        let album_artist = vorbis.and_then(|v| v.get("ALBUMARTIST")).and_then(|v| v.first().cloned());
        let year = vorbis.and_then(|v| v.get("DATE").or_else(|| v.get("YEAR")))
            .and_then(|v| v.first())
            .and_then(|s| s.chars().take(4).collect::<String>().parse::<u32>().ok());
        let genre = vorbis.and_then(|v| v.get("GENRE")).and_then(|v| v.first().cloned());
        let track_number = vorbis.and_then(|v| v.get("TRACKNUMBER"))
            .and_then(|v| v.first())
            .and_then(|s| s.parse::<u32>().ok());
        let total_tracks = vorbis.and_then(|v| v.get("TRACKTOTAL").or_else(|| v.get("TOTALTRACKS")))
            .and_then(|v| v.first())
            .and_then(|s| s.parse::<u32>().ok());
        let disc_number = vorbis.and_then(|v| v.get("DISCNUMBER"))
            .and_then(|v| v.first())
            .and_then(|s| s.parse::<u32>().ok());
        let total_discs = vorbis.and_then(|v| v.get("DISCTOTAL").or_else(|| v.get("TOTALDISCS")))
            .and_then(|v| v.first())
            .and_then(|s| s.parse::<u32>().ok());
        let comment = vorbis.and_then(|v| v.get("COMMENT").or_else(|| v.get("DESCRIPTION")))
            .and_then(|v| v.first().cloned());

        let catalog_number = vorbis
            .and_then(|v| {
                v.get("CATALOGNUMBER")
                    .or_else(|| v.get("CATALOG_NUMBER"))
                    .or_else(|| v.get("CATALOG NUMBER"))
                    .or_else(|| v.get("LABELNO"))
            })
            .and_then(|v| v.first().cloned());

        let composer = vorbis.and_then(|v| v.get("COMPOSER")).and_then(|v| v.first().cloned());
        let conductor = vorbis.and_then(|v| v.get("CONDUCTOR")).and_then(|v| v.first().cloned());
        let publisher = vorbis
            .and_then(|v| v.get("ORGANIZATION").or_else(|| v.get("LABEL")).or_else(|| v.get("PUBLISHER")))
            .and_then(|v| v.first().cloned());

        let bpm = vorbis.and_then(|v| v.get("BPM"))
            .and_then(|v| v.first())
            .and_then(|s| s.parse::<f32>().ok());

        let initial_key = vorbis.and_then(|v| v.get("INITIALKEY").or_else(|| v.get("KEY")))
            .and_then(|v| v.first().cloned());

        let mut has_cover = false;
        let mut cover_mime = None;

        if let Some(pic) = tag.pictures().next() {
            has_cover = true;
            cover_mime = Some(pic.mime_type.clone());
        }

        let mut lyrics = vorbis
            .and_then(|v| v.get("LYRICS").or_else(|| v.get("UNSYNCEDLYRICS")))
            .and_then(|v| v.first().cloned());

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
            format: "FLAC".to_string(),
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
            duration_secs: tag.get_streaminfo().and_then(|info| {
                if info.sample_rate > 0 {
                    Some(info.total_samples as f64 / info.sample_rate as f64)
                } else {
                    None
                }
            }),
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
        let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());
        {
            let vorbis = tag.vorbis_comments_mut();

            if let Some(ref t) = update.title {
                vorbis.set_title(vec![t.clone()]);
            }
            if let Some(ref a) = update.artist {
                vorbis.set_artist(vec![a.clone()]);
            }
            if let Some(ref alb) = update.album {
                vorbis.set_album(vec![alb.clone()]);
            }
            if let Some(ref aa) = update.album_artist {
                vorbis.set("ALBUMARTIST", vec![aa.clone()]);
            }
            if let Some(y) = update.year {
                vorbis.set("DATE", vec![y.to_string()]);
            }
            if let Some(ref g) = update.genre {
                vorbis.set_genre(vec![g.clone()]);
            }
            if let Some(t) = update.track_number {
                vorbis.set_track(t);
            }
            if let Some(tot) = update.total_tracks {
                vorbis.set_total_tracks(tot);
            }
            if let Some(d) = update.disc_number {
                vorbis.set("DISCNUMBER", vec![d.to_string()]);
            }
            if let Some(td) = update.total_discs {
                vorbis.set("DISCTOTAL", vec![td.to_string()]);
            }
            if let Some(ref c) = update.comment {
                vorbis.set("COMMENT", vec![c.clone()]);
            }
            if let Some(ref cat) = update.catalog_number {
                vorbis.set("CATALOGNUMBER", vec![cat.clone()]);
            }
            if let Some(ref comp) = update.composer {
                vorbis.set("COMPOSER", vec![comp.clone()]);
            }
            if let Some(ref cond) = update.conductor {
                vorbis.set("CONDUCTOR", vec![cond.clone()]);
            }
            if let Some(ref publ) = update.publisher {
                vorbis.set("ORGANIZATION", vec![publ.clone()]);
            }
            if let Some(bpm) = update.bpm {
                vorbis.set("BPM", vec![format!("{:.1}", bpm)]);
            }
            if let Some(ref key) = update.initial_key {
                vorbis.set("INITIALKEY", vec![key.clone()]);
            }
            if let Some(ref l) = update.lyrics {
                vorbis.set("LYRICS", vec![l.clone()]);
                let lrc_path = path.with_extension("lrc");
                let _ = std::fs::write(&lrc_path, l);
            }
        }

        if let Some(ref cover_b64) = update.cover_bytes_base64 {
            if cover_b64 == "REMOVE" {
                tag.remove_blocks(BlockType::Picture);
                if let Some(parent) = path.parent() {
                    let _ = std::fs::remove_file(parent.join("cover.jpg"));
                    let _ = std::fs::remove_file(parent.join("folder.jpg"));
                    let _ = std::fs::remove_file(parent.join("cover.png"));
                    let _ = std::fs::remove_file(parent.join("folder.png"));
                }
            } else {
                let (data, mime) = super::decode_image_data(cover_b64)?;
                tag.remove_blocks(BlockType::Picture);
                tag.add_picture(mime.clone(), metaflac::block::PictureType::CoverFront, data.clone());
                if let Some(parent) = path.parent() {
                    let ext = if mime == "image/png" { "png" } else { "jpg" };
                    let cover_path = parent.join(format!("cover.{}", ext));
                    let folder_path = parent.join(format!("folder.{}", ext));
                    let _ = std::fs::write(&cover_path, &data);
                    let _ = std::fs::write(&folder_path, &data);
                }
            }
        }

        tag.write_to_path(path).map_err(|e| e.to_string())
    }

    fn read_cover_base64(&self, path: &Path) -> Result<Option<String>, String> {
        let tag = Tag::read_from_path(path).map_err(|e| e.to_string())?;
        if let Some(pic) = tag.pictures().next() {
            return Ok(Some(BASE64.encode(&pic.data)));
        }
        Ok(None)
    }
}
