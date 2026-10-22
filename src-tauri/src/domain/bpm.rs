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
