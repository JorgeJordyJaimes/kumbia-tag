use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MusicalKey {
    pub musical: String, // e.g. "A Minor"
    pub camelot: String, // e.g. "8A"
}

impl MusicalKey {
    pub fn from_musical(musical_str: &str) -> Option<Self> {
        let trimmed = musical_str.trim();
        let camelot = Self::musical_to_camelot(trimmed)?;
        Some(Self {
            musical: trimmed.to_string(),
            camelot: camelot.to_string(),
        })
    }

    pub fn from_camelot(camelot_str: &str) -> Option<Self> {
        let trimmed = camelot_str.trim().to_uppercase();
        let musical = Self::camelot_to_musical(&trimmed)?;
        Some(Self {
            musical: musical.to_string(),
            camelot: trimmed,
        })
    }

    pub fn from_any(raw: &str) -> Option<Self> {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            return None;
        }

        // Try Camelot format first (e.g. "8A", "11B")
        if let Some(key) = Self::from_camelot(trimmed) {
            return Some(key);
        }

        // Try classical musical key format
        Self::from_musical(trimmed)
    }

    fn musical_to_camelot(musical: &str) -> Option<&'static str> {
        let lower = musical.to_lowercase();
        match lower.as_str() {
            // Major keys -> B
            "b major" | "b" | "bmaj" => Some("1B"),
            "f# major" | "f#" | "gb major" | "gb" => Some("2B"),
            "c# major" | "c#" | "db major" | "db" => Some("3B"),
            "g# major" | "g#" | "ab major" | "ab" => Some("4B"),
            "d# major" | "d#" | "eb major" | "eb" => Some("5B"),
            "a# major" | "a#" | "bb major" | "bb" => Some("6B"),
            "f major" | "f" | "fmaj" => Some("7B"),
            "c major" | "c" | "cmaj" => Some("8B"),
            "g major" | "g" | "gmaj" => Some("9B"),
            "d major" | "d" | "dmaj" => Some("10B"),
            "a major" | "a" | "amaj" => Some("11B"),
            "e major" | "e" | "emaj" => Some("12B"),

            // Minor keys -> A
            "ab minor" | "g#m" | "g# minor" | "abm" => Some("1A"),
            "eb minor" | "d#m" | "d# minor" | "ebm" => Some("2A"),
            "bb minor" | "a#m" | "a# minor" | "bbm" => Some("3A"),
            "f minor" | "fm" | "fmin" => Some("4A"),
            "c minor" | "cm" | "cmin" => Some("5A"),
            "g minor" | "gm" | "gmin" => Some("6A"),
            "d minor" | "dm" | "dmin" => Some("7A"),
            "a minor" | "am" | "amin" => Some("8A"),
            "e minor" | "em" | "emin" => Some("9A"),
            "b minor" | "bm" | "bmin" => Some("10A"),
            "f# minor" | "f#m" | "gbm" | "gb minor" => Some("11A"),
            "c# minor" | "c#m" | "dbm" | "db minor" => Some("12A"),

            _ => None,
        }
    }

    fn camelot_to_musical(camelot: &str) -> Option<&'static str> {
        match camelot {
            "1B" => Some("B Major"),
            "2B" => Some("F# Major"),
            "3B" => Some("Db Major"),
            "4B" => Some("Ab Major"),
            "5B" => Some("Eb Major"),
            "6B" => Some("Bb Major"),
            "7B" => Some("F Major"),
            "8B" => Some("C Major"),
            "9B" => Some("G Major"),
            "10B" => Some("D Major"),
            "11B" => Some("A Major"),
            "12B" => Some("E Major"),

            "1A" => Some("Ab Minor"),
            "2A" => Some("Eb Minor"),
            "3A" => Some("Bb Minor"),
            "4A" => Some("F Minor"),
            "5A" => Some("C Minor"),
            "6A" => Some("G Minor"),
            "7A" => Some("D Minor"),
            "8A" => Some("A Minor"),
            "9A" => Some("E Minor"),
            "10A" => Some("B Minor"),
            "11A" => Some("F# Minor"),
            "12A" => Some("C# Minor"),

            _ => None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn convierte_camelot_a_notacion_musical() {
        assert_eq!(MusicalKey::from_camelot("8A").unwrap().musical, "A Minor");
        assert_eq!(MusicalKey::from_camelot("8B").unwrap().musical, "C Major");
    }

    #[test]
    fn convierte_notacion_musical_a_camelot() {
        assert_eq!(MusicalKey::from_any("am").unwrap().camelot, "8A");
        assert_eq!(MusicalKey::from_any("C Major").unwrap().camelot, "8B");
    }

    #[test]
    fn acepta_camelot_directo_y_rechaza_valores_invalidos() {
        assert_eq!(MusicalKey::from_any("12B").unwrap().camelot, "12B");
        assert!(MusicalKey::from_any("H").is_none());
        assert!(MusicalKey::from_any("").is_none());
    }
}
