# Cadenza Phase 0 (Prove the Risky Parts) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prove three risks before anything real is built: an open-source voice is good enough to shadow with, a page can be published and updated on GitHub Pages, and an Android phone can record, play back and store audio on that page.

**Architecture:** Three throwaway proofs that share one new public GitHub repository. Voice: a Python script run in this workspace (Kokoro through ONNX, one synthesis call per sentence, ffmpeg to mono MP3, plus a JSON file of sentence times). Hosting: a hello-world page published from `main` (root). Phone: a static page with a service worker that the owner runs on an Android phone. Results go in `docs/phase-0-results.md`; Phase 1 gets its own plan after the stop.

**Tech Stack:** Python 3.13 in a venv, kokoro-onnx 0.6.1 (MIT) with Kokoro-82M weights (Apache-2.0), ffmpeg and ffprobe, numpy, pytest; plain HTML, CSS and JavaScript (ES modules) with a service worker; Playwright 1.63 for Node (CommonJS, run with `NODE_PATH=/opt/npm-tools/node_modules`); GitHub Pages.

**Spec:** `docs/2026-12-01-cadenza-c1-journey-design.md` (Phase 0 row of section 12; sections 4, 9, 10, 11, 15). In this workspace: `/home/claude/site/docs/2026-12-01-cadenza-c1-journey-design.md`.

## Global Constraints

Every task includes these. Lines from the spec are copied word for word (section in brackets).

- American English; B1+ to C1. [4]
- No runtime dependency on Claude, any AI, or any paid service. [4]
- Static files only; no server code. Keep the whole site under 1,000 files (bundle word audio and per-pack data) so every free host, including drag-and-drop upload, works (my call). [4]
- $0 running cost at launch. [4]
- Nothing is made public until the owner says so. [4] The owner's "go" in Task 3 covers every push listed in this plan; any other push needs a new "go".
- Until the owner says go, the site is not linked anywhere, carries a noindex tag, and is not announced. [10] Every HTML page in this plan, the prototype copy included, has `<meta name="robots" content="noindex">`.
- No cookies, no analytics, no third-party scripts; fonts self-hosted. [10] Every page makes same-origin requests only.
- The site does not name the owner or the owner's employer. [10] Nothing in the repository may identify the owner (name, employer, email, phone, job title, country), and the git identity is neutral.
- Choose account and project names as if final (they set the free address). [10]
- Kokoro-82M weights are Apache-2.0. [4] Mono MP3 at about 32 kbps. [9]
- 2 CPU cores, 8 GB RAM; foreground commands stop after 10 minutes; background jobs stop soon after a reply ends; the network allowlist reaches PyPI and GitHub release files, but not VOA, archive.org or Hugging Face. [4] Measured on 2026-12-01: `*.github.io` is unreachable from the shell and `gh` is not logged in, so live checks use WebFetch.
- GitHub Pages: published site up to 1 GB, repository recommended up to 1 GB, deploys time out after 10 minutes. On GitHub's free plan the repository must be public. [4]
- Test phone: the owner's Android phone (Chrome). iPhone stays unverified. [11, 15]
- Commits: one per task (Task 3 as listed), message `type: summary`, ending with the attribution lines the session specifies.

## Review Focus

Failures the spec implies but does not test, most likely first. Each is pinned by a step in the task named.

1. **Personal details already in the files.** The prototype embeds a persona description of a real learner in its AI-coach prompts. Expected: nothing identifying reaches the public repository; the scan finds zero matches in files, history and git identity. (Task 3)
2. **A wrong GitHub name.** A typo in the username or repository name is permanent. Expected: the owner confirms the exact address in chat and it is recorded in `docs/DECISIONS.md` before the first push. (Task 3)
3. **Microphone denied, or no `MediaRecorder`.** Expected: the page reports the error and every other check still completes. (Task 5)
4. **A deployed update that does not show** because the service worker or the ten-minute browser cache serves old files. Expected: a returning visitor sees the new build stamp after one reload, and the page still opens offline. (Task 5)
5. **Numbers, acronyms and look-alike words read wrongly.** Expected: the test scripts contain each kind and the owner answers yes or no for each before a voice is approved. (Task 2)

## File Structure

Working folder until Task 3 finishes: `/home/claude/site` (scratch, not a git repository). After Task 3: the clone at `/home/claude/cadenza`, where all work and commits happen. Venv: `/home/claude/.venvs/cadenza`. Model files: `~/.cache/cadenza/models/` (never committed).

- `README.md`, `.gitignore`, `.nojekyll`: repository basics (Task 3).
- `index.html`: hello-world page with a visible build stamp (Task 4).
- `phone-test/index.html`, `app.js`, `sw.js`, `sample.mp3`: the phone proof (Task 5). `tests/phone-test.cjs`: its Playwright checks.
- `prototype/index.v9.html`: the prototype with its persona line neutralized and a noindex tag (Task 3).
- `docs/`: the spec, this plan, `DECISIONS.md`, `phase-0-results.md`.
- `spike/voice/`: `synth.py` (library), `run_voice_test.py` (runner), `scripts/*.txt`, `test_synth.py`, `test_scripts.py`, `requirements.txt`; `out/` is git-ignored.

## Order and the owner's gates

The spec puts the repository first, but its only blocker is the owner's GitHub account. So send Task 3 Step 1 now, then run Tasks 1 and 2 while waiting. Owner gates, in order: GitHub account, connection and address (Task 3); voice verdict, needed only by Task 6 (Task 2); "go" before the first push (Task 3); one click to enable Pages if the API will not (Task 4); the Android run (Task 5). When a gate is unanswered, do whatever does not depend on it.

---

### Task 1: Voice pipeline library, tested with a fake voice

**Files:**
- Create: `spike/voice/synth.py`, `spike/voice/test_synth.py`, `spike/voice/requirements.txt`

**Interfaces:**
- Produces (`synth.py`, used by Task 2):
  - `@dataclass(frozen=True) class Segment: speaker: str; text: str` (speaker is `"a"` or `"b"`)
  - `Synth = Callable[[str, str, float], tuple[np.ndarray, int]]`: (text, voice, speed) to (mono float32 samples, sample rate)
  - `split_sentences(text: str) -> list[str]`
  - `parse_script(text: str) -> list[Segment]`
  - `build_clip(segments: list[Segment], voices: dict[str, str], speed: float, synth: Synth, gap_s: float = 0.35) -> tuple[np.ndarray, int, list[dict]]`; a sentence dict is `{"i": int, "speaker": str, "text": str, "start": float, "end": float}` in seconds, rounded to 3 decimals
  - `write_mp3(samples: np.ndarray, sr: int, path: Path, kbps: int = 32) -> None`
  - `write_clip_files(stem: Path, samples: np.ndarray, sr: int, sentences: list[dict], kbps: int = 32) -> None` (writes `<stem>.mp3` and `<stem>.json`)

- [ ] **Step 1: Create the venv.** `requirements.txt` lists `numpy`, `pytest`, `kokoro-onnx==0.6.1`. Run `python3 -m venv /home/claude/.venvs/cadenza && /home/claude/.venvs/cadenza/bin/pip install -r spike/voice/requirements.txt`. Expected: exit code 0.
- [ ] **Step 2: Write the failing tests** in `spike/voice/test_synth.py`. The fake synth returns `np.zeros(int(round(0.05 * len(text) * 24000)), "float32")` at 24000 Hz and records its calls.
  - `test_split_sentences_keeps_decimals_and_abbreviations`: `split_sentences("We grew 3.5% in Q3, e.g. in sales. Is that good? Yes!") == ["We grew 3.5% in Q3, e.g. in sales.", "Is that good?", "Yes!"]`
  - `test_split_sentences_keeps_titles`: `split_sentences("Dr. Lee met Mr. Park at 5 p.m. on Monday. They talked.") == ["Dr. Lee met Mr. Park at 5 p.m. on Monday.", "They talked."]`
  - `test_parse_script_assigns_speakers`: `parse_script("A: Hi there.\nB: Hello.\nStill B talking.\n\nA: Bye.") == [Segment("a","Hi there."), Segment("b","Hello."), Segment("b","Still B talking."), Segment("a","Bye.")]`; a text with no prefixes gives all `"a"`.
  - `test_build_clip_timestamps`: segments `[Segment("a","Hello there. How are you?"), Segment("b","Fine.")]`, voices `{"a":"va","b":"vb"}`, speed 1.1. Expect 3 sentences; the first `start` is 0.0; each later `start` equals the previous `end` + 0.35 (abs 0.001); `len(samples)/sr` equals the last `end` (abs 0.001); the fake synth was called with `("Hello there.","va",1.1)`, `("How are you?","va",1.1)`, `("Fine.","vb",1.1)` in that order.
  - `test_write_mp3_is_mono_32kbps`: 2 s of a 440 Hz sine at 24000 Hz; `ffprobe -v error -show_entries stream=codec_name,channels,bit_rate -of json` reports codec `mp3`, 1 channel, bit rate 28000 to 36000.
  - `test_write_clip_files_json_matches_mp3_duration`: the last `end` in the JSON is within 0.1 s of the MP3 duration from ffprobe.
- [ ] **Step 3: Run to verify they fail.** `/home/claude/.venvs/cadenza/bin/python -m pytest spike/voice/test_synth.py -q`. Expected: error `No module named 'synth'`.
- [ ] **Step 4: Implement `synth.py` to the signatures above.** `split_sentences` splits after `.`, `!` or `?` when whitespace and then an uppercase letter, digit or opening quote follow, except when the word before the period is Mr, Mrs, Ms, Dr, St, vs, etc, e.g, i.e or U.S. `build_clip` makes one `synth` call per sentence and puts `gap_s` of silence between sentences only. `write_mp3` pipes raw `f32le` mono samples to `ffmpeg -f f32le -ar <sr> -ac 1 -i pipe:0 -codec:a libmp3lame -b:a <kbps>k -y <path>`.
- [ ] **Step 5: Run to verify they pass.** Same command. Expected: `6 passed`.
- [ ] **Step 6: No commit yet.** The repository does not exist; Task 3 copies `spike/voice/` into it.

### Task 2: Real voice test: three clips, speed and size measured

**Files:**
- Create: `spike/voice/scripts/build.txt`, `scripts/dialogue.txt`, `scripts/reach.txt`, `spike/voice/test_scripts.py`, `spike/voice/run_voice_test.py`
- Output (git-ignored): `spike/voice/out/{build,dialogue,reach}.{mp3,json}`, `out/results.json`, `out/ab_A.mp3`, `out/ab_B.mp3`, `out/ab.json`

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: `out/results.json` = `{"model": "fp32"|"int8", "clips": [{"name", "voices", "speed", "audio_s", "wall_s", "rtf", "mp3_kb", "lufs"}], "projection": {"mean_rtf", "full_size_audio_h": 22.4, "projected_wall_h", "clips_per_8_min_run"}}`. `out/ab.json` = `{"fp32": {"audio_s", "wall_s", "rtf"}, "int8": {...}}`. `out/build.mp3` is also used by Task 5. CLI: `run_voice_test.py [--model fp32|int8] [--out DIR]` and `run_voice_test.py --ab`.

The scripts are original text in spoken American English with natural contractions, 110 to 130 words each: `build.txt` a Build-tier monologue (voice `af_heart`, speed 1.0); `dialogue.txt` two speakers tagged `A:` and `B:` (`af_heart`, `am_michael`, speed 1.0); `reach.txt` an abstract Reach-tier monologue (`am_michael`, speed 1.1). Together they must contain every category in Step 2, including `read` (past tense), `lead` (to guide) and `live` (adjective).

- [ ] **Step 1: Fetch the model files.** For each of `kokoro-v1.0.onnx`, `kokoro-v1.0.int8.onnx`, `voices-v1.0.bin`: `curl -L --fail -o ~/.cache/cadenza/models/<file> https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/<file>` (on a proxy error read `~/.ccr/README.md`). Verify: `stat -c '%n %s' ~/.cache/cadenza/models/*` prints `kokoro-v1.0.int8.onnx 92361271`, `kokoro-v1.0.onnx 325532387` and `voices-v1.0.bin 28214398` (full paths in front).
- [ ] **Step 2: Write the failing tests** in `test_scripts.py`:
  - `test_each_script_is_110_to_130_words`: words per script, speaker tags removed, are between 110 and 130.
  - `test_scripts_cover_every_pronunciation_category` (Review Focus 5): over the joined text each pattern matches at least once: number `\d`, money `\$\d`, percent `\d%`, acronym `\b[A-Z]{2,}\b`, question `\?`, contraction `\w'(?:s|t|re|ve|ll|d)\b`, list `, and `, name `(?<=[a-z,] )[A-Z][a-z]+\b`; and at least 3 of `read, lead, live, wind, tear, bow, close, content, record, present, object, minute` appear as whole words.
  - `test_dialogue_has_two_speakers`: `{s.speaker for s in parse_script(dialogue)} == {"a","b"}`; build and reach give `{"a"}`.
  Run: `python -m pytest spike/voice/test_scripts.py -q`. Expected before the scripts exist: FAIL (file not found).
- [ ] **Step 3: Write the three scripts.** Run the same command. Expected: `3 passed`.
- [ ] **Step 4: Implement `run_voice_test.py`.** Load `Kokoro(model_path, voices_path)` from the cache folder; confirm the voice names with `get_voices()` (if one is missing pick another `af_` or `am_` voice and put it in `results.json`); `Synth` = `lambda text, voice, speed: kokoro.create(text, voice=voice, speed=speed, lang="en-us")`. Per clip: `parse_script`, `build_clip` timed with `time.perf_counter()`, `write_clip_files`; `rtf = wall_s / audio_s`; `mp3_kb` from the file size; `lufs` = the last `I:` value in the summary of `ffmpeg -nostats -i <mp3> -af ebur128 -f null -`. `projection`: `mean_rtf` over the clips, `projected_wall_h = 22.4 * mean_rtf`, `clips_per_8_min_run = floor(480 / (210 * mean_rtf))` (210 s is the spec's 3.5-minute clip). `--ab`: the first two sentences of `build.txt` with each model; `ab_A.mp3` is fp32 and `ab_B.mp3` is int8.
- [ ] **Step 5: Run and verify.** Run `--model fp32`, then `--ab`; each is one command and must finish inside 10 minutes. If the first clip's `rtf` is above 3, stop and report it (full size would take over 60 hours, which changes the generation plan). Then:
  ```bash
  /home/claude/.venvs/cadenza/bin/python - <<'EOF'
  import json; r = json.load(open("spike/voice/out/results.json"))
  assert [c["name"] for c in r["clips"]] == ["build", "dialogue", "reach"]
  assert all(isinstance(c[k], (int, float)) for c in r["clips"] for k in ("audio_s", "wall_s", "rtf", "mp3_kb", "lufs"))
  assert all(35 <= c["audio_s"] <= 60 for c in r["clips"])
  print("OK")
  EOF
  ```
  Expected: `OK`. If the import or the first synthesis call fails, stop and report the error; do not switch engines (the spec names Piper only as the fallback, and its voices are hosted where this workspace cannot reach).
- [ ] **Step 6: Owner's ear check (gate).** Send the three clip MP3s and `ab_A.mp3`, `ab_B.mp3` with `SendUserFile`, with one short message asking for yes or no on each: numbers, money and percentages; acronyms; read, lead and live; names; question intonation; "would you shadow this for 30 minutes?"; and which of A or B sounds better. Record the answers. If the owner rejects the voice, stop and bring the options back to the owner.
- [ ] **Step 7: No commit yet.** Task 3 copies the code and scripts (not `out/`).

### Task 3: Repository: account, clone, clean first push

**Files:**
- Create: `README.md`, `.gitignore`, `.nojekyll` (empty), `docs/DECISIONS.md`
- Copy in: `spike/voice/` (not `out/`), the spec, this plan, `prototype/index.v9.html` (from `/home/claude/site/index.v9.html`, edited in Step 5)

**Interfaces:**
- Produces: the clone `/home/claude/cadenza` with `origin` and a neutral git identity; `OWNER` and `REPO` (as `list_repos` returns them); the final address `https://OWNER.github.io/REPO/` recorded in `docs/DECISIONS.md`. Tasks 4 to 6 use all three.

- [ ] **Step 1: Send the owner the request (do this first).** One message: (1) create a new free GitHub account with a neutral username; (2) connect GitHub to Claude (claude.ai, Settings, Connectors); (3) create an empty public repository (no README or licence) named as they want it kept for good, for example `cadenza`; (4) reply with the exact address `https://<username>.github.io/<repo>/` and say it is final. Also ask for any identifying strings you do not already hold (name, employer, emails, phone), to keep them out of the repository.
- [ ] **Step 2: Confirm access.** `mcp__claude-code-remote__list_repos` with the repository name. Expected: `OWNER/REPO` is listed. If not, tell the owner what is missing and stop here.
- [ ] **Step 3: Attach and clone.** `add_repo(owner, repo, access="push")`; run the clone command it returns, into `/home/claude/cadenza`; then `register_repo_root`. In the clone run `git config user.name "Cadenza"` and `git config user.email "OWNER@users.noreply.github.com"` (the owner's new username, never another account's). If the clone already holds a commit, rebase onto it. Verify: `git -C /home/claude/cadenza config user.email` prints that address.
- [ ] **Step 4: Record the address (Review Focus 2).** Create `docs/DECISIONS.md` with `D-001 (2026-12-01): Final address https://OWNER.github.io/REPO/, confirmed by the owner in chat.` Verify: `grep -qi "https://$OWNER.github.io/$REPO/" docs/DECISIONS.md && echo OK` prints `OK`.
- [ ] **Step 5: Copy, neutralize the prototype (Review Focus 1), add the basics.** Copy the files listed above. Edit the prototype copy with a Python script that asserts each pattern matches exactly once: replace the whole statement `var WHO = '...';` with `var WHO = 'an English learner at B2 who is aiming for C1 and wants natural American English.';` and insert `<meta name="robots" content="noindex">` after `<meta charset="utf-8">`. City names in example sentences stay (generic examples; my call). `.gitignore`: `__pycache__/`, `*.onnx`, `*.bin`, `spike/**/out/`, `node_modules/`, `test-results/`. `README.md`: one paragraph (a free English-learning site under construction, unlisted), "No licence chosen yet; all rights reserved.", and "Audio samples are generated with Kokoro-82M (Apache-2.0) through kokoro-onnx (MIT)."
- [ ] **Step 6: Commit.** `git add -A && git commit -m "chore: initial repository (prototype, design docs, voice spike)"`.
- [ ] **Step 7: Scan (Review Focus 1).** The controller builds a case-insensitive pattern from the owner's strings (name in every spelling, employer and abbreviations, emails, phone, job title, country) and passes it on the command line only; it is never written to a file, a commit message or a Doc. Run `git grep -I -i -E "$PAT" HEAD`, `git ls-files | grep -i -E "$PAT"` and `git log --format='%an %ae %cn %ce %B' | grep -i -E "$PAT"`. Expected: no output from all three. On a match, fix it and `git commit --amend` (nothing is pushed yet). Also: `git ls-files -z | xargs -0 du -b | sort -n | tail -1` shows a file under 5000000 bytes.
- [ ] **Step 8: Gate: ask the owner for "go".** One question: the address, the file count and total size, "scan clean", and that pushing makes the repository contents public and, after Task 4, serves an unlisted page at that address. Options: go, wait. Do not push without go.
- [ ] **Step 9: Push and verify.** `git push -u origin HEAD:main`. Verify: `git ls-remote origin main` prints the same hash as `git rev-parse HEAD`.

### Task 4: Hello-world page on GitHub Pages, updated twice

**Files:**
- Create: `index.html`
- Modify: `docs/DECISIONS.md` (how Pages was enabled)

**Interfaces:**
- Consumes: the clone, `OWNER`, `REPO`.
- Produces: the live page `https://OWNER.github.io/REPO/` containing `<p id="stamp">build-N</p>`; `deploy_1_s` and `deploy_2_s` (seconds from push to live); the workflow-push probe result. Task 6 records all of them.

- [ ] **Step 1: Write `index.html`.** `<title>Cadenza</title>`, the noindex meta, viewport meta, one heading "Cadenza (under construction)", `<p id="stamp">build-1</p>`, inline CSS only, no external URLs.
- [ ] **Step 2: Check locally.** `python3 -m http.server 8123` in the clone, then: `curl -s --noproxy '*' localhost:8123/ | grep -c 'id="stamp">build-1<'` prints `1`; the same with `grep -ci 'noindex'` prints `1`; the same with `grep -ci 'https\?://'` prints `0`.
- [ ] **Step 3: The failing live check.** Before Pages is on, WebFetch `https://OWNER.github.io/REPO/?v=0` asking for the text of the element with id `stamp`. Expected: not found (404).
- [ ] **Step 4: Commit and push.** `feat: hello-world page`. Then enable Pages from `main`, root: try the GitHub API tool or `gh api -X POST repos/OWNER/REPO/pages -f 'source[branch]=main' -f 'source[path]=/'`. If that fails, ask the owner for one click: the repository's Settings, Pages, Build and deployment, Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save. Record in `DECISIONS.md` which route worked.
- [ ] **Step 5: Verify live.** Note `date +%s` at the push. Poll with WebFetch, `sleep 30` between calls, using a new `?v=N` each time (WebFetch caches each URL for 15 minutes), until the stamp reads `build-1`. `deploy_1_s` is the seconds from the later of the push and the Pages switch-on to that first success. Stop at 10 minutes and record "not live after 10 minutes". If WebFetch cannot read the page, ask the owner to open the address and read the stamp.
- [ ] **Step 6: Update twice.** Change the stamp to `build-2`, commit `chore: bump build stamp`, push, poll the same way; that is `deploy_2_s`.
- [ ] **Step 7: Workflow-push probe.** On branch `probe/workflow` add `.github/workflows/probe.yml` (`on: workflow_dispatch`, one job running `echo ok`) and push it. Record "allowed" or the exact refusal (it decides whether CI can run checks or audio generation later). Then delete the branch locally and on the remote with `git push origin --delete probe/workflow`.

### Task 5: Phone test page, tested in Chromium, run on the owner's Android phone

**Files:**
- Create: `phone-test/index.html`, `phone-test/app.js`, `phone-test/sw.js`, `phone-test/sample.mp3`, `tests/phone-test.cjs`
- Modify: `README.md` (one line: the page's address)

**Interfaces:**
- Consumes: `spike/voice/out/build.mp3` (Task 2; copy `out/` into the clone, it is git-ignored); `OWNER`, `REPO`.
- Produces: `app.js` starts with the single line `export const BUILD = "build-1";`, exports `BUILD` and `runAll(opts?: {recordMs?: number}): Promise<Results>` (default `recordMs` 5000), and sets `window.phoneTest = { runAll }`. `Results`:
  `{ build, ua, mediaRecorder: {supported, types: string[]}, recording: {ok, mime?, bytes?, ms?, playbackOk?, error?}, indexedDb: {ok, roundTrip, reloadSurvived: boolean|null, error?}, storage: {persisted: boolean|null, quotaMB: number|null, usageMB: number|null}, serviceWorker: {registered, offlineReload}, audio: {rates: number[], seekErrorMs: number|null, preservesPitch: boolean|null, error?} }`.
  Each check catches its own error and reports it in its own section; no check can stop another.
- Page: `<p id="stamp">` showing `BUILD`, buttons "Run all checks" (runs `runAll`, including a 5 second recording), "Play recording" (sets `recording.playbackOk`), "Copy results", and `<pre id="out">` with the JSON.

- [ ] **Step 1: Write the failing test `tests/phone-test.cjs`.** It starts a Node `http` server over `phone-test/` that sends `Cache-Control: max-age=600` and rewrites the `BUILD` value in `app.js` to a variable the test can change. Chromium runs with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream` and permission `microphone`. Each scenario starts its own server (any free port) and browser context. Scenarios (one `assert` block each):
  1. `happy path`: `runAll({recordMs: 700})` gives `recording.ok === true`, `recording.bytes > 0`, `mediaRecorder.supported === true`, `indexedDb.roundTrip === true`, `serviceWorker.registered === true`, `audio.rates` includes 0.7 and 1.2, `audio.seekErrorMs < 250`.
  2. `mic denied` (Review Focus 3): an init script makes `navigator.mediaDevices.getUserMedia` reject with `NotAllowedError`; expect `recording.ok === false`, `recording.error` contains `NotAllowedError`, `indexedDb.ok === true`, `audio.rates.length > 0`.
  3. `no MediaRecorder` (Review Focus 3): an init script deletes `window.MediaRecorder`; expect `mediaRecorder.supported === false`, `recording.ok === false` with a non-empty `error`, `indexedDb.ok === true`.
  4. `update shows` (Review Focus 4): load as `build-1`, wait for `navigator.serviceWorker.ready`, set the server value to `build-2`, reload; `#stamp` reads `build-2`.
  5. `offline reload` (Review Focus 4): after a visit, stop the test server, call `context.setOffline(true)` and reload; `#stamp` is visible; `runAll({recordMs: 700})` reports `serviceWorker.offlineReload === true` and `audio.seekErrorMs < 250`.
  6. `same origin, no cookies, noindex`: every request URL seen in scenarios 1 to 5 has hostname `127.0.0.1`; `context.cookies()` is empty; the page has `<meta name="robots" content="noindex">`.

  The script prints `phone-test: N passed` at the end.
- [ ] **Step 2: Run to verify it fails.** `NODE_PATH=/opt/npm-tools/node_modules node tests/phone-test.cjs`. Expected: failure (page or `window.phoneTest` missing).
- [ ] **Step 3: Implement the page.** `sample.mp3`: `ffmpeg -i spike/voice/out/build.mp3 -t 20 -c copy phone-test/sample.mp3`. `sw.js`: network-first for the page (`./` and `index.html`) and `app.js`, using `fetch(request, {cache: "no-cache"})` (the test server's `max-age=600` stands in for GitHub Pages' browser cache); cache-first for `sample.mp3`, answering `Range` requests with a 206 slice of the cached body (`Content-Range`, `Accept-Ranges: bytes`, `Content-Type: audio/mpeg`); `skipWaiting` and `clients.claim`. Recording: the first type from `audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, `audio/ogg;codecs=opus` that `MediaRecorder.isTypeSupported` accepts (`types` lists all that pass); store the Blob in IndexedDB and read it back for `roundTrip`. `reloadSurvived`: a random token saved at first load, found again later; `null` on the first load. `offlineReload`: a flag saved in IndexedDB when the page loads with `navigator.onLine === false`. Seek check: set `currentTime = 7.5` on the sample after `loadedmetadata`, wait for `seeked`, `seekErrorMs = Math.round(Math.abs(currentTime - 7.5) * 1000)`. Rates: try 0.7, 0.85, 1, 1.1, 1.2 on `playbackRate`; keep those that read back unchanged. `storage`: `navigator.storage.persist()` and `estimate()`.
- [ ] **Step 4: Run to verify it passes.** Same command. Expected: `phone-test: 6 passed`.
- [ ] **Step 5: Commit and push.** `feat: phone test page`. Verify live with WebFetch as in Task 4 Step 5: `https://OWNER.github.io/REPO/phone-test/?v=N` shows `build-1`.
- [ ] **Step 6: Owner's phone run (gate).** One message with the link: "On your Android phone, in Chrome: tap Run all checks, allow the microphone, say something for 5 seconds, tap Play recording (did you hear yourself, yes or no?), tap Copy results and paste them here. Then turn on airplane mode, reload the page, turn airplane mode off, tap Run all checks again and paste again."
- [ ] **Step 7: Update check on the phone.** Change `BUILD` to `build-2`, push, wait until WebFetch shows it, then ask the owner to reload once (no clearing) and say which build stamp they see. Expected: `build-2`. If it is `build-1`, record that as a failure of the update path and fix `sw.js` before Task 6.

### Task 6: Results and the stop

**Files:**
- Create: `docs/phase-0-results.md`
- Modify: `docs/DECISIONS.md`

**Interfaces:**
- Consumes: `out/results.json` and `out/ab.json` (Task 2), the owner's answers (Tasks 2 and 5), `deploy_1_s`, `deploy_2_s` and the probe result (Task 4), the pasted phone results (Task 5).

- [ ] **Step 1: Write `docs/phase-0-results.md`.** Voice: the model chosen (fp32 or int8) and why, voices and speeds, per clip `audio_s`, `wall_s`, `rtf`, `mp3_kb`, `lufs`, the A/B answer, the projection (`projected_wall_h`, `clips_per_8_min_run`), and the owner's yes or no per category. Hosting: how Pages was enabled, `deploy_1_s`, `deploy_2_s`, the probe result. Phone: Chrome and Android versions, both pasted result blocks verbatim except `ua` (replace it with "Chrome <version> on Android <version>"), the playback answer, the build stamp seen after one reload. End with exactly three checklist lines, each `- [x]` or `- [ ]` followed by one line of evidence: voice approved by the owner; test page live and updated; recording works on the owner's phone. Every value is a measurement or the words "not measured" with the reason.
- [ ] **Step 2: Check.** `grep -c TBD docs/phase-0-results.md` prints `0`; `grep -cE '^- \[(x| )\] ' docs/phase-0-results.md` prints `3`; repeat the Task 3 Step 7 scan over the working tree (`grep -r -I -i -E "$PAT" .` outside `.git`). Expected: no matches.
- [ ] **Step 3: Record the decisions** in `docs/DECISIONS.md` (voice and model, bitrate kept or changed, deploy route, workflow-push result). Commit `docs: phase 0 results` and push.
- [ ] **Step 4: Stop.** Send the owner a short result: the three checks, yes or no each, with the key numbers, and ask whether to write the Phase 1 plan. If a box is unchecked, say what is missing and the options. Do not start Phase 1.

## Sources

- Spec and its sources: `docs/2026-12-01-cadenza-c1-journey-design.md`
- kokoro-onnx on PyPI: https://pypi.org/project/kokoro-onnx/
- kokoro-onnx model files (release `model-files-v1.0`): https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
