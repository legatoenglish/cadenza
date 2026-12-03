"""Sentence timings for shadowing clips. Pure functions, no network, no model."""
import re

_ABBREV = {"mr.", "mrs.", "ms.", "dr.", "prof.", "st.", "vs.", "etc.", "u.s.", "e.g.", "i.e.", "no."}
_INITIAL = re.compile(r"^[A-Z]\.$")
_END = re.compile(r"[.?!][\"')\]]*$")


def _ends_sentence(token: str) -> bool:
    t = token.strip()
    if not _END.search(t) or t.lower() in _ABBREV or _INITIAL.match(t):
        return False
    return True


def words_to_sentences(words: list[dict]) -> list[dict]:
    """Group timed words into sentences: {t0, t1, text}, times from first and last word."""
    out, cur = [], []
    for wd in words:
        cur.append(wd)
        if _ends_sentence(wd["word"]):
            out.append(_make(cur))
            cur = []
    if cur:
        out.append(_make(cur))
    return out


def _make(ws: list[dict]) -> dict:
    return {
        "t0": round(ws[0]["start"], 2),
        "t1": round(ws[-1]["end"], 2),
        "text": " ".join(x["word"].strip() for x in ws).strip(),
    }


def pick_window(sentences: list[dict], search_from_s: float, min_s: float = 45, max_s: float = 120):
    """First run of whole sentences at or after search_from_s lasting min_s to max_s, ending on a full stop."""
    start = next((i for i, s in enumerate(sentences) if s["t0"] >= search_from_s), None)
    if start is None:
        return None
    t0 = sentences[start]["t0"]
    for j in range(start, len(sentences)):
        s = sentences[j]
        if s["t1"] - t0 > max_s:
            return None
        if s["t1"] - t0 >= min_s and _ends_sentence(s["text"].split()[-1]):
            return sentences[start:j + 1]
    return None


def shift(sentences: list[dict], origin: float, lead_s: float = 0.3) -> list[dict]:
    """Times relative to the cut file, which starts lead_s before the first sentence."""
    return [
        {"t0": round(s["t0"] - origin + lead_s, 2), "t1": round(s["t1"] - origin + lead_s, 2), "text": s["text"]}
        for s in sentences
    ]


def merge_short(sentences: list[dict], min_s: float = 1.5) -> list[dict]:
    """A one-word sentence is too short to shadow: join it to the sentence before it."""
    out: list[dict] = []
    for s in sentences:
        if out and s["t1"] - s["t0"] < min_s:
            prev = out[-1]
            out[-1] = {"t0": prev["t0"], "t1": s["t1"], "text": prev["text"] + " " + s["text"]}
        else:
            out.append(dict(s))
    return out
