"""Tests for shadow_lib: sentences from word timings, picking a sentence-bounded window."""
from shadow_lib import words_to_sentences, pick_window, shift, merge_short


def w(text, a, b):
    return {"word": " " + text, "start": a, "end": b}


WORDS = [
    w("The", 0.0, 0.2), w("bridge", 0.2, 0.7), w("opened.", 0.7, 1.4),
    w("Mr.", 2.0, 2.3), w("Smith", 2.3, 2.7), w("walked", 2.7, 3.0), w("across.", 3.0, 3.9),
    w("Why?", 4.5, 5.0),
    w("It", 5.6, 5.8), w("cost", 5.8, 6.2), w("3.5", 6.2, 6.9), w("million", 6.9, 7.4), w("dollars", 7.4, 8.0),
]


def test_words_become_sentences_with_start_and_end_of_first_and_last_word():
    s = words_to_sentences(WORDS)
    assert s[0] == {"t0": 0.0, "t1": 1.4, "text": "The bridge opened."}


def test_abbreviation_and_decimal_do_not_end_a_sentence():
    s = words_to_sentences(WORDS)
    assert s[1]["text"] == "Mr. Smith walked across."
    assert s[3]["text"] == "It cost 3.5 million dollars"


def test_question_mark_ends_a_sentence():
    assert words_to_sentences(WORDS)[2]["text"] == "Why?"


def test_trailing_words_without_a_full_stop_are_kept_as_a_last_sentence():
    assert words_to_sentences(WORDS)[-1]["t1"] == 8.0


def sents(n, each=10.0, gap=0.5):
    out, t = [], 0.0
    for i in range(n):
        out.append({"t0": t, "t1": t + each, "text": f"Sentence number {i}."})
        t += each + gap
    return out


def test_window_starts_at_the_first_sentence_at_or_after_the_search_point():
    win = pick_window(sents(20), 25.0, min_s=30, max_s=60)
    assert win[0]["t0"] >= 25.0
    assert win[0]["t0"] == 31.5  # sentences start at 0, 10.5, 21, 31.5


def test_window_is_at_least_min_and_at_most_max_and_ends_on_a_sentence():
    win = pick_window(sents(20), 0.0, min_s=30, max_s=60)
    dur = win[-1]["t1"] - win[0]["t0"]
    assert 30 <= dur <= 60
    assert win[-1]["text"].endswith(".")


def test_window_returns_none_when_one_sentence_is_longer_than_max():
    assert pick_window(sents(3, each=70), 0.0, min_s=30, max_s=60) is None


def test_window_returns_none_when_the_source_runs_out():
    assert pick_window(sents(2), 0.0, min_s=30, max_s=60) is None


def test_window_skips_a_last_sentence_that_has_no_full_stop():
    s = sents(4)
    s[-1]["text"] = "Trailing words"
    assert pick_window(s, 0.0, min_s=30, max_s=60)[-1]["text"].endswith(".")


def test_shift_makes_times_relative_to_the_window_start():
    win = [{"t0": 31.5, "t1": 41.5, "text": "A."}, {"t0": 42.0, "t1": 50.0, "text": "B."}]
    out = shift(win, 31.5, lead_s=0.3)
    assert out[0]["t0"] == 0.3 and out[0]["t1"] == 10.3
    assert out[1]["t0"] == 10.8


def test_merge_short_joins_a_very_short_sentence_to_its_neighbor():
    s = [
        {"t0": 0.0, "t1": 4.0, "text": "A long first sentence."},
        {"t0": 4.2, "t1": 4.8, "text": "Yes."},
        {"t0": 5.0, "t1": 9.0, "text": "Another long sentence here."},
    ]
    out = merge_short(s, min_s=1.5)
    assert [x["text"] for x in out] == ["A long first sentence. Yes.", "Another long sentence here."]
    assert out[0]["t1"] == 4.8


def test_a_single_capital_initial_does_not_end_a_sentence():
    ws = [w("John", 0, .3), w("A.", .3, .5), w("Roebling", .5, 1.0), w("designed", 1.0, 1.4), w("it.", 1.4, 1.7)]
    assert [s["text"] for s in words_to_sentences(ws)] == ["John A. Roebling designed it."]


def test_a_lone_capital_letter_with_a_period_is_always_treated_as_an_initial():
    ws = [w("Plan", 0, .3), w("B.", .3, .6), w("Next", 1, 1.3), w("one.", 1.3, 1.6)]
    assert len(words_to_sentences(ws)) == 1  # a lone initial is treated as an initial, which is the safer miss
