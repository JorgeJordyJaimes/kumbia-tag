"""Configuración y constantes del compañero de transcripción de letras."""

from __future__ import annotations

import os
from pathlib import Path

# Extensiones de audio soportadas por KumbiaTag (en minúsculas y con punto).
AUDIO_EXTENSIONS: set[str] = {
    ".mp3",
    ".flac",
    ".m4a",
    ".mp4",
    ".aac",
    ".wav",
    ".wave",
    ".wma",
    ".asf",
    ".aiff",
    ".aif",
}

DEFAULT_MODEL = "large-v3"

DOMAIN_PROMPT = (
    "Letra de cumbia peruana y chicha en español. Vocabulario frecuente: "
    "cumbia, chicha, selva, huayno, guitarra, acordeón, bailar, corazón, amor, "
    "Grupo, Orquesta, Los, Las, Perú, Lima, Pucallpa, Iquitos, Tarapoto, "
    "Huancayo, Chacalón, Rossy War, Agua Marina, Armonía 10, Corazón Serrano, "
    "Pintura Roja, Zaperoko, Explosión de Iquitos."
)

MIN_WORD_PROBABILITY = 0.35
MIN_SEGMENT_AVG_LOGPROB = -1.0
MAX_NO_SPEECH_PROB = 0.6

PAUSE_SPLIT_SECONDS = 0.8
MAX_LINE_CHARS = 42
MAX_LINE_SECONDS = 8.0


def state_dir() -> Path:
    """Directorio de estado del compañero.

    Prioriza ``KUMBIA_COMPANION_STATE_DIR``, luego ``%LOCALAPPDATA%`` en
    Windows y, como último recurso fuera de Windows, ``Path.home()``.
    """
    override = os.environ.get("KUMBIA_COMPANION_STATE_DIR")
    if override:
        return Path(override)
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        return Path(local_app_data) / "KumbiaTag" / "lyrics-companion"
    return Path.home() / ".local" / "share" / "KumbiaTag" / "lyrics-companion"
