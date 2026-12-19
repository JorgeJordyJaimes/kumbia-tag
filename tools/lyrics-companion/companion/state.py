"""Estado persistente y reanudable del compañero de transcripción de letras."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass, fields
from datetime import datetime, timezone
from pathlib import Path

from . import config

STATUS_HECHO = "hecho"
STATUS_SIN_VOZ = "sin_voz"
STATUS_SIN_TEXTO = "sin_texto"
STATUS_OMITIDO_LETRA = "omitido_letra"
STATUS_OMITIDO_LRC = "omitido_lrc"
STATUS_ERROR = "error"


@dataclass
class TrackState:
    size: int
    mtime_ns: int
    status: str
    created_by_companion: bool = False
    alignment: str | None = None
    message: str | None = None
    updated_at: str = ""


class EstadoStore:
    """Almacén JSON de estados por pista con escritura atómica."""

    def __init__(self, path: Path | None = None) -> None:
        self.path = Path(path) if path is not None else config.state_dir() / "estado.json"
        self._entries: dict[str, TrackState] = self._load()

    @staticmethod
    def key_for(path: Path) -> str:
        return str(Path(path).resolve()).casefold()

    def _load(self) -> dict[str, TrackState]:
        try:
            raw = self.path.read_text(encoding="utf-8")
        except OSError:
            return {}
        try:
            data = json.loads(raw)
        except (ValueError, TypeError):
            return {}
        if not isinstance(data, dict):
            return {}
        known = {f.name for f in fields(TrackState)}
        entries: dict[str, TrackState] = {}
        for key, value in data.items():
            if not isinstance(key, str) or not isinstance(value, dict):
                continue
            item = {k: v for k, v in value.items() if k in known}
            try:
                entries[key] = TrackState(**item)
            except TypeError:
                continue
        return entries

    def _save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            key: {
                "size": entry.size,
                "mtime_ns": entry.mtime_ns,
                "status": entry.status,
                "created_by_companion": entry.created_by_companion,
                "alignment": entry.alignment,
                "message": entry.message,
                "updated_at": entry.updated_at,
            }
            for key, entry in self._entries.items()
        }
        tmp = self.path.with_name(self.path.name + ".tmp")
        tmp.write_text(
            json.dumps(payload, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        os.replace(tmp, self.path)

    def get(self, path: Path) -> TrackState | None:
        entry = self._entries.get(self.key_for(path))
        if entry is None:
            return None
        try:
            stat = Path(path).stat()
        except OSError:
            return None
        if stat.st_size != entry.size or stat.st_mtime_ns != entry.mtime_ns:
            return None
        return entry

    def set(self, path: Path, state: TrackState) -> None:
        if not state.updated_at:
            state.updated_at = datetime.now(timezone.utc).isoformat()
        self._entries[self.key_for(path)] = state
        self._save()

    def entries(self) -> dict[str, TrackState]:
        return dict(self._entries)
