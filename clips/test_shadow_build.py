"""Tests for shadow_build with fakes for download, speech model and ffmpeg."""
import json
from pathlib import Path
from shadow_build import build_shadow, main

ENTRY = {
    "id": "voa-bridge",
    "title": "Brooklyn Bridge",
    "source_page": "https://learningenglish.voanews.com/a/8010609.html",
    "media_url": "https://voa-audio.voanews.eu/vle/sample.mp3",
    "licence": "Public domain",
    "licence_page": "https://learningenglish.voanews.com/p/6861.html",
    "credit": "Voice of America. Shortened and loudness-adjusted.",
    "checked": "2026-12-02",
    "third_party": False,
    "search_from_s": 10,
}


def fake_words(src, search_from_s, work_dir):
    words, t = [], search_from_s
    for i in range(60):
        words.append({"word": f" w{i}" + ("." if i % 6 == 5 else ""), "start": t, "end": t + 1.0})
        t += 1.2
    return words


def fake_fetch(url, dest):
    Path(dest).write_bytes(b"x")


def fake_cut(args):
    Path(args[-1]).write_bytes(b"mp3")


def test_build_writes_mp3_and_timing_with_times_relative_to_the_cut(tmp_path):
    row = build_shadow(ENTRY, tmp_path, fetch=fake_fetch, words=fake_words, cut=fake_cut)
    assert (tmp_path / "voa-bridge.mp3").exists()
    timing = json.loads((tmp_path / "voa-bridge.timing.json").read_text())
    assert timing["sentences"][0]["t0"] == 0.3
    assert timing["sentences"][0]["text"].startswith("w0")
    assert 45 <= timing["duration_s"] <= 125
    assert row["id"] == "voa-bridge" and row["sentences"] == len(timing["sentences"])


def test_cut_starts_a_moment_before_the_first_sentence(tmp_path):
    seen = {}
    build_shadow(ENTRY, tmp_path, fetch=fake_fetch, words=fake_words, cut=lambda a: (seen.setdefault("a", a), Path(a[-1]).write_bytes(b"m")))
    a = seen["a"]
    assert float(a[a.index("-ss") + 1]) == 9.7  # first sentence starts at 10.0, lead 0.3


def test_invalid_entry_is_refused(tmp_path):
    bad = {**ENTRY, "third_party": True}
    try:
        build_shadow(bad, tmp_path, fetch=fake_fetch, words=fake_words, cut=fake_cut)
    except ValueError:
        return
    raise AssertionError("expected ValueError")


def test_main_reports_errors_and_still_builds_the_rest(tmp_path):
    manifest = tmp_path / "s.json"
    manifest.write_text(json.dumps([ENTRY, {**ENTRY, "id": "bad", "third_party": True}]))
    out = tmp_path / "out"
    code = main(manifest, out, build=lambda e, o: build_shadow(e, o, fetch=fake_fetch, words=fake_words, cut=fake_cut))
    assert code == 1
    report = json.loads((out / "report.json").read_text())
    assert [b["id"] for b in report["built"]] == ["voa-bridge"]
    assert report["errors"][0]["id"] == "bad"


def test_hand_fixes_for_misheard_words_are_applied_to_every_sentence(tmp_path):
    entry = {**ENTRY, "fixes": [["w3", "THREE"]]}
    build_shadow(entry, tmp_path, fetch=fake_fetch, words=fake_words, cut=fake_cut)
    text = json.loads((tmp_path / "voa-bridge.timing.json").read_text())["sentences"][0]["text"]
    assert "THREE" in text and "w3" not in text


def test_a_source_can_ask_for_a_shorter_minimum(tmp_path):
    entry = {**ENTRY, "min_s": 20}
    build_shadow(entry, tmp_path, fetch=fake_fetch, words=fake_words, cut=fake_cut)
    timing = json.loads((tmp_path / "voa-bridge.timing.json").read_text())
    assert 20 <= timing["duration_s"] < 45
