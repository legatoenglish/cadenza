# Design change: real speakers, no synthetic voices

Change to the approved design (draft 3, `2026-12-01-cadenza-c1-journey-design.md`) · 2026-12-02 · **Status: approved by the owner on 2026-12-02 ("all of them are good": VOA, NASA and MIT are all accepted as styles to shadow)**

Draft 3 (section 5B) said that if no open voice was good enough, the plan would move towards real recordings and Claude would come back to the owner first. That is what happened.

## Why

The owner heard the generated-voice test and would not shadow it: "it's an AI". Shadowing needs a real native speaker. The owner also asked for nothing that costs money.

## The owner's decisions (2026-12-02)

1. No synthetic voice in anything a learner listens to as a model.
2. No YouTube player or embeds (already section 5B, option 3).
3. Nothing that costs money: no paid recordings, no paid services.
4. Real speakers instead, from material that is free to reuse.

## What changes in draft 3

| Section | Was | Now |
|---|---|---|
| 3 Non-goals | video | video only for short dub clips (my call, below); everything else stays audio |
| 5B Audio source | open-source voices generate every clip | real recordings under public-domain or open licences are the core; no generated voice (`spike/voice` stays as history, unused) |
| 8 Content | we write a 350–550 word script per clip | we pick a real recording or excerpt (about 2–4 minutes) and write everything around it: questions, key phrases, notes, tests |
| 9 Audio pipeline | text to speech in Python | fetch, cut, time, check, publish (below) |
| 11 Risks | voice quality | enough cleared speech at C1 level across the packs; formal register; sources going offline; sentence timing; file size |
| 12 Phase 0 | voice test | real-clip proof (below) |

Unchanged: placement test, tiers, the week, tests, spaced review, no accounts, no AI at runtime, free hosting. The real-world listening page gains a "Films & TV" topic: links to official scenes with start times, no embeds.

## Approaches considered

1. **Cleared real footage hosted by us. Picked.** Real speakers, $0, works offline, our own player (loop, slow down, record and compare), transcripts allowed. The speech is formal (presenters, scientists, announcers); every clip needs a licence check; almost no films.
2. Hired native speakers. Casual dialogue on any interest, but about $70–$190 per 3.5-minute scene at the rates found, or $7,000–$20,000 for the 6-hour launch library. Rejected for cost; possible later for a few scenes if the owner chooses.
3. Volunteers. Free, but slow and unpredictable, and each needs a signed licence. Not now.
4. YouTube embeds. Rejected by the owner.
5. AI voices. Rejected by the owner.

## Sources found (licence as each source states it, 2026-12-02; every clip still gets its own check)

- **VOA Learning English:** texts, MP3s, photos and videos are public domain; photos and video from news agencies are not. Upper-beginner to intermediate vocabulary, read about a third slower than regular VOA. The newest *As It Is* episode is dated 14 March 2025, so this is a fixed archive that could go offline: fetch early and keep our copies.
- **NASA** (for example the *Houston We Have a Podcast*, episode numbers past 400, transcripts on the page): generally not copyrighted in the US; third-party material inside it is marked and excluded; credit NASA, no implied endorsement.
- **National Park Service:** public domain when credited to NPS without a copyright symbol; many park clips are silent.
- **MIT OpenCourseWare:** CC BY-NC-SA 4.0: credit MIT, non-commercial, share-alike (what we build on a lecture is shared under the same licence); "all rights reserved" parts are excluded. Lectures have a transcript PDF but no caption file.

## The free pipeline

1. `clips/sources.json` lists each clip: source page, media link, start and end, licence, credit line, date checked, and a "third-party material?" flag.
2. A GitHub workflow (free for public repositories; this workspace cannot reach those sites) downloads each source, cuts it with ffmpeg and attaches the results to a release.
3. This workspace downloads the release files (allowed), runs the checks (length, loudness, silence, licence fields present) and commits them.
4. Sentence timing comes from the source's captions when it has them; otherwise a free open-source aligner, run once in the workflow, matches the official transcript to the audio. It never runs on a learner's device and produces no voice.
5. Every clip shows its credit line.

## Phase 0 gate (replaces the voice gate)

The owner listens to sample links from VOA, NASA and MIT and names the style(s) they would shadow. The pipeline then cuts one 30–60 second excerpt from each chosen source, and the owner shadows and records it on the phone test page. The generated sample on that page is replaced by a real excerpt.

## My calls (please check)

- Video only for dub clips (15–30 seconds, about 360p); audio for everything else. Video is roughly 15 times heavier than audio and the site limit is 1 GB.
- Tiers, to confirm by measuring speech rate and word difficulty in each transcript: Bridge from VOA Learning English; Build from regular VOA, NASA and park talks; Reach from NASA talks and MIT lectures.
- Word and phrase audio: real recordings only. Key phrases play from their clip; single words come from Wikimedia Commons where a US recording exists, otherwise phonetic spelling only. Not yet checked.
- The timing aligner is a build-time tool, not a voice. If the owner objects to any AI step at build time, timing becomes manual and slower.

## Left to the builder

Choosing about 108 launch clips across three packs and three tiers; the timing method per source; dub playback (video muted, the learner's recording played in sync); the licence record format; the credit screen.

## Sources

- VOA Learning English reuse: https://learningenglish.voanews.com/p/6861.html
- NASA media guidelines: https://www.nasa.gov/multimedia/guidelines/index.html
- NPS multimedia usage: https://www.nps.gov/media/video/view.htm?id=4C82FD03-35B3-4857-A08A-B7236A2BEDF0
- MIT OpenCourseWare terms: https://ocw.mit.edu/terms/
- Voice-over rates used above: https://www.voicecrafters.com/?p=140657 and https://www.upwork.com/hire/voice-talent/minnesota-us/
