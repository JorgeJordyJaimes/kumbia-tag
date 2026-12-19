"""Preparación de audio: decodificación con FFmpeg y separación vocal con Demucs."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path


class AudioPrepError(RuntimeError):
    """Error al preparar el audio de origen o aislar la voz."""


def decode_to_wav16k(src: Path, dest: Path) -> Path:
    """Decodifica ``src`` a WAV mono de 16 kHz en ``dest`` usando FFmpeg."""
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(src),
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "pcm_s16le",
        str(dest),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not dest.exists():
        detail = (result.stderr or "").strip() or "FFmpeg no generó el archivo de salida"
        raise AudioPrepError(f"FFmpeg falló al decodificar {src}: {detail}")
    return dest


def separate_vocals(src: Path, work_dir: Path) -> Path:
    """Separa la pista vocal de ``src`` con Demucs y devuelve la ruta de ``vocals.wav``."""
    cmd = [
        sys.executable,
        "-m",
        "demucs",
        "--two-stems=vocals",
        "-n",
        "htdemucs",
        "-d",
        "cuda",
        "-o",
        str(work_dir),
        str(src),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        detail = (result.stderr or "").strip()
        raise AudioPrepError(f"Demucs falló al separar {src}: {detail}")
    vocals = work_dir / "htdemucs" / src.stem / "vocals.wav"
    if not vocals.exists():
        raise AudioPrepError(f"Demucs no generó la pista vocal esperada: {vocals}")
    return vocals
