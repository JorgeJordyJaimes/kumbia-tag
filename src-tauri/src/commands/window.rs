use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, State, WebviewUrl, WebviewWindowBuilder};

use crate::domain::metadata::AudioMetadata;

/// Elemento compacto de la cola de calibración. No incluye la letra: la ventana
/// la lee bajo demanda al cambiar de pista.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationQueueItemPayload {
    pub path: String,
    pub title: String,
    pub artist: String,
    pub has_lyrics: bool,
    pub duration_secs: Option<f64>,
}

/// Línea del borrador de calibración, con los campos que usa el estudio.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationLinePayload {
    pub time: f64,
    #[serde(default)]
    pub end_time: Option<f64>,
    pub text: String,
    #[serde(default)]
    pub is_stanza_start: Option<bool>,
    #[serde(default)]
    pub kind: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationLoopRange {
    pub start: f64,
    pub end: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationPlaybackPayload {
    pub current_time: f64,
    pub rate: f64,
    #[serde(rename = "loop")]
    pub loop_range: Option<CalibrationLoopRange>,
}

/// Sesión completa que la ventana principal entrega a la ventana de calibración.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalibrationSessionPayload {
    pub queue: Vec<CalibrationQueueItemPayload>,
    pub index: usize,
    pub track: AudioMetadata,
    pub lines: Vec<CalibrationLinePayload>,
    pub mode: String,
    pub active_line_index: i32,
    pub playback: CalibrationPlaybackPayload,
}

/// Estado en memoria de la sesión transferida. No se persiste en disco.
#[derive(Default)]
pub struct CalibrationWindowState(pub Mutex<Option<CalibrationSessionPayload>>);

const WINDOW_LABEL: &str = "lyrics-calibration";
const SESSION_EVENT: &str = "lyrics-calibration-session";

/// Devuelve el primer monitor distinto del que ocupa la ventana principal.
fn second_monitor(app: &AppHandle) -> Option<tauri::Monitor> {
    let main_position = app
        .get_webview_window("main")
        .and_then(|window| window.current_monitor().ok().flatten())
        .map(|monitor| *monitor.position());

    let monitors = app.available_monitors().ok()?;
    match main_position {
        Some(position) => monitors
            .into_iter()
            .find(|monitor| *monitor.position() != position),
        None => monitors.into_iter().nth(1),
    }
}

fn place_on_second_monitor(app: &AppHandle, window: &tauri::WebviewWindow) {
    if let Some(monitor) = second_monitor(app) {
        let position = monitor.position();
        let _ = window.set_position(PhysicalPosition::new(position.x, position.y));
        let _ = window.maximize();
    }
}

/// Abre la ventana independiente de calibración o actualiza la existente.
#[tauri::command]
pub async fn open_lyrics_calibration_window(
    app: AppHandle,
    state: State<'_, CalibrationWindowState>,
    session: CalibrationSessionPayload,
    destination: Option<String>,
) -> Result<(), String> {
    {
        let mut guard = state.0.lock().map_err(|error| error.to_string())?;
        *guard = Some(session.clone());
    }

    let wants_second_screen = destination.as_deref() == Some("second");

    if let Some(window) = app.get_webview_window(WINDOW_LABEL) {
        if wants_second_screen {
            place_on_second_monitor(&app, &window);
        }
        window
            .emit(SESSION_EVENT, &session)
            .map_err(|error| error.to_string())?;
        window.set_focus().map_err(|error| error.to_string())?;
        return Ok(());
    }

    let window = WebviewWindowBuilder::new(
        &app,
        WINDOW_LABEL,
        WebviewUrl::App("index.html?calibration=1".into()),
    )
    .title("Calibración de letras — Kumbia Tag")
    .inner_size(1280.0, 900.0)
    .min_inner_size(960.0, 640.0)
    .resizable(true)
    .focused(true)
    .build()
    .map_err(|error| error.to_string())?;

    if wants_second_screen {
        place_on_second_monitor(&app, &window);
    } else {
        let _ = window.center();
    }
    let _ = window.set_focus();
    Ok(())
}

/// Devuelve la sesión transferida; `None` si la ventana se abrió sin datos.
#[tauri::command]
pub fn get_lyrics_calibration_session(
    state: State<'_, CalibrationWindowState>,
) -> Option<CalibrationSessionPayload> {
    state
        .0
        .lock()
        .ok()
        .and_then(|guard| guard.clone())
}

/// Enfoca la ventana de calibración si ya está abierta. La ventana principal
/// lo usa para no abrir una segunda sesión integrada en paralelo.
#[tauri::command]
pub fn focus_lyrics_calibration_window(app: AppHandle) -> bool {
    if let Some(window) = app.get_webview_window(WINDOW_LABEL) {
        let _ = window.set_focus();
        true
    } else {
        false
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializa_la_sesion_en_camel_case() {
        let line = CalibrationLinePayload {
            time: 1.0,
            end_time: Some(2.5),
            text: "Hola".to_string(),
            is_stanza_start: Some(true),
            kind: Some("lyric".to_string()),
        };
        let value = serde_json::to_value(&line).expect("serializa la línea");
        assert_eq!(value["endTime"], 2.5);
        assert_eq!(value["isStanzaStart"], true);

        let playback = CalibrationPlaybackPayload {
            current_time: 12.3,
            rate: 0.75,
            loop_range: Some(CalibrationLoopRange {
                start: 10.0,
                end: 14.0,
            }),
        };
        let value = serde_json::to_value(&playback).expect("serializa el transporte");
        assert_eq!(value["currentTime"], 12.3);
        assert_eq!(value["loop"]["start"], 10.0);
    }
}
