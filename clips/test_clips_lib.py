"""Tests for clips_lib — Task 1."""
import json
import pathlib
import pytest
from clips_lib import (
    REQUIRED,
    validate_entry,
    pick_excerpt,
    cut_args,
    words_per_minute,
)

VALID = {
    "id": "voa",
    "title": "Brooklyn Bridge",
    "source_page": "https://learningenglish.voanews.com/a/8010609.html",
    "media_url": "https://voa-audio.voanews.eu/vle/sample.mp3",
    "licence": "Public domain",
    "licence_page": "https://learningenglish.voanews.com/p/6861.html",
    "credit": "Voice of America. Shortened and loudness-adjusted.",
    "checked": "2026-12-02",
    "third_party": False,
    "search_from_s": 20,
}


# --- validate_entry ---

def test_valid_entry_has_no_problems():
    assert validate_entry(VALID) == []


def test_missing_field_is_named():
    entry = {k: v for k, v in VALID.items() if k != "licence"}
    problems = validate_entry(entry)
    assert any("licence" in p for p in problems)


def test_third_party_true_is_rejected():
    entry = {**VALID, "third_party": True}
    problems = validate_entry(entry)
    assert any("third_party" in p for p in problems)


def test_http_media_url_is_rejected():
    entry = {**VALID, "media_url": "http://example.com/clip.mp3"}
    problems = validate_entry(entry)
    assert any("media_url" in p for p in problems)


def test_bad_date_is_rejected():
    entry = {**VALID, "checked": "02-12-2026"}
    problems = validate_entry(entry)
    assert any("checked" in p for p in problems)


def test_bad_id_is_rejected():
    entry = {**VALID, "id": "VOA_1"}
    problems = validate_entry(entry)
    assert any("id" in p for p in problems)


# --- pick_excerpt ---

def _segs(start, end, text):
    return {"start": float(start), "end": float(end), "text": text}


def test_pick_starts_at_first_segment_after_search_from():
    # 10-s segments: 0-10, 10-20, 20-30, 30-40, ...
    # Only every 3rd ends in '.'; so 20-30 is first sentence end after 15
    segs = [
        _segs(0, 10, "No end"),
        _segs(10, 20, "No end"),
        _segs(20, 30, "Sentence end."),
        _segs(30, 40, "No end"),
        _segs(40, 50, "Another sentence."),
        _segs(50, 60, "No end"),
    ]
    result = pick_excerpt(segs, search_from_s=15, min_s=10, max_s=60)
    assert result is not None
    start, end = result
    assert start == 20.0


def test_pick_ends_on_a_sentence_end_at_least_min_long():
    # 8-second segments, sentence ends at 32 and 56
    segs = [_segs(i * 8, (i + 1) * 8, "word" if (i + 1) % 4 != 0 else "done.") for i in range(10)]
    result = pick_excerpt(segs, search_from_s=0, min_s=30, max_s=60)
    assert result is not None
    start, end = result
    duration = end - start
    assert duration >= 30
    # Find the last segment included
    last_seg = next(s for s in reversed(segs) if s["end"] <= end + 0.01)
    assert last_seg["text"][-1] in ".?!"


def test_pick_none_when_no_sentence_end_within_max():
    # 70-second span, no terminal punctuation
    segs = [_segs(i * 10, (i + 1) * 10, "no end") for i in range(7)]
    result = pick_excerpt(segs, search_from_s=0, min_s=30, max_s=60)
    assert result is None


# --- cut_args ---

def test_cut_args_is_mono_mp3_48k_loudnorm():
    args = cut_args("in.mp4", "out.mp3", 10.0, 45.5)
    joined = " ".join(args)
    assert "-ac 1" in joined
    assert "-b:a 48k" in joined
    assert "libmp3lame" in joined
    assert "loudnorm=I=-16" in joined
    # -ss and -to must come after -i
    i_idx = args.index("-i")
    assert "-ss" in args[i_idx:]
    assert "-to" in args[i_idx:]


# --- words_per_minute ---

def test_words_per_minute():
    text = " ".join(["word"] * 150)
    assert words_per_minute(text, 60.0) == pytest.approx(150.0)


# --- manifest ---

def test_manifest_entries_are_valid():
    p = pathlib.Path(__file__).parent / "sources.json"
    entries = json.loads(p.read_text())
    assert {e["id"] for e in entries} == {"voa", "nasa", "mit"}
    for entry in entries:
        problems = validate_entry(entry)
        assert problems == [], f"{entry['id']}: {problems}"
