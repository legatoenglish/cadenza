"""Check a built excerpt MP3 for quality problems.

Returns a list of problem names (empty means pass):
  "duration"  — not 30–60 s
  "loudness"  — integrated loudness outside -19 to -13 LUFS
  "silence"   — any gap ≥ 1.5 s at -35 dB or quieter
  "size"      — over 600,000 bytes
"""
import json
import re
import subprocess
import sys
from pathlib import Path


def check_excerpt(path: str) -> list[str]:
    p = Path(path)
    problems: list[str] = []

    # --- size ---
    if p.stat().st_size > 600_000:
        problems.append("size")

    # --- duration via ffprobe ---
    probe = subprocess.run(
        [
            "ffprobe", "-v", "quiet", "-print_format", "json",
            "-show_format", path,
        ],
        capture_output=True, text=True, check=True,
    )
    info = json.loads(probe.stdout)
    duration = float(info["format"]["duration"])
    if not (30.0 <= duration <= 60.0):
        problems.append("duration")

    # --- loudness via ebur128 ---
    r128 = subprocess.run(
        [
            "ffmpeg", "-nostdin", "-i", path,
            "-af", "ebur128=peak=true",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    combined = r128.stdout + r128.stderr
    # Use the LAST match: streaming output has low-confidence I: values early
    # (before enough audio is gated); the final summary line is what counts.
    matches = re.findall(r"I:\s*(-?\d+\.?\d*)\s*LUFS", combined)
    if matches:
        lufs = float(matches[-1])
        if not (-19.0 <= lufs <= -13.0):
            problems.append("loudness")
    else:
        # Can't measure — treat as a loudness problem
        problems.append("loudness")

    # --- silence detection ---
    sil = subprocess.run(
        [
            "ffmpeg", "-nostdin", "-i", path,
            "-af", "silencedetect=n=-35dB:d=1.5",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    combined_sil = sil.stdout + sil.stderr
    if "silence_end" in combined_sil:
        problems.append("silence")

    return problems


if __name__ == "__main__":
    files = sys.argv[1:]
    if not files:
        print("Usage: check_excerpt.py <file.mp3> [...]")
        sys.exit(1)
    any_problem = False
    for f in files:
        probs = check_excerpt(f)
        if probs:
            print(f"{f}: FAIL — {', '.join(probs)}")
            any_problem = True
        else:
            print(f"{f}: OK")
    sys.exit(1 if any_problem else 0)
