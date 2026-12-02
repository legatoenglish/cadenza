# Cadenza Phase 0: Real-Clip Proof Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the owner chose inline execution for Phase 0) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the generated-voice sample on the phone test page with one real, licence-recorded excerpt each from VOA Learning English, NASA and MIT OpenCourseWare, so the owner can listen, shadow and record on the phone.

**Architecture:** This workspace cannot reach those sites, so a free GitHub Actions workflow downloads each source, finds a 30 to 60 s excerpt that starts and ends on sentence boundaries (a build-time Whisper run supplies timings only; no voice is generated), cuts it to a small mono MP3 and attaches the results to a GitHub release. This workspace downloads the release files, checks them, and commits them into `phone-test/`.

**Tech Stack:** Python 3.13 (venv `/home/claude/.venvs/cadenza`, pytest), ffmpeg/ffprobe, GitHub Actions on `ubuntu-latest` with `faster-whisper` (model `base.en`), plain JS service worker and Playwright (existing).

**Spec:** `docs/2026-12-02-real-speakers-design-change.md` (approved 2026-12-02), which amends `docs/2026-12-01-cadenza-c1-journey-design.md` (draft 3). Decisions D-004 and D-005 in `docs/DECISIONS.md`.

## Global Constraints

- No synthetic voice in anything a learner hears as a model; no YouTube player or embeds; nothing that costs money. [change doc, owner's decisions 1 to 3]
- Every clip carries a recorded licence and credit line: source page, media link, licence, licence page, credit, date checked, and a "third-party material?" flag that must be false. [change doc, free pipeline 1]
- The owner approved all three sources and adding ONE short excerpt from each to the public repository for the phone test (2026-12-02, D-005). That approval covers every push in this plan; anything else (more excerpts, other sources) needs a new yes.
- The site stays unlisted: every HTML page keeps `<meta name="robots" content="noindex">`, nothing is linked or announced. No cookies, analytics or third-party scripts; the page makes same-origin requests only.
- Nothing in the repository, commit messages, workflow or release text may identify the owner (name, employer, email, phone, job title, country). Git identity stays `Cadenza <cadenza@example.invalid>`.
- Mono MP3 about 48 kbps for real speech (my call; the 32 kbps figure was for the clean generated voice). Total excerpts under 1.5 MB.
- This workspace reaches PyPI and GitHub release files only. It cannot reach VOA, NASA, archive.org or Hugging Face, and it cannot read Actions logs. The workflow must therefore put its own errors in the release.
- Commits: one per task, message `type: summary`, ending with the two attribution lines the session specifies. Run from `/home/claude/cadenza`; use `/home/claude/.venvs/cadenza/bin/python`.
- MIT excerpt is CC BY-NC-SA 4.0: credit MIT OpenCourseWare and say it was shortened and loudness-adjusted. NASA and VOA excerpts: credit the source, imply no endorsement.

## Review Focus

Most likely first. Each is pinned by a step in the task named.

1. **A source fails and nothing says why** (URL moved, site blocks the runner, Whisper download fails). Expected: the release still appears, with `report.json` listing each error by clip id, and the other clips still build. (Task 2)
2. **The excerpt starts in music, an intro or the host instead of the speaker** (NASA's first minutes are the host). Expected: the excerpt text is read before the clip is accepted, and `search_from_s` is moved and the run repeated if it is wrong. (Task 3)
3. **Cut in the middle of a sentence or word.** Expected: the excerpt starts at a segment start and ends on a segment ending in `.`, `?` or `!`, 30 to 60 s long. (Task 1)
4. **Clip too quiet, too loud, silent in the middle or too big.** Expected: the check reports it by name. (Task 3)
5. **Clips play online but not offline or not seekable on the phone.** Expected: each clip plays and seeks from the cache with Range requests. (Task 4)

## File Structure

- `clips/sources.json`: manifest, one object per clip (Task 1).
- `clips/clips_lib.py`, `clips/test_clips_lib.py`: validation, excerpt picking, ffmpeg arguments (Task 1).
- `clips/build.py`, `clips/test_build.py`, `.github/workflows/clips.yml`: fetch, transcribe, cut, report (Task 2). `clips/out/` is git-ignored.
- `clips/check_excerpt.py`, `clips/test_check_excerpt.py`: checks run here on downloaded files (Task 3).
- `phone-test/clips/{voa,nasa,mit}.mp3`, `phone-test/clips/clips.json`: committed excerpts and their credit data (Task 3).
- `phone-test/index.html`, `app.js`, `sw.js`; `tests/phone-test.cjs`: clip picker, credit line, offline caching (Task 4). `phone-test/sample.mp3` (generated voice) is deleted.

---

### Task 1: Manifest, validation and excerpt picking

**Files:**
- Create: `clips/sources.json`, `clips/clips_lib.py`, `clips/test_clips_lib.py`

**Interfaces:**
- Produces: `REQUIRED: tuple[str, ...] = ("id","title","source_page","media_url","licence","licence_page","credit","checked","third_party","search_from_s")`
- Produces: `validate_entry(entry: dict) -> list[str]` (problems; empty means valid)
- Produces: `pick_excerpt(segments: list[dict], search_from_s: float, min_s: float = 30, max_s: float = 60) -> tuple[float, float] | None`; each segment is `{"start": float, "end": float, "text": str}`, sorted by time
- Produces: `cut_args(src: str, dst: str, start: float, end: float) -> list[str]`
- Produces: `words_per_minute(text: str, seconds: float) -> float`

- [ ] **Step 1: Write the failing tests** in `clips/test_clips_lib.py`:
  - `test_valid_entry_has_no_problems`: a full entry returns `[]`.
  - `test_missing_field_is_named`: removing `licence` returns a problem containing `"licence"`.
  - `test_third_party_true_is_rejected`, `test_http_media_url_is_rejected` (must start `https://`), `test_bad_date_is_rejected` (`checked` must match `YYYY-MM-DD`), `test_bad_id_is_rejected` (`[a-z0-9-]+` only).
  - `test_pick_starts_at_first_segment_after_search_from`: segments every 10 s with the third ending in `.`; with `search_from_s=15` the start equals the start of the first segment whose start is at least 15.
  - `test_pick_ends_on_a_sentence_end_at_least_min_long`: segments of 8 s, only some ending in `. ? !`; result length is at least 30 and the last segment text ends in one of those marks.
  - `test_pick_none_when_no_sentence_end_within_max`: no terminal punctuation for 70 s returns `None`.
  - `test_cut_args_is_mono_mp3_48k_loudnorm`: the list has `-ac 1`, `-b:a 48k`, `libmp3lame`, `loudnorm=I=-16`, and `-ss`/`-to` come after `-i`.
  - `test_words_per_minute`: 150 words in 60 s returns 150.0.

- [ ] **Step 2: Run to verify it fails.** `/home/claude/.venvs/cadenza/bin/python -m pytest clips -q`. Expected: FAIL, `clips_lib` not found.

- [ ] **Step 3: Implement `clips/clips_lib.py`** to the signatures above. `cut_args` returns `["ffmpeg","-y","-i",src,"-ss",f"{start:.2f}","-to",f"{end:.2f}","-vn","-ac","1","-af","loudnorm=I=-16:TP=-1.5:LRA=11","-c:a","libmp3lame","-b:a","48k",dst]`.

- [ ] **Step 4: Write `clips/sources.json`**: a list of three entries, `checked` `2026-12-02`, `third_party` `false`, all fields from `REQUIRED`:
  - `voa`: source page `https://learningenglish.voanews.com/a/8010609.html` (Brooklyn Bridge, 14 March 2025), media `https://voa-audio.voanews.eu/vle/2025/03/14/2fdbd895-2bc9-4610-08d8-08dd5c8b1668.mp3`, licence "Public domain (VOA content; third-party photos and video excluded)", licence page `https://learningenglish.voanews.com/p/6861.html`, credit "Voice of America, VOA Learning English, 14 March 2025. Shortened and loudness-adjusted.", `search_from_s` 20.
  - `nasa`: source page `https://www.nasa.gov/podcasts/houston-we-have-a-podcast/a-place-in-space-to-call-home-part-1` (episode 407, Tracy Dyson), media `https://www.nasa.gov/wp-content/uploads/2026/01/ep407-a-place-in-space-to-call-home-part-1.mp3` (read from the page by a summariser; the first run proves it), licence "Not subject to copyright in the US; third-party material excluded", licence page: NASA's media-usage page, found with WebSearch in this step (host `nasa.gov`), credit "NASA Johnson Space Center, Houston We Have a Podcast, episode 407. Shortened and loudness-adjusted. NASA does not endorse Cadenza.", `search_from_s` 180 (past the host's introduction; adjust in Task 3).
  - `mit`: source page `https://ocw.mit.edu/courses/6-034-artificial-intelligence-fall-2010/resources/lecture-1-introduction-and-scope`, media `https://archive.org/download/MIT6.034F10/MIT6_034F10_lec01_300k.mp4`, licence "CC BY-NC-SA 4.0", licence page `https://ocw.mit.edu/terms/`, credit "MIT OpenCourseWare, 6.034 Artificial Intelligence, Fall 2010, Prof. Patrick Winston, CC BY-NC-SA 4.0. Shortened and loudness-adjusted.", `search_from_s` 120.
  - Add a test `test_manifest_entries_are_valid` that loads the file and asserts every entry validates and ids are `voa`, `nasa`, `mit`.

- [ ] **Step 5: Run to verify it passes.** Same command. Expected: all pass.

- [ ] **Step 6: Commit** `feat(clips): manifest, validation and excerpt picking`.

### Task 2: Build script and workflow

**Files:**
- Create: `clips/build.py`, `clips/test_build.py`, `.github/workflows/clips.yml`
- Modify: `.gitignore` (add `clips/out/`)

**Interfaces:**
- Consumes: `clips_lib.validate_entry`, `pick_excerpt`, `cut_args`, `words_per_minute`
- Produces: `build_entry(entry: dict, out_dir: Path, fetch=download, transcribe=transcribe_window, cut=run_ffmpeg) -> dict`: writes `<id>.mp3` and `<id>.txt` (excerpt text) to `out_dir`; returns the entry plus `start_s`, `end_s`, `duration_s`, `wpm`, `text`, `bytes`. Raises `ValueError` listing problems if the entry is invalid, and `RuntimeError("no sentence-bounded excerpt")` if `pick_excerpt` returns `None`.
- Produces: `main(manifest: Path, out_dir: Path, build=build_entry) -> int`: builds every entry, catches `Exception` per entry, always writes `out_dir/report.json` as `{"built": [...], "errors": [{"id": ..., "error": ...}]}`, returns 1 if there are any errors, else 0.
- Produces: `transcribe_window(src: str, search_from_s: float, work_dir: Path) -> list[dict]`: ffmpeg extracts `[search_from_s, search_from_s + 150]` as 16 kHz mono WAV, `faster_whisper.WhisperModel("base.en", compute_type="int8")` returns segments with times shifted back by `search_from_s`.

- [ ] **Step 1: Write the failing tests** in `clips/test_build.py`, with fake `fetch`, `transcribe` and `cut` (no network, no ffmpeg):
  - `test_build_entry_reports_start_end_and_wpm`: fake segments; the row has the picked `start_s`/`end_s`, `duration_s` between 30 and 60, `text` equal to the joined segment text, and a `.txt` file written.
  - `test_build_entry_rejects_invalid_entry`: an entry with `third_party: true` raises `ValueError`.
  - `test_build_entry_fails_when_no_sentence_end`: segments without terminal punctuation raise `RuntimeError`.
  - `test_main_keeps_going_and_reports_errors`: three entries, the second's `build` raises; `report.json` has two in `built`, one in `errors` naming the id and the message, and `main` returns 1.
  - `test_main_writes_report_when_all_good`: returns 0 and `errors` is `[]`.

- [ ] **Step 2: Run to verify it fails.** `/home/claude/.venvs/cadenza/bin/python -m pytest clips/test_build.py -q`. Expected: FAIL, `build` not found.

- [ ] **Step 3: Implement `clips/build.py`** to the signatures above. `download` uses `urllib.request` with header `User-Agent: cadenza-clip-builder` and writes to disk in chunks; `run_ffmpeg` runs `cut_args` with `subprocess.run(..., check=True)`. `faster_whisper` is imported inside `transcribe_window` only, so tests need no install. `if __name__ == "__main__"`: `sys.exit(main(Path("clips/sources.json"), Path("clips/out")))`.

- [ ] **Step 4: Run to verify it passes.** Expected: all pass, and the Task 1 tests still pass (`pytest clips -q`).

- [ ] **Step 5: Write `.github/workflows/clips.yml`:** name `clips`; `on: push` with `paths: ["clips/sources.json", "clips/build.py", "clips/clips_lib.py", ".github/workflows/clips.yml"]`; `permissions: contents: write`; one job on `ubuntu-latest`: checkout, `actions/setup-python` 3.12, `pip install faster-whisper`, `python clips/build.py` with `continue-on-error: true`, then a final step with `if: always()` that runs `gh release create "clips-${GITHUB_SHA::7}" clips/out/* --title "clips ${GITHUB_SHA::7}" --notes "Build output for the phone test."` with `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`. No other secrets, no third-party actions beyond `actions/checkout` and `actions/setup-python`.

- [ ] **Step 6: Commit** `feat(clips): build script and workflow`, push `main`, note the first 7 characters of `git rev-parse HEAD` as `SHA7`.

- [ ] **Step 7: Verify the run.** Poll up to 10 minutes: `curl -sL -o clips/out/report.json -w "%{http_code}" https://github.com/legatoenglish/cadenza/releases/download/clips-$SHA7/report.json` until it prints 200. Read the file. Expected: `built` has three rows, `errors` is empty. If errors appear, fix the cause named in each (wrong URL, timeout, no sentence end), commit, push, and repeat with the new SHA7; ledger each loop as `Task 2: Ruling:` only when the plan itself was wrong.

### Task 3: Check, read and commit the excerpts

**Files:**
- Create: `clips/check_excerpt.py`, `clips/test_check_excerpt.py`, `phone-test/clips/voa.mp3`, `phone-test/clips/nasa.mp3`, `phone-test/clips/mit.mp3`, `phone-test/clips/clips.json`
- Modify: `clips/sources.json` (add `start_s` and `end_s` per entry once accepted)

**Interfaces:**
- Consumes: the release files from Task 2 (`<id>.mp3`, `<id>.txt`, `report.json`)
- Produces: `check_excerpt(path: str) -> list[str]`: problem names from `"duration"` (not 30 to 60 s), `"loudness"` (integrated loudness outside -19 to -13 LUFS), `"silence"` (any silence of 1.5 s or more at -35 dB), `"size"` (over 600,000 bytes); empty means pass.
- Produces: `phone-test/clips/clips.json`: list of `{id, title, credit, licence, source_page, checked, wpm}` in the order `voa`, `nasa`, `mit`.

- [ ] **Step 1: Write the failing tests** in `clips/test_check_excerpt.py`, building fixtures with `ffmpeg -f lavfi` sine tones at volume 0.2 (about -16 LUFS), written to `tmp_path`:
  - `test_good_clip_passes`: 40 s tone returns `[]`.
  - `test_short_clip_reports_duration`: 10 s tone returns a list containing `"duration"`.
  - `test_quiet_clip_reports_loudness`: 40 s tone at volume 0.01 contains `"loudness"`.
  - `test_gap_reports_silence`: 20 s tone, 3 s silence, 20 s tone contains `"silence"`.
  - `test_big_file_reports_size`: a 40 s clip written at 320 kbps contains `"size"`.

- [ ] **Step 2: Run to verify it fails.** Expected: FAIL, module not found.

- [ ] **Step 3: Implement `clips/check_excerpt.py`** with ffprobe for duration and size, `ffmpeg -af ebur128` (parse the summary's `I:` value) for loudness, and `-af silencedetect=n=-35dB:d=1.5` for silence. Run it as a script over files given on the command line, printing one line per file.

- [ ] **Step 4: Run to verify it passes.** Expected: all pass.

- [ ] **Step 5: Download and check.** From the Task 2 release, `curl -sL -O` each `<id>.mp3`, `<id>.txt` and `report.json` into `clips/out/`; run `check_excerpt.py clips/out/*.mp3`. Expected: no problems. Also read each `report.json` row's `wpm` and each `.txt`.

- [ ] **Step 6: Read each excerpt's text** and decide, per clip: continuous speech by one native speaker, not intro, music or the host (NASA: the guest, not Nilufar Ramji), complete sentences, no third-party quote. A clip that fails: change its `search_from_s` in `sources.json`, commit, push, and repeat Task 2 Step 7 and this task's Steps 5 and 6 for that clip only. Ledger the final `search_from_s` and `wpm` per clip (the wpm figures feed the tier mapping in the change doc).

- [ ] **Step 7: Pin and commit.** Write the accepted `start_s` and `end_s` into `clips/sources.json`; copy the three MP3s into `phone-test/clips/`; write `phone-test/clips/clips.json` from `report.json` (kept fields only). Scan the tree for the owner's identifying strings (patterns given on the command line only). Commit `feat(phone-test): real excerpts from VOA, NASA and MIT with credits`.

### Task 4: Phone page: clip picker, credit line, offline

**Files:**
- Modify: `phone-test/index.html`, `phone-test/app.js` (`BUILD` becomes `"build-3"`; `audio.src` set from the picker instead of `"sample.mp3"`), `phone-test/sw.js` (`CACHE` becomes `"phone-test-v2"`; precache the three clips and `clips/clips.json`; the cache-first, Range-aware path applies to any `.mp3` under `clips/`), `tests/phone-test.cjs`
- Delete: `phone-test/sample.mp3`

**Interfaces:**
- Consumes: `phone-test/clips/clips.json`, `phone-test/clips/<id>.mp3`
- Produces: `<select id="clip">` with one option per id (value = id, text = title); `<p id="credit">` showing that clip's `credit`; the audio element source is `clips/<id>.mp3`.

- [ ] **Step 1: Write the failing tests** in `tests/phone-test.cjs`, in the file's existing scenario style:
  - `clip picker lists the three real clips and shows each credit`: the select has options `voa`, `nasa`, `mit`; choosing each sets `#credit` text equal to that clip's `credit` in `clips.json` and the audio `src` ends with `clips/<id>.mp3`.
  - `each clip plays and seeks offline from the cache`: after the service worker is ready, go offline, reload, and for each clip seek to 10 s and read `currentTime` within 0.5 s of 10.
  - `generated sample is gone`: `phone-test/sample.mp3` does not exist on disk, and no request for it is made.

- [ ] **Step 2: Run to verify it fails.** `NODE_PATH=/opt/npm-tools/node_modules node tests/phone-test.cjs`. Expected: the three new scenarios fail (no select, files missing), the six old ones pass.

- [ ] **Step 3: Implement the page, service worker and deletion** to the interfaces above. The picker defaults to the first clip.

- [ ] **Step 4: Run to verify it passes.** Expected output ends `phone-test: 9 passed`.

- [ ] **Step 5: Commit** `feat(phone-test): clip picker with credits, real excerpts, build-3`.

### Task 5: Publish and the owner's listening gate

**Files:** none new; ledger and `docs/DECISIONS.md` update after the owner replies.

- [ ] **Step 1: Push `main`.** Wait about 30 s. Expected: `https://legatoenglish.github.io/cadenza/phone-test/` serves build-3: in the owner's tab, same-origin `fetch` of each `clips/<id>.mp3` returns status 200 (replace `=` with `:` in tool output), and WebFetch of the page text shows the picker.

- [ ] **Step 2: Ask the owner**, in two lines: open the phone test page (link), pick each clip, listen, then shadow it with the record button, and answer per clip "would shadow: yes or no". Note that the first load needs the old page to update once (one reload shows build-3).

- [ ] **Step 3: On the owner's answer,** ledger it; for each "no", change the source or `search_from_s` and repeat Tasks 2 to 4 for that clip only. When at least one clip is a yes: record `D-006` (which clips and sources the owner accepted) in `docs/DECISIONS.md`, close the voice gate with `task-done` for Task 2 of the Phase 0 plan, commit and push.

After this plan: Task 6 of the Phase 0 plan (results doc), the final whole-branch review, then ask the owner whether to write the Phase 1 plan. Do not start Phase 1.
