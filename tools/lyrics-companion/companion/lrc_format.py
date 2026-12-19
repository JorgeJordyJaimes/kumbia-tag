"""Formato LRC y agrupación de palabras en líneas sincronizadas."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence

from companion import config

_SENTENCE_ENDINGS = (".", "?", "!", "…")


@dataclass(frozen=True)
class Word:
    text: str
    start: float
    end: float
    probability: float = 1.0


@dataclass(frozen=True)
class Segment:
    text: str
    start: float
    end: float
    words: tuple[Word, ...] = ()


@dataclass(frozen=True)
class LrcLine:
    start: float
    text: str


def format_timestamp(seconds: float) -> str:
    """Formatea segundos como ``[mm:ss.cc]`` (centésimas truncadas)."""
    total_centis = int(seconds * 100)
    minutes = total_centis // 6000
    secs = (total_centis // 100) % 60
    centis = total_centis % 100
    return f"[{minutes:02d}:{secs:02d}.{centis:02d}]"


def format_lrc(lines: Sequence[LrcLine]) -> str:
    """Serializa líneas LRC normalizando espacios y terminando en ``\\n``."""
    if not lines:
        return ""
    return "".join(
        f"{format_timestamp(line.start)}{' '.join(line.text.split())}\n"
        for line in lines
    )


def group_words_into_lines(
    words: Sequence[Word],
    *,
    pause_split: float = config.PAUSE_SPLIT_SECONDS,
    max_chars: int = config.MAX_LINE_CHARS,
    max_seconds: float = config.MAX_LINE_SECONDS,
) -> list[LrcLine]:
    """Agrupa palabras en líneas LRC cortando por pausa, puntuación, longitud o duración."""
    lines: list[LrcLine] = []
    current: list[Word] = []

    def flush() -> None:
        if not current:
            return
        text = " ".join(w.text.strip() for w in current)
        lines.append(LrcLine(start=current[0].start, text=text))
        current.clear()

    for word in words:
        text = word.text.strip()
        if not text:
            continue
        if current:
            prev = current[-1]
            current_text = " ".join(w.text.strip() for w in current)
            candidate_text = f"{current_text} {text}"
            pause = word.start - prev.end >= pause_split
            punctuation = current_text.endswith(_SENTENCE_ENDINGS)
            too_long = len(candidate_text) > max_chars
            too_slow = word.end - current[0].start > max_seconds
            if pause or punctuation or too_long or too_slow:
                flush()
        current.append(Word(text=text, start=word.start, end=word.end, probability=word.probability))
    flush()
    return lines


def segments_to_lines(
    segments: Sequence[Segment],
) -> tuple[list[LrcLine], str | None]:
    """Convierte segmentos transcritos a líneas LRC, prefiriendo alineación por palabra."""
    confident_words: list[Word] = [
        word
        for segment in segments
        for word in segment.words
        if word.probability >= config.MIN_WORD_PROBABILITY and word.text.strip()
    ]
    if confident_words:
        return group_words_into_lines(confident_words), "word"

    segment_lines = [
        LrcLine(start=segment.start, text=" ".join(segment.text.split()))
        for segment in segments
        if segment.text.strip()
    ]
    if segment_lines:
        return segment_lines, "segment"
    return [], None
