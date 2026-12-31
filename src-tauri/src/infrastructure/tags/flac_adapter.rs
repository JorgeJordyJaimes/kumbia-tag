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

        let energy_level = vorbis
            .and_then(|v| {
                v.get("ENERGYLEVEL")
                    .or_else(|| v.get("ENERGY_LEVEL"))
                    .or_else(|| v.get("ENERGY"))
            })
            .and_then(|v| v.first())
            .and_then(|s| crate::domain::metadata::parse_energy_level(s));

        let release_format = vorbis
            .and_then(|v| v.get("FORMATO").or_else(|| v.get("RELEASE_FORMAT")))
            .and_then(|v| v.first().cloned());

        let physical_side = vorbis
            .and_then(|v| v.get("LADO_FISICO").or_else(|| v.get("PHYSICAL_SIDE")).or_else(|| v.get("LADO")))
            .and_then(|v| v.first().cloned());

        let vocal_lead = vorbis
            .and_then(|v| v.get("VOZ").or_else(|| v.get("VOCAL_LEAD")))
            .and_then(|v| v.first().cloned());

        let real_composer = vorbis
            .and_then(|v| v.get("COMPOSITOR_REAL").or_else(|| v.get("REAL_COMPOSER")))
            .and_then(|v| v.first().cloned());

        let support_credit = vorbis
            .and_then(|v| v.get("CREDITO_SOPORTE").or_else(|| v.get("SUPPORT_CREDIT")))
            .and_then(|v| v.first().cloned());

        let is_compilation = vorbis
            .and_then(|v| v.get("ES_RECOPILATORIO").or_else(|| v.get("COMPILATION")))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let is_various_artists = vorbis
            .and_then(|v| v.get("ES_VARIOS_ARTISTAS"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let is_split_release = vorbis
            .and_then(|v| v.get("ES_DISCO_SPLIT"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let is_reissue = vorbis
            .and_then(|v| v.get("ES_REEDICION"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let original_release_catalog = vorbis
            .and_then(|v| v.get("ALBUM_ORIGINAL_CATALOGO"))
            .and_then(|v| v.first().cloned());

        let is_medley = vorbis
            .and_then(|v| v.get("ES_MOSAICO"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let is_45_only = vorbis
            .and_then(|v| v.get("SOLO_EN_45"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let is_included_in_lp = vorbis
            .and_then(|v| v.get("INCLUIDO_EN_LP"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let is_extracted_from_lp = vorbis
            .and_then(|v| v.get("EXTRAIDO_DE_LP"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let related_lp_catalog = vorbis
            .and_then(|v| v.get("LP_RELACIONADO"))
            .and_then(|v| v.first().cloned());

        let is_unreleased_recording = vorbis
            .and_then(|v| v.get("ES_GRABACION_INEDITA"))
            .and_then(|v| v.first())
            .map(|s| s.eq_ignore_ascii_case("SI") || s == "1" || s.eq_ignore_ascii_case("true"));

        let origin_45_catalog = vorbis
            .and_then(|v| v.get("SINGLE_ORIGEN_CATALOGO"))
            .and_then(|v| v.first().cloned());

        let agent_notes = vorbis
            .and_then(|v| v.get("NOTA_PARA_EL_AGENTE"))
            .and_then(|v| v.first().cloned());

        let rating = vorbis
            .and_then(|v| {
                v.get("RATING")
                    .and_then(|r| r.first())
                    .and_then(|s| crate::domain::metadata::parse_rating_text(s, false))
                    .or_else(|| {
                        v.get("FMPS_RATING")
                            .and_then(|r| r.first())
                            .and_then(|s| crate::domain::metadata::parse_rating_text(s, true))
                    })
            });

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
            energy_level,
            rating,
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
            file_size_bytes: std::fs::metadata(path).ok().map(|m| m.len()),
            release_format,
            physical_side,
            vocal_lead,
            real_composer,
            support_credit,
            is_compilation,
            is_various_artists,
            is_split_release,
            is_reissue,
            original_release_catalog,
            is_medley,
            is_45_only,
            is_included_in_lp,
            is_extracted_from_lp,
            related_lp_catalog,
            is_unreleased_recording,
            origin_45_catalog,
            agent_notes,
        })
    }

    fn write(&self, path: &Path, update: &MetadataUpdate) -> Result<(), String> {
        let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());
        {
            let vorbis = tag.vorbis_comments_mut();

            if let Some(ref t) = update.title {
                if t.trim().is_empty() { vorbis.remove("TITLE"); } else { vorbis.set_title(vec![t.clone()]); }
            }
            if let Some(ref a) = update.artist {
                if a.trim().is_empty() { vorbis.remove("ARTIST"); } else { vorbis.set_artist(vec![a.clone()]); }
            }
            if let Some(ref alb) = update.album {
                if alb.trim().is_empty() { vorbis.remove("ALBUM"); } else { vorbis.set_album(vec![alb.clone()]); }
            }
            if let Some(ref aa) = update.album_artist {
                if aa.trim().is_empty() { vorbis.remove("ALBUMARTIST"); } else { vorbis.set("ALBUMARTIST", vec![aa.clone()]); }
            }
            if let Some(y) = update.year {
                if y == 0 { vorbis.remove("DATE"); vorbis.remove("YEAR"); } else { vorbis.set("DATE", vec![y.to_string()]); }
            }
            if let Some(ref g) = update.genre {
                if g.trim().is_empty() { vorbis.remove("GENRE"); } else { vorbis.set_genre(vec![g.clone()]); }
            }
            if let Some(t) = update.track_number {
                if t == 0 { vorbis.remove("TRACKNUMBER"); } else { vorbis.set_track(t); }
            }
            if let Some(tot) = update.total_tracks {
                if tot == 0 { vorbis.remove("TRACKTOTAL"); vorbis.remove("TOTALTRACKS"); } else { vorbis.set_total_tracks(tot); }
            }
            if let Some(d) = update.disc_number {
                if d == 0 { vorbis.remove("DISCNUMBER"); } else { vorbis.set("DISCNUMBER", vec![d.to_string()]); }
            }
            if let Some(td) = update.total_discs {
                if td == 0 { vorbis.remove("DISCTOTAL"); } else { vorbis.set("DISCTOTAL", vec![td.to_string()]); }
            }
            if let Some(ref c) = update.comment {
                if c.trim().is_empty() { vorbis.remove("COMMENT"); vorbis.remove("DESCRIPTION"); } else { vorbis.set("COMMENT", vec![c.clone()]); }
            }
            if let Some(ref cat) = update.catalog_number {
                if cat.trim().is_empty() { vorbis.remove("CATALOGNUMBER"); } else { vorbis.set("CATALOGNUMBER", vec![cat.clone()]); }
            }
            if let Some(ref comp) = update.composer {
                if comp.trim().is_empty() { vorbis.remove("COMPOSER"); } else { vorbis.set("COMPOSER", vec![comp.clone()]); }
            }
            if let Some(ref cond) = update.conductor {
                if cond.trim().is_empty() { vorbis.remove("CONDUCTOR"); } else { vorbis.set("CONDUCTOR", vec![cond.clone()]); }
            }
            if let Some(ref publ) = update.publisher {
                if publ.trim().is_empty() { vorbis.remove("ORGANIZATION"); } else { vorbis.set("ORGANIZATION", vec![publ.clone()]); }
            }
            if let Some(bpm) = update.bpm {
                if bpm <= 0.0 { vorbis.remove("BPM"); } else { vorbis.set("BPM", vec![format!("{:.1}", bpm)]); }
            }
            if let Some(ref key) = update.initial_key {
                if key.trim().is_empty() { vorbis.remove("INITIALKEY"); } else { vorbis.set("INITIALKEY", vec![key.clone()]); }
            }
            if let Some(energy) = update.energy_level {
                vorbis.remove("ENERGYLEVEL");
                vorbis.remove("ENERGY_LEVEL");
                vorbis.remove("ENERGY");
                if energy > 0 {
                    vorbis.set("ENERGYLEVEL", vec![energy.clamp(1, 10).to_string()]);
                }
            }
            if let Some(stars) = update.rating {
                vorbis.remove("RATING");
                vorbis.remove("FMPS_RATING");
                if let Some(text) = crate::domain::metadata::format_rating_text(stars) {
                    vorbis.set("RATING", vec![text]);
                }
            }
            if let Some(ref l) = update.lyrics {
                let lrc_path = path.with_extension("lrc");
                if l.trim().is_empty() {
                    vorbis.remove("LYRICS");
                    vorbis.remove("UNSYNCED LYRICS");
                    if lrc_path.exists() {
                        let _ = std::fs::remove_file(&lrc_path);
                    }
                } else {
                    vorbis.set("LYRICS", vec![l.clone()]);
                }
            }

            // Phonographic Cataloging fields (Kumbia Sound)
            if let Some(ref v) = update.release_format {
                if !v.trim().is_empty() { vorbis.set("FORMATO", vec![v.trim().to_string()]); } else { vorbis.remove("FORMATO"); }
            }
            if let Some(ref v) = update.physical_side {
                if !v.trim().is_empty() { vorbis.set("LADO_FISICO", vec![v.trim().to_string()]); } else { vorbis.remove("LADO_FISICO"); }
            }
            if let Some(ref v) = update.vocal_lead {
                if !v.trim().is_empty() { vorbis.set("VOZ", vec![v.trim().to_string()]); } else { vorbis.remove("VOZ"); }
            }
            if let Some(ref v) = update.real_composer {
                if !v.trim().is_empty() { vorbis.set("COMPOSITOR_REAL", vec![v.trim().to_string()]); } else { vorbis.remove("COMPOSITOR_REAL"); }
            }
            if let Some(ref v) = update.support_credit {
                if !v.trim().is_empty() { vorbis.set("CREDITO_SOPORTE", vec![v.trim().to_string()]); } else { vorbis.remove("CREDITO_SOPORTE"); }
            }
            if let Some(b) = update.is_compilation {
                if b { vorbis.set("ES_RECOPILATORIO", vec!["SI".to_string()]); } else { vorbis.remove("ES_RECOPILATORIO"); }
            }
            if let Some(b) = update.is_various_artists {
                if b { vorbis.set("ES_VARIOS_ARTISTAS", vec!["SI".to_string()]); } else { vorbis.remove("ES_VARIOS_ARTISTAS"); }
            }
            if let Some(b) = update.is_split_release {
                if b { vorbis.set("ES_DISCO_SPLIT", vec!["SI".to_string()]); } else { vorbis.remove("ES_DISCO_SPLIT"); }
            }
            if let Some(b) = update.is_reissue {
                if b { vorbis.set("ES_REEDICION", vec!["SI".to_string()]); } else { vorbis.remove("ES_REEDICION"); }
            }
            if let Some(ref v) = update.original_release_catalog {
                if !v.trim().is_empty() { vorbis.set("ALBUM_ORIGINAL_CATALOGO", vec![v.trim().to_string()]); } else { vorbis.remove("ALBUM_ORIGINAL_CATALOGO"); }
            }
            if let Some(b) = update.is_medley {
                if b { vorbis.set("ES_MOSAICO", vec!["SI".to_string()]); } else { vorbis.remove("ES_MOSAICO"); }
            }
            if let Some(b) = update.is_45_only {
                if b { vorbis.set("SOLO_EN_45", vec!["SI".to_string()]); } else { vorbis.remove("SOLO_EN_45"); }
            }
            if let Some(b) = update.is_included_in_lp {
                if b { vorbis.set("INCLUIDO_EN_LP", vec!["SI".to_string()]); } else { vorbis.remove("INCLUIDO_EN_LP"); }
            }
            if let Some(b) = update.is_extracted_from_lp {
                if b { vorbis.set("EXTRAIDO_DE_LP", vec!["SI".to_string()]); } else { vorbis.remove("EXTRAIDO_DE_LP"); }
            }
            if let Some(ref v) = update.related_lp_catalog {
                if !v.trim().is_empty() { vorbis.set("LP_RELACIONADO", vec![v.trim().to_string()]); } else { vorbis.remove("LP_RELACIONADO"); }
            }
            if let Some(b) = update.is_unreleased_recording {
                if b { vorbis.set("ES_GRABACION_INEDITA", vec!["SI".to_string()]); } else { vorbis.remove("ES_GRABACION_INEDITA"); }
            }
            if let Some(ref v) = update.origin_45_catalog {
                if !v.trim().is_empty() { vorbis.set("SINGLE_ORIGEN_CATALOGO", vec![v.trim().to_string()]); } else { vorbis.remove("SINGLE_ORIGEN_CATALOGO"); }
            }
            if let Some(ref v) = update.agent_notes {
                if !v.trim().is_empty() { vorbis.set("NOTA_PARA_EL_AGENTE", vec![v.trim().to_string()]); } else { vorbis.remove("NOTA_PARA_EL_AGENTE"); }
            }
        }

        if let Some(ref cover_b64) = update.cover_bytes_base64 {
            if cover_b64 == "REMOVE" {
                tag.remove_blocks(BlockType::Picture);
            } else {
                let (data, mime) = super::decode_image_data(cover_b64)?;
                tag.remove_blocks(BlockType::Picture);
                tag.add_picture(mime.clone(), metaflac::block::PictureType::CoverFront, data.clone());
            }
        }

        tag.write_to_path(path).map_err(|e| e.to_string())
    }

    fn read_cover_base64(&self, path: &Path) -> Result<Option<String>, String> {
        let tag = Tag::read_from_path(path).map_err(|e| e.to_string())?;
        if let Some(pic) = tag.pictures().next() {
            if pic.data.len() > crate::infrastructure::fs::MAX_COVER_BYTES {
                return Err(format!(
                    "La carátula supera el máximo de {} MB",
                    crate::infrastructure::fs::MAX_COVER_BYTES / (1024 * 1024)
                ));
            }
            return Ok(Some(BASE64.encode(&pic.data)));
        }
        Ok(None)
    }
}
