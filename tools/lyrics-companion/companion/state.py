"""Estado persistente y reanudable del compañero de transcripción de letras."""

from __future__ import annotations

import json
import os
import sys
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


class EstadoError(RuntimeError):
    """Error al leer, bloquear o escribir el estado del compañero."""


class EstadoCorruptoError(EstadoError):
    """El archivo de estado no es UTF-8 válido o no contiene JSON esperado."""


class EstadoBloqueadoError(EstadoError):
    """Otro proceso ya mantiene abierto y bloqueado el mismo estado."""


class _ExclusiveLock:
    """Bloqueo exclusivo no bloqueante de un archivo (``<estado>.lock``)."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self._fd: int | None = None

    def acquire(self) -> None:
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            fd = os.open(self.path, os.O_CREAT | os.O_RDWR)
        except OSError as exc:
            raise EstadoBloqueadoError(
                f"No se pudo crear el archivo de bloqueo {self.path}: {exc}"
            ) from exc
        try:
            if sys.platform == "win32":
                import msvcrt

                if os.fstat(fd).st_size == 0:
                    os.write(fd, b"\0")
                os.lseek(fd, 0, os.SEEK_SET)
                msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
            else:
                import fcntl

                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            os.close(fd)
            raise EstadoBloqueadoError(
                "Otro proceso ya está usando este estado "
                f"({self.path}); espera a que termine o ciérralo antes de reintentar."
            ) from exc
        self._fd = fd

    def release(self) -> None:
        if self._fd is None:
            return
        fd = self._fd
        self._fd = None
        try:
            if sys.platform == "win32":
                import msvcrt

                os.lseek(fd, 0, os.SEEK_SET)
                msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
            else:
                import fcntl

                fcntl.flock(fd, fcntl.LOCK_UN)
        except OSError:
            pass
        try:
            os.close(fd)
        except OSError:
            pass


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
    """Almacén JSON de estados por pista con escritura atómica y bloqueo."""

    def __init__(self, path: Path | None = None) -> None:
        self.path = Path(path) if path is not None else config.state_dir() / "estado.json"
        self._lock = _ExclusiveLock(
            self.path.with_name(self.path.name + ".lock")
        )
        self._lock.acquire()
        try:
            self._entries: dict[str, TrackState] = self._load()
        except BaseException:
            self._lock.release()
            raise

    def __enter__(self) -> "EstadoStore":
        return self

    def __exit__(self, *_exc: object) -> None:
        self.close()

    def __del__(self) -> None:
        lock = getattr(self, "_lock", None)
        if lock is not None:
            lock.release()

    def close(self) -> None:
        """Guarda nada pendiente y libera el bloqueo exclusivo del estado."""
        self._lock.release()

    @staticmethod
    def key_for(path: Path) -> str:
        return str(Path(path).resolve()).casefold()

    def _rename_corrupt(self) -> Path | None:
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        target = self.path.with_name(f"{self.path.name}.corrupt-{stamp}")
        if target.exists():
            stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
            target = self.path.with_name(f"{self.path.name}.corrupt-{stamp}")
        try:
            self.path.replace(target)
            return target
        except OSError:
            return None

    def _load(self) -> dict[str, TrackState]:
        try:
            raw = self.path.read_text(encoding="utf-8")
        except FileNotFoundError:
            return {}
        except UnicodeDecodeError as exc:
            moved = self._rename_corrupt()
            destino = f" (renombrado a {moved.name})" if moved else ""
            raise EstadoCorruptoError(
                f"El estado {self.path} no es UTF-8 válido{destino}: {exc}"
            ) from exc
        except OSError as exc:
            raise EstadoError(
                f"No se pudo leer el estado {self.path}: {exc}"
            ) from exc
        try:
            data = json.loads(raw)
        except (ValueError, TypeError) as exc:
            moved = self._rename_corrupt()
            destino = f" (renombrado a {moved.name})" if moved else ""
            raise EstadoCorruptoError(
                f"El estado {self.path} contiene JSON corrupto{destino}: {exc}"
            ) from exc
        if not isinstance(data, dict):
            moved = self._rename_corrupt()
            destino = f" (renombrado a {moved.name})" if moved else ""
            raise EstadoCorruptoError(
                f"El estado {self.path} no tiene el formato esperado{destino}; "
                "se esperaba un objeto JSON por pista."
            )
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
        with open(tmp, "w", encoding="utf-8") as handle:
            handle.write(json.dumps(payload, ensure_ascii=False, indent=2))
            handle.flush()
            os.fsync(handle.fileno())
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

    def get_stale(self, path: Path) -> TrackState | None:
        """Devuelve la última entrada registrada para la ruta aunque el audio cambió."""
        return self._entries.get(self.key_for(path))

    def get_any(self, path: Path) -> TrackState | None:
        """Entrada vigente si el audio coincide; si no, la última entrada por ruta."""
        return self.get(path) or self.get_stale(path)

    def set(self, path: Path, state: TrackState) -> None:
        if not state.updated_at:
            state.updated_at = datetime.now(timezone.utc).isoformat()
        self._entries[self.key_for(path)] = state
        self._save()

    def entries(self) -> dict[str, TrackState]:
        return dict(self._entries)
