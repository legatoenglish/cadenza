"""Real Kokoro voice test: three clips, speed and size measured (Phase 0 spike, throwaway).

    python run_voice_test.py [--model fp32|int8] [--out DIR]
    python run_voice_test.py --ab
"""

from __future__ import annotations

import argparse
import json
import math
import re
import subprocess
import sys
import time
from pathlib import Path

from kokoro_onnx import Kokoro

from synth import Segment, build_clip, parse_script, split_sentences, write_clip_files, write_mp3

HERE = Path(__file__).parent
MODELS = Path.home() / ".cache" / "cadenza" / "models"
MODEL_FILES = {"fp32": "kokoro-v1.0.onnx", "int8": "kokoro-v1.0.int8.onnx"}
VOICES_FILE = "voices-v1.0.bin"
CLIPS = (
    ("build", {"a": "af_heart"}, 1.0),
    ("dialogue", {"a": "af_heart", "b": "am_michael"}, 1.0),
    ("reach", {"a": "am_michael"}, 1.1),
)
FULL_SIZE_AUDIO_H = 22.4
CLIP_S = 210  # the spec's 3.5-minute clip
RUN_S = 480  # one 8-minute foreground run


def load(model: str) -> Kokoro:
    return Kokoro(str(MODELS / MODEL_FILES[model]), str(MODELS / VOICES_FILE))


def make_synth(kokoro: Kokoro):
    return lambda text, voice, speed: kokoro.create(text, voice=voice, speed=speed, lang="en-us")


def pick_voice(available: list[str], wanted: str) -> str:
    """The wanted voice, or the first available one with the same af_/am_ prefix."""
    if wanted in available:
        return wanted
    return next(v for v in available if v[:3] == wanted[:3])


def lufs(mp3: Path) -> float:
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp3), "-af", "ebur128", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    summary = proc.stderr.split("Summary:")[-1]
    return float(re.findall(r"I:\s+(-?\d+(?:\.\d+)?)\s+LUFS", summary)[-1])


def run_clips(model: str, out: Path) -> dict:
    kokoro = load(model)
    available = kokoro.get_voices()
    synth = make_synth(kokoro)
    substitutions: dict[str, str] = {}
    clips = []
    for name, voices, speed in CLIPS:
        used = {}
        for speaker, wanted in voices.items():
            used[speaker] = pick_voice(available, wanted)
            if used[speaker] != wanted:
                substitutions[wanted] = used[speaker]
        segments = parse_script((HERE / "scripts" / f"{name}.txt").read_text())
        started = time.perf_counter()
        samples, sr, sentences = build_clip(segments, used, speed, synth)
        wall_s = time.perf_counter() - started
        write_clip_files(out / name, samples, sr, sentences)
        audio_s = len(samples) / sr
        clip = {
            "name": name,
            "voices": used,
            "speed": speed,
            "audio_s": round(audio_s, 2),
            "wall_s": round(wall_s, 2),
            "rtf": round(wall_s / audio_s, 3),
            "mp3_kb": round((out / f"{name}.mp3").stat().st_size / 1024, 1),
            "lufs": lufs(out / f"{name}.mp3"),
        }
        clips.append(clip)
        print(json.dumps(clip), flush=True)
        if len(clips) == 1 and clip["rtf"] > 3:
            sys.exit("STOP: first clip rtf is above 3; full size would take over 60 hours")
    mean_rtf = sum(c["rtf"] for c in clips) / len(clips)
    results = {
        "model": model,
        "clips": clips,
        "projection": {
            "mean_rtf": round(mean_rtf, 3),
            "full_size_audio_h": FULL_SIZE_AUDIO_H,
            "projected_wall_h": round(FULL_SIZE_AUDIO_H * mean_rtf, 1),
            "clips_per_8_min_run": math.floor(RUN_S / (CLIP_S * mean_rtf)),
        },
    }
    if substitutions:
        results["voice_substitutions"] = substitutions
    (out / "results.json").write_text(json.dumps(results, indent=2) + "\n")
    return results


def run_ab(out: Path) -> dict:
    """First two sentences of build.txt with each model: A is fp32, B is int8."""
    first_two = " ".join(split_sentences((HERE / "scripts" / "build.txt").read_text())[:2])
    result = {}
    for model, label in (("fp32", "A"), ("int8", "B")):
        kokoro = load(model)
        voice = pick_voice(kokoro.get_voices(), "af_heart")
        started = time.perf_counter()
        samples, sr, _ = build_clip([Segment("a", first_two)], {"a": voice}, 1.0, make_synth(kokoro))
        wall_s = time.perf_counter() - started
        write_mp3(samples, sr, out / f"ab_{label}.mp3")
        audio_s = len(samples) / sr
        result[model] = {
            "audio_s": round(audio_s, 2),
            "wall_s": round(wall_s, 2),
            "rtf": round(wall_s / audio_s, 3),
        }
        print(model, json.dumps(result[model]), flush=True)
    (out / "ab.json").write_text(json.dumps(result, indent=2) + "\n")
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    parser.add_argument("--model", choices=sorted(MODEL_FILES), default="fp32")
    parser.add_argument("--out", type=Path, default=HERE / "out")
    parser.add_argument("--ab", action="store_true", help="compare fp32 (A) and int8 (B) on two sentences")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    if args.ab:
        run_ab(args.out)
    else:
        run_clips(args.model, args.out)


if __name__ == "__main__":
    main()
