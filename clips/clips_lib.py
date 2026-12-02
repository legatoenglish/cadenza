"""Shared utilities for the clips pipeline."""
import re

REQUIRED: tuple[str, ...] = (
    "id", "title", "source_page", "media_url", "licence",
    "licence_page", "credit", "checked", "third_party", "search_from_s",
)

_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_ID_RE = re.compile(r"^[a-z0-9-]+$")


def validate_entry(entry: dict) -> list[str]:
    problems = []
    for field in REQUIRED:
        if field not in entry:
            problems.append(f"missing field: {field}")
    if problems:
        return problems  # can't do further checks
    if not _ID_RE.match(str(entry["id"])):
        problems.append(f"id must match [a-z0-9-]+, got: {entry['id']!r}")
    if entry["third_party"] is not False and entry["third_party"] != False:
        problems.append(f"third_party must be false, got: {entry['third_party']!r}")
    if entry["third_party"]:
        problems.append(f"third_party must be false, got: {entry['third_party']!r}")
    if not str(entry["media_url"]).startswith("https://"):
        problems.append(f"media_url must start with https://, got: {entry['media_url']!r}")
    if not _DATE_RE.match(str(entry["checked"])):
        problems.append(f"checked must match YYYY-MM-DD, got: {entry['checked']!r}")
    return problems


def pick_excerpt(
    segments: list[dict],
    search_from_s: float,
    min_s: float = 30,
    max_s: float = 60,
) -> tuple[float, float] | None:
    """Return (start, end) of a sentence-bounded excerpt, or None."""
    # Find first segment that starts at or after search_from_s
    start_idx = next(
        (i for i, s in enumerate(segments) if s["start"] >= search_from_s), None
    )
    if start_idx is None:
        return None

    start = segments[start_idx]["start"]

    # Extend until we have at least min_s and end on a sentence boundary
    for end_idx in range(start_idx, len(segments)):
        seg = segments[end_idx]
        duration = seg["end"] - start
        if duration > max_s:
            return None
        if duration >= min_s and seg["text"].rstrip()[-1:] in ".?!":
            return (start, seg["end"])

    return None


def cut_args(src: str, dst: str, start: float, end: float) -> list[str]:
    """Return ffmpeg command list to cut and encode a mono 48 kbps MP3."""
    return [
        "ffmpeg", "-y",
        "-i", src,
        "-ss", f"{start:.2f}",
        "-to", f"{end:.2f}",
        "-vn",
        "-ac", "1",
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-c:a", "libmp3lame",
        "-b:a", "48k",
        dst,
    ]


def words_per_minute(text: str, seconds: float) -> float:
    """Return approximate WPM for the given text and duration."""
    word_count = len(text.split())
    return word_count / seconds * 60
