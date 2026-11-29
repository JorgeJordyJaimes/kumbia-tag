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
        let mut tag = Tag::read_from_path(path).unwrap_or_else(|_| Tag::new());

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
            super::write_id3_energy_level(&mut tag, energy);
        }
        if let Some(ref cover_b64) = update.cover_bytes_base64 {
            if cover_b64 == "REMOVE" {
                tag.remove_all_pictures();
                if let Some(parent) = path.parent() {
                    let _ = std::fs::remove_file(parent.join("cover.jpg"));
                    let _ = std::fs::remove_file(parent.join("folder.jpg"));
                    let _ = std::fs::remove_file(parent.join("cover.png"));
                    let _ = std::fs::remove_file(parent.join("folder.png"));
                }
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
            write_txxx(&mut tag, "FORMATO", update.release_format.as_deref());
        }
        if update.physical_side.is_some() {
            write_txxx(&mut tag, "LADO_FISICO", update.physical_side.as_deref());
        }
        if update.vocal_lead.is_some() {
            write_txxx(&mut tag, "VOZ", update.vocal_lead.as_deref());
        }
        if update.real_composer.is_some() {
            write_txxx(&mut tag, "COMPOSITOR_REAL", update.real_composer.as_deref());
        }
        if update.support_credit.is_some() {
            write_txxx(&mut tag, "CREDITO_SOPORTE", update.support_credit.as_deref());
        }
        if update.is_compilation.is_some() {
            write_txxx_bool(&mut tag, "ES_RECOPILATORIO", update.is_compilation);
            if let Some(comp) = update.is_compilation {
                if comp {
                    tag.set_text("TCMP", "1");
                } else {
                    tag.remove("TCMP");
                }
            }
        }
        if update.is_various_artists.is_some() {
            write_txxx_bool(&mut tag, "ES_VARIOS_ARTISTAS", update.is_various_artists);
        }
        if update.is_split_release.is_some() {
            write_txxx_bool(&mut tag, "ES_DISCO_SPLIT", update.is_split_release);
        }
        if update.is_reissue.is_some() {
            write_txxx_bool(&mut tag, "ES_REEDICION", update.is_reissue);
        }
        if update.original_release_catalog.is_some() {
            write_txxx(&mut tag, "ALBUM_ORIGINAL_CATALOGO", update.original_release_catalog.as_deref());
        }
        if update.is_medley.is_some() {
            write_txxx_bool(&mut tag, "ES_MOSAICO", update.is_medley);
        }
        if update.is_45_only.is_some() {
            write_txxx_bool(&mut tag, "SOLO_EN_45", update.is_45_only);
        }
        if update.is_included_in_lp.is_some() {
            write_txxx_bool(&mut tag, "INCLUIDO_EN_LP", update.is_included_in_lp);
        }
        if update.is_extracted_from_lp.is_some() {
            write_txxx_bool(&mut tag, "EXTRAIDO_DE_LP", update.is_extracted_from_lp);
        }
        if update.related_lp_catalog.is_some() {
            write_txxx(&mut tag, "LP_RELACIONADO", update.related_lp_catalog.as_deref());
        }
        if update.is_unreleased_recording.is_some() {
            write_txxx_bool(&mut tag, "ES_GRABACION_INEDITA", update.is_unreleased_recording);
        }
        if update.origin_45_catalog.is_some() {
            write_txxx(&mut tag, "SINGLE_ORIGEN_CATALOGO", update.origin_45_catalog.as_deref());
        }
        if update.agent_notes.is_some() {
            write_txxx(&mut tag, "NOTA_PARA_EL_AGENTE", update.agent_notes.as_deref());
        }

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
}
