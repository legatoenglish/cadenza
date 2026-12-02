"""Tests for check_excerpt.py — builds fixture clips with ffmpeg sine tones."""
import subprocess
from pathlib import Path
import pytest


def _make_clip(tmp_path: Path, filename: str, duration: float, volume: float = 0.2,
               bitrate: str = "48k", silence_at: float | None = None) -> Path:
    """Build a synthetic test clip with optional silence gap."""
    path = tmp_path / filename
    if silence_at is not None:
        # Build: <duration/2 s tone> + 3 s silence + <remaining tone>
        before = silence_at
        after = duration - silence_at - 3.0
        cmd = [
            "ffmpeg", "-y",
            "-f", "lavfi",
            "-i", f"aevalsrc='sin(440*2*PI*t)*{volume}:s=44100:d={before}'",
            "-f", "lavfi",
            "-i", f"aevalsrc='0:s=44100:d=3'",
            "-f", "lavfi",
            "-i", f"aevalsrc='sin(440*2*PI*t)*{volume}:s=44100:d={after}'",
            "-filter_complex", "[0][1][2]concat=n=3:v=0:a=1",
            "-b:a", bitrate, str(path),
        ]
    else:
        cmd = [
            "ffmpeg", "-y",
            "-f", "lavfi",
            "-i", f"aevalsrc='sin(440*2*PI*t)*{volume}:s=44100:d={duration}'",
            "-b:a", bitrate, str(path),
        ]
    subprocess.run(cmd, check=True, capture_output=True)
    return path


def test_good_clip_passes(tmp_path):
    # volume=0.3 → -14.1 LUFS, within the -19 to -13 LUFS window
    p = _make_clip(tmp_path, "good.mp3", duration=40, volume=0.3)
    from check_excerpt import check_excerpt
    assert check_excerpt(str(p)) == []


def test_short_clip_reports_duration(tmp_path):
    p = _make_clip(tmp_path, "short.mp3", duration=10, volume=0.3)
    from check_excerpt import check_excerpt
    problems = check_excerpt(str(p))
    assert "duration" in problems


def test_quiet_clip_reports_loudness(tmp_path):
    # volume=0.01 → -43.7 LUFS, clearly outside -19 to -13
    p = _make_clip(tmp_path, "quiet.mp3", duration=40, volume=0.01)
    from check_excerpt import check_excerpt
    problems = check_excerpt(str(p))
    assert "loudness" in problems


def test_gap_reports_silence(tmp_path):
    # volume=0.3 passes loudness; 3 s gap at 20 s triggers silence (threshold: 2.0 s)
    p = _make_clip(tmp_path, "gap.mp3", duration=43, volume=0.3, silence_at=20)
    from check_excerpt import check_excerpt
    problems = check_excerpt(str(p))
    assert "silence" in problems


def test_big_file_reports_size(tmp_path):
    # 320 kbps produces a large file even for a short clip
    p = _make_clip(tmp_path, "big.mp3", duration=40, volume=0.3, bitrate="320k")
    from check_excerpt import check_excerpt
    problems = check_excerpt(str(p))
    assert "size" in problems
