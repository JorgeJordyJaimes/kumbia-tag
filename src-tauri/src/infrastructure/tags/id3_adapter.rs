use std::path::Path;
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use id3::{Encoding, Tag, TagLike, Version};
use id3::frame::{Content, Frame, Picture, PictureType};
use crate::domain::metadata::{AudioMetadata, MetadataUpdate};
use crate::domain::traits::TagRepository;

pub struct Id3Adapter;

impl TagRepository for Id3Adapter {
    fn can_handle(&self, extension: &str) -> bool {
        matches!(
            extension.to_ascii_lowercase().as_str(),
            "mp3" | "wav" | "wave" | "aiff" | "aif"
        )
    }

    fn read(&self, path: &Path) -> Result<AudioMetadata, String> {
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("MP3").to_uppercase();
        let filename = path.file_name().map(|f| f.to_string_lossy().to_string()).unwrap_or_default();

        let tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());

        let mut title = tag.title().map(|s| s.to_string());
        let mut artist = tag.artist().map(|s| s.to_string());
        let mut album = tag.album().map(|s| s.to_string());
        let mut album_artist = tag.album_artist().map(|s| s.to_string());
        let mut year = tag.year().map(|y| y as u32).or_else(|| {
            tag.date_recorded().map(|d| d.year as u32)
        });
        let mut genre = tag.genre().map(|s| s.to_string());
        let mut track_number = tag.track();
        let total_tracks = tag.total_tracks();
        let disc_number = tag.disc();
        let total_discs = tag.total_discs();
        let mut comment = tag.comments().next().map(|c| c.text.to_string());

        // Catalog Number from TXXX extended texts (common in TagScanner / Discogs / MusicBrainz)
        let catalog_number = tag.extended_texts().find_map(|t| {
            let desc = t.description.to_uppercase();
            if desc == "CATALOGNUMBER" || desc == "CATALOG NUMBER" || desc == "CATALOG_NUMBER" || desc == "LABELNO" {
                Some(t.value.to_string())
            } else {
                None
            }
        });

        // Phonographic Cataloging fields from TXXX extended texts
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
        let mut energy_level = None;
        let rating = super::read_id3_rating(&tag);

        for t in tag.extended_texts() {
            let desc = t.description.to_uppercase();
            let val = t.value.trim();
            if energy_level.is_none() && super::is_energy_tag_key(&desc) {
                energy_level = crate::domain::metadata::parse_energy_level(val);
            }
            match desc.as_str() {
                "FORMATO" | "RELEASE_FORMAT" => release_format = Some(val.to_string()),
                "LADO_FISICO" | "PHYSICAL_SIDE" | "LADO" => physical_side = Some(val.to_string()),
                "VOZ" | "VOCAL_LEAD" | "CANTANTE_PRINCIPAL" => vocal_lead = Some(val.to_string()),
                "COMPOSITOR_REAL" | "REAL_COMPOSER" => real_composer = Some(val.to_string()),
                "CREDITO_SOPORTE" | "SUPPORT_CREDIT" => support_credit = Some(val.to_string()),
                "ES_RECOPILATORIO" | "COMPILATION" => is_compilation = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "ES_VARIOS_ARTISTAS" => is_various_artists = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "ES_DISCO_SPLIT" => is_split_release = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "ES_REEDICION" => is_reissue = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "ALBUM_ORIGINAL_CATALOGO" => original_release_catalog = Some(val.to_string()),
                "ES_MOSAICO" => is_medley = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "SOLO_EN_45" => is_45_only = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "INCLUIDO_EN_LP" => is_included_in_lp = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "EXTRAIDO_DE_LP" => is_extracted_from_lp = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "LP_RELACIONADO" => related_lp_catalog = Some(val.to_string()),
                "ES_GRABACION_INEDITA" => is_unreleased_recording = Some(val.eq_ignore_ascii_case("SI") || val == "1" || val.eq_ignore_ascii_case("true")),
                "SINGLE_ORIGEN_CATALOGO" => origin_45_catalog = Some(val.to_string()),
                "NOTA_PARA_EL_AGENTE" => agent_notes = Some(val.to_string()),
                _ => {}
            }
        }

        if is_compilation.is_none() {
            if let Some(tcmp) = tag.get("TCMP").and_then(|f| f.content().text()) {
                if tcmp == "1" || tcmp.eq_ignore_ascii_case("true") || tcmp.eq_ignore_ascii_case("si") {
                    is_compilation = Some(true);
                }
            }
        }

        // Extended fields: Composer (TCOM), Conductor (TPE3), Publisher (TPUB)
        let mut composer = tag.get("TCOM").and_then(|f| f.content().text()).map(|s| s.to_string());
        let conductor = tag.get("TPE3").and_then(|f| f.content().text()).map(|s| s.to_string());
        let publisher = tag.get("TPUB").and_then(|f| f.content().text()).map(|s| s.to_string());

        // Extract DJ specific tags: TBPM and TKEY
        let bpm = tag.get("TBPM")
            .and_then(|f| f.content().text())
            .and_then(|t| t.trim().parse::<f32>().ok());

        let initial_key = tag.get("TKEY")
            .and_then(|f| f.content().text())
            .map(|t| t.trim().to_string());

        let mut has_cover = false;
        let mut cover_mime = None;

        if let Some(pic) = tag.pictures().next() {
            has_cover = true;
            cover_mime = Some(pic.mime_type.clone());
        }

        let mut lyrics = None;

        // 1. Extraer marco USLT (formato LRC estructurado o texto plano completo)
        let mut uslt_text: Option<String> = None;
        if let Some(l) = tag.lyrics().next() {
            uslt_text = Some(l.text.clone());
        } else if let Some(frame) = tag.get("USLT") {
            if let Some(txt) = frame.content().text() {
                uslt_text = Some(txt.to_string());
            }
        }

        // 2. Extraer marco binario oficial SYLT (Synchronised Lyrics) en ID3v2
        let mut sylt_text: Option<String> = None;
        for frame in tag.frames() {
            if frame.id() == "SYLT" {
                if let id3::Content::SynchronisedLyrics(sylt) = frame.content() {
                    let mut lrc_lines = Vec::new();
                    for (timestamp_ms, text) in &sylt.content {
                        let total_ms = *timestamp_ms;
                        let mins = total_ms / 60000;
                        let secs = (total_ms % 60000) / 1000;
                        let hundredths = (total_ms % 1000) / 10;
                        let clean = text.trim();
                        if !clean.is_empty() {
                            lrc_lines.push(format!("[{:02}:{:02}.{:02}]{}", mins, secs, hundredths, clean));
                        }
                    }
                    if !lrc_lines.is_empty() {
                        sylt_text = Some(lrc_lines.join("\n"));
                        break;
                    }
                }
            }
        }

        // 3. Resolución inteligente entre USLT y SYLT:
        // USLT en KumbiaTag y reproductores modernos almacena el máster íntegro (versos sincronizados y versos aún pendientes).
        // SYLT solo almacena entradas con tiempo. Si una sincronización está en progreso, SYLT omite los versos restantes.
        // Si USLT contiene timestamps o tiene igual o mayor número de líneas que SYLT, USLT es prioritario para no truncar la letra.
        match (uslt_text, sylt_text) {
            (Some(u), Some(s)) => {
                let u_has_lrc = u.lines().any(|l| {
                    let t = l.trim();
                    t.starts_with('[') && t.contains(']')
                });
                let u_lines = u.lines().filter(|l| !l.trim().is_empty()).count();
                let s_lines = s.lines().filter(|l| !l.trim().is_empty()).count();

                if u_has_lrc || u_lines >= s_lines {
                    lyrics = Some(u);
                } else {
                    lyrics = Some(s);
                }
            }
            (Some(u), None) => lyrics = Some(u),
            (None, Some(s)) => lyrics = Some(s),
            (None, None) => {}
        }

        // 3. Tercera prioridad: Archivo hermano .lrc en el mismo directorio
        if lyrics.is_none() {
            let lrc_path = path.with_extension("lrc");
            if lrc_path.exists() {
                if let Ok(content) = std::fs::read_to_string(&lrc_path) {
                    lyrics = Some(content);
                }
            }
        }

        // If title or artist are missing (especially common in WAV files with RIFF INFO chunks instead of ID3),
        // fallback to reading container metadata with Symphonia
        if (title.is_none() || artist.is_none()) && (ext == "WAV" || ext == "WAVE") {
            if let Some(riff) = read_riff_fallback(path) {
                if title.is_none() { title = riff.title; }
                if artist.is_none() { artist = riff.artist; }
                if album.is_none() { album = riff.album; }
                if album_artist.is_none() { album_artist = riff.album_artist; }
                if genre.is_none() { genre = riff.genre; }
                if year.is_none() { year = riff.year; }
                if comment.is_none() { comment = riff.comment; }
                if track_number.is_none() { track_number = riff.track_number; }
                if composer.is_none() { composer = riff.composer; }
            }
        }

        Ok(AudioMetadata {
            path: path.to_string_lossy().to_string(),
            filename,
            format: ext.clone(),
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
            duration_secs: tag.duration().map(|ms| ms as f64 / 1000.0).or_else(|| read_duration_fallback(path, &ext)),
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
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or_default()
            .to_ascii_lowercase();
        if ext == "wav" || ext == "wave" {
            return write_wav(path, update);
        }
        let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());
        apply_update_to_tag(&mut tag, path, update)?;
        tag.write_to_path(path, Version::Id3v23).map_err(|e| e.to_string())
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


/// Aplica una actualización de metadatos a un tag ID3v2 en memoria.
/// Compartida por la escritura directa (MP3/AIFF) y por el escritor WAV,
/// que serializa el tag para incrustarlo como chunk `id3 ` del RIFF.
fn apply_update_to_tag(
    tag: &mut Tag,
    path: &Path,
    update: &MetadataUpdate,
) -> Result<(), String> {
        if let Some(ref t) = update.title {
            if t.trim().is_empty() {
                tag.remove("TIT2");
            } else {
                tag.set_title(t);
            }
        }
        if let Some(ref a) = update.artist {
            if a.trim().is_empty() {
                tag.remove("TPE1");
            } else {
                tag.set_artist(a);
            }
        }
        if let Some(ref alb) = update.album {
            if alb.trim().is_empty() {
                tag.remove("TALB");
            } else {
                tag.set_album(alb);
            }
        }
        if let Some(ref aa) = update.album_artist {
            if aa.trim().is_empty() {
                tag.remove("TPE2");
            } else {
                tag.set_album_artist(aa);
            }
        }
        if let Some(y) = update.year {
            if y == 0 {
                tag.remove("TYER");
                tag.remove("TDRC");
            } else {
                tag.set_year(y as i32);
            }
        }
        if let Some(ref g) = update.genre {
            if g.trim().is_empty() {
                tag.remove("TCON");
            } else {
                tag.set_genre(g);
            }
        }
        if let Some(t) = update.track_number {
            if t == 0 {
                tag.remove_track();
            } else {
                tag.set_track(t);
            }
        }
        if let Some(tot) = update.total_tracks {
            if tot == 0 {
                tag.remove_total_tracks();
            } else {
                tag.set_total_tracks(tot);
            }
        }
        if let Some(d) = update.disc_number {
            if d == 0 {
                tag.remove_disc();
            } else {
                tag.set_disc(d);
            }
        }
        if let Some(td) = update.total_discs {
            if td == 0 {
                tag.remove_total_discs();
            } else {
                tag.set_total_discs(td);
            }
        }
        if let Some(ref c) = update.comment {
            tag.remove("COMM");
            if !c.trim().is_empty() {
                tag.add_frame(id3::frame::Comment {
                    lang: "eng".to_string(),
                    description: "".to_string(),
                    text: c.clone(),
                });
            }
        }
        if let Some(ref cat) = update.catalog_number {
            tag.remove_extended_text(Some("CATALOGNUMBER"), None);
            if !cat.trim().is_empty() {
                tag.add_frame(id3::frame::ExtendedText {
                    description: "CATALOGNUMBER".to_string(),
                    value: cat.clone(),
                });
            }
        }
        if let Some(ref comp) = update.composer {
            if comp.trim().is_empty() {
                tag.remove("TCOM");
            } else {
                tag.set_text("TCOM", comp);
            }
        }
        if let Some(ref cond) = update.conductor {
            if cond.trim().is_empty() {
                tag.remove("TPE3");
            } else {
                tag.set_text("TPE3", cond);
            }
        }
        if let Some(ref publ) = update.publisher {
            if publ.trim().is_empty() {
                tag.remove("TPUB");
            } else {
                tag.set_text("TPUB", publ);
            }
        }
        if let Some(bpm) = update.bpm {
            if bpm <= 0.0 {
                tag.remove("TBPM");
            } else {
                tag.set_text("TBPM", format!("{:.1}", bpm));
            }
        }
        if let Some(ref key) = update.initial_key {
            if key.trim().is_empty() {
                tag.remove("TKEY");
            } else {
                tag.set_text("TKEY", key);
            }
        }
        if let Some(energy) = update.energy_level {
            super::write_id3_energy_level(tag, energy);
        }
        if let Some(stars) = update.rating {
            super::write_id3_rating(tag, stars);
        }
        if let Some(ref cover_b64) = update.cover_bytes_base64 {
            if cover_b64 == "REMOVE" {
                tag.remove_all_pictures();
            } else {
                let (data, mime) = super::decode_image_data(cover_b64)?;
                tag.remove_all_pictures();

                // Construcción canónica del marco APIC con Encoding::Latin1 y descripción vacía ""
                // Es indispensable para que Windows Explorer (mfplat.dll / Shell thumbnailer)
                // extraiga la miniatura de la portada en la vista de carpetas y archivos.
                let pic_frame = Frame::with_content(
                    "APIC",
                    Content::Picture(Picture {
                        mime_type: mime.clone(),
                        picture_type: PictureType::CoverFront,
                        description: String::new(),
                        data: data.clone(),
                    }),
                ).set_encoding(Some(Encoding::Latin1));
                tag.add_frame(pic_frame);

            }
        }

        if let Some(ref l) = update.lyrics {
            tag.remove("USLT");
            tag.remove("SYLT");
            let trimmed = l.trim();
            if !trimmed.is_empty() {
                // 1. Guardar en marco USLT estándar
                tag.add_frame(id3::frame::Lyrics {
                    lang: "XXX".to_string(),
                    description: String::new(),
                    text: l.clone(),
                });

                // 2. Si el texto tiene formato LRC sincronizado, guardar también marco binario SYLT
                let mut sylt_entries = Vec::new();
                if let Ok(re) = regex::Regex::new(r"\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.:,](\d{1,3}))?\](.*)") {
                    for line in l.lines() {
                        if let Some(cap) = re.captures(line) {
                            let hours: u32 = cap.get(1).map_or(0, |m| m.as_str().parse().unwrap_or(0));
                            let minutes: u32 = cap.get(2).map_or(0, |m| m.as_str().parse().unwrap_or(0));
                            let seconds: u32 = cap.get(3).map_or(0, |m| m.as_str().parse().unwrap_or(0));
                            let millis_raw = cap.get(4).map_or("0", |m| m.as_str());
                            let millis: u32 = format!("{:0<3}", millis_raw).chars().take(3).collect::<String>().parse().unwrap_or(0);
                            let total_ms = hours * 3600000 + minutes * 60000 + seconds * 1000 + millis;
                            let text = cap.get(5).map_or("", |m| m.as_str()).trim().to_string();
                            if !text.is_empty() {
                                sylt_entries.push((total_ms, text));
                            }
                        }
                    }
                }
                if !sylt_entries.is_empty() {
                    tag.add_frame(id3::frame::SynchronisedLyrics {
                        lang: "XXX".to_string(),
                        timestamp_format: id3::frame::TimestampFormat::Ms,
                        content_type: id3::frame::SynchronisedLyricsType::Lyrics,
                        description: "KumbiaTag".to_string(),
                        content: sylt_entries,
                    });
                }
            } else {
                let lrc_path = path.with_extension("lrc");
                if lrc_path.exists() {
                    let _ = std::fs::remove_file(&lrc_path);
                }
            }
        }

        // Phonographic Cataloging fields (Kumbia Sound)
        if update.release_format.is_some() {
            write_txxx(tag, "FORMATO", update.release_format.as_deref());
        }
        if update.physical_side.is_some() {
            write_txxx(tag, "LADO_FISICO", update.physical_side.as_deref());
        }
        if update.vocal_lead.is_some() {
            write_txxx(tag, "VOZ", update.vocal_lead.as_deref());
        }
        if update.real_composer.is_some() {
            write_txxx(tag, "COMPOSITOR_REAL", update.real_composer.as_deref());
        }
        if update.support_credit.is_some() {
            write_txxx(tag, "CREDITO_SOPORTE", update.support_credit.as_deref());
        }
        if update.is_compilation.is_some() {
            write_txxx_bool(tag, "ES_RECOPILATORIO", update.is_compilation);
            if let Some(comp) = update.is_compilation {
                if comp {
                    tag.set_text("TCMP", "1");
                } else {
                    tag.remove("TCMP");
                }
            }
        }
        if update.is_various_artists.is_some() {
            write_txxx_bool(tag, "ES_VARIOS_ARTISTAS", update.is_various_artists);
        }
        if update.is_split_release.is_some() {
            write_txxx_bool(tag, "ES_DISCO_SPLIT", update.is_split_release);
        }
        if update.is_reissue.is_some() {
            write_txxx_bool(tag, "ES_REEDICION", update.is_reissue);
        }
        if update.original_release_catalog.is_some() {
            write_txxx(tag, "ALBUM_ORIGINAL_CATALOGO", update.original_release_catalog.as_deref());
        }
        if update.is_medley.is_some() {
            write_txxx_bool(tag, "ES_MOSAICO", update.is_medley);
        }
        if update.is_45_only.is_some() {
            write_txxx_bool(tag, "SOLO_EN_45", update.is_45_only);
        }
        if update.is_included_in_lp.is_some() {
            write_txxx_bool(tag, "INCLUIDO_EN_LP", update.is_included_in_lp);
        }
        if update.is_extracted_from_lp.is_some() {
            write_txxx_bool(tag, "EXTRAIDO_DE_LP", update.is_extracted_from_lp);
        }
        if update.related_lp_catalog.is_some() {
            write_txxx(tag, "LP_RELACIONADO", update.related_lp_catalog.as_deref());
        }
        if update.is_unreleased_recording.is_some() {
            write_txxx_bool(tag, "ES_GRABACION_INEDITA", update.is_unreleased_recording);
        }
        if update.origin_45_catalog.is_some() {
            write_txxx(tag, "SINGLE_ORIGEN_CATALOGO", update.origin_45_catalog.as_deref());
        }
        if update.agent_notes.is_some() {
            write_txxx(tag, "NOTA_PARA_EL_AGENTE", update.agent_notes.as_deref());
        }

    Ok(())
}

/// Escritor WAV interoperable con Windows Explorer.
///
/// El problema: la librería `id3` incrusta su tag como chunk `id3 ` **al
/// final** del archivo, mientras que Explorer lee para WAV el chunk
/// `LIST/INFO` (que el tag de KumbiaTag no actualizaba y quedaba viejo, con
/// otra codificación). Resultado: la app y Explorer mostraban metadatos
/// distintos del mismo archivo.
///
/// Aquí se reescribe el RIFF en streaming: el ID3v2.3 serializado se inserta
/// como chunk `id3 ` en su posición estándar (antes de `data`) y se genera
/// un `LIST/INFO` nuevo con los mismos valores (codificación ANSI/cp1252,
/// la que espera Explorer), sustituyendo cualquier `id3 `/`INFO` anterior.
/// El resto de chunks (incluido `data`) se copia byte a byte.
fn write_wav(path: &Path, update: &MetadataUpdate) -> Result<(), String> {
    use std::io::{Read, Seek, SeekFrom, Write};

    // Estado final fusionado (update manda; cadena vacía o 0 = borrar) para
    // regenerar el LIST/INFO con los mismos valores que lleva el ID3.
    let current = <Id3Adapter as TagRepository>::read(&Id3Adapter, path)
        .unwrap_or_default();
    let fin_str = |upd: Option<&String>, cur: Option<String>| -> Option<String> {
        match upd {
            Some(v) if !v.trim().is_empty() => Some(v.clone()),
            Some(_) => None,
            None => cur.filter(|s| !s.trim().is_empty()),
        }
    };
    let fin_title = fin_str(update.title.as_ref(), current.title);
    let fin_artist = fin_str(update.artist.as_ref(), current.artist)
        .or_else(|| fin_str(update.album_artist.as_ref(), current.album_artist));
    let fin_album = fin_str(update.album.as_ref(), current.album);
    let fin_genre = fin_str(update.genre.as_ref(), current.genre);
    let fin_year = match update.year {
        Some(0) => None,
        Some(y) => Some(y),
        None => current.year,
    };
    let fin_track = match update.track_number {
        Some(0) => None,
        Some(n) => Some(n),
        None => current.track_number,
    };
    let fin_total = match update.total_tracks {
        Some(0) => None,
        Some(n) => Some(n),
        None => current.total_tracks,
    };
    let fin_comment = fin_str(update.comment.as_ref(), current.comment);
    let fin_track_text = fin_track.map(|n| match fin_total {
        Some(t) if t > 0 => format!("{}/{}", n, t),
        _ => n.to_string(),
    });

    let info_entries: Vec<(&str, String)> = [
        ("INAM", fin_title),
        ("IART", fin_artist),
        ("IPRD", fin_album),
        ("IGNR", fin_genre),
        ("ICRD", fin_year.map(|y| y.to_string())),
        ("ITRK", fin_track_text),
        ("ICMT", fin_comment),
    ]
    .into_iter()
    .filter_map(|(id, val)| val.map(|v| (id, v)))
    .collect();
    let info_chunk = build_riff_info_chunk(&info_entries);

    // ID3v2.3 serializado en memoria con la lógica compartida de frames.
    let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());
    apply_update_to_tag(&mut tag, path, update)?;
    let mut id3_bytes = Vec::new();
    tag.write_to(&mut id3_bytes, Version::Id3v23)
        .map_err(|e| e.to_string())?;

    let mut input = std::fs::File::open(path)
        .map_err(|e| format!("No se pudo abrir el WAV para reescribirlo: {}", e))?;
    let mut riff_header = [0u8; 12];
    input
        .read_exact(&mut riff_header)
        .map_err(|e| format!("Cabecera RIFF ilegible: {}", e))?;
    if &riff_header[0..4] != b"RIFF" || &riff_header[8..12] != b"WAVE" {
        return Err("El archivo no es un WAV RIFF válido".to_string());
    }

    let tmp_path = path.with_extension("wav.ktmp");
    let mut output = std::fs::File::create(&tmp_path)
        .map_err(|e| format!("No se pudo crear el temporal WAV: {}", e))?;
    output
        .write_all(&riff_header)
        .map_err(|e| e.to_string())?;

    let file_len = input
        .metadata()
        .map(|m| m.len())
        .unwrap_or(0);
    let mut inserted_id3 = false;
    let mut copy_buf = [0u8; 64 * 1024];
    loop {
        let chunk_start = match input.stream_position() {
            Ok(pos) => pos,
            Err(_) => break,
        };
        let mut chunk_header = [0u8; 8];
        match input.read_exact(&mut chunk_header) {
            Ok(()) => {}
            Err(e) if e.kind() == std::io::ErrorKind::UnexpectedEof => break,
            Err(e) => return Err(format!("Leyendo chunks del WAV: {}", e)),
        }
        let chunk_id = [chunk_header[0], chunk_header[1], chunk_header[2], chunk_header[3]];
        let chunk_size =
            u64::from(u32::from_le_bytes(chunk_header[4..8].try_into().unwrap()));

        // Cabecera no plausible = resto malformado (p. ej. el `id3 ` que el
        // escritor antiguo dejaba con tamaño declarado par sin su byte de
        // relleno, desalineando todo lo que sigue). A partir de ahí no se
        // copia nada más: el LIST/INFO se regenera al final igualmente.
        let id_plausible = chunk_id.iter().all(|b| (0x20..=0x7E).contains(b));
        if !id_plausible || chunk_start + 8 + chunk_size > file_len {
            break;
        }

        // Clasificar: se descartan el `id3 ` anterior y el `LIST/INFO` viejo.
        let mut list_type: Option<[u8; 4]> = None;
        let mut skip = chunk_id == *b"id3 ";
        let mut payload_left = chunk_size;
        if chunk_id == *b"LIST" && chunk_size >= 4 {
            let mut type_bytes = [0u8; 4];
            input
                .read_exact(&mut type_bytes)
                .map_err(|e| e.to_string())?;
            payload_left -= 4;
            if &type_bytes == b"INFO" {
                skip = true;
            } else {
                list_type = Some(type_bytes);
            }
        }

        if chunk_id == *b"data" && !inserted_id3 {
            write_riff_chunk(&mut output, b"id3 ", &id3_bytes)?;
            inserted_id3 = true;
        }

        if skip {
            input
                .seek(SeekFrom::Current(payload_left as i64))
                .map_err(|e| e.to_string())?;
        } else {
            output
                .write_all(&chunk_header)
                .map_err(|e| e.to_string())?;
            if let Some(lt) = list_type {
                output.write_all(&lt).map_err(|e| e.to_string())?;
            }
            let mut remaining = payload_left;
            while remaining > 0 {
                let want = remaining.min(copy_buf.len() as u64) as usize;
                input
                    .read_exact(&mut copy_buf[..want])
                    .map_err(|e| e.to_string())?;
                output
                    .write_all(&copy_buf[..want])
                    .map_err(|e| e.to_string())?;
                remaining -= want as u64;
            }
        }
        if chunk_size % 2 == 1 {
            // Byte de relleno tras chunks de tamaño impar (se consume del
            // original; al escribir se añade uno nuevo si el chunk se copia).
            let mut pad = [0u8; 1];
            if input.read_exact(&mut pad).is_err() {
                break;
            }
            if !skip {
                output.write_all(&[0u8]).map_err(|e| e.to_string())?;
            }
        }
    }
    if !inserted_id3 {
        write_riff_chunk(&mut output, b"id3 ", &id3_bytes)?;
    }
    if let Some(info) = &info_chunk {
        output.write_all(info).map_err(|e| e.to_string())?;
    }

    // Tamaño total del RIFF (archivo - 8) en la cabecera.
    let total_size = output
        .stream_position()
        .map_err(|e| e.to_string())?;
    output
        .seek(SeekFrom::Start(4))
        .map_err(|e| e.to_string())?;
    output
        .write_all(&((total_size - 8) as u32).to_le_bytes())
        .map_err(|e| e.to_string())?;
    output.flush().map_err(|e| e.to_string())?;
    drop(output);
    drop(input);

    // Sustitución atómica con respaldo ante errores.
    let backup_path = path.with_extension("wav.kbak");
    std::fs::rename(path, &backup_path)
        .map_err(|e| format!("No se pudo apartar el WAV original: {}", e))?;
    if let Err(e) = std::fs::rename(&tmp_path, path) {
        let _ = std::fs::rename(&backup_path, path);
        return Err(format!("No se pudo sustituir el WAV: {}", e));
    }
    let _ = std::fs::remove_file(&backup_path);
    Ok(())
}

fn write_riff_chunk<W: std::io::Write>(
    writer: &mut W,
    id: &[u8; 4],
    payload: &[u8],
) -> Result<(), String> {
    writer.write_all(id).map_err(|e| e.to_string())?;
    writer
        .write_all(&(payload.len() as u32).to_le_bytes())
        .map_err(|e| e.to_string())?;
    writer.write_all(payload).map_err(|e| e.to_string())?;
    if payload.len() % 2 == 1 {
        writer.write_all(&[0u8]).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Construye un chunk completo `LIST/INFO` (con su cabecera) o `None` si no
/// hay campos que escribir. Los textos van en ANSI/cp1252 terminados en NUL,
/// que es la codificación que el shell de Windows espera en el INFO.
fn build_riff_info_chunk(entries: &[(&str, String)]) -> Option<Vec<u8>> {
    if entries.is_empty() {
        return None;
    }
    let mut body: Vec<u8> = Vec::new();
    body.extend_from_slice(b"INFO");
    for (id, value) in entries {
        let mut payload = encode_ansi(value);
        payload.push(0);
        body.extend_from_slice(id.as_bytes());
        body.extend_from_slice(&(payload.len() as u32).to_le_bytes());
        body.extend_from_slice(&payload);
        if payload.len() % 2 == 1 {
            body.push(0);
        }
    }
    let mut out: Vec<u8> = Vec::new();
    out.extend_from_slice(b"LIST");
    out.extend_from_slice(&(body.len() as u32).to_le_bytes());
    out.extend_from_slice(&body);
    if body.len() % 2 == 1 {
        out.push(0);
    }
    Some(out)
}

fn encode_ansi_char(c: char) -> u8 {
    let cp = c as u32;
    if cp < 0x80 {
        return cp as u8;
    }
    match c {
        '€' => 0x80,
        '‚' => 0x82,
        'ƒ' => 0x83,
        '„' => 0x84,
        '…' => 0x85,
        '†' => 0x86,
        '‡' => 0x87,
        'ˆ' => 0x88,
        '‰' => 0x89,
        'Š' => 0x8A,
        '‹' => 0x8B,
        'Œ' => 0x8C,
        'Ž' => 0x8E,
        '‘' => 0x91,
        '’' => 0x92,
        '“' => 0x93,
        '”' => 0x94,
        '•' => 0x95,
        '–' => 0x96,
        '—' => 0x97,
        '˜' => 0x98,
        '™' => 0x99,
        'š' => 0x9A,
        '›' => 0x9B,
        'œ' => 0x9C,
        'ž' => 0x9E,
        'Ÿ' => 0x9F,
        _ if cp <= 0xFF => cp as u8,
        _ => b'?',
    }
}

/// Compone el par (letra base, marca combinante) en su letra precompuesta
/// para las combinaciones del español y latinas comunes. Los tags escritos
/// por otras herramientas (dBPowerAmp) guardan formas descompuestas
/// (`o` + U+0301); sin componer, el byte ANSI saldría como `?`.
fn compose_combining(base: char, mark: char) -> Option<char> {
    Some(match (base, mark) {
        ('a', '\u{300}') => 'à',
        ('e', '\u{300}') => 'è',
        ('i', '\u{300}') => 'ì',
        ('o', '\u{300}') => 'ò',
        ('u', '\u{300}') => 'ù',
        ('A', '\u{300}') => 'À',
        ('E', '\u{300}') => 'È',
        ('I', '\u{300}') => 'Ì',
        ('O', '\u{300}') => 'Ò',
        ('U', '\u{300}') => 'Ù',
        ('a', '\u{301}') => 'á',
        ('e', '\u{301}') => 'é',
        ('i', '\u{301}') => 'í',
        ('o', '\u{301}') => 'ó',
        ('u', '\u{301}') => 'ú',
        ('y', '\u{301}') => 'ý',
        ('A', '\u{301}') => 'Á',
        ('E', '\u{301}') => 'É',
        ('I', '\u{301}') => 'Í',
        ('O', '\u{301}') => 'Ó',
        ('U', '\u{301}') => 'Ú',
        ('Y', '\u{301}') => 'Ý',
        ('a', '\u{302}') => 'â',
        ('e', '\u{302}') => 'ê',
        ('i', '\u{302}') => 'î',
        ('o', '\u{302}') => 'ô',
        ('u', '\u{302}') => 'û',
        ('A', '\u{302}') => 'Â',
        ('E', '\u{302}') => 'Ê',
        ('I', '\u{302}') => 'Î',
        ('O', '\u{302}') => 'Ô',
        ('U', '\u{302}') => 'Û',
        ('a', '\u{308}') => 'ä',
        ('e', '\u{308}') => 'ë',
        ('i', '\u{308}') => 'ï',
        ('o', '\u{308}') => 'ö',
        ('u', '\u{308}') => 'ü',
        ('y', '\u{308}') => 'ÿ',
        ('A', '\u{308}') => 'Ä',
        ('E', '\u{308}') => 'Ë',
        ('I', '\u{308}') => 'Ï',
        ('O', '\u{308}') => 'Ö',
        ('U', '\u{308}') => 'Ü',
        ('Y', '\u{308}') => 'Ÿ',
        ('a', '\u{303}') => 'ã',
        ('o', '\u{303}') => 'õ',
        ('n', '\u{303}') => 'ñ',
        ('A', '\u{303}') => 'Ã',
        ('O', '\u{303}') => 'Õ',
        ('N', '\u{303}') => 'Ñ',
        ('c', '\u{327}') => 'ç',
        ('C', '\u{327}') => 'Ç',
        _ => return None,
    })
}

fn compose_nfc(value: &str) -> String {
    let mut out: Vec<char> = Vec::with_capacity(value.chars().count());
    for c in value.chars() {
        if let Some(last) = out.last_mut() {
            if let Some(composed) = compose_combining(*last, c) {
                *last = composed;
                continue;
            }
        }
        out.push(c);
    }
    out.into_iter().collect()
}

fn encode_ansi(value: &str) -> Vec<u8> {
    compose_nfc(value).chars().map(encode_ansi_char).collect()
}

fn write_txxx(tag: &mut Tag, desc: &str, val: Option<&str>) {
    tag.remove_extended_text(Some(desc), None);
    if let Some(v) = val {
        let trimmed = v.trim();
        if !trimmed.is_empty() {
            tag.add_frame(id3::frame::ExtendedText {
                description: desc.to_string(),
                value: trimmed.to_string(),
            });
        }
    }
}

fn write_txxx_bool(tag: &mut Tag, desc: &str, val: Option<bool>) {
    tag.remove_extended_text(Some(desc), None);
    if let Some(b) = val {
        if b {
            tag.add_frame(id3::frame::ExtendedText {
                description: desc.to_string(),
                value: "SI".to_string(),
            });
        }
    }
}

struct RiffFallback {
    title: Option<String>,
    artist: Option<String>,
    album: Option<String>,
    album_artist: Option<String>,
    genre: Option<String>,
    year: Option<u32>,
    comment: Option<String>,
    track_number: Option<u32>,
    composer: Option<String>,
}

fn read_riff_fallback(path: &Path) -> Option<RiffFallback> {
    let src = std::fs::File::open(path).ok()?;
    let mss = symphonia::core::io::MediaSourceStream::new(Box::new(src), Default::default());
    let mut hint = symphonia::core::probe::Hint::new();
    hint.with_extension("wav");
    let mut probed = symphonia::default::get_probe()
        .format(&hint, mss, &Default::default(), &Default::default())
        .ok()?;

    let mut title = None;
    let mut artist = None;
    let mut album = None;
    let mut album_artist = None;
    let mut genre = None;
    let mut year = None;
    let mut comment = None;
    let mut track_number = None;
    let mut composer = None;
    let mut found_any = false;

    if let Some(rev) = probed.format.metadata().current() {
        for tag in rev.tags() {
            let val = tag.value.to_string();
            if val.trim().is_empty() {
                continue;
            }
            found_any = true;

            match tag.std_key {
                Some(symphonia::core::meta::StandardTagKey::TrackTitle) => title = Some(val),
                Some(symphonia::core::meta::StandardTagKey::Artist) => artist = Some(val),
                Some(symphonia::core::meta::StandardTagKey::Album) => album = Some(val),
                Some(symphonia::core::meta::StandardTagKey::AlbumArtist) => album_artist = Some(val),
                Some(symphonia::core::meta::StandardTagKey::Genre) => genre = Some(val),
                Some(symphonia::core::meta::StandardTagKey::Composer) => composer = Some(val),
                Some(symphonia::core::meta::StandardTagKey::Comment) => comment = Some(val),
                Some(symphonia::core::meta::StandardTagKey::TrackNumber) => {
                    if let Ok(num) = val.parse::<u32>() {
                        track_number = Some(num);
                    }
                }
                Some(symphonia::core::meta::StandardTagKey::ReleaseDate) => {
                    if let Ok(y) = val.chars().take(4).collect::<String>().parse::<u32>() {
                        year = Some(y);
                    }
                }
                _ => {
                    let k = tag.key.to_lowercase();
                    if (k == "inam" || k == "title") && title.is_none() {
                        title = Some(val);
                    } else if (k == "iart" || k == "artist") && artist.is_none() {
                        artist = Some(val);
                    } else if (k == "iprd" || k == "album") && album.is_none() {
                        album = Some(val);
                    } else if (k == "icmt" || k == "comment") && comment.is_none() {
                        comment = Some(val);
                    } else if (k == "ignr" || k == "genre") && genre.is_none() {
                        genre = Some(val);
                    } else if (k == "icrd" || k == "year" || k == "date") && year.is_none() {
                        if let Ok(y) = val.chars().take(4).collect::<String>().parse::<u32>() {
                            year = Some(y);
                        }
                    }
                }
            }
        }
    }

    if found_any {
        Some(RiffFallback {
            title,
            artist,
            album,
            album_artist,
            genre,
            year,
            comment,
            track_number,
            composer,
        })
    } else {
        None
    }
}

fn fast_mp3_duration(path: &Path) -> Option<f64> {
    use std::fs::File;
    use std::io::{Read, Seek, SeekFrom};

    let mut file = File::open(path).ok()?;
    let file_len = file.metadata().ok()?.len();
    if file_len < 128 {
        return None;
    }

    let mut id3_hdr = [0u8; 10];
    if file.read_exact(&mut id3_hdr).is_err() {
        return None;
    }

    let mut audio_offset: u64 = 0;
    if &id3_hdr[0..3] == b"ID3" {
        let tag_size = ((id3_hdr[6] as u64 & 0x7F) << 21)
            | ((id3_hdr[7] as u64 & 0x7F) << 14)
            | ((id3_hdr[8] as u64 & 0x7F) << 7)
            | (id3_hdr[9] as u64 & 0x7F);
        audio_offset = 10 + tag_size;
    }

    file.seek(SeekFrom::Start(audio_offset)).ok()?;

    let mut search_buf = [0u8; 4096];
    let n = file.read(&mut search_buf).ok()?;
    if n < 4 {
        return None;
    }

    for i in 0..(n - 3) {
        if search_buf[i] == 0xFF && (search_buf[i + 1] & 0xE0) == 0xE0 {
            let b1 = search_buf[i + 1];
            let b2 = search_buf[i + 2];
            let version = (b1 >> 3) & 0x03;
            let layer = (b1 >> 1) & 0x03;
            let bitrate_idx = (b2 >> 4) & 0x0F;

            let bitrate_kbps = match (version, layer, bitrate_idx) {
                (3, 1, idx) => {
                    const TAB: [u32; 16] = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
                    TAB[idx as usize]
                }
                (2 | 0, 1, idx) => {
                    const TAB: [u32; 16] = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
                    TAB[idx as usize]
                }
                _ => 0,
            };

            if bitrate_kbps > 0 {
                let audio_bytes = file_len.saturating_sub(audio_offset + i as u64);
                let duration_secs = (audio_bytes as f64 * 8.0) / (bitrate_kbps as f64 * 1000.0);
                if duration_secs > 1.0 {
                    return Some((duration_secs * 10.0).round() / 10.0);
                }
            }
        }
    }

    None
}

fn read_duration_fallback(path: &Path, ext: &str) -> Option<f64> {
    if ext.eq_ignore_ascii_case("mp3") {
        if let Some(d) = fast_mp3_duration(path) {
            return Some(d);
        }
    }
    use symphonia::core::probe::Hint;
    use symphonia::core::io::MediaSourceStream;
    use symphonia::core::formats::FormatOptions;
    use symphonia::core::meta::MetadataOptions;
    use symphonia::core::codecs::CODEC_TYPE_NULL;
    use std::fs::File;

    let file = File::open(path).ok()?;
    let mss = MediaSourceStream::new(Box::new(file), Default::default());
    let mut hint = Hint::new();
    hint.with_extension(ext);
    let probed = symphonia::default::get_probe()
        .format(&hint, mss, &FormatOptions::default(), &MetadataOptions::default())
        .ok()?;
    let track = probed.format.tracks().iter().find(|t| t.codec_params.codec != CODEC_TYPE_NULL)?;
    if let (Some(n_frames), Some(tb)) = (track.codec_params.n_frames, track.codec_params.time_base) {
        let time = tb.calc_time(n_frames);
        return Some(time.seconds as f64 + time.frac);
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn lee_escribe_y_limpia_energy_level_txxx() {
        let temp_dir = std::env::temp_dir();
        let file_path = temp_dir.join(format!("kumbia_energy_test_{}.mp3", std::process::id()));
        // Escribir cabecera mínima de archivo para permitir adjuntar tag ID3
        fs::write(&file_path, &[0u8; 64]).unwrap();

        let adapter = Id3Adapter;

        // 1. Escribir EnergyLevel = 6 junto con un comentario limpio
        let write_update = MetadataUpdate {
            path: file_path.to_string_lossy().to_string(),
            comment: Some("Versión acordeón".to_string()),
            initial_key: Some("6A".to_string()),
            energy_level: Some(6),
            ..Default::default()
        };
        adapter.write(&file_path, &write_update).unwrap();

        let meta = adapter.read(&file_path).unwrap();
        assert_eq!(meta.energy_level, Some(6));
        assert_eq!(meta.initial_key.as_deref(), Some("6A"));
        assert_eq!(meta.comment.as_deref(), Some("Versión acordeón"));

        // 2. Limpiar EnergyLevel enviando 0
        let clear_update = MetadataUpdate {
            path: file_path.to_string_lossy().to_string(),
            energy_level: Some(0),
            ..Default::default()
        };
        adapter.write(&file_path, &clear_update).unwrap();

        let meta_cleared = adapter.read(&file_path).unwrap();
        assert_eq!(meta_cleared.energy_level, None);

        let _ = fs::remove_file(&file_path);
    }

    #[test]
    fn escribe_lee_y_limpia_calificacion_popm() {
        let file_path = std::env::temp_dir().join(format!(
            "kumbia_rating_test_{}.mp3",
            std::process::id()
        ));
        fs::write(&file_path, &[0u8; 64]).unwrap();
        let adapter = Id3Adapter;

        adapter
            .write(
                &file_path,
                &MetadataUpdate {
                    path: file_path.to_string_lossy().to_string(),
                    rating: Some(4.0),
                    ..Default::default()
                },
            )
            .unwrap();
        let meta = adapter.read(&file_path).unwrap();
        assert_eq!(meta.rating, Some(4.0));

        // El marco POPM usa la escala de Windows (4 estrellas = 196).
        let tag = Tag::read_from_path(&file_path).unwrap();
        let popm = tag
            .frames()
            .find_map(|frame| match frame.content() {
                Content::Popularimeter(p) if frame.id() == "POPM" => Some(p.clone()),
                _ => None,
            })
            .expect("POPM escrito");
        assert_eq!(popm.rating, 196);
        assert!(tag.extended_texts().all(|t| !t.description.eq_ignore_ascii_case("RATING")));

        // Media estrella: TXXX RATING conserva 3.5 y POPM redondea a 4★ (196).
        adapter
            .write(
                &file_path,
                &MetadataUpdate {
                    path: file_path.to_string_lossy().to_string(),
                    rating: Some(3.5),
                    ..Default::default()
                },
            )
            .unwrap();
        let meta_half = adapter.read(&file_path).unwrap();
        assert_eq!(meta_half.rating, Some(3.5));
        let tag_half = Tag::read_from_path(&file_path).unwrap();
        let rating_text = tag_half
            .extended_texts()
            .find(|t| t.description.eq_ignore_ascii_case("RATING"))
            .map(|t| t.value.clone());
        assert_eq!(rating_text.as_deref(), Some("3.5"));
        let popm_half = tag_half
            .frames()
            .find_map(|frame| match frame.content() {
                Content::Popularimeter(p) if frame.id() == "POPM" => Some(p.rating),
                _ => None,
            })
            .expect("POPM escrito para media estrella");
        assert_eq!(popm_half, 196);

        adapter
            .write(
                &file_path,
                &MetadataUpdate {
                    path: file_path.to_string_lossy().to_string(),
                    rating: Some(0.0),
                    ..Default::default()
                },
            )
            .unwrap();
        let cleared = adapter.read(&file_path).unwrap();
        assert_eq!(cleared.rating, None);
        let tag_cleared = Tag::read_from_path(&file_path).unwrap();
        assert!(tag_cleared.frames().all(|frame| frame.id() != "POPM"));
        assert!(tag_cleared
            .extended_texts()
            .all(|t| !t.description.eq_ignore_ascii_case("RATING")));

        let _ = fs::remove_file(&file_path);
    }

    fn list_riff_chunks(bytes: &[u8]) -> Vec<([u8; 4], usize, usize)> {
        let mut chunks = Vec::new();
        let mut off = 12usize;
        while off + 8 <= bytes.len() {
            let id = [bytes[off], bytes[off + 1], bytes[off + 2], bytes[off + 3]];
            let size = u32::from_le_bytes(bytes[off + 4..off + 8].try_into().unwrap()) as usize;
            chunks.push((id, off + 8, size));
            off += 8 + size + (size % 2);
        }
        chunks
    }

    #[test]
    fn encode_ansi_compone_acentos_descompuestos() {
        // "canción" en forma descompuesta (o + U+0301), como la guardan
        // herramientas tipo dBPowerAmp en ID3: debe salir ó (0xF3), no '?'.
        assert_eq!(encode_ansi("cancio\u{301}n"), b"canci\xf3n");
        assert_eq!(encode_ansi("El nin\u{303}o"), b"El ni\xf1o");
        assert_eq!(encode_ansi("Pingüino"), b"Ping\xfcino");
        assert_eq!(encode_ansi("Sin acentos"), b"Sin acentos");
    }

    #[test]
    fn wav_tolera_id3_viejo_desalineado_sin_relleno() {
        // Layout que dejaba el escritor antiguo: chunk `id3 ` con tamaño
        // declarado par pero payload impar SIN byte de relleno, seguido del
        // LIST/INFO inmediatamente (desalineado 1 byte para un lector estricto).
        let fmt_payload: [u8; 16] = [
            1, 0, 2, 0, 44, 0xAC, 0, 0, 0x10, 0xB1, 0x02, 0, 4, 0, 16, 0,
        ];
        let data_payload: [u8; 8] = [1, 2, 3, 4, 5, 6, 7, 8];
        let mut body: Vec<u8> = Vec::new();
        body.extend_from_slice(b"fmt ");
        body.extend_from_slice(&(fmt_payload.len() as u32).to_le_bytes());
        body.extend_from_slice(&fmt_payload);
        body.extend_from_slice(b"data");
        body.extend_from_slice(&(data_payload.len() as u32).to_le_bytes());
        body.extend_from_slice(&data_payload);
        // id3 viejo: 5 bytes de payload, tamaño declarado 6 (par), sin relleno.
        body.extend_from_slice(b"id3 ");
        body.extend_from_slice(&6u32.to_le_bytes());
        body.extend_from_slice(&[0xFF, 0x41, 0x42, 0x43, 0x44]);
        // LIST/INFO viejo a continuación (queda desalineado a propósito).
        let viejo = build_riff_info_chunk(&[("INAM", "Viejo".to_string())]).unwrap();
        body.extend_from_slice(&viejo);

        let mut wav: Vec<u8> = Vec::new();
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&((body.len() + 4) as u32).to_le_bytes());
        wav.extend_from_slice(b"WAVE");
        wav.extend_from_slice(&body);

        let file_path = std::env::temp_dir().join(format!(
            "kumbia_wav_misaligned_{}.wav",
            std::process::id()
        ));
        fs::write(&file_path, &wav).unwrap();

        let adapter = Id3Adapter;
        let update = MetadataUpdate {
            path: file_path.to_string_lossy().to_string(),
            title: Some("Canción nueva".to_string()),
            artist: Some("Sonido 2000".to_string()),
            ..Default::default()
        };
        adapter.write(&file_path, &update).unwrap();

        let meta = adapter.read(&file_path).unwrap();
        assert_eq!(meta.title.as_deref(), Some("Canción nueva"));

        let bytes = fs::read(&file_path).unwrap();
        let riff_size = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
        assert_eq!(riff_size, bytes.len() - 8);
        let chunks = list_riff_chunks(&bytes);
        let ids: Vec<String> = chunks
            .iter()
            .map(|(id, _, _)| String::from_utf8_lossy(id).to_string())
            .collect();
        assert_eq!(ids, vec!["fmt ", "id3 ", "data", "LIST"]);
        let (_, data_off, data_size) = chunks[2];
        assert_eq!(&bytes[data_off..data_off + data_size], &data_payload);

        let _ = fs::remove_file(&file_path);
    }

    #[test]
    fn wav_escribe_id3_antes_de_data_y_regenera_info() {
        // WAV sintético: fmt + data + un LIST/INFO viejo que debe sustituirse.
        let fmt_payload: [u8; 16] = [
            1, 0, 2, 0, 44, 0xAC, 0, 0, 0x10, 0xB1, 0x02, 0, 4, 0, 16, 0,
        ];
        let data_payload: [u8; 8] = [10, 20, 30, 40, 50, 60, 70, 80];
        let mut body: Vec<u8> = Vec::new();
        body.extend_from_slice(b"fmt ");
        body.extend_from_slice(&(fmt_payload.len() as u32).to_le_bytes());
        body.extend_from_slice(&fmt_payload);
        body.extend_from_slice(b"data");
        body.extend_from_slice(&(data_payload.len() as u32).to_le_bytes());
        body.extend_from_slice(&data_payload);
        // LIST/INFO heredado y obsoleto.
        let viejo = build_riff_info_chunk(&[("INAM", "Título viejo".to_string())]).unwrap();
        body.extend_from_slice(&viejo);

        let mut wav: Vec<u8> = Vec::new();
        wav.extend_from_slice(b"RIFF");
        wav.extend_from_slice(&((body.len() + 4) as u32).to_le_bytes());
        wav.extend_from_slice(b"WAVE");
        wav.extend_from_slice(&body);

        let file_path = std::env::temp_dir().join(format!(
            "kumbia_wav_test_{}.wav",
            std::process::id()
        ));
        fs::write(&file_path, &wav).unwrap();

        let adapter = Id3Adapter;
        let update = MetadataUpdate {
            path: file_path.to_string_lossy().to_string(),
            title: Some("Mi canción".to_string()),
            artist: Some("Sonido 2000".to_string()),
            album: Some("Fiesta en la Selva".to_string()),
            genre: Some("Cumbia Amazónica".to_string()),
            year: Some(1976),
            track_number: Some(1),
            total_tracks: Some(12),
            ..Default::default()
        };
        adapter.write(&file_path, &update).unwrap();

        // La app relee sus valores desde el ID3 incrustado.
        let meta = adapter.read(&file_path).unwrap();
        assert_eq!(meta.title.as_deref(), Some("Mi canción"));
        assert_eq!(meta.artist.as_deref(), Some("Sonido 2000"));
        assert_eq!(meta.album.as_deref(), Some("Fiesta en la Selva"));
        assert_eq!(meta.year, Some(1976));
        assert_eq!(meta.track_number, Some(1));

        // Estructura: fmt, id3 (antes de data), data intacto, LIST/INFO nuevo.
        let bytes = fs::read(&file_path).unwrap();
        let riff_size = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
        assert_eq!(riff_size, bytes.len() - 8);
        let chunks = list_riff_chunks(&bytes);
        let ids: Vec<String> = chunks
            .iter()
            .map(|(id, _, _)| String::from_utf8_lossy(id).to_string())
            .collect();
        let id3_pos = ids.iter().position(|c| c == "id3 ").expect("chunk id3");
        let data_pos = ids.iter().position(|c| c == "data").expect("chunk data");
        assert!(id3_pos < data_pos, "el id3 debe ir antes de data: {:?}", ids);
        let (_, data_off, data_size) = chunks[data_pos];
        assert_eq!(&bytes[data_off..data_off + data_size], &data_payload);

        let info_pos = ids.iter().position(|c| c == "LIST").expect("LIST INFO");
        let (_, info_off, _) = chunks[info_pos];
        assert_eq!(&bytes[info_off..info_off + 4], b"INFO");
        // INAM en ANSI/cp1252 con terminador NUL ("ó" = 0xF3).
        let info_bytes = &bytes[info_off..];
        let inam_at = info_bytes.windows(4).position(|w| w == b"INAM").unwrap();
        let expected_inam: &[u8] = b"Mi canci\xf3n\0";
        let inam_payload =
            &info_bytes[inam_at + 8..inam_at + 8 + expected_inam.len()];
        assert_eq!(inam_payload, expected_inam);

        let _ = fs::remove_file(&file_path);
    }
}
