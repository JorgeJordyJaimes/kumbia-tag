"""Descubrimiento de audios y reglas de omisión seguras del compañero."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import mutagen
from mutagen.asf import ASFTags
from mutagen.flac import VCFLACDict
from mutagen.id3 import ID3
from mutagen.mp4 import MP4Tags

from .config import AUDIO_EXTENSIONS
from .state import (
    EstadoStore,
    STATUS_ERROR,
    STATUS_HECHO,
    STATUS_OMITIDO_LETRA,
    STATUS_OMITIDO_LRC,
    STATUS_SIN_TEXTO,
    STATUS_SIN_VOZ,
)


@dataclass(frozen=True)
class PlannedTrack:
    path: Path
    action: str
    reason: str | None = None
    message: str | None = None


def scan_audio_files(root: Path) -> list[Path]:
    """Lista audios soportados recursivamente bajo ``root``."""
    root = Path(root)
    found: list[Path] = []
    for current, _dirs, files in os.walk(root):
        current_path = Path(current)
        for name in files:
            path = current_path / name
            if path.suffix.lower() in AUDIO_EXTENSIONS:
                found.append(path)
    found.sort(
        key=lambda p: (len(p.relative_to(root).parts), str(p).casefold())
    )
    return found


def lrc_path_for(audio: Path) -> Path:
    """Devuelve la ruta del ``.lrc`` hermano del audio."""
    audio = Path(audio)
    return audio.with_suffix(".lrc")


def _has_text(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (bytes, bytearray)):
        return bool(value.strip())
    if isinstance(value, (list, tuple, set)):
        return any(_has_text(item) for item in value)
    if hasattr(value, "text"):
        return _has_text(value.text)
    if hasattr(value, "value"):
        return _has_text(value.value)
    return False


def _has_embedded_id3(tags: ID3) -> bool:
    frames = tags.getall("USLT") + tags.getall("SYLT")
    return _has_text(frames)


def _has_embedded_flac(tags: VCFLACDict) -> bool:
    for key, values in tags.items():
        if key.casefold() in {"lyrics", "unsyncedlyrics"} and _has_text(values):
            return True
    return False


def _has_embedded_mp4(tags: MP4Tags) -> bool:
    return _has_text(tags.get("\xa9lyr"))


def _has_embedded_asf(tags: ASFTags) -> bool:
    return _has_text(tags.get("WM/Lyrics"))


def has_embedded_lyrics(path: Path) -> bool:
    """Indica si el audio trae letra incrustada en sus etiquetas.

    Cualquier error de lectura o formato se considera ausencia de letra.
    """
    try:
        audio = mutagen.File(str(path), easy=False)
    except Exception:
        return False
    if audio is None:
        return False
    try:
        tags = getattr(audio, "tags", None)
        if tags is None:
            return False
        if isinstance(tags, ID3):
            return _has_embedded_id3(tags)
        if isinstance(tags, VCFLACDict):
            return _has_embedded_flac(tags)
        if isinstance(tags, MP4Tags):
            return _has_embedded_mp4(tags)
        if isinstance(tags, ASFTags):
            return _has_embedded_asf(tags)
        return False
    except Exception:
        return False


def _planned(
    path: Path,
    action: str,
    reason: str | None = None,
    message: str | None = None,
) -> PlannedTrack:
    return PlannedTrack(
        path=Path(path), action=action, reason=reason, message=message
    )


def _sibling_audio_with_same_stem(path: Path) -> Path | None:
    """Otro audio de la misma carpeta con el mismo nombre base y otra extensión."""
    stem = path.stem.casefold()
    try:
        siblings = sorted(path.parent.iterdir())
    except OSError:
        return None
    for candidate in siblings:
        if candidate == path or not candidate.is_file():
            continue
        if candidate.suffix.lower() not in AUDIO_EXTENSIONS:
            continue
        if candidate.stem.casefold() == stem:
            return candidate
    return None


def plan_track(
    path: Path,
    store: EstadoStore,
    *,
    force: bool,
    overwrite: bool,
) -> PlannedTrack:
    """Decide si una pista se procesa u omite según estado y reglas seguras."""
    path = Path(path)
    if has_embedded_lyrics(path):
        return _planned(path, "skip", STATUS_OMITIDO_LETRA)
    fresh = store.get(path)
    stale = store.get_stale(path)
    entry = fresh or stale
    lrc = lrc_path_for(path)
    lrc_exists = lrc.exists()

    if lrc_exists:
        if entry and entry.created_by_companion:
            if force or entry.status != STATUS_HECHO:
                return _planned(path, "process")
            return _planned(path, "skip", entry.status)
        if overwrite:
            return _planned(path, "process")
        message = None
        sibling = _sibling_audio_with_same_stem(path)
        if sibling is not None:
            message = (
                f"ya cubierto por {lrc.name} "
                f"(comparte nombre base con {sibling.name})"
            )
        return _planned(path, "skip", STATUS_OMITIDO_LRC, message)

    if entry is not None:
        if entry.status in (STATUS_SIN_VOZ, STATUS_SIN_TEXTO, STATUS_ERROR):
            if force:
                return _planned(path, "process")
            return _planned(path, "skip", entry.status)
        if entry.status == STATUS_OMITIDO_LETRA:
            if fresh is not None:
                return _planned(path, "skip", STATUS_OMITIDO_LETRA)
            # Entrada antigua: el audio cambió tras regrabar el tag y ya no
            # tiene letra incrustada; se reevalúa como pista nueva.
            return _planned(path, "process")
        if entry.status == STATUS_OMITIDO_LRC:
            if overwrite:
                return _planned(path, "process")
            return _planned(path, "skip", STATUS_OMITIDO_LRC)
        if entry.status == STATUS_HECHO:
            # Un borrador propio borrado (p. ej. al vaciar la letra en
            # KumbiaTag) es terminal en una pasada normal; solo --forzar
            # lo vuelve a generar.
            if force:
                return _planned(path, "process")
            return _planned(path, "skip", STATUS_HECHO)
        return _planned(path, "process")

    return _planned(path, "process")
