use regex::Regex;
use serde::Serialize;
use std::sync::OnceLock;

fn timestamp_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"\[(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.:,](\d{1,3}))?\]").unwrap()
    })
}

fn metadata_regex() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| Regex::new(r"(?i)^\[[a-zA-Z]{2,8}:").unwrap())
}

/// Tipo de línea: el texto plano es letra; `♪` y `♫` son marcadores explícitos;
/// un timestamp sin texto es un ancla de tiempo.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum LyricLineKind {
    Lyric,
    Instrumental,
    Note,
    Anchor,
}

/// Una línea de letra tal como la consume el frontend.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LyricLine {
    /// Segundos desde el inicio; `-1` para líneas sin sincronizar.
    pub time: f64,
    pub text: String,
    pub is_stanza_start: bool,
    pub kind: LyricLineKind,
}

fn classify_line(text: &str) -> LyricLineKind {
    match text.trim() {
        "♪" => LyricLineKind::Instrumental,
        "♫" => LyricLineKind::Note,
        "" => LyricLineKind::Anchor,
        _ => LyricLineKind::Lyric,
    }
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct ParsedLyrics {
    pub synced: bool,
    pub lines: Vec<LyricLine>,
    pub raw: String,
}

fn round_two(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

/// Parsea LRC o letra plana con la misma semántica que `parseLrc` del
/// frontend: admite `[mm:ss.xx]`, `[mm:ss,xx]`, `[hh:mm:ss.xx]`, varios
/// timestamps por línea, metadatos `[ar:...]` y líneas sin tiempo.
///
/// Si no hay ningún timestamp, interpola las líneas a lo largo de la
/// duración de la pista (o 180 s por defecto) y marca `synced = false`.
pub fn parse_lrc(content: &str, track_duration: Option<f64>) -> ParsedLyrics {
    if content.trim().is_empty() {
        return ParsedLyrics {
            synced: false,
            lines: Vec::new(),
            raw: String::new(),
        };
    }

    let mut lines: Vec<LyricLine> = Vec::new();
    let mut has_valid_timestamps = false;
    let mut pending_stanza_break = false;

    for raw_line in content.lines() {
        let trimmed = raw_line.trim();
        if trimmed.is_empty() {
            if !lines.is_empty() {
                pending_stanza_break = true;
            }
            continue;
        }

        // Ignora cabeceras como [ar:Artista], [ti:Título], [al:Álbum].
        if metadata_regex().is_match(trimmed) {
            continue;
        }

        let captures: Vec<_> = timestamp_regex().captures_iter(trimmed).collect();
        if captures.is_empty() {
            lines.push(LyricLine {
                time: -1.0,
                text: trimmed.to_string(),
                is_stanza_start: pending_stanza_break,
                kind: classify_line(trimmed),
            });
            pending_stanza_break = false;
            continue;
        }

        has_valid_timestamps = true;
        let text = timestamp_regex().replace_all(trimmed, "").trim().to_string();
        let kind = classify_line(&text);
        let mut stanza_start = if kind == LyricLineKind::Anchor {
            false
        } else {
            pending_stanza_break
        };

        for capture in captures {
            let hours: u32 = capture
                .get(1)
                .and_then(|m| m.as_str().parse().ok())
                .unwrap_or(0);
            let minutes: u32 = capture
                .get(2)
                .and_then(|m| m.as_str().parse().ok())
                .unwrap_or(0);
            let seconds: u32 = capture
                .get(3)
                .and_then(|m| m.as_str().parse().ok())
                .unwrap_or(0);
            let millis = capture
                .get(4)
                .map(|m| format!("0.{}", m.as_str()).parse::<f64>().unwrap_or(0.0))
                .unwrap_or(0.0);

            let total = round_two(
                hours as f64 * 3600.0
                    + minutes as f64 * 60.0
                    + seconds as f64
                    + millis,
            );

            lines.push(LyricLine {
                time: total,
                text: text.clone(),
                is_stanza_start: stanza_start,
                kind: kind.clone(),
            });
            stanza_start = false;
        }

        // Un ancla de tiempo no consume el corte de estrofa pendiente.
        if kind != LyricLineKind::Anchor {
            pending_stanza_break = false;
        }
    }

    if lines.is_empty() {
        return ParsedLyrics {
            synced: false,
            lines: Vec::new(),
            raw: content.to_string(),
        };
    }

    if !has_valid_timestamps {
        let duration = track_duration.filter(|value| *value > 0.0).unwrap_or(180.0);
        let intro = 8.0_f64.min(duration * 0.05);
        let outro = 8.0_f64.min(duration * 0.05);
        let vocal_duration = 1.0_f64.max(duration - intro - outro);
        let step = vocal_duration / lines.len() as f64;

        for (index, line) in lines.iter_mut().enumerate() {
            line.time = round_two(intro + index as f64 * step);
        }

        return ParsedLyrics {
            synced: false,
            lines,
            raw: content.to_string(),
        };
    }

    ParsedLyrics {
        synced: true,
        lines,
        raw: content.to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_standard_and_comma_timestamps() {
        let parsed = parse_lrc("[00:12.45]Hola\n[00:15,50]Mundo", Some(200.0));
        assert!(parsed.synced);
        assert_eq!(parsed.lines.len(), 2);
        assert_eq!(parsed.lines[0].time, 12.45);
        assert_eq!(parsed.lines[0].text, "Hola");
        assert_eq!(parsed.lines[1].time, 15.5);
        assert_eq!(parsed.lines[1].text, "Mundo");
    }

    #[test]
    fn ignores_metadata_and_marks_stanza_breaks() {
        let parsed = parse_lrc(
            "[AR:Grupo]\n[00:01.00]Uno\n\n[00:05.00]Dos\n[00:09.00]Tres",
            Some(200.0),
        );
        assert_eq!(parsed.lines.len(), 3);
        assert!(!parsed.lines[0].is_stanza_start);
        assert!(parsed.lines[1].is_stanza_start);
        assert!(!parsed.lines[2].is_stanza_start);
    }

    #[test]
    fn supports_multiple_timestamps_per_line() {
        let parsed = parse_lrc("[00:10.00][00:20.00]Coro", Some(200.0));
        assert_eq!(parsed.lines.len(), 2);
        assert_eq!(parsed.lines[0].time, 10.0);
        assert_eq!(parsed.lines[1].time, 20.0);
        assert_eq!(parsed.lines[0].text, "Coro");
        assert_eq!(parsed.lines[1].text, "Coro");
    }

    #[test]
    fn supports_hour_timestamps() {
        let parsed = parse_lrc("[01:00:12.45]Tarde", Some(4000.0));
        assert_eq!(parsed.lines[0].time, 3612.45);
    }

    #[test]
    fn interpolates_plain_lyrics() {
        let parsed = parse_lrc("Primera\nSegunda\nTercera", Some(100.0));
        assert!(!parsed.synced);
        assert_eq!(parsed.lines.len(), 3);
        assert_eq!(parsed.lines[0].time, 5.0);
        assert!(parsed.lines[2].time < 100.0);
    }

    #[test]
    fn empty_content_returns_empty_result() {
        let parsed = parse_lrc("   \n  ", Some(100.0));
        assert!(!parsed.synced);
        assert!(parsed.lines.is_empty());
        assert!(parsed.raw.is_empty());
    }

    #[test]
    fn untimed_lines_are_preserved_with_minus_one() {
        let parsed = parse_lrc("[00:01.00]Uno\nSin tiempo\n[00:03.00]Tres", Some(10.0));
        assert_eq!(parsed.lines.len(), 3);
        assert_eq!(parsed.lines[1].time, -1.0);
        assert_eq!(parsed.lines[1].text, "Sin tiempo");
    }

    #[test]
    fn timestamp_only_lines_are_anchors_not_instrumentals() {
        let parsed = parse_lrc(
            "[00:19.41] Óyeme Leticia, óyeme Leticia\n\
             [00:21.95]\n\
             [00:21.95] Óyeme Leticia esta canción\n\
             [00:24.10]\n\
             [00:24.10] Óyeme Leticia, óyeme Leticia",
            Some(180.0),
        );

        assert_eq!(parsed.lines.len(), 5);
        assert_eq!(parsed.lines[1].kind, LyricLineKind::Anchor);
        assert_eq!(parsed.lines[1].text, "");
        assert_eq!(parsed.lines[3].kind, LyricLineKind::Anchor);
        assert!(!parsed
            .lines
            .iter()
            .any(|line| line.kind == LyricLineKind::Instrumental));
    }

    #[test]
    fn classifies_note_and_instrumental_markers() {
        let parsed = parse_lrc("[00:01.00] ♪\n[00:05.00] ♫", Some(20.0));
        assert_eq!(parsed.lines[0].kind, LyricLineKind::Instrumental);
        assert_eq!(parsed.lines[1].kind, LyricLineKind::Note);
        assert_eq!(parsed.lines[0].text, "♪");
        assert_eq!(parsed.lines[1].text, "♫");
    }
}
