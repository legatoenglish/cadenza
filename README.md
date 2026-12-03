# Cadenza

A free English course for learners moving from B2 towards C1. It runs in the browser, keeps everything on the learner's own device (no account, no cookies, no analytics, no third-party scripts) and keeps working offline once it has been opened.

The site is open to search engines and has link previews (a title, a description and a picture). The 404 page and the developer pages (`phone-test/`, `prototype/`) stay out of search results.

Address: https://legatoenglish.github.io/cadenza/

## What is in it

- **Today**: three steps a day (a lesson, a review, a conversation), a streak and a weekly view.
- **Path**: fifteen units of short lessons: words, grammar, sounds, speaking and a checkpoint at the end of each unit. The last three units are C1 grammar.
- **Stories**: four public-domain stories to read, hear and look words up in.
- **Words**: spaced review of the words learned, your own words, export to Anki or CSV.
- **Speak**: speaking lessons and fourteen scripted conversations. Hear the other person, record your answer, play it back, then read a model answer. Recordings stay in memory and are never saved or sent.
- **Placement test**: about 24 questions in six levels (reading, grammar, vocabulary, word stress), about 10 minutes. It stops early when the questions get too hard and suggests a starting unit. It is an estimate, and the result stays on the device. The home page links to it, and the address ending in `#placement` opens it directly.
- **Installable and offline**: a web app manifest and a service worker that caches the whole site; a new version is offered, never forced.
- **Backup and restore**: progress can be saved to a file and restored from it.

Voices that read words aloud are the device's own voice and are labelled as such. They are not a model of how a native speaker sounds (see `docs/DECISIONS.md`, D-004).

## Layout

| Path | What it is |
|---|---|
| `index.html`, `404.html`, `privacy.html`, `credits.html` | the pages (all relative links, because the site lives under `/cadenza/`) |
| `js/` | ES modules, no bundler: `app.js` (screens), `core.js` (state, scheduling, backup), `course.js`, `stories.js`, `scenes.js`, `landing.js`, `pwa.js` |
| `css/`, `fonts/`, `icons/` | styles, self-hosted fonts and licences, app icons |
| `sw.js`, `manifest.webmanifest` | offline cache and install; `sw.js` is stamped by `tools/stamp.cjs` |
| `tests/` | unit tests, browser tests, the privacy guard |
| `prototype/`, `phone-test/`, `clips/`, `spike/`, `docs/` | Phase 0 material and decisions (`docs/DECISIONS.md`) |

## Working on it

```
npm test          # unit tests, browser tests (Playwright, Chromium), phone test page, privacy guard
npm run stamp     # after changing any cached file, before committing: refreshes the cache version in sw.js
```

Deploying is a push to `main`; GitHub Pages serves the root folder. Check the live address in a real browser afterwards.

## Rules this repository keeps

- No names of the owner or the owner's employer anywhere in files or commit messages (`tests/privacy-guard.cjs` checks).
- No cookies, analytics or third-party scripts; every outbound link is on an allow-list in `tests/unit/static.test.mjs`.
- No generated voice for anything a learner listens to as a model; real recordings only, each with a recorded licence and credit.

Story texts are public domain in the United States (Wikisource). Fonts are under the SIL Open Font License; see `credits.html`.

No licence chosen yet; all rights reserved.
