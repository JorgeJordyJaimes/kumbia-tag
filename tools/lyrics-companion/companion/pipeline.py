"""Pipeline por pista y por lote del compañero de transcripción de letras."""

from __future__ import annotations

import os
import shutil
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from .audio_prep import AudioPrepError, decode_to_wav16k, separate_vocals
from .config import (
    DEFAULT_MODEL,
    MAX_CONSECUTIVE_SEPARATION_FAILURES,
    MIN_WORD_PROBABILITY,
    ORPHAN_WORK_AGE_SECONDS,
    VAD_ENABLED,
)
from .discovery import lrc_path_for, plan_track, scan_audio_files
from .lrc_format import format_lrc, segments_to_lines
from .state import (
    EstadoStore,
    TrackState,
    STATUS_ERROR,
    STATUS_HECHO,
    STATUS_OMITIDO_LRC,
    STATUS_SIN_TEXTO,
    STATUS_SIN_VOZ,
)
from .transcribe import Transcriber

STATUS_PROCESAR = "procesar"


class BatchAbortError(AudioPrepError):
    """Se aborta el lote porque Demucs falla de forma sistemática."""


@dataclass(frozen=True)
class Options:
    separar: bool = True
    modelo: str = DEFAULT_MODEL
    forzar: bool = False
    sobrescribir: bool = False
    vad: bool = VAD_ENABLED


@dataclass(frozen=True)
class Result:
    path: Path
    status: str
    message: str | None = None
    alignment: str | None = None
    separation_failed: bool = False
    processed: bool = True


@dataclass
class Report:
    results: list[Result]

    def counts(self) -> dict[str, int]:
        counts: dict[str, int] = {}
        for result in self.results:
            counts[result.status] = counts.get(result.status, 0) + 1
        return counts

    def separation_failures(self) -> int:
        return sum(1 for result in self.results if result.separation_failed)


def _work_root() -> Path:
    return Path(tempfile.gettempdir()) / "lyrics-companion-work"


def sweep_orphan_workdirs(
    work_root: Path | None = None,
    *,
    max_age_seconds: float = ORPHAN_WORK_AGE_SECONDS,
    now: float | None = None,
) -> int:
    """Borra temporales ``kt-letras-*`` abandonados por un cierre brusco."""
    root = Path(work_root) if work_root is not None else _work_root()
    if not root.exists():
        return 0
    current = time.time() if now is None else now
    removed = 0
    for entry in root.glob("kt-letras-*"):
        try:
            if not entry.is_dir():
                continue
            if current - entry.stat().st_mtime < max_age_seconds:
                continue
            shutil.rmtree(entry, ignore_errors=True)
            if not entry.exists():
                removed += 1
        except OSError:
            continue
    return removed


def _write_lrc_atomic(lrc_path: Path, content: str) -> None:
    """Escribe el ``.lrc`` de forma atómica para no dejar borradores a medias."""
    tmp = lrc_path.with_name(lrc_path.name + ".tmp")
    try:
        with open(tmp, "w", encoding="utf-8") as handle:
            handle.write(content)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp, lrc_path)
    finally:
        try:
            if tmp.exists():
                tmp.unlink()
        except OSError:
            pass


def _track_state(
    path: Path,
    status: str,
    *,
    created_by_companion: bool = False,
    alignment: str | None = None,
    message: str | None = None,
) -> TrackState:
    stat = Path(path).stat()
    return TrackState(
        size=stat.st_size,
        mtime_ns=stat.st_mtime_ns,
        status=status,
        created_by_companion=created_by_companion,
        alignment=alignment,
        message=message,
    )


def process_track(
    path: Path,
    store: EstadoStore,
    opts: Options,
    *,
    decode=decode_to_wav16k,
    separate=separate_vocals,
    transcribe=None,
) -> Result:
    """Procesa una pista individual y persiste su estado."""
    path = Path(path)
    plan = plan_track(
        path,
        store,
        force=opts.forzar,
        overwrite=opts.sobrescribir,
    )
    if plan.action == "skip":
        if store.get(path) is None:
            previous = store.get_stale(path)
            owned = bool(previous and previous.created_by_companion)
            if not (owned and plan.reason == STATUS_OMITIDO_LRC):
                store.set(
                    path,
                    _track_state(
                        path,
                        plan.reason,
                        created_by_companion=owned,
                        alignment=previous.alignment if previous else None,
                        message=(
                            previous.message
                            if previous and previous.message
                            else plan.message
                        ),
                    ),
                )
        return Result(
            path,
            plan.reason,
            message=plan.message,
            processed=False,
        )

    if transcribe is None:
        transcribe = Transcriber(opts.modelo, vad=opts.vad).transcribe

    prior = store.get(path) or store.get_stale(path)
    lrc_path = lrc_path_for(path)
    owns_lrc = bool(
        prior and prior.created_by_companion and lrc_path.exists()
    )
    work_root = _work_root()
    work_root.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix="kt-letras-", dir=work_root))
    separation_error: str | None = None
    try:
        fuente = path
        if opts.separar:
            try:
                fuente = separate(path, work)
            except AudioPrepError as exc:
                separation_error = str(exc) or type(exc).__name__
                fuente = path
        sep_message = (
            f"separación fallida ({separation_error}); se transcribió sin separar"
            if separation_error
            else None
        )
        wav = decode(fuente, work / "audio16k.wav")
        segments = transcribe(wav)
        useful = [
            segment
            for segment in segments
            if not segment.words
            or any(
                word.probability >= MIN_WORD_PROBABILITY and word.text.strip()
                for word in segment.words
            )
        ]
        lines, alignment = segments_to_lines(useful)
        if not lines:
            status = STATUS_SIN_VOZ if not segments else STATUS_SIN_TEXTO
            store.set(
                path,
                _track_state(
                    path,
                    status,
                    created_by_companion=owns_lrc,
                    message=sep_message,
                ),
            )
            return Result(
                path,
                status,
                message=sep_message,
                separation_failed=bool(separation_error),
            )
        _write_lrc_atomic(lrc_path, format_lrc(lines))
        store.set(
            path,
            _track_state(
                path,
                STATUS_HECHO,
                created_by_companion=True,
                alignment=alignment,
                message=sep_message,
            ),
        )
        return Result(
            path,
            STATUS_HECHO,
            message=sep_message,
            alignment=alignment,
            separation_failed=bool(separation_error),
        )
    except Exception as exc:
        message = str(exc) or type(exc).__name__
        if separation_error:
            message = f"separación fallida ({separation_error}); {message}"
        store.set(
            path,
            _track_state(
                path,
                STATUS_ERROR,
                created_by_companion=owns_lrc,
                message=message,
            ),
        )
        return Result(
            path,
            STATUS_ERROR,
            message=message,
            separation_failed=bool(separation_error),
        )
    finally:
        shutil.rmtree(work, ignore_errors=True)


def run_batch(
    root: Path,
    store: EstadoStore,
    opts: Options,
    *,
    limit: int | None = None,
    solo_listar: bool = False,
    progress: Callable[[str], None] | None = None,
    decode=decode_to_wav16k,
    separate=separate_vocals,
    transcribe=None,
) -> Report:
    """Recorre los audios de ``root`` procesándolos o listándolos según ``solo_listar``."""
    files = scan_audio_files(Path(root))
    if limit is not None:
        files = files[: max(limit, 0)]
    total = len(files)

    if not solo_listar:
        sweep_orphan_workdirs()
        if transcribe is None:
            transcribe = Transcriber(opts.modelo, vad=opts.vad).transcribe

    results: list[Result] = []
    consecutive_separation_failures = 0
    for index, path in enumerate(files, start=1):
        if solo_listar:
            plan = plan_track(
                path,
                store,
                force=opts.forzar,
                overwrite=opts.sobrescribir,
            )
            status = STATUS_PROCESAR if plan.action == "process" else plan.reason
            result = Result(
                path, status, message=plan.message, processed=False
            )
        else:
            result = process_track(
                path,
                store,
                opts,
                decode=decode,
                separate=separate,
                transcribe=transcribe,
            )
        results.append(result)
        if progress is not None:
            detail = f" ({result.message})" if result.message else ""
            progress(f"[{index}/{total}] {path.name}: {result.status}{detail}")
        if result.processed and opts.separar:
            if result.separation_failed:
                consecutive_separation_failures += 1
                if consecutive_separation_failures >= MAX_CONSECUTIVE_SEPARATION_FAILURES:
                    raise BatchAbortError(
                        "Demucs falló al separar la voz en "
                        f"{consecutive_separation_failures} pistas seguidas "
                        f"(última: {path.name}); se aborta el lote para no "
                        "generar borradores sin separar. Revisa Demucs/CUDA "
                        "o usa --sin-separar."
                    )
            else:
                consecutive_separation_failures = 0
    return Report(results)
