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
        let mut energy_level = None;
        let mut catalog_number = None;
        let mut conductor = None;
        let mut publisher = None;

        let mut release_format = None;
        let mut physical_side = None;
        let mut vocal_lead = None;
        let mut real_composer = None;
        let mut support_credit = None;
        let mut is_compilation = None;
        let mut is_various_artists = None;
        let mut is_split_release = None;
        let mut is_reissue = None;
        let mut original_release_catalog = None;
        let mut is_medley = None;
        let mut is_45_only = None;
        let mut is_included_in_lp = None;
        let mut is_extracted_from_lp = None;
        let mut related_lp_catalog = None;
        let mut is_unreleased_recording = None;
        let mut origin_45_catalog = None;
        let mut agent_notes = None;
        let mut rating = None;

        for (ident, d) in tag.data() {
            let ident_str = format!("{:?}", ident).to_uppercase();
            if ident_str.contains("INITIALKEY") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    initial_key = Some(s.clone());
                }
            } else if ident_str.contains("ENERGYLEVEL") || ident_str.contains("ENERGY_LEVEL") || ident_str.contains("\"ENERGY\"") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    energy_level = crate::domain::metadata::parse_energy_level(s);
                }
            } else if ident_str.contains("CATALOGNUMBER") || ident_str.contains("CATALOG") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    catalog_number = Some(s.clone());
                }
            } else if ident_str.contains("CONDUCTOR") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    conductor = Some(s.clone());
                }
            } else if ident_str.contains("LABEL") || ident_str.contains("PUBLISHER") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    publisher = Some(s.clone());
                }
            } else if ident_str.contains("FORMATO") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { release_format = Some(s.clone()); }
            } else if ident_str.contains("LADO_FISICO") || ident_str.contains("PHYSICAL_SIDE") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { physical_side = Some(s.clone()); }
            } else if ident_str.contains("VOZ") || ident_str.contains("VOCAL_LEAD") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { vocal_lead = Some(s.clone()); }
            } else if ident_str.contains("COMPOSITOR_REAL") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { real_composer = Some(s.clone()); }
            } else if ident_str.contains("CREDITO_SOPORTE") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { support_credit = Some(s.clone()); }
            } else if ident_str.contains("ES_RECOPILATORIO") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_compilation = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("ES_VARIOS_ARTISTAS") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_various_artists = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("ES_DISCO_SPLIT") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_split_release = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("ES_REEDICION") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_reissue = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("ALBUM_ORIGINAL_CATALOGO") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { original_release_catalog = Some(s.clone()); }
            } else if ident_str.contains("ES_MOSAICO") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_medley = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("SOLO_EN_45") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_45_only = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("INCLUIDO_EN_LP") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_included_in_lp = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("EXTRAIDO_DE_LP") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_extracted_from_lp = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("LP_RELACIONADO") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { related_lp_catalog = Some(s.clone()); }
            } else if ident_str.contains("ES_GRABACION_INEDITA") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { is_unreleased_recording = Some(s.eq_ignore_ascii_case("SI") || s == "1"); }
            } else if ident_str.contains("SINGLE_ORIGEN_CATALOGO") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { origin_45_catalog = Some(s.clone()); }
            } else if ident_str.contains("NOTA_PARA_EL_AGENTE") {
                if let Data::Utf8(s) | Data::Utf16(s) = d { agent_notes = Some(s.clone()); }
            } else if ident_str.contains("RATING") {
                if let Data::Utf8(s) | Data::Utf16(s) = d {
                    rating = crate::domain::metadata::parse_rating_text(s, false);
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
            energy_level,
            rating,
            duration_secs: Some(tag.duration().as_secs_f64()),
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
        if let Some(energy) = update.energy_level {
            let ident = FreeformIdent::new_static("com.apple.iTunes", "EnergyLevel");
            if energy == 0 {
                tag.remove_data_of(&ident);
            } else {
                tag.set_data(ident, Data::Utf8(energy.clamp(1, 10).to_string()));
            }
        }
        if let Some(stars) = update.rating {
            let ident = FreeformIdent::new_static("com.apple.iTunes", "RATING");
            match crate::domain::metadata::format_rating_text(stars) {
                Some(text) => tag.set_data(ident, Data::Utf8(text)),
                None => tag.remove_data_of(&ident),
            }
        }
        if let Some(ref cover_b64) = update.cover_bytes_base64 {
            if cover_b64 == "REMOVE" {
                tag.remove_artworks();
            } else {
                let (data, mime) = super::decode_image_data(cover_b64)?;
                tag.remove_artworks();
                if mime == "image/png" {
                    tag.add_artwork(Img::png(data.clone()));
                } else {
                    tag.add_artwork(Img::jpeg(data.clone()));
                }
            }
        }
        if let Some(ref l) = update.lyrics {
            let lrc_path = path.with_extension("lrc");
            if l.trim().is_empty() {
                tag.remove_lyrics();
                if lrc_path.exists() {
                    let _ = std::fs::remove_file(&lrc_path);
                }
            } else {
                tag.set_lyrics(l);
            }
        }

        // Phonographic Cataloging fields (Kumbia Sound)
        write_freeform(&mut tag, "FORMATO", &update.release_format);
        write_freeform(&mut tag, "LADO_FISICO", &update.physical_side);
        write_freeform(&mut tag, "VOZ", &update.vocal_lead);
        write_freeform(&mut tag, "COMPOSITOR_REAL", &update.real_composer);
        write_freeform(&mut tag, "CREDITO_SOPORTE", &update.support_credit);
        write_freeform_bool(&mut tag, "ES_RECOPILATORIO", update.is_compilation);
        write_freeform_bool(&mut tag, "ES_VARIOS_ARTISTAS", update.is_various_artists);
        write_freeform_bool(&mut tag, "ES_DISCO_SPLIT", update.is_split_release);
        write_freeform_bool(&mut tag, "ES_REEDICION", update.is_reissue);
        write_freeform(&mut tag, "ALBUM_ORIGINAL_CATALOGO", &update.original_release_catalog);
        write_freeform_bool(&mut tag, "ES_MOSAICO", update.is_medley);
        write_freeform_bool(&mut tag, "SOLO_EN_45", update.is_45_only);
        write_freeform_bool(&mut tag, "INCLUIDO_EN_LP", update.is_included_in_lp);
        write_freeform_bool(&mut tag, "EXTRAIDO_DE_LP", update.is_extracted_from_lp);
        write_freeform(&mut tag, "LP_RELACIONADO", &update.related_lp_catalog);
        write_freeform_bool(&mut tag, "ES_GRABACION_INEDITA", update.is_unreleased_recording);
        write_freeform(&mut tag, "SINGLE_ORIGEN_CATALOGO", &update.origin_45_catalog);
        write_freeform(&mut tag, "NOTA_PARA_EL_AGENTE", &update.agent_notes);

        tag.write_to_path(path).map_err(|e| e.to_string())
    }

    fn read_cover_base64(&self, path: &Path) -> Result<Option<String>, String> {
        let tag = Tag::read_from_path(path).map_err(|e| e.to_string())?;
        if let Some((_ident, img)) = tag.images().next() {
            if img.data.len() > crate::infrastructure::fs::MAX_COVER_BYTES {
                return Err(format!(
                    "La carátula supera el máximo de {} MB",
                    crate::infrastructure::fs::MAX_COVER_BYTES / (1024 * 1024)
                ));
            }
            return Ok(Some(BASE64.encode(img.data)));
        }
        Ok(None)
    }
}

fn write_freeform(tag: &mut Tag, name: &'static str, val: &Option<String>) {
    if let Some(ref v) = val {
        let trimmed = v.trim();
        if !trimmed.is_empty() {
            tag.set_data(FreeformIdent::new_static("com.apple.iTunes", name), Data::Utf8(trimmed.to_string()));
        }
    }
}

fn write_freeform_bool(tag: &mut Tag, name: &'static str, val: Option<bool>) {
    if let Some(b) = val {
        if b {
            tag.set_data(FreeformIdent::new_static("com.apple.iTunes", name), Data::Utf8("SI".to_string()));
        }
    }
}
