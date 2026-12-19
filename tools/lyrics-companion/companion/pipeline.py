"""Pipeline por pista y por lote del compañero de transcripción de letras."""

from __future__ import annotations

import shutil
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from .audio_prep import AudioPrepError, decode_to_wav16k, separate_vocals
from .config import DEFAULT_MODEL, MIN_WORD_PROBABILITY
from .discovery import lrc_path_for, plan_track, scan_audio_files
from .lrc_format import format_lrc, segments_to_lines
from .state import (
    EstadoStore,
    TrackState,
    STATUS_ERROR,
    STATUS_HECHO,
    STATUS_SIN_TEXTO,
    STATUS_SIN_VOZ,
)
from .transcribe import Transcriber

STATUS_PROCESAR = "procesar"


@dataclass(frozen=True)
class Options:
    separar: bool = True
    modelo: str = DEFAULT_MODEL
    forzar: bool = False
    sobrescribir: bool = False


@dataclass(frozen=True)
class Result:
    path: Path
    status: str
    message: str | None = None
    alignment: str | None = None


@dataclass
class Report:
    results: list[Result]

    def counts(self) -> dict[str, int]:
        counts: dict[str, int] = {}
        for result in self.results:
            counts[result.status] = counts.get(result.status, 0) + 1
        return counts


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
            store.set(
                path,
                _track_state(path, plan.reason, created_by_companion=False),
            )
        return Result(path, plan.reason)

    if transcribe is None:
        transcribe = Transcriber(opts.modelo).transcribe

    prior = store.get(path)
    lrc_path = lrc_path_for(path)
    owns_lrc = bool(
        prior and prior.created_by_companion and lrc_path.exists()
    )
    work_root = Path(tempfile.gettempdir()) / "lyrics-companion-work"
    work_root.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix="kt-letras-", dir=work_root))
    try:
        fuente = path
        if opts.separar:
            try:
                fuente = separate(path, work)
            except AudioPrepError:
                fuente = path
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
                ),
            )
            return Result(path, status)
        lrc_path.write_text(format_lrc(lines), encoding="utf-8")
        store.set(
            path,
            _track_state(
                path,
                STATUS_HECHO,
                created_by_companion=True,
                alignment=alignment,
            ),
        )
        return Result(path, STATUS_HECHO, alignment=alignment)
    except Exception as exc:
        message = str(exc) or type(exc).__name__
        store.set(
            path,
            _track_state(
                path,
                STATUS_ERROR,
                created_by_companion=owns_lrc,
                message=message,
            ),
        )
        return Result(path, STATUS_ERROR, message=message)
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

    if not solo_listar and transcribe is None:
        transcribe = Transcriber(opts.modelo).transcribe

    results: list[Result] = []
    for index, path in enumerate(files, start=1):
        if solo_listar:
            plan = plan_track(
                path,
                store,
                force=opts.forzar,
                overwrite=opts.sobrescribir,
            )
            status = STATUS_PROCESAR if plan.action == "process" else plan.reason
            result = Result(path, status)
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
    return Report(results)
