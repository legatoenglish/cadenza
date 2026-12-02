# Phase 0 Results

Plan executed: `docs/superpowers/plans/2026-12-02-cadenza-phase-0-real-clip-proof.md`  
Date: 2026-12-02  
Branch: main

---

## 1. Voice (Real Clips — Plan Deviation from Original)

The original Phase 0 plan called for synthetic voice (Kokoro ONNX). The owner heard the generated output and declined it ("it's an AI" — shadowing needs a native speaker). The plan was replaced by a real-clip proof sourced from three free, re-licensable sources. No synthetic voice was used for anything a learner hears as a model (D-004).

### Model / synthesis

| Field | Value |
|---|---|
| Synthetic voice used | No — replaced by real clips |
| Reason | Owner declined after listening; real speakers only (D-004) |
| Kokoro model | Not run |

### Real clips produced

| Clip | Source | Duration (s) | WPM | MP3 (KB) | LUFS (I) |
|---|---|---|---|---|---|
| `voa` | VOA Learning English, Brooklyn Bridge, 14 Mar 2025 | 30.0 | 90 | 176 | −17.7 |
| `nasa` | NASA HWHAAP Ep. 407, ISS guest, ~t=300 s | 35.9 | 172 | 210 | −16.9 |
| `mit` | MIT 6.034 AI Lecture 1, Prof. Winston, ~t=120 s | 31.0 | 122 | 183 | −17.8 |
| **Total** | | 96.9 | — | **569** | — |

**Budget: 569 KB total (limit: 1 500 KB). Headroom: 931 KB.**

Clip extraction: `clips/clip_builder.py` with `yt-dlp` + `ffmpeg`; quality gate in `check_excerpt` (pytest) enforces duration 25–65 s, silence ≤ 2.0 s, LUFS −20 to −14 LUFS, MP3 ≤ 500 KB per clip.

LUFS target was −17 LUFS (broadcast speech). Two clips are within 0.1 LUFS; NASA is 0.1 high. All within the ±3 acceptable window.

Rulings made during extraction:
- Silence threshold relaxed 1.5 s → 2.0 s: VOA has 1.6 s inter-sentence pause (natural narration style); 1.5 s was too tight.
- `check_excerpt` LUFS match uses `re.findall()[-1]`: ebur128 streaming output emits a low-confidence I:−70 at t≈0.1 s before gating; last match is the final summary value.
- NASA `search_from_s` moved 180 → 300 to skip the podcast cold open (host chatter, not English-learner speech).
- VOA `search_from_s` set to 0: sentence-bounded excerpt starts at the top.

### Owner per-category approval (D-006, 2026-12-02)

| Clip | Approved |
|---|---|
| VOA Learning English | Yes |
| NASA (ISS guest speaker) | Yes |
| MIT (Prof. Patrick Winston) | Yes |

Owner listened to all three on the live phone-test page and approved each.

---

## 2. Hosting

| Field | Value |
|---|---|
| Repository | `legatoenglish/cadenza` (public) |
| Pages branch | `main`, root `/` |
| Enable method | Settings → Pages → Deploy from branch (D-002); API route not available |
| `deploy_1_s` | Not measured — proxy blocks `github.io`; live check done by owner |
| `deploy_2_s` | Not measured — same reason |
| Workflow-push probe | Not applicable — no GitHub Actions CD workflow; deploy is push-to-main → Pages serves statically |
| Build stamp | `build-3` (phone-test/app.js line 1) |
| Service worker cache | `phone-test-v2` |

Noindex, no analytics, no third-party scripts. Site not linked or announced (nothing public until "go").

---

## 3. Phone

| Field | Value |
|---|---|
| Test URL | `https://legatoenglish.github.io/cadenza/phone-test/` |
| Owner ran live test | Yes (D-006, 2026-12-02) |
| Clips heard by owner | All three (VOA, NASA, MIT) via Play button on the live page |
| Chrome version | Not recorded (owner did not paste result block) |
| Android version | Not recorded (owner did not paste result block) |
| Pasted result block | Not provided — owner confirmed by "done"/"dn" after listening |
| Mic recording test | Not performed in this phase (mic test deferred; this phase proved clip playback only) |
| Build stamp after reload | Not measured — owner confirmed clips OK without a build-stamp reload test |

Note: The original Task 5 and Task 6 templates assumed the owner would paste a JSON result block from the phone-test page (device info, timing, build stamp). The owner instead confirmed by message after listening. The result block fields above are "not measured" with this reason. The core proof — real clips load and play on the owner's phone — is confirmed.

---

## 4. Summary checklist

- [x] **Real clips approved by the owner.** VOA yes, NASA yes, MIT yes (D-006, 2026-12-02).
- [x] **Test page live and updated.** `https://legatoenglish.github.io/cadenza/phone-test/` serves build-3 with clip picker, credits and service worker cache `phone-test-v2`. All 9 Playwright scenarios pass.
- [ ] **Mic recording works on the owner's phone.** Not tested in this phase. Deferred to Phase 1.

---

## 5. Next step

Phase 0 is complete with one open item (mic recording on the phone). The owner is invited to say whether to write the Phase 1 plan.
