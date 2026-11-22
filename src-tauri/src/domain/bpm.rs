use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Bpm(f32);

impl Bpm {
    pub fn new(val: f32) -> Result<Self, String> {
        if val <= 0.0 || val > 400.0 {
            return Err(format!("Invalid BPM value: {}. Must be between 1.0 and 400.0", val));
        }
        // Round to 1 decimal place
        let rounded = (val * 10.0).round() / 10.0;
        Ok(Self(rounded))
    }

    pub fn value(&self) -> f32 {
        self.0
    }

    pub fn to_display_string(&self) -> String {
        format!("{:.1}", self.0)
    }
}

impl From<Bpm> for f32 {
    fn from(b: Bpm) -> Self {
        b.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn redondea_a_un_decimal() {
        assert_eq!(Bpm::new(120.04).unwrap().value(), 120.0);
        assert_eq!(Bpm::new(120.06).unwrap().value(), 120.1);
    }

    #[test]
    fn rechaza_valores_fuera_de_rango() {
        assert!(Bpm::new(0.0).is_err());
        assert!(Bpm::new(-10.0).is_err());
        assert!(Bpm::new(400.1).is_err());
    }

    #[test]
    fn formatea_con_un_decimal() {
        assert_eq!(Bpm::new(95.25).unwrap().to_display_string(), "95.3");
    }
}
