"""Checks on the three voice-test scripts (Phase 0 spike, throwaway)."""

import re
from pathlib import Path

from synth import parse_script

SCRIPTS = Path(__file__).parent / "scripts"
NAMES = ("build", "dialogue", "reach")
CATEGORIES = {
    "number": r"\d",
    "money": r"\$\d",
    "percent": r"\d%",
    "acronym": r"\b[A-Z]{2,}\b",
    "question": r"\?",
    "contraction": r"\w'(?:s|t|re|ve|ll|d)\b",
    "list": r", and ",
    "name": r"(?<=[a-z,] )[A-Z][a-z]+\b",
}
HETERONYMS = (
    "read", "lead", "live", "wind", "tear", "bow",
    "close", "content", "record", "present", "object", "minute",
)


def read_script(name: str) -> str:
    return (SCRIPTS / f"{name}.txt").read_text()


def speakers(name: str) -> set[str]:
    return {s.speaker for s in parse_script(read_script(name))}


def test_each_script_is_110_to_130_words():
    for name in NAMES:
        words = re.sub(r"^[AB]:\s*", "", read_script(name), flags=re.M).split()
        assert 110 <= len(words) <= 130, f"{name}: {len(words)} words"


def test_scripts_cover_every_pronunciation_category():
    joined = "\n".join(read_script(name) for name in NAMES)
    for category, pattern in CATEGORIES.items():
        assert re.search(pattern, joined), f"no {category} in the scripts"
    found = {w for w in HETERONYMS if re.search(rf"\b{w}\b", joined, re.I)}
    assert len(found) >= 3, f"heteronyms found: {sorted(found)}"
    assert {"read", "lead", "live"} <= found, f"heteronyms found: {sorted(found)}"


def test_dialogue_has_two_speakers():
    assert speakers("dialogue") == {"a", "b"}
    assert speakers("build") == {"a"}
    assert speakers("reach") == {"a"}
