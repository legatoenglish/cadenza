"""Tests for build.py — Task 2."""
import json
import pathlib
import pytest
from pathlib import Path
from build import build_entry, main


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
    "search_from_s": 0,
}

# Fake segments: 10 s each, sentence ends at 30 and 60
FAKE_SEGS = [
    {"start": 0.0, "end": 10.0, "text": "One two three"},
    {"start": 10.0, "end": 20.0, "text": "four five six"},
    {"start": 20.0, "end": 30.0, "text": "seven eight nine."},
    {"start": 30.0, "end": 40.0, "text": "ten eleven twelve"},
    {"start": 40.0, "end": 50.0, "text": "thirteen fourteen"},
    {"start": 50.0, "end": 60.0, "text": "fifteen sixteen."},
]

NO_SENTENCE_SEGS = [
    {"start": float(i * 10), "end": float((i + 1) * 10), "text": "no end"}
    for i in range(7)
]


def fake_fetch(url: str, dest: Path) -> None:
    dest.write_bytes(b"audio")


def fake_transcribe(src: str, search_from_s: float, work_dir: Path) -> list[dict]:
    return FAKE_SEGS


def fake_cut(args: list[str]) -> None:
    # args[-1] is dst
    Path(args[-1]).write_bytes(b"mp3data")


def fake_transcribe_no_sentence(src, search_from_s, work_dir):
    return NO_SENTENCE_SEGS


def test_build_entry_reports_start_end_and_wpm(tmp_path):
    result = build_entry(
        VALID, tmp_path,
        fetch=fake_fetch,
        transcribe=fake_transcribe,
        cut=fake_cut,
    )
    assert result["start_s"] == 0.0
    assert result["end_s"] == 30.0
    assert 30 <= result["duration_s"] <= 60
    assert result["text"] == "One two three four five six seven eight nine."
    assert (tmp_path / "voa.txt").exists()


def test_build_entry_rejects_invalid_entry(tmp_path):
    entry = {**VALID, "third_party": True}
    with pytest.raises(ValueError):
        build_entry(entry, tmp_path, fetch=fake_fetch, transcribe=fake_transcribe, cut=fake_cut)


def test_build_entry_fails_when_no_sentence_end(tmp_path):
    with pytest.raises(RuntimeError, match="no sentence-bounded excerpt"):
        build_entry(
            VALID, tmp_path,
            fetch=fake_fetch,
            transcribe=fake_transcribe_no_sentence,
            cut=fake_cut,
        )


def test_main_keeps_going_and_reports_errors(tmp_path):
    manifest = tmp_path / "sources.json"
    entries = [
        {**VALID, "id": "a"},
        {**VALID, "id": "b"},
        {**VALID, "id": "c"},
    ]
    manifest.write_text(json.dumps(entries))

    call_count = [0]
    def selective_build(entry, out_dir, **kwargs):
        call_count[0] += 1
        if entry["id"] == "b":
            raise RuntimeError("download failed")
        return {**entry, "start_s": 0.0, "end_s": 30.0, "duration_s": 30.0, "wpm": 120.0, "text": "x", "bytes": 10}

    ret = main(manifest, tmp_path, build=selective_build)
    report = json.loads((tmp_path / "report.json").read_text())

    assert ret == 1
    assert len(report["built"]) == 2
    assert len(report["errors"]) == 1
    assert report["errors"][0]["id"] == "b"
    assert "download failed" in report["errors"][0]["error"]


def test_main_writes_report_when_all_good(tmp_path):
    manifest = tmp_path / "sources.json"
    entries = [{**VALID, "id": "x"}]
    manifest.write_text(json.dumps(entries))

    def good_build(entry, out_dir, **kwargs):
        return {**entry, "start_s": 0.0, "end_s": 30.0, "duration_s": 30.0, "wpm": 120.0, "text": "x", "bytes": 10}

    ret = main(manifest, tmp_path, build=good_build)
    report = json.loads((tmp_path / "report.json").read_text())
    assert ret == 0
    assert report["errors"] == []
