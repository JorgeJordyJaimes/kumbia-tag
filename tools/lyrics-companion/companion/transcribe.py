"""Conversión de segmentos de Whisper y envoltorio de transcripción."""

from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Any, Sequence

from companion import config
from companion.lrc_format import Segment, Word


def segment_from_raw(
    text: str,
    start: float,
    end: float,
    words: Sequence[Sequence[Any]] | None,
    avg_logprob: float | None,
    no_speech_prob: float | None,
) -> Segment | None:
    """Convierte un segmento crudo de Whisper en ``Segment`` o ``None`` si se descarta."""
    clean_text = " ".join(text.split())
    if not clean_text:
        return None
    if avg_logprob is not None and avg_logprob < config.MIN_SEGMENT_AVG_LOGPROB:
        return None
    if no_speech_prob is not None and no_speech_prob > config.MAX_NO_SPEECH_PROB:
        return None

    parsed_words: list[Word] = []
    for raw_word in words or ():
        word_text = raw_word[0]
        word_start = raw_word[1]
        word_end = raw_word[2]
        probability = raw_word[3] if len(raw_word) > 3 else 1.0
        parsed_words.append(
            Word(text=word_text, start=word_start, end=word_end, probability=probability)
        )

    return Segment(
        text=clean_text,
        start=start,
        end=end,
        words=tuple(parsed_words),
    )


def _register_torch_cuda_dlls() -> None:
    """Expone las DLL de CUDA que trae torch (cublas, cudnn) a CTranslate2 en Windows."""
    if sys.platform != "win32":
        return
    try:
        import torch

        torch_lib = Path(torch.__file__).resolve().parent / "lib"
    except Exception:
        return
    if not torch_lib.is_dir():
        return
    current_path = os.environ.get("PATH", "")
    if str(torch_lib).casefold() not in current_path.casefold():
        os.environ["PATH"] = str(torch_lib) + os.pathsep + current_path
    add_dll_directory = getattr(os, "add_dll_directory", None)
    if add_dll_directory is not None:
        try:
            add_dll_directory(str(torch_lib))
        except OSError:
            pass


class Transcriber:
    """Envoltorio perezoso sobre ``faster_whisper.WhisperModel``."""

    def __init__(
        self,
        model_name: str = config.DEFAULT_MODEL,
        device: str = "cuda",
        compute_type: str = "float16",
        *,
        vad: bool = config.VAD_ENABLED,
        vad_parameters: dict[str, Any] | None = None,
    ) -> None:
        self.model_name = model_name
        self.device = device
        self.compute_type = compute_type
        self.vad = vad
        self.vad_parameters = vad_parameters
        self._model = None

    def _get_model(self) -> Any:
        if self._model is None:
            _register_torch_cuda_dlls()
            from faster_whisper import WhisperModel

            self._model = WhisperModel(
                self.model_name,
                device=self.device,
                compute_type=self.compute_type,
            )
        return self._model

    def transcribe(self, wav_path: Path, *, vad: bool | None = None) -> list[Segment]:
        model = self._get_model()
        use_vad = self.vad if vad is None else vad
        kwargs: dict[str, Any] = {
            "language": "es",
            "beam_size": 5,
            "vad_filter": use_vad,
            "condition_on_previous_text": False,
            "word_timestamps": True,
            "initial_prompt": config.DOMAIN_PROMPT,
        }
        if use_vad:
            params = (
                config.VAD_PARAMETERS
                if self.vad_parameters is None
                else self.vad_parameters
            )
            if params is not None:
                kwargs["vad_parameters"] = dict(params)
        raw_segments, _info = model.transcribe(str(wav_path), **kwargs)

        segments: list[Segment] = []
        for raw in raw_segments:
            raw_words = getattr(raw, "words", None)
            words = (
                [
                    [word.word, word.start, word.end, word.probability]
                    for word in raw_words
                ]
                if raw_words is not None
                else None
            )
            segment = segment_from_raw(
                raw.text,
                raw.start,
                raw.end,
                words,
                getattr(raw, "avg_logprob", None),
                getattr(raw, "no_speech_prob", None),
            )
            if segment is not None:
                segments.append(segment)
        return segments
