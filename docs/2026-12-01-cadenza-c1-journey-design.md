# Cadenza: the 200-hour road to C1

Design document · draft 3 · 2026-12-02 (draft 2 plus the owner's additions: real-world listening links, a vocabulary plan, weekly reading and C1 grammar)
Status: draft 2 was approved by the owner on 2026-12-01 (path A, GitHub Pages; Android test phone; go public after Phase 3 with a small pilot). The owner said yes to the additions below on 2026-12-02; draft 3 as a whole waits for the owner's approval. Phase 0 (section 12) is unchanged. Nothing has been built from this document yet.

Reading guide: sections 1, 2, 14 and 15 are for the owner. Sections 3 to 13 are for the builder.

Tags used below: **Decided with you** = the owner said it. **My call** = Claude decided it, with the reason, and the owner can overrule it.

**What is new in draft 3 (the places to check)**
- **Real-world listening** (sections 5B, 8): a page of direct links to real podcasts and news for politics, economy, comedy, sports, technology and news. Links only, not counted in the 200 hours. It replaces news and comedy clips written by us.
- **Vocabulary plan** (section 8): three categories (advanced expressions, professional language, daily American English) with a coverage rule per tier; key phrases join the review queue; a searchable phrasebank and a notes box.
- **Weekly reading** (sections 6, 7, 8): one original article a week; 36 at launch, 96 at full size.
- **C1 grammar** (section 8): about 20 lessons become part of the path.
- **Cost:** about 15,000 more words of script at launch and about 41,000 at full size. Everything else in draft 2 stands.

---

## 1. The idea in one minute

- **What:** Cadenza becomes a free website where any learner at B1+ can take a placement test, pick interests, and follow a daily plan of *listen → shadow → test* sessions, plus words and phrases, a weekly article, stories, grammar lessons, speaking and writing tasks, and links to real podcasts and news by topic. At full size it holds about 200 hours of guided study in American English on the way to C1.
- **For whom:** anyone at B1+ who wants C1 as fast as possible and wants one place to do it.
- **What is different:** the level comes from a placement test; the content follows the learner's interests; practice is shadowing with sentence-level audio that comes back later for a second go; every session ends with a test; nothing needs an account, a payment or an AI.
- **Where it lives:** a normal website on a free host, not a Claude page. Progress stays on the learner's device, with backup and restore.
- **How it gets built:** in phases, starting with a throwaway voice test (section 12).
- **Biggest risks:** synthetic voices may not sound natural enough; a lot of content has to be written; iPhones can erase saved progress; "200 hours" cannot promise C1 to everyone (section 11).

## 2. Why this exists

**Decided with you**
- One resource for the whole journey. A learner should not need other apps to cover the 200 hours.
- Audio (or video) that matches the person's interests. They listen, shadow it, then take a test.
- A placement test decides where each learner starts.
- Anyone can walk in. Not everyone has Claude and daily limits would stop people, so nothing may depend on Claude while a learner studies.
- A normal website on a free host (your pick, option 4): GitHub Pages with a public repository (your answer A), tested on an Android phone.
- Real podcasts and news by topic (politics, economy, comedy, sports, technology, news): direct links for each topic, not clips we write (2026-12-02).
- Advanced expressions, professional language and daily-use language get their own vocabulary plan, and reading and C1 grammar are part of the path (2026-12-02).

**Why 200 hours.** Cambridge English says it takes about 200 guided learning hours to move from one CEFR level to the next, and gives B2 First to C1 Advanced as its own example. It calls the figure a guideline only. See Sources.

**Where we start.** The current Cadenza is a private Claude page: 12 units, 96 lessons (about 13 hours), 435 words with spaced repetition, 11 scenes, 4 public-domain stories, a Speak tab that uses AI, and a berry/wine design. The latest design pass (v9, Superhuman-style craft) exists only as a local preview and is not published. The code is one file: about 470 KB for the latest preview (`index.v9.html`) and about 437 KB for the published build (`index.html`). Today it lives only in the workspace Claude uses for this project, so the first step of Phase 0 is to move it into a repository.

What the code already does without Claude: when Claude's page features (account, database, downloads, dictation) are missing, it falls back to the device's own storage. What still needs replacing: word and story audio use the browser's built-in voices, whose quality differs from device to device; and both Speak modes ("Check writing" and "Role-play") need Claude's AI.

## 3. Goals, non-goals, anti-goals

**Goals (full path)**
1. A learner arrives cold, finds their level in about 15 minutes, and knows exactly what to do today.
2. A day is 30 minutes by default (the learner can choose more) and most days include listening, speaking and recall, not only reading.
3. About 200 hours of material at full size, counted as real study time on the site.
4. Works on a mid-range phone (iPhone Safari, Android Chrome) on slow or expensive data.
5. Costs $0 to run. No accounts. No AI while a learner studies.
6. Honest: every score and level is an estimate, never a certificate.
7. Real-world practice is one click away: checked links to real podcasts and news for each topic (section 8).

**Non-goals for v1**
Accounts or sync across devices; payments or ads; native apps; AI scoring or chat; automatic speech scoring; certificates; teacher or classroom tools; leaderboards; translated interfaces (English only, plain B1 wording); video; news or comedy clips written by us (the links page covers them); counting time spent on outside links toward the 200 hours.

**Anti-goals (a failure even if it technically works)**
- A learner silently loses weeks of progress.
- The test places someone far above their real level, or the site promises C1 to everyone.
- A voice mispronounces words, so learners practise mistakes.
- Content below level, or with English errors.
- Copied material (lyrics, TED/YouTube/BBC transcripts) or any asset without a recorded licence.
- A link that is dead, unchecked or not what it says it is.
- Political content that takes a side, or a politics links list that shows only one viewpoint.
- Needing an account, payment or AI to use it.
- Looking like generic template output, or a design change going live before the owner has seen screenshots.
- A site only Claude can maintain: everything needed to continue work must be written down in the repository.

## 4. Constraints

**Facts, checked 2026-12-01**
- **GitHub Pages:** published site up to 1 GB, repository recommended up to 1 GB, deploys time out after 10 minutes, soft bandwidth limit 100 GB a month, and it is not meant for sites that mainly handle commercial transactions or services. On GitHub's free plan the repository must be public, so scripts, test items and drafts are readable by anyone.
- **Cloudflare Pages (free):** up to 25 MiB per file. Drag-and-drop upload allows up to 1,000 files (a zip or a folder); command-line upload allows 20,000. A project created by direct upload cannot be switched to Git deploys later, and the reverse also holds. Git deploys work with private GitHub repositories. The builder checks whether Cloudflare now steers new static sites to its Workers product instead.
- **Safari deletes saved site data.** After seven days of Safari use without visiting a site, Safari clears that site's IndexedDB, localStorage and service-worker data. Sites added to the Home Screen have their own counter. So backup is a must, not a nice-to-have.
- **Open voice licence.** Kokoro-82M weights are Apache-2.0, so audio generated with it can be published. Not yet tested here for speed or quality.
- **This workspace (where Claude builds):** 2 CPU cores, 8 GB RAM; foreground commands stop after 10 minutes; background jobs stop soon after a reply ends; the network allowlist reaches PyPI and GitHub release files, but not VOA, archive.org or Hugging Face. So audio generation must run in chunks and be resumable, and real recordings cannot be downloaded from here. It has Chrome and Playwright but no Safari engine, so iPhone behaviour can only be checked on a real iPhone.
- **GitHub is not connected to this session** (no repositories visible), so Claude cannot publish anywhere yet. Connecting it is the first step of Phase 0 (section 15).

**Design constraints**
- American English; B1+ to C1.
- No runtime dependency on Claude, any AI, or any paid service.
- Outside links are extras: the 200-hour path never needs one. They go to official pages only, with no embedded players, logos, copied text or click tracking (my call).
- Static files only; no server code. Keep the whole site under 1,000 files (bundle word audio and per-pack data) so every free host, including drag-and-drop upload, works (my call).
- $0 running cost at launch. A custom domain is optional and decided at the pilot gate (section 12).
- Nothing is made public until the owner says so. Design changes are shown as screenshots first.
- No deadline was given, so phases are ordered by risk, not by date.

## 5. Approaches considered

**A. Where it lives** (decided with you)
1. *Stay a Claude page.* Simple, but the page blocks outside audio/video, microphone and downloads; saved progress is fragile; some features need Claude that many viewers lack.
2. *Normal website on a free host.* No such limits, $0, easy to move later. **Picked.**
3. *Paid learning platform or CMS.* More features, but monthly cost and lock-in. Rejected.

**B. Where the audio comes from** (my call)
1. *Open-source voices generate every clip* (Kokoro first, Piper as backup). Unlimited content, exact sentence timing, $0; voices are clear but less varied than real speakers. **Picked for the core.**
2. *Real recordings under open licences* (public domain, Creative Commons). Natural, but few at C1 level, licences must be tracked, nothing can be downloaded from this workspace, and sentence timing needs extra work. Added later where licence and level fit.
3. *Embedded YouTube videos.* Real people, but rights, availability and transcript copyright problems, and sentence looping is unreliable. Not planned.
4. *Links to real shows and news, one list per topic* (the owner's idea, 2026-12-02). Always current, with real voices and real comic timing, and nothing for us to write or keep fresh; but learners leave the site and there is no sentence looping. **Added as an extra**, not a replacement for the generated clips (section 8).

If no open voice is good enough, the plan changes (more real recordings, fewer generated clips) and Claude comes back to the owner before going on.

**C. Feedback on speaking and writing** (my call)
1. *AI scoring.* Breaks "no AI while studying". Rejected.
2. *Self-rating against a rubric, with a model answer to compare; recordings stay on the device.* Plus a "copy a ready-made prompt" button for learners who want to ask their own AI. **Picked.**
3. *Browser speech recognition check* (Chrome, Edge, Android; audio goes to the browser vendor). Optional, off by default, Phase 4.

**D. Where progress lives** (my call)
1. *Accounts and a database.* Needs a server, passwords and privacy duties. Rejected for v1.
2. *Device only, with export/import and a short "progress code".* **Picked.** Sync can come later.

## 6. What the learner sees

**Flow:** landing page → placement test → result → choose up to 3 interests and daily minutes → Today.

**Screens (my call):** keep the current five-tab app and widen it: Today, Path, Library (interest packs, articles, stories and real-world listening), Words (words and phrases, with the phrasebank), Speak. Progress and settings sit under Path and the Today header. Visual design starts from v9; changes are shown as screenshots first.

Today, on a new-clip day (sample values only):

```
Today · new-clip day · 30-minute plan                 86 of 200 h
────────────────────────────────────────────────────────────────
1  Warm-up   Review 8 words                            4 min  [Start]
2  Session   "Pushing back politely" · Work · Build  26 min
             listen → study → shadow → mini-test
────────────────────────────────────────────────────────────────
This week: Mon clip · Tue clip · Wed revisit · Thu clip ·
           Fri speak/write · Sat check · Sun read
Back up your progress: due
```

Session player, Shadow step:

```
[Listen] [Study] [Shadow] [Test]                    18:40 left
"Pushing back politely"            speed 0.85x  1x  1.1x
┌──────────────────────────────────────────────────────────┐
│ ▶ 1  "I hear what you're saying, but I'm not sure…"      │
│   2  "Could we look at the numbers again first?"         │
└──────────────────────────────────────────────────────────┘
[Prev] [Play] [Loop x3] [Echo] [Record] [Hide text]
Listen for: the link in "but I'm"; stress on "numbers".
```

**A new-clip session (30 minutes, my call)**
1. Warm-up, 4 min: due words from the review queue.
2. Listen, 6 min: one pass for the gist, one for detail questions.
3. Study, 5 min: transcript, key phrases, a "listen for" note (stress, linking, intonation).
4. Shadow, 10 min: sentence by sentence with looping, speeds, echo mode (audio pauses for the learner to repeat) and parallel mode; record and compare; self-rate.
5. Test, 5 min: 5–6 auto-scored items. Wrong answers join the review queue.

**The other day types (my call)**
- *Revisit (30 min):* shadow two earlier clips again (10 min each), record, and compare with the first recording; then 6 min of mistakes and 4 min of words. The two clips that come back are the ones with the weakest test scores and self-ratings, then the oldest not yet revisited. So not every clip returns, but the weakest do; the builder sets the exact rule.
- *Speak or write (30 min):* a prompt tied to the learner's interests, a model answer, a four-point rubric, self-rating.
- *Weekly check (30 min):* a 15-minute auto-scored check built from that week's clips and words, then 15 minutes on mistakes.
- *Read and study (30 min):* about 15 min on that week's article (350–500 words, with plain-English glosses and a few auto-scored questions), then about 15 min on the learner's pick: the next core lesson (the C1 grammar lessons come up in order), a story, or free practice.

No hard locks. A low score suggests repeating a clip; it never blocks the path.

**The week at 30 minutes a day (my call):** Mon new clip, Tue new clip, Wed revisit, Thu new clip, Fri speak or write, Sat weekly check, Sun read and study. A learner who picks 60 or 90 minutes gets more of the same in the same proportions.

**Hours:** the bar counts active study time on the site. Playing audio counts as active; idle time does not. The bar divides by 200, and while the library is still growing it also shows how many hours of plan are available so far.

## 7. The 200 hours

**How they add up (my proposal; planning targets, not promises).** One week at 30 minutes a day is 3.5 hours, and 57 such weeks make about 200 hours.

| Day type | Days a week | Hours over the full path | What it needs |
|---|---|---|---|
| New clip | 3 | about 85 | about 171 new clips |
| Revisit | 1 | about 29 | no new content |
| Speak or write | 1 | about 29 | about 57 prompts |
| Weekly check | 1 | about 29 | built from the week's items |
| Read and study (article, core lesson, story or free practice) | 1 | about 29 | about 57 articles; 96 existing lessons plus about 20 C1 grammar lessons; 4 stories; free practice |
| **Total** | **7** | **about 200** | |

Calendar time if the learner studies every day (napkin math): about 57 weeks at 30 minutes, about 29 at 60, about 19 at 90.

**Honest framing (my call).** Cambridge's cumulative guideline is about 350–400 hours for B1, 500–600 for B2 and 700–800 for C1. By that arithmetic B2 to C1 is about 200 hours, and B1 to C1 is roughly 300–450. So a learner placed at B2 can use the whole path and finish near C1, while a B1+ starter should expect to end around B2+ and the result page says so plainly. The numbers come from one exam body's guideline and vary a lot between people.

**Tiers (my call):** Bridge (B1+ to B2), Build (B2 to B2+), Reach (B2+ to C1). The placement test picks the starting tier. A learner can nudge any pack up or down one tier ("too easy" / "too hard"). A learner who starts at Bridge spends about a third of the path in each tier; one who starts at Build spends half in Build and half in Reach.

## 8. Content

**Interest packs (my call).** A pack is a theme with three tiers of clips: 12 per tier at launch, 16 per tier at full size. Launch packs: Work & Business, Tech & AI, Life & Travel. Later packs, in flexible order: Science & Nature, Health & Mind, Money & Investing, Sports & Fitness, Society & Ideas (politics, institutions, opinion and debate, needed for the C1 range; it gives each side's best case and takes no side).

**How interests steer the plan (my call).** The learner picks up to 3 packs. About two of every three new clips come from those packs; the rest rotate through the other packs, so the learner still meets a broad range. At launch all three packs feed both groups.

**How much content (my call)**

| | Launch | Full size |
|---|---|---|
| Packs × tiers × clips per tier | 3 × 3 × 12 = 108 clips | 8 × 3 × 16 = 384 clips |
| Audio at about 3.5 minutes a clip | about 6 hours | about 22 hours |
| Speak/write prompts (4 per pack and tier) | 36 | 96 |
| Articles (4 per pack and tier, about 425 words each) | 36 | 96 |
| Plan the library feeds | 36 weeks for a learner who starts at Bridge (about 126 h), 24 weeks from Build, 12 from Reach | the full 200-hour path from Bridge or Build; about 150 hours from Reach (who needs fewer anyway) |

A full path uses about 171 new clips: under half of the full library (45%), or about two-thirds of the two tiers a learner who starts at Build actually uses (171 of 256). So interests change what a learner gets, but a Build-start learner sees most of their tiers. At launch a learner who starts at Reach runs out of new clips and articles after about 12 weeks; the plan then says more is coming and offers revisits and free practice. Full size means about 170,000 words of script for the clips (384 clips of about 450 words) plus about 41,000 for the articles (96 of about 425 words); launch size is about 49,000 plus about 15,000. That is why launch size comes first.

**A clip script.** Original text written for this project, in spoken American English, 350–550 words (3–4 minutes of audio), as a monologue, interview or dialogue, with natural contractions, discourse markers and a few reductions. Each carries 8–12 key phrases, 2–3 "listen for" notes, 5–6 test items and 4–6 new words. Level rises by tier through speaking speed, sentence length, vocabulary beyond the previous tier, and abstractness.

**Authoring (my call).** Claude writes every script, article, test item and note in work sessions, and checks every outside link when adding it. The owner reviews samples and spot-checks by ear. No human reviewer is assumed (section 11).

Illustrative session file (the builder may change the shape):

```json
{
  "id": "work-build-03", "pack": "work", "tier": "build",
  "title": "Pushing back politely", "minutes": 30,
  "audio": "audio/work-build-03.mp3",
  "speakers": [{"id": "a", "voice": "af_heart"}, {"id": "b", "voice": "am_michael"}],
  "sentences": [
    {"i": 0, "speaker": "a", "text": "…", "start": 0.00, "end": 3.42}
  ],
  "keyPhrases": ["push back on", "…"],
  "listenFor": ["Linking in 'but I'm'", "…"],
  "items": [{"type": "mcq"}, {"type": "gapfill"}],
  "newWords": ["…"]
}
```

**Placement test (my call).** About 15 minutes, about 35 items, moving up or down by level (B1 to C1) after each answer. It covers listening (short clips), vocabulary and grammar in context, and short reading. Bank of at least 80 items at launch (16 per level) so a retest is not identical. Auto-scored. Item levels are set by the author and checked against word-frequency lists; there is no calibration data at launch, which is why results are ranges. The result is a level with a range, a starting tier, and one honest line about what 200 hours can do from there. A can-do self-check for speaking and writing is shown but does not change the level, because it cannot be verified. The learner may skip the test and choose a level. Not a certificate. A retest about every 40 hours moves the tier.

**Weekly check.** Auto-built from that week's clip items, words and phrases, so it needs no separate writing. It feeds the progress view and next week's plan (more of what was weak).

**Speaking and writing tasks.** One a week. Each has a prompt tied to the learner's interests, a model answer and a four-point rubric. Recordings stay on the device. An optional "copy a ready-made prompt for any AI" button supports learners who want feedback.

**Weekly article (you said yes on 2026-12-02; the details are my call).** One original article a week, in the Sunday read-and-study slot. 350–500 words (about 425 on average), written for this project in clear written American English at the tier's level, on the same interest packs and with the same steering as clips: 4 per pack and tier, so 36 at launch and 96 at full size. Clips train the ear; articles train the written side of C1 (longer sentences, formal register, argument). Each has plain-English glosses for 4–6 new words, a short "notice the language" line (a linker, a hedge, a long sentence taken apart) and 4–5 auto-scored questions (gist, detail, inference, word in context). Articles on contested topics give each side's best case and take no side. A full path uses about 57 articles.

**Words and stories.** The existing spaced-repetition words and the four Wikisource stories stay. Word audio is generated in advance. New words and key phrases from clips, new words from articles, and items from test mistakes join the review queue (see the vocabulary plan below).

**Vocabulary plan (you said yes on 2026-12-02; the details are my call).** Every new word and key phrase carries one of three tags:
- *Advanced expressions:* idioms, phrasal verbs, collocations, hedging, discourse markers, figurative language.
- *Professional language:* meetings, email and writing, negotiation, presenting, feedback, workplace and business terms.
- *Daily American English:* everyday talk, informal phrases, services, travel, home, health, relationships.

A coverage rule sets the mix for each tier. It is measured across the tier's whole library, not clip by clip, and the numbers are planning targets:

| Tier | Daily | Professional | Advanced |
|---|---|---|---|
| Bridge | about 50% | about 30% | about 20% |
| Build | about 35% | about 35% | about 30% |
| Reach | about 20% | about 30% | about 50% |

Napkin math: a full path covers about 171 clips and 57 articles. At 4–6 new words each (228 items) that is about 900–1,400 new words, and at 8–12 key phrases per clip (171 clips) about 1,400–2,000 phrases, on top of the existing 435 words. These counts say what the path adds, not that 200 hours completes a C1 vocabulary; the result page's honest line applies here too.

Key phrases enter the review queue as whole phrases with their example sentence, and they play that sentence from the clip's own audio, so they need no extra audio. The Words tab gains a phrasebank (every phrase met so far, searchable, filtered by tag) and a notes box where the learner saves any expression met elsewhere; the notes stay on the device and are included in the backup. Levels are checked against public CEFR word lists whose licences allow it, each recorded in the LICENSES ledger (the builder confirms before use).

**Core lessons.** Keep the 96 lessons (about 13 hours). About 20 new C1 grammar lessons (about 3 hours, my estimate) join the path, for example inversion, cleft sentences, mixed conditionals, participle clauses and hedging; the builder settles the list. They come up in order in the read-and-study slot and are shown from Build on. The other new lesson topics (connected speech, collocations, discourse markers and argument, register, idioms in use) stay optional extras, not needed to reach 200 hours. Check the level of the existing lessons against the tiers when Phase 1 starts.

**Real-world listening (decided with you on 2026-12-02; the rules are my call).** A page under Library with direct links to real podcasts and news, grouped by six topics: politics, economy, comedy, sports, technology and news. It replaces the news and comedy clips we would otherwise have to write and keep fresh, which a static site with no AI at runtime cannot keep current.
- 3–4 links per topic, 18–24 in all. Each has a one-line plain-English note (what it is, how fast and how hard, and whether it uses strong language) and a "last checked" date.
- Official pages only: the show's or publisher's own site. No audio files, no single episodes, no embedded players, no logos, no copied text and no tracking. Links open in a new tab and say that they leave the site.
- Claude checks each link by hand when adding it, and the link checker (section 10) tests every one before each publish. A "Report a problem" link sits on the page.
- Politics is a labelled spread of viewpoints. The site takes no side, and the owner reviews that list before launch.
- The page suggests a 10-minute routine: listen to the first five minutes of one show, save three phrases to the notes box, say the main point aloud.
- It is not counted in the 200 hours, and the path never needs it.

## 9. Audio pipeline

- Authors write one plain script file per clip, with speaker tags and notes.
- A Python tool in the repository (not shipped to learners) splits it into sentences, synthesizes each with the chosen voice and speed, joins them with natural gaps, and writes an MP3 plus a JSON file of exact sentence start and end times. It fingerprints text and voice, so unchanged clips are not regenerated.
- **Voice (my call):** Kokoro-82M through its ONNX runtime, with Piper as the fallback. Two or three American voices (mixed) for dialogues. Speed set per tier. The owner approves the final voices by ear.
- **Quality gates before a clip ships:** a pronunciation check for words an engine may misread (acronyms, numbers, names, words spelled alike but said differently), timestamp validation, consistent loudness, a vocabulary level check, a fresh-eyes proofread, and a listening spot-check.
- **Size (napkin math):** mono MP3 at about 32 kbps is roughly 0.84 MB for a 3.5-minute clip. That makes about 90 MB at launch size and about 320 MB at full size, well inside the free-host limits.
- **Throughput:** unknown until Phase 0. If generation runs near real time, full size is about 22 hours of compute, so it runs in chunks (each run does what fits in ten minutes, then stops, and the next run continues). If it is too slow here, the same tool can run on a free CI runner where the host path allows it (builder to confirm current terms).
- **Word audio:** the 435 words and all new words use the same tool, bundled into a few files to keep the file count low.

## 10. Technical shape

- **Plain static site (my call).** HTML, CSS and JavaScript (ES modules), no framework or bundler unless the builder shows a clear need. Anything that compiles to static files is acceptable, provided the owner never has to run a build tool. Reason: future work happens in fresh Claude sessions, so fewer moving parts means fewer breakages.
- **Files.** App shell; a manifest of packs, tiers and clips; one JSON file and one MP3 per clip, loaded on demand; articles bundled four to a file (one file per pack and tier, 24 at full size); the placement bank; one small file of real-world listening links; course, words and stories split out of today's single file. Total under 1,000 files.
- **Storage.** IndexedDB for progress, settings, recordings and the notes box, versioned with migrations; a small localStorage fallback for essentials; ask the browser for persistent storage where supported.
- **Backup.** Export a file (recordings optional; notes always included); import and merge; a short "progress code" to paste back; a reminder about every seven days or five sessions; plain-language Add to Home Screen steps on iPhone.
- **Offline.** A service worker caches the app shell and the learner's current week of clips; cache keys follow content hashes; the learner sees an update prompt.
- **Player.** HTML audio driven by sentence ranges; speeds about 0.7× to 1.2×; loop; echo mode; lock-screen controls through the Media Session API where supported; never autoplays.
- **Record and compare.** MediaRecorder (the format differs by browser; store what the browser returns); play the model, then the recording; a simple waveform. Needs HTTPS (all free hosts have it) and microphone permission, with a clear message when denied.
- **Browsers.** The current and previous major versions of Safari on iPhone, Chrome on Android, and Chrome, Edge, Firefox and Safari on desktop. The builder sets numeric performance budgets: the app shell must feel instant on mobile data. iPhone-only risks (seven-day storage clearing, recording format, audio seeking, service-worker range requests) need a real iPhone; if the owner has none, iOS stays marked unverified.
- **Hosting: path A, chosen by the owner (section 15).** The site files are identical on all three paths, so B or C stay open as fallbacks.
  - *A. GitHub Pages.* One free GitHub account. The repository is public. Claude publishes once GitHub is connected; GitHub Actions can run the checks and deploy.
  - *B. Private GitHub repository plus Cloudflare Pages Git deploys.* Source stays private. Claude publishes by pushing. Needs a Cloudflare account and one permission screen.
  - *C. Cloudflare direct upload.* No GitHub. The owner drags a zip or folder in for every release. No hosted checks, all audio generation stays in this workspace, and the project can never become Git deploys.
- **The address is effectively permanent (my call).** Saved progress belongs to one web address, so a new host, subdomain or domain resets every learner unless they export first. Therefore: choose account and project names as if final (they set the free address); run the name check and decide about a custom domain at the pilot gate, before any learner but the owner uses the site; keep export and import working as the move path; if a move ever happens, leave a notice page at the old address that explains how to export.
- **Single source of truth (my call).** The repository, once it exists. Until then the prototype and these documents live only in this workspace and in Claude Docs, so the first act of Phase 0 is to put them in the repository (on path C, a zip the owner keeps).
- **Unlisted until launch (my call).** Free hosts serve anything to anyone with the link, so true privacy is not possible, and on path A the repository is public too. Until the owner says go, the site is not linked anywhere, carries a noindex tag, and is not announced; the tag comes off at launch. Until the first deploy, the owner reviews through screenshots and the private Claude page.
- **No tracking (my call).** No cookies, no analytics, no third-party scripts; fonts self-hosted. The only data that could leave the device is the optional speech check in Phase 4, which is off by default.
- **Feedback and identity (my call).** A "Report a problem" link on every clip. Its destination depends on the host (GitHub Issues on path A; a simple form on B or C). The site does not name the owner or the owner's employer.
- **Repository docs.** README, ARCHITECTURE, CONTENT-GUIDE (how to write, generate and check a clip), a LICENSES ledger (every third-party asset: source, licence, date checked), and a DECISIONS log.
- **Tests before every publish.** Playwright smoke test of the main flows (placement → Today → clip → test → backup and restore), axe accessibility checks, the audio timestamp validator, a content lint (it also checks the vocabulary tags and the shares in the coverage rule, article length and glosses, and that each key phrase sits inside one sentence), and a link checker that covers the real-world listening links as well as the site's own.
- **Scale (napkin math).** A learner who studies daily at 30 minutes fetches about 13 new clips a month (0.84 MB each) plus some replays, roughly 15 MB. GitHub's soft limit of 100 GB a month would cover about 6,000 such learners; the escape route is Cloudflare Pages.

## 11. Quality, trust and risks

Accessibility target: WCAG 2.2 AA. Every audio clip has a transcript; keyboard operation; good contrast; no autoplay; reduced motion respected.

| Risk | Why it matters | What we do |
|---|---|---|
| Voice quality | Shadowing needs speech that is natural enough | Phase 0 test; owner's ear check; Piper fallback; real recordings later |
| Volume of content | About 380 clips, 96 articles and 96 prompts at full size | Launch small; resumable pipeline; quality gates |
| English errors or below-level text | No native-speaker reviewer is assumed | Automated level check, fresh proofread pass, "Report a problem", pilot learners; a teacher's spot-check is welcome |
| Lost progress | Safari's seven-day rule; cleared browsers | Backup flow, Home Screen install, persistent storage request |
| Address change | Saved progress belongs to one web address | Names chosen as if final; name check and domain decision before the pilot; export and import as the move path |
| iPhone unverified | This workspace has no Safari engine | The owner tests on Android, so iOS stays marked unverified until a pilot learner with an iPhone joins in Phase 2; firmer backup prompts on iPhone |
| Over-promising | Hours are a guideline; B1 to C1 needs more than 200 | Honest result page; "estimate, not certificate"; no guarantees |
| Host rules | GitHub Pages limits and its commercial-use rule; Cloudflare file counts | Free for learners only; under 1,000 files; Cloudflare Pages as the escape route |
| Copyright | Easy to slip with transcripts or lyrics | All scripts original; licence ledger; no lyrics, TED or YouTube text |
| Dead or misleading links | Outside shows move, stop or change | Official pages only; checked by hand when added and by the link checker before every publish; "last checked" dates; "Report a problem"; the path never depends on them |
| Politics | A links list or an article can look as if it takes a side | A labelled spread of viewpoints; articles give each side's best case; the owner reviews the politics list before launch |
| Maintenance | Each work session starts fresh | Repository docs, decisions log, tests |
| Name | "Cadenza" is a common word | Keep it; check for conflicts at the pilot gate |

## 12. Phases

Each phase ends with a stop where the owner sees screenshots or tries it on a phone before the next begins.

| Phase | What | Done when |
|---|---|---|
| 0. Prove the risky parts (throwaway) | First, put the prototype and these documents in the chosen repository. Then: voice test (Kokoro, 3 short clips, speed and size measured); hello-world page on GitHub Pages, with account and repository names chosen as if final; a small phone test page for recording, playback and storage, tried on the owner's Android phone | The owner approves a voice; the test page is live and can be updated; recording works on the owner's phone |
| 1. Move Cadenza to a normal site | Split the single file; replace the browser voices with pre-made audio for words and stories; replace the two AI Speak modes with recording, model answers and scripted role-play; drop the Claude-only features (account, database, downloads, dictation); backup and restore; a one-time import of the owner's existing progress from the Claude page; credits and privacy pages; deploy unlisted | Everything in v9 works on the host; tests pass; the owner sees screenshots and uses it on a phone |
| 2. Journey engine plus one sample pack | Placement test (first bank), interests and minutes, daily plan with the day types of section 6, clip player with shadowing, in-clip tests, revisit scheduling, hours bar, record and compare, speaking/writing format, the article format with the Read and study day, phrases in the review queue, the phrasebank and notes box; one pack × one tier (12 clips and 4 articles) | The owner completes a full week on a phone |
| 3. Launch size | 3 packs × 3 tiers × 12 clips (108 clips, about 6 hours of audio); 36 articles; about 20 C1 grammar lessons; 36 speak/write prompts; the real-world listening page (6 topics, 3–4 checked links each); the vocabulary coverage rule met; placement bank of at least 80; weekly checks; quality gates; name check and address decision; small pilot | The owner says go public, or wait |
| 4. Grow to the full path | 8 packs × 3 tiers × 16 clips (384); 96 articles; 96 prompts; links for the new packs' topics; bigger placement bank; offline weekly bundles; dialogue role-play; optional speech check | Full 200-hour path available |
| 5. Optional | Real recordings and video from open sources; progress sync; new core lessons; more | On request |

## 13. Left to the builder

- Exact placement algorithm and item formats, within the rules above.
- Data schemas (the session file above is illustrative), file naming and module layout.
- The revisit rule (which clips come back) and how the daily plan is generated from the day types.
- Audio codec and bitrate (MP3 or AAC), if the size estimates hold; how to bundle files to stay under 1,000.
- Service-worker strategy, storage wrapper, test setup, CI details.
- Inner details of the player screens (visual design follows v9; changes are shown as screenshots first).
- Numeric performance budgets; font self-hosting.
- The article format in detail (question types, gloss style) and how the read-and-study slot is split between article and lesson.
- The list of C1 grammar lessons, within the topics named in section 8.
- The vocabulary tag format and how the lint measures the shares; the links file format and the link checker's rules (timeouts, redirects, what counts as dead).
- Word-level highlighting, only if it is cheap.

## 14. My calls (please check these)

1. Plain static site, no framework, under 1,000 files (sections 4, 10).
2. Open-source voices first (Kokoro, Piper as backup); real recordings later; no YouTube (sections 5B, 9).
3. Self-rated speaking and writing with model answers and a "copy prompt" button; no AI scoring (5C).
4. Progress on the device only, with backup; no accounts, no analytics (5D, 10).
5. Honest hours: 200 hours covers B2 to C1; a B1+ starter should expect to end near B2+ (section 7).
6. Three tiers (Bridge, Build, Reach) and three launch packs: Work & Business, Tech & AI, Life & Travel (section 8).
7. Day shapes: a 30-minute day; three new-clip days, one revisit day, one speak/write day, one weekly-check day and one read-and-study day a week; no hard locks (sections 6, 7).
8. Interests steer the plan: about two of three new clips from your picks, the rest rotate (section 8).
9. Library size: 108 clips at launch, 384 at full size, so a learner meets under half of the full library (about two-thirds of the tiers they use, if they start at Build) (section 8).
10. A 15-minute adaptive placement test that measures listening, grammar, vocabulary and reading, and reports a range (section 8).
11. The site stays unlisted until you say go, knowing a free host cannot make it truly private (section 10).
12. English-only interface in plain wording; no translations or right-to-left layout in v1 (section 3).
13. Design starts from v9, with screenshots first (sections 3, 6).
14. No native-speaker review is assumed; quality comes from checks and a pilot (section 11).
15. Keep the name Cadenza. The address is treated as permanent: names chosen as if final, name check and domain decision before the pilot (sections 10, 11).
16. The site does not name you or your employer (section 10).
17. The repository becomes the single source of truth, first thing in Phase 0 (sections 10, 12).
18. Real-world listening is a links page: 3–4 official links per topic, no embeds or files, checked by hand and by the link checker, not counted in the 200 hours (section 8).
19. The vocabulary plan: three kinds of language with a coverage rule per tier; phrases in the review queue; a phrasebank and a notes box (section 8).
20. A weekly article of about 425 words on the Sunday read-and-study day (36 at launch, 96 at full size). It costs about 15,000 more words of script at launch and about 41,000 at full size (sections 6, 7, 8).
21. About 20 C1 grammar lessons join the path from Build on; the other new lesson topics stay optional (section 8).

## 15. Your answers and what's next

**Answered on 2026-12-01**
- **Source and hosting: A, GitHub Pages** with a public repository.
- **Test phone: Android.** iPhone stays unverified until a pilot learner with an iPhone tries the site (section 11).
- **When the site goes public:** after Phase 3, with a small pilot first (3 packs, about 36 weeks of plan for a learner who starts at Bridge, 24 from Build and 12 from Reach).

**Answered on 2026-12-02**
- **Real podcasts and news:** direct links for each topic instead of clips we write (section 8).
- **Vocabulary plan, weekly reading and C1 grammar:** yes to all three (sections 6, 7, 8).
- **Still open:** your approval of draft 3 as a whole. Phase 0 does not wait for it.

**What Phase 0 needs from you**
1. A free GitHub account whose username and repository name you are happy to keep for good: they become the site address (for example `username.github.io/cadenza`) and the repository is public. A new account with a neutral username keeps your name and employer off the site.
2. GitHub connected to Claude (claude.ai, Settings -> Connectors) and an empty public repository with that name. I then attach it with push access and publish by pushing. Switching on GitHub Pages may need one click from you in the repository settings.
3. Optional: say "test the voice" and I run Phase 0's voice test first (throwaway).

## Sources

- Cambridge English, guided learning hours: https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours
- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits
- Cloudflare Pages direct upload (file limits, no switching to Git): https://developers.cloudflare.com/pages/get-started/direct-upload/
- Cloudflare Pages Git integration (private repositories): https://developers.cloudflare.com/pages/get-started/guide/
- Kokoro-82M model card (Apache-2.0): https://huggingface.co/hexgrad/Kokoro-82M
- Safari's seven-day cap on script-writable storage: https://web.dev/articles/storage-for-the-web and https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
