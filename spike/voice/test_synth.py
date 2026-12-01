import json
import subprocess

import numpy as np
import pytest

from synth import (
    Segment,
    build_clip,
    parse_script,
    split_sentences,
    write_clip_files,
    write_mp3,
)

SR = 24000


class FakeSynth:
    """0.05 s of silence per character at 24000 Hz; records every call."""

    def __init__(self):
        self.calls = []

    def __call__(self, text, voice, speed):
        self.calls.append((text, voice, speed))
        return np.zeros(int(round(0.05 * len(text) * SR)), dtype="float32"), SR


def ffprobe(path, entries):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", entries, "-of", "json", str(path)],
        check=True,
        capture_output=True,
        text=True,
    ).stdout
    return json.loads(out)


def test_split_sentences_keeps_decimals_and_abbreviations():
    text = "We grew 3.5% in Q3, e.g. in sales. Is that good? Yes!"
    assert split_sentences(text) == [
        "We grew 3.5% in Q3, e.g. in sales.",
        "Is that good?",
        "Yes!",
    ]


def test_split_sentences_keeps_titles():
    text = "Dr. Lee met Mr. Park at 5 p.m. on Monday. They talked."
    assert split_sentences(text) == [
        "Dr. Lee met Mr. Park at 5 p.m. on Monday.",
        "They talked.",
    ]


def test_parse_script_assigns_speakers():
    text = "A: Hi there.\nB: Hello.\nStill B talking.\n\nA: Bye."
    assert parse_script(text) == [
        Segment("a", "Hi there."),
        Segment("b", "Hello."),
        Segment("b", "Still B talking."),
        Segment("a", "Bye."),
    ]
    assert {s.speaker for s in parse_script("One line.\nAnother line.")} == {"a"}


def test_build_clip_timestamps():
    fake = FakeSynth()
    segments = [Segment("a", "Hello there. How are you?"), Segment("b", "Fine.")]
    samples, sr, sentences = build_clip(segments, {"a": "va", "b": "vb"}, 1.1, fake)
    assert sr == SR
    assert len(sentences) == 3
    assert [s["i"] for s in sentences] == [0, 1, 2]
    assert [s["speaker"] for s in sentences] == ["a", "a", "b"]
    assert [s["text"] for s in sentences] == ["Hello there.", "How are you?", "Fine."]
    assert sentences[0]["start"] == 0.0
    for prev, nxt in zip(sentences, sentences[1:]):
        assert nxt["start"] == pytest.approx(prev["end"] + 0.35, abs=0.001)
    assert len(samples) / sr == pytest.approx(sentences[-1]["end"], abs=0.001)
    assert fake.calls == [
        ("Hello there.", "va", 1.1),
        ("How are you?", "va", 1.1),
        ("Fine.", "vb", 1.1),
    ]


def test_write_mp3_is_mono_32kbps(tmp_path):
    t = np.arange(2 * SR) / SR
    samples = (0.3 * np.sin(2 * np.pi * 440 * t)).astype("float32")
    path = tmp_path / "tone.mp3"
    write_mp3(samples, SR, path)
    stream = ffprobe(path, "stream=codec_name,channels,bit_rate")["streams"][0]
    assert stream["codec_name"] == "mp3"
    assert stream["channels"] == 1
    assert 28000 <= int(stream["bit_rate"]) <= 36000


def test_write_clip_files_json_matches_mp3_duration(tmp_path):
    fake = FakeSynth()
    segments = [Segment("a", "Hello there. How are you?")]
    samples, sr, sentences = build_clip(segments, {"a": "va"}, 1.0, fake)
    write_clip_files(tmp_path / "clip", samples, sr, sentences)
    saved = json.loads((tmp_path / "clip.json").read_text())
    duration = float(ffprobe(tmp_path / "clip.mp3", "format=duration")["format"]["duration"])
    assert saved[-1]["end"] == pytest.approx(duration, abs=0.1)
