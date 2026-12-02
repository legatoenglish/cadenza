"""Clip builder: download → transcribe window → pick excerpt → cut MP3."""
import json
import subprocess
import sys
import urllib.request
from pathlib import Path
from typing import Callable

from clips_lib import validate_entry, pick_excerpt, cut_args, words_per_minute


def download(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": "cadenza-clip-builder"})
    with urllib.request.urlopen(req) as resp:
        dest.write_bytes(resp.read())


def transcribe_window(src: str, search_from_s: float, work_dir: Path) -> list[dict]:
    import faster_whisper  # imported here so tests need no install

    wav_path = work_dir / "window.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", src,
            "-ss", f"{search_from_s:.2f}",
            "-t", "150",
            "-ar", "16000", "-ac", "1",
            str(wav_path),
        ],
        check=True,
        capture_output=True,
    )
    model = faster_whisper.WhisperModel("base.en", compute_type="int8")
    segs_iter, _ = model.transcribe(str(wav_path), language="en")
    segments = []
    for seg in segs_iter:
        segments.append({
            "start": seg.start + search_from_s,
            "end": seg.end + search_from_s,
            "text": seg.text.strip(),
        })
    return segments


def run_ffmpeg(args: list[str]) -> None:
    subprocess.run(args, check=True, capture_output=True)


def build_entry(
    entry: dict,
    out_dir: Path,
    fetch: Callable = download,
    transcribe: Callable = transcribe_window,
    cut: Callable = run_ffmpeg,
) -> dict:
    problems = validate_entry(entry)
    if problems:
        raise ValueError(f"invalid entry {entry.get('id')!r}: {problems}")

    out_dir.mkdir(parents=True, exist_ok=True)
    work_dir = out_dir / f"_work_{entry['id']}"
    work_dir.mkdir(exist_ok=True)

    src_path = work_dir / f"source_{entry['id']}{Path(entry['media_url']).suffix or '.mp4'}"
    fetch(entry["media_url"], src_path)

    segments = transcribe(str(src_path), entry["search_from_s"], work_dir)

    result = pick_excerpt(segments, entry["search_from_s"])
    if result is None:
        raise RuntimeError("no sentence-bounded excerpt")

    start_s, end_s = result
    duration_s = end_s - start_s

    # Collect text for the window
    text = " ".join(
        s["text"] for s in segments
        if s["start"] >= start_s and s["end"] <= end_s + 0.1
    ).strip()

    mp3_path = out_dir / f"{entry['id']}.mp3"
    cut(cut_args(str(src_path), str(mp3_path), start_s, end_s))

    txt_path = out_dir / f"{entry['id']}.txt"
    txt_path.write_text(text, encoding="utf-8")

    # Remove temp work dir so it doesn't end up in the release upload glob
    import shutil
    shutil.rmtree(work_dir, ignore_errors=True)

    return {
        **entry,
        "start_s": start_s,
        "end_s": end_s,
        "duration_s": duration_s,
        "wpm": words_per_minute(text, duration_s),
        "text": text,
        "bytes": mp3_path.stat().st_size,
    }


def main(
    manifest: Path,
    out_dir: Path,
    build: Callable = build_entry,
) -> int:
    out_dir.mkdir(parents=True, exist_ok=True)
    entries = json.loads(manifest.read_text())
    built = []
    errors = []
    for entry in entries:
        try:
            row = build(entry, out_dir)
            built.append(row)
        except Exception as exc:
            errors.append({"id": entry.get("id"), "error": str(exc)})

    report = {"built": built, "errors": errors}
    (out_dir / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(Path("clips/sources.json"), Path("clips/out")))
