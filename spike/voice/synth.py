"""Script text to one MP3 plus sentence times (Phase 0 spike, throwaway)."""

from __future__ import annotations

import json
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import numpy as np

Synth = Callable[[str, str, float], tuple[np.ndarray, int]]

ABBREVIATIONS = {"mr", "mrs", "ms", "dr", "st", "vs", "etc", "e.g", "i.e", "u.s"}
BOUNDARY = re.compile(r"([.!?])\s+(?=[A-Z0-9\"'“(])")
SPEAKER = re.compile(r"^([AB]):\s*(.*)$")


@dataclass(frozen=True)
class Segment:
    speaker: str  # "a" or "b"
    text: str


def _is_abbreviation(chunk: str) -> bool:
    word = chunk.rsplit(" ", 1)[-1].lstrip("\"'(").rstrip(".").lower()
    return word in ABBREVIATIONS


def split_sentences(text: str) -> list[str]:
    text = " ".join(text.split())
    sentences, start = [], 0
    for m in BOUNDARY.finditer(text):
        end = m.end(1)
        if m.group(1) == "." and _is_abbreviation(text[start:end]):
            continue
        sentences.append(text[start:end])
        start = m.end()
    if text[start:]:
        sentences.append(text[start:])
    return sentences


def parse_script(text: str) -> list[Segment]:
    segments, speaker = [], "a"
    for line in text.splitlines():
        line = line.strip()
        match = SPEAKER.match(line)
        if match:
            speaker, line = match.group(1).lower(), match.group(2).strip()
        if line:
            segments.append(Segment(speaker, line))
    return segments


def build_clip(
    segments: list[Segment],
    voices: dict[str, str],
    speed: float,
    synth: Synth,
    gap_s: float = 0.35,
) -> tuple[np.ndarray, int, list[dict]]:
    chunks: list[np.ndarray] = []
    sentences: list[dict] = []
    sr, pos = None, 0
    for segment in segments:
        for text in split_sentences(segment.text):
            samples, rate = synth(text, voices[segment.speaker], speed)
            if sr is None:
                sr = rate
            elif rate != sr:
                raise ValueError(f"sample rate changed from {sr} to {rate}")
            if sentences:
                gap = np.zeros(int(round(gap_s * sr)), dtype="float32")
                chunks.append(gap)
                pos += len(gap)
            start = pos
            chunks.append(np.asarray(samples, dtype="float32"))
            pos += len(samples)
            sentences.append(
                {
                    "i": len(sentences),
                    "speaker": segment.speaker,
                    "text": text,
                    "start": round(start / sr, 3),
                    "end": round(pos / sr, 3),
                }
            )
    if sr is None:
        raise ValueError("script has no sentences")
    return np.concatenate(chunks), sr, sentences


def write_mp3(samples: np.ndarray, sr: int, path: Path, kbps: int = 32) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error",
            "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
            "-codec:a", "libmp3lame", "-b:a", f"{kbps}k", "-y", str(path),
        ],
        input=np.asarray(samples, dtype="<f4").tobytes(),
        check=True,
    )


def write_clip_files(
    stem: Path, samples: np.ndarray, sr: int, sentences: list[dict], kbps: int = 32
) -> None:
    write_mp3(samples, sr, Path(f"{stem}.mp3"), kbps)
    Path(f"{stem}.json").write_text(json.dumps(sentences, indent=2) + "\n")
