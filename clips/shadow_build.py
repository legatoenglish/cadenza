"""Shadow clip builder: download, find word times, pick whole sentences, cut an MP3, write timings."""
import json
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Callable

from build import download, run_ffmpeg
from clips_lib import validate_entry, cut_args
from shadow_lib import words_to_sentences, pick_window, shift, merge_short

LEAD_S = 0.3
TAIL_S = 0.4
WINDOW_S = 240


def transcribe_words(src: str, search_from_s: float, work_dir: Path) -> list[dict]:
    import faster_whisper  # imported here so tests need no install

    wav = work_dir / "window.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-i", src, "-ss", f"{search_from_s:.2f}", "-t", str(WINDOW_S), "-ar", "16000", "-ac", "1", str(wav)],
        check=True, capture_output=True,
    )
    model = faster_whisper.WhisperModel("small.en", compute_type="int8")
    segs, _ = model.transcribe(str(wav), language="en", word_timestamps=True)
    words = []
    for seg in segs:
        for wd in seg.words or []:
            words.append({"word": wd.word, "start": wd.start + search_from_s, "end": wd.end + search_from_s})
    return words


def build_shadow(entry: dict, out_dir: Path, fetch: Callable = download, words: Callable = transcribe_words, cut: Callable = run_ffmpeg) -> dict:
    problems = validate_entry(entry)
    if problems:
        raise ValueError(f"invalid entry {entry.get('id')!r}: {problems}")
    out_dir.mkdir(parents=True, exist_ok=True)
    work = out_dir / f"_work_{entry['id']}"
    work.mkdir(exist_ok=True)
    try:
        src = work / f"source{Path(entry['media_url']).suffix or '.mp4'}"
        fetch(entry["media_url"], src)
        sentences = merge_short(words_to_sentences(words(str(src), entry["search_from_s"], work)))
        win = pick_window(sentences, entry["search_from_s"], min_s=entry.get("min_s", 45))
        if win is None:
            raise RuntimeError("no sentence-bounded window of the wanted length")
        for wrong, right in entry.get("fixes", []):
            for s in win:
                s["text"] = s["text"].replace(wrong, right)
        start = max(0.0, win[0]["t0"] - LEAD_S)
        end = win[-1]["t1"] + TAIL_S
        cut(cut_args(str(src), str(out_dir / f"{entry['id']}.mp3"), start, end))
        timing = {
            "id": entry["id"],
            "duration_s": round(end - start, 2),
            "sentences": shift(win, win[0]["t0"], LEAD_S),
        }
        (out_dir / f"{entry['id']}.timing.json").write_text(json.dumps(timing, indent=1), encoding="utf-8")
    finally:
        shutil.rmtree(work, ignore_errors=True)
    return {"id": entry["id"], "duration_s": timing["duration_s"], "sentences": len(timing["sentences"]),
            "bytes": (out_dir / f"{entry['id']}.mp3").stat().st_size}


def main(manifest: Path, out_dir: Path, build: Callable = build_shadow) -> int:
    out_dir.mkdir(parents=True, exist_ok=True)
    built, errors = [], []
    for entry in json.loads(manifest.read_text()):
        try:
            built.append(build(entry, out_dir))
        except Exception as exc:  # report every clip, never stop at the first failure
            errors.append({"id": entry.get("id"), "error": str(exc)})
    (out_dir / "report.json").write_text(json.dumps({"built": built, "errors": errors}, indent=2), encoding="utf-8")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(Path("clips/shadow_sources.json"), Path("shadow/build")))
