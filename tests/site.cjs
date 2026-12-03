"use strict";
// Site tests, run in Chromium against a local copy of the site served the way GitHub Pages
// serves it (under /cadenza/).
//   NODE_PATH=/opt/npm-tools/node_modules node tests/site.cjs
//   TEST_GROUPS=core,offsite node tests/site.cjs           only these groups (default: all)
//   SITE_ENTRY=prototype/index.v9.html node tests/site.cjs  baseline: the single-file prototype
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { startServer } = require("./lib/server.cjs");

const ENTRY = process.env.SITE_ENTRY || "";
const BASELINE = ENTRY !== "";
const GROUPS = (process.env.TEST_GROUPS || "all").split(",");
const ROOT = path.join(__dirname, "..");
const STORE = "c1-path:v1:local";

const scenarios = [];
function scenario(group, name, fn, opts = {}) {
  scenarios.push({ group, name, fn, opts });
}

// ---------------------------------------------------------------- helpers

async function enterApp(t) {
  await t.page.goto(t.base + ENTRY, { waitUntil: "domcontentloaded" });
  await t.page.locator("#lx-top [data-go]").first().click();
  await t.page.waitForSelector("html.mode-learn");
  await t.page.waitForSelector("#today .hero h1");
}

// Plays a lesson to its end by reading the screen, the way a learner would.
async function finishLesson(page) {
  const L = page.locator("#lesson");
  for (let i = 0; i < 200; i++) {
    if (await L.locator(".done").count()) return;
    if (await L.locator(".fb").count()) { await L.locator(".ex-foot .btn.primary").click(); continue; }
    if (await L.locator(".ex-mc .opt, .ex-hear .opt").count()) { await L.locator(".opt").first().click(); continue; }
    if (await L.locator(".ex-fill").count()) {
      await L.locator("input.field").fill("zzz");
      await L.locator(".ex-fill .btn.primary").click();
      continue;
    }
    if (await L.locator(".ex-order").count()) {
      while (await L.locator(".chips.bank .chip").count()) await L.locator(".chips.bank .chip").first().click();
      await L.locator(".ex-order .btn.primary").click();
      continue;
    }
    if (await L.locator(".ex-say").count()) { await L.getByRole("button", { name: "Skip" }).click(); continue; }
    if (await L.locator(".wcard.big").count()) { await L.getByRole("button", { name: "Got it" }).click(); continue; }
    const next = L.locator(".ex-foot .btn.primary");
    if (await next.count()) { await next.first().click(); continue; }
    throw new Error("lesson is stuck on: " + (await L.innerText()).replace(/\s+/g, " ").slice(0, 200));
  }
  throw new Error("lesson did not finish");
}

const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), STORE);

// ---------------------------------------------------------------- group: core (the prototype's behaviour, kept)

scenario("core", "the landing page loads, can be found in search and offers a way in", async (t) => {
  await t.page.goto(t.base + ENTRY, { waitUntil: "domcontentloaded" });
  assert(await t.page.locator("#landing").isVisible(), "landing page should be visible first");
  assert.strictEqual(await t.page.title(), "Cadenza: free American English course, B2 to C1");
  const robots = await t.page.locator('meta[name="robots"]').evaluateAll((els) => els.map((e) => e.getAttribute("content")));
  assert.deepStrictEqual(robots.filter((c) => /noindex|none/i.test(c)), [], "a public page must not carry noindex");
  assert(await t.page.locator("#lx-top [data-go]").count() >= 1, "hero needs a start button");
  assert(await t.page.evaluate(() => document.documentElement.classList.contains("mode-home")));
});

scenario("core", "Start learning opens the app on Today with three steps and five tabs", async (t) => {
  await enterApp(t);
  assert.match(await t.page.locator("#today .hero h1").innerText(), /streak/i);
  assert.strictEqual(await t.page.locator("#today .prow").count(), 3);
  for (const id of ["today", "path", "stories", "words", "speak"]) {
    assert.strictEqual(await t.page.locator("#tab-" + id).count(), 1, "tab " + id);
  }
});

scenario("core", "every tab shows its own screen with its content", async (t) => {
  await enterApp(t);
  const expect = { path: /Run the meeting/, stories: /The Gift of the Magi[\s\S]*The Story of an Hour[\s\S]*The Tell-Tale Heart/, words: /435 words and phrases/, speak: /\S/ };
  for (const id of ["path", "stories", "words", "speak", "today"]) {
    await t.page.locator("#tab-" + id).click();
    assert(await t.page.locator("#" + id).isVisible(), id + " should be visible");
    const text = await t.page.locator("#" + id).innerText();
    assert(text.length > 100, id + " should have content");
    if (expect[id]) assert.match(text, expect[id], id);
    for (const other of ["today", "path", "stories", "words", "speak"]) {
      if (other !== id) assert(!(await t.page.locator("#" + other).isVisible()), other + " should be hidden on " + id);
    }
  }
});

scenario("core", "a lesson can be finished and the progress survives a reload", async (t) => {
  await enterApp(t);
  await t.page.locator("#today .prow").first().click();
  await t.page.waitForSelector("#lesson .lbar");
  await finishLesson(t.page);
  assert.match(await t.page.locator("#lesson .done").innerText(), /Lesson complete/);
  const s = await saved(t.page);
  assert(s && Object.keys(s.lessons).length === 1, "one lesson saved");
  assert(Object.values(s.lessons)[0].d, "the lesson is marked done");
  await t.page.getByRole("button", { name: /^Back to/ }).click();
  await t.page.reload({ waitUntil: "domcontentloaded" });
  await t.page.waitForFunction(() => /1-day streak/.test(document.querySelector("#today h1")?.textContent || ""));
  await t.page.locator("#tab-words").click();
  assert.match(await t.page.locator("#words").innerText(), /In your review\s*[1-9]/);
});

scenario("core", "a story opens in the reader and Escape goes back", async (t) => {
  await enterApp(t);
  await t.page.locator("#tab-stories").click();
  await t.page.locator(".scard", { hasText: "The Story of an Hour" }).click();
  await t.page.waitForSelector("#story", { state: "visible" });
  const text = await t.page.locator("#story").innerText();
  assert.match(text, /Mallard/);
  assert(await t.page.locator("#story p").count() >= 10, "the story has its paragraphs");
  await t.page.keyboard.press("Escape");
  await t.page.waitForSelector("#stories", { state: "visible" });
});

scenario("core", "dark appearance is remembered", async (t) => {
  await enterApp(t);
  await t.page.locator("details.settings summary").click();
  await t.page.locator('select[aria-label="Appearance"]').selectOption("dark");
  assert.strictEqual(await t.page.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark");
  await t.page.reload({ waitUntil: "domcontentloaded" });
  await t.page.waitForSelector("#today .hero h1");
  assert.strictEqual(await t.page.evaluate(() => document.documentElement.getAttribute("data-theme")), "dark");
});

scenario("core", "keyboard: ? lists the shortcuts, Esc closes them, 2 opens the path", async (t) => {
  await enterApp(t);
  await t.page.keyboard.press("?");
  await t.page.waitForSelector('.modal[aria-label="Keyboard shortcuts"]');
  await t.page.keyboard.press("Escape");
  await t.page.waitForSelector(".modal", { state: "detached" });
  await t.page.keyboard.press("2");
  await t.page.waitForSelector("#path", { state: "visible" });
});

scenario("core", "on a wide screen the tabs become a side menu", async (t) => {
  await enterApp(t);
  const box = await t.page.locator("#nav").boundingBox();
  assert(box.x < 4 && box.width > 200 && box.width < 330, "side menu box: " + JSON.stringify(box));
  const main = await t.page.locator("#main").boundingBox();
  assert(main.x >= box.width - 2, "content starts right of the menu");
}, { desktop: true });

// ---------------------------------------------------------------- offsite: nothing leaves the site

scenario("offsite", "fonts come from the site's own files and no other origin is contacted", async (t) => {
  await enterApp(t);
  // Every character the course prints as IPA must be drawn by the word font itself, in all three styles.
  // A character the font lacks falls through to the next font in the stack, so its width follows that
  // fallback: the same character measured with two different fallbacks gives two different widths.
  const { COURSE } = await import(require("url").pathToFileURL(path.join(ROOT, "js/course.js")).href);
  const ipa = [...new Set(COURSE.words.map((w) => w.ipa).join("").replace(/\s/g, ""))];
  assert(ipa.length > 30 && ipa.includes("ʃ") && ipa.includes("ˈ"), "the course has IPA to check: " + ipa.length);
  const lacking = await t.page.evaluate(async ({ ipa, ui }) => {
    const ctx = document.createElement("canvas").getContext("2d");
    const width = (font, ch) => { ctx.font = font; return ctx.measureText(ch).width; };
    const out = [];
    const check = async (face, style, chars) => {
      for (const ch of chars) {
        await document.fonts.load(style + ' 16px "' + face + '"', ch);
        const a = width(style + ' 16px "' + face + '", serif', ch), b = width(style + ' 16px "' + face + '", monospace', ch);
        if (a !== b) out.push(face + " " + style + " " + ch);
      }
    };
    for (const style of ["400", "700", "italic 400"]) await check("Gentium Plus", style, ipa);
    for (const style of ["400", "700"]) await check("Schibsted Grotesk", style, ui);
    return out;
  }, { ipa, ui: ["a", "e", "é", "·"] });
  assert.deepStrictEqual(lacking, [], "characters drawn by a fallback font instead of ours");
  assert.deepStrictEqual(t.external, [], "requests that left the site");
  const own = t.requests.filter((u) => u.startsWith(t.origin) && /\.woff2(\?|$)/.test(u));
  assert(own.length >= 3, "font files fetched from the site: " + own.length);
});

// ---------------------------------------------------------------- speak: record, compare, scripted conversations

async function openSpeak(t) {
  await enterApp(t);
  await t.page.locator("#tab-speak").click();
  await t.page.waitForSelector("#speak h1");
}
// records about a second from the fake microphone and returns the size of the recording in bytes
async function recordSomething(t, scope) {
  await t.page.locator(scope).getByRole("button", { name: /^Record/ }).click();
  await t.page.locator(scope).getByRole("button", { name: /^Stop/ }).waitFor();
  await t.page.waitForTimeout(900);
  await t.page.locator(scope).getByRole("button", { name: /^Stop/ }).click();
  await t.page.waitForSelector(scope + " audio[src^='blob:']");
  return t.page.evaluate(async (sel) => (await (await fetch(document.querySelector(sel).src)).blob()).size, scope + " audio");
}

scenario("speak", "Speak lists the speaking lessons and the conversations to practise", async (t) => {
  await openSpeak(t);
  assert.match(await t.page.locator("#speak h1").innerText(), /Say it out loud/);
  assert.strictEqual(await t.page.locator("#speak .speak-lessons .lesson").count(), 12);
  assert.strictEqual(await t.page.locator("#speak .scene-grid:not(.shd-list) button.scene-card").count(), 14);
  const text = await t.page.locator("#speak").innerText();
  assert.doesNotMatch(text, /Claude|Anthropic|AI practice|not available here/i);
});

scenario("speak", "a conversation: hear them, record an answer, play it back, read the model, finish", async (t) => {
  await openSpeak(t);
  await t.page.locator("#speak button.scene-card", { hasText: "Run a team meeting" }).click();
  await t.page.waitForSelector("#speak .scene-head");
  assert.match(await t.page.locator("#speak .scene-head").innerText(), /Sam, a colleague/);
  assert.match(await t.page.locator("#speak .they").innerText(), /Are we waiting for anyone else/);
  assert.match(await t.page.locator("#speak .turn-no").innerText(), /1 of 3/);
  assert.strictEqual(await t.page.locator("#speak .model").count(), 0, "the model answer stays hidden until asked for");
  const size = await recordSomething(t, "#speak");
  assert(size > 500, "a recording was made: " + size + " bytes");
  await t.page.getByRole("button", { name: /Show a model answer/ }).click();
  assert.match(await t.page.locator("#speak .model").innerText(), /give it one more minute/);
  assert(await t.page.locator("#speak .useful li").count() >= 2, "phrases to borrow");
  await t.page.getByRole("button", { name: /^Next/ }).click();
  assert.match(await t.page.locator("#speak .they").innerText(), /escalation process/);
  assert.match(await t.page.locator("#speak .turn-no").innerText(), /2 of 3/);
  assert.strictEqual(await t.page.locator("#speak .model").count(), 0, "a new turn hides the model again");
  await t.page.getByRole("button", { name: /Show a model answer/ }).click();
  await t.page.getByRole("button", { name: /^Next/ }).click();
  await t.page.getByRole("button", { name: /Show a model answer/ }).click();
  await t.page.getByRole("button", { name: /^Finish/ }).click();
  await t.page.waitForSelector("#speak .done");
  assert.match(await t.page.locator("#speak .done").innerText(), /Conversation complete/);
  const s = await saved(t.page);
  const days = Object.values(s.days);
  assert.strictEqual(days.length, 1);
  assert.strictEqual(days[0].sp, 1, "one conversation counted today");
  await t.page.locator("#tab-today").click();
  await t.page.waitForSelector("#today .prow.done");
  assert.match(await t.page.locator("#today .prow.done").innerText(), /Say it out loud/);
  assert.match(await t.page.locator("#today .hero h1").innerText(), /1-day streak/);
});

scenario("speak", "without a microphone the conversation still works, and says why", async (t) => {
  await t.page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
  });
  await openSpeak(t);
  await t.page.locator("#speak button.scene-card").first().click();
  await t.page.getByRole("button", { name: /^Record/ }).click();
  await t.page.waitForSelector("#speak .rec-note");
  assert.match(await t.page.locator("#speak .rec-note").innerText(), /microphone is blocked/i);
  await t.page.getByRole("button", { name: /Show a model answer/ }).click();
  assert.strictEqual(await t.page.locator("#speak .model").count(), 1);
});

scenario("speak", "the say-it-aloud exercise in a lesson records the learner too", async (t) => {
  await openSpeak(t);
  await t.page.locator("#speak .speak-lessons .lesson").first().click();
  await t.page.getByRole("button", { name: /Practise your lines/ }).click();
  await t.page.waitForSelector("#lesson .ex-say");
  const size = await recordSomething(t, "#lesson .ex-say");
  assert(size > 500, "a recording was made: " + size + " bytes");
  await t.page.getByRole("button", { name: /I said it clearly/ }).click();
  await t.page.waitForSelector("#lesson .fb");
});

scenario("speak", "no screen mentions Claude, an AI service or an account", async (t) => {
  await enterApp(t);
  const bad = [];
  for (const tab of ["today", "path", "stories", "words", "speak"]) {
    await t.page.locator("#tab-" + tab).click();
    await t.page.waitForSelector("#" + tab + ":not([hidden])");
    await t.page.evaluate(() => { const d = document.querySelector("details.settings"); if (d) d.open = true; });
    const text = await t.page.locator("#" + tab).innerText();
    const m = text.match(/Claude|Anthropic|\bAI\b|your account|synced|sign in/i);
    if (m) bad.push(tab + ": " + m[0]);
  }
  assert.deepStrictEqual(bad, []);
});

// ---------------------------------------------------------------- group: pwa (install it, use it with no signal, update it)

const pngSize = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), ok: buf.subarray(1, 4).toString() === "PNG" });
const controlled = (page) => page.waitForFunction(() => !!navigator.serviceWorker.controller);

// visits the site once so the service worker has installed and every file is cached
async function warmUp(t) {
  await t.page.goto(t.base, { waitUntil: "domcontentloaded" });
  await t.page.evaluate(() => Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, no) => setTimeout(() => no(new Error("no service worker became active")), 8000)),
  ]));
  await t.page.reload({ waitUntil: "domcontentloaded" });
  await controlled(t.page);
}

scenario("pwa", "the site can be installed: manifest, icons and a home-screen icon", async (t) => {
  await t.page.goto(t.base, { waitUntil: "domcontentloaded" });
  const manifestUrl = await t.page.evaluate(() => { const l = document.querySelector("link[rel=manifest]"); return l && l.href; });
  assert.ok(manifestUrl, "the page does not link a manifest");
  const res = await t.ctx.request.get(manifestUrl);
  assert.strictEqual(res.status(), 200);
  const m = await res.json();
  assert.strictEqual(m.name, "Cadenza");
  assert.strictEqual(m.start_url, "./");
  assert.strictEqual(m.scope, "./");
  assert.strictEqual(m.display, "standalone");
  assert.strictEqual(m.lang, "en");
  assert.ok(m.background_color && m.theme_color, "missing colours");
  const find = (size, purpose) => m.icons.find((i) => i.sizes === size && (i.purpose || "any") === purpose);
  for (const [size, purpose] of [["192x192", "any"], ["512x512", "any"], ["512x512", "maskable"]]) {
    const icon = find(size, purpose);
    assert.ok(icon, "no " + size + " " + purpose + " icon");
    const img = await t.ctx.request.get(new URL(icon.src, manifestUrl).href);
    assert.strictEqual(img.status(), 200, icon.src);
    const dim = pngSize(await img.body());
    assert.ok(dim.ok && dim.w === +size.split("x")[0] && dim.h === +size.split("x")[1], icon.src + " is not a " + size + " PNG");
  }
  const touch = await t.page.evaluate(() => { const l = document.querySelector("link[rel=apple-touch-icon]"); return l && l.href; });
  assert.ok(touch, "no apple-touch-icon");
  const tb = await (await t.ctx.request.get(touch)).body();
  const td = pngSize(tb);
  assert.ok(td.ok && td.w === 180 && td.h === 180, "the home-screen icon is not a 180x180 PNG");
});

scenario("pwa", "after one visit the whole site works with no connection", async (t) => {
  await warmUp(t);
  t.server.setOffline(true);
  await t.page.reload({ waitUntil: "domcontentloaded" });
  await t.page.locator("#lx-top [data-go]").first().click();
  await t.page.waitForSelector("#today .hero h1");
  for (const tab of ["path", "stories", "words", "speak"]) {
    await t.page.locator("#tab-" + tab).click();
    await t.page.waitForSelector("#" + tab + ":not([hidden]) h1, #" + tab + ":not([hidden]) h2");
  }
  await t.page.locator("#tab-path").click();
  await t.page.locator("#path .lesson").first().click();
  await t.page.waitForSelector("#lesson");
  const ownFont = await t.page.evaluate(async () => { await document.fonts.ready; return document.fonts.check("16px 'Schibsted Grotesk'"); });
  assert.ok(ownFont, "the site's own font did not load offline");
  t.server.setOffline(false);
});

scenario("pwa", "a new version is offered, not forced, and then takes over", async (t) => {
  await warmUp(t);
  await t.page.locator("#lx-top [data-go]").first().click();
  await t.page.waitForSelector("#today .hero h1");
  await t.page.locator("#tab-speak").click();
  await t.page.locator("#speak button.scene-card").first().click();
  await t.page.waitForSelector("#speak .scene-head");
  t.server.rewrite("/cadenza/sw.js", (b) => Buffer.concat([b, Buffer.from("\n// a new version\n")]));
  await t.page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
  const bar = t.page.locator("#update-bar");
  await bar.waitFor();
  assert.match(await bar.innerText(), /new version/i);
  assert.strictEqual(await t.page.locator("#speak .scene-head").count(), 1, "the screen changed under the learner");
  await Promise.all([t.page.waitForEvent("load"), bar.getByRole("button", { name: "Reload" }).click()]);
  await controlled(t.page);
  await t.page.waitForSelector("html.mode-learn");
  assert.strictEqual(await t.page.locator("#update-bar").count(), 0);
});

scenario("pwa", "opened from the home screen it starts on Today, and the browser still starts on the home page", async (t) => {
  await t.ctx.addInitScript(() => { if (location.search.includes("installed")) Object.defineProperty(navigator, "standalone", { get: () => true }); });
  await t.page.goto(t.base + "?installed", { waitUntil: "domcontentloaded" });
  await t.page.waitForSelector("html.mode-learn");
  await t.page.waitForSelector("#today .hero h1");
  const page2 = await t.ctx.newPage();
  await page2.goto(t.base, { waitUntil: "domcontentloaded" });
  assert.strictEqual(await page2.locator("html.mode-home").count(), 1);
  await page2.close();
});

// ---------------------------------------------------------------- group: backup (progress is a file the learner keeps)

async function oneLessonDone(t) {
  await t.page.locator("#today .prow").first().click();
  await t.page.waitForSelector("#lesson .lbar");
  await finishLesson(t.page);
  await t.page.getByRole("button", { name: /^Back to/ }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
}
const openSettings = (page) => page.evaluate(() => { document.querySelector("#today details.settings").open = true; });

scenario("backup", "a backup can be downloaded, and restored after the browser forgets everything", async (t) => {
  await enterApp(t);
  await oneLessonDone(t);
  await openSettings(t.page);
  assert.match(await t.page.locator(".backup .backup-when").innerText(), /No backup yet/);
  const [download] = await Promise.all([t.page.waitForEvent("download"), t.page.locator(".backup").getByRole("button", { name: "Back up now" }).click()]);
  assert.match(download.suggestedFilename(), /^cadenza-progress-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  const b = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.strictEqual(b.app, "cadenza");
  assert.strictEqual(Object.keys(b.state.lessons).length, 1);
  assert.match(await t.page.locator(".backup .backup-when").innerText(), /Last backup: today/);

  await t.page.evaluate(() => localStorage.clear());
  await t.page.reload({ waitUntil: "domcontentloaded" });
  await t.page.waitForSelector("#today .hero h1");
  assert.match(await t.page.locator("#today h1").innerText(), /Start your streak/);

  await openSettings(t.page);
  await t.page.locator(".backup input[type=file]").setInputFiles(file);
  const dialog = t.page.getByRole("alertdialog");
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /1 lesson/);
  await dialog.getByRole("button", { name: "Restore" }).click();
  await t.page.waitForFunction(() => /1-day streak/.test(document.querySelector("#today h1")?.textContent || ""));
  const s = await saved(t.page);
  assert.strictEqual(Object.keys(s.lessons).length, 1);
  assert(Object.values(s.lessons)[0].d, "the restored lesson is still marked done");
});

scenario("backup", "a file that is not a backup is refused and nothing changes", async (t) => {
  await enterApp(t);
  await oneLessonDone(t);
  const before = await saved(t.page);
  await openSettings(t.page);
  await t.page.locator(".backup input[type=file]").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("just some words") });
  await t.page.waitForFunction(() => document.querySelector(".backup .backup-status")?.textContent.trim().length > 0);
  assert.match(await t.page.locator(".backup .backup-status").innerText(), /not a Cadenza backup/i);
  assert.strictEqual(await t.page.getByRole("alertdialog").count(), 0);
  assert.deepStrictEqual(await saved(t.page), before);
});

scenario("backup", "Today suggests a backup once there is progress, and stops once one is made", async (t) => {
  await enterApp(t);
  assert.strictEqual(await t.page.locator("#today .backup-nudge").count(), 0, "nothing to lose yet");
  await oneLessonDone(t);
  const nudge = t.page.locator("#today .backup-nudge");
  await nudge.waitFor();
  await Promise.all([t.page.waitForEvent("download"), nudge.getByRole("button", { name: "Back up now" }).click()]);
  await t.page.waitForFunction(() => !document.querySelector("#today .backup-nudge"));
  await t.page.reload({ waitUntil: "domcontentloaded" });
  await t.page.waitForSelector("#today .hero h1");
  assert.strictEqual(await t.page.locator("#today .backup-nudge").count(), 0);
});

scenario("backup", "Later puts the suggestion off for a few days", async (t) => {
  await enterApp(t);
  await oneLessonDone(t);
  await t.page.locator("#today .backup-nudge").getByRole("button", { name: "Later" }).click();
  await t.page.waitForFunction(() => !document.querySelector("#today .backup-nudge"));
  await t.page.reload({ waitUntil: "domcontentloaded" });
  await t.page.waitForSelector("#today .hero h1");
  assert.strictEqual(await t.page.locator("#today .backup-nudge").count(), 0);
});

// ---------------------------------------------------------------- group: place (the placement test)

const P = "#place";
const PLACE_MODULE = (t) => t.base + "js/placement.js";
// the questions as the site itself holds them, so a test can answer the way a learner who knows (or does not know) would
const getBank = (t) => t.page.evaluate(async (u) => (await import(u)).Placement.BANK.map((q) => ({ id: q.id, tier: q.tier, right: q.o[q.a] })), PLACE_MODULE(t));

async function openPlacement(t) {
  await t.page.locator("#today .place-card").getByRole("button", { name: "Take the placement test" }).click();
  await t.page.waitForSelector(P + " h1");
}
async function startTest(t) {
  await openPlacement(t);
  await t.page.locator(P).getByRole("button", { name: "Start the test" }).click();
  await t.page.waitForSelector(P + " fieldset.pq");
}
// answers every question until the result shows; how(q, n) says "right", "wrong" or "idk". Returns how many were answered.
async function answerTest(t, how) {
  const bank = await getBank(t);
  const box = t.page.locator(P);
  for (let n = 0; n < 30; n++) {
    if (await box.locator(".place-result").count()) return n;
    const fs = box.locator("fieldset.pq");
    await fs.waitFor();
    const id = await fs.getAttribute("data-qid");
    const q = bank.find((b) => b.id === id);
    const mode = how(q, n);
    if (mode === "idk") await box.getByLabel("I don't know", { exact: true }).check();
    else {
      const texts = await box.locator("label.popt:not(.idk) .popt-t").allInnerTexts();
      const pick = mode === "right" ? q.right : texts.find((x) => x !== q.right);
      await box.getByLabel(pick, { exact: true }).check();
    }
    await box.getByRole("button", { name: "Next" }).click();
  }
  throw new Error("the test did not finish in 30 questions");
}
const placed = async (page) => (await saved(page) || {}).placed || null;

scenario("place", "Today offers the placement test to a new learner, and stops offering it once there is progress", async (t) => {
  await enterApp(t);
  const card = t.page.locator("#today .place-card");
  assert.strictEqual(await card.count(), 1);
  assert.match(await card.innerText(), /10 minutes/);
  await oneLessonDone(t);
  assert.strictEqual(await t.page.locator("#today .place-card").count(), 0);
});

scenario("place", "the test introduces itself, can be left, and saves nothing until it is finished", async (t) => {
  await enterApp(t);
  await openPlacement(t);
  const text = await t.page.locator(P).innerText();
  assert.match(text, /Placement test/);
  assert.match(text, /about 10 minutes/i);
  assert.match(text, /up to 24 questions/i);
  assert.match(text, /I don't know/);
  assert.match(text, /estimate/i);
  assert.doesNotMatch(text, /Claude|Anthropic|\bAI\b|your account|synced|sign in/i);
  await t.page.locator(P).getByRole("button", { name: "Not now" }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  assert.strictEqual(await saved(t.page), null, "nothing is stored by looking at the test");

  await startTest(t);
  await answerOne(t, "idk");
  await answerOne(t, "idk");
  await t.page.locator(P).getByRole("button", { name: "Leave the test" }).click();
  const dialog = t.page.getByRole("alertdialog");
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /not saved/i);
  await dialog.getByRole("button", { name: "Keep going" }).click();
  assert.strictEqual(await t.page.locator(P + " fieldset.pq").count(), 1, "still on a question");
  await t.page.locator(P).getByRole("button", { name: "Leave the test" }).click();
  await t.page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  assert.strictEqual(await saved(t.page), null, "leaving early stores nothing");
});

async function answerOne(t, mode) {
  const box = t.page.locator(P);
  if (mode === "idk") await box.getByLabel("I don't know", { exact: true }).check();
  else await box.locator("label.popt:not(.idk) input").first().check();
  await box.getByRole("button", { name: "Next" }).click();
}

scenario("place", "Next waits for an answer, and the number keys choose: 1 to 4 for the answers, 5 for I don't know", async (t) => {
  await enterApp(t);
  await startTest(t);
  const next = t.page.locator(P).getByRole("button", { name: "Next" });
  assert.strictEqual(await next.isDisabled(), true);
  await t.page.keyboard.press("2");
  const radios = t.page.locator(P + " fieldset.pq input[type=radio]");
  assert.strictEqual(await radios.count(), 5);
  assert.strictEqual(await radios.nth(1).isChecked(), true);
  assert.strictEqual(await next.isDisabled(), false);
  await t.page.keyboard.press("5");
  assert.strictEqual(await radios.nth(4).isChecked(), true);
  assert.strictEqual(await radios.nth(1).isChecked(), false);
  assert.match(await radios.nth(4).locator("xpath=..").innerText(), /I don't know/);
});

scenario("place", "knowing everything: 24 questions, level C1, start at Unit 11, and the path shows it", async (t) => {
  await enterApp(t);
  await startTest(t);
  const n = await answerTest(t, () => "right");
  assert.strictEqual(n, 24);
  const box = t.page.locator(P);
  assert.match(await box.locator("h1").innerText(), /Estimated level: C1/);
  assert.match(await box.locator(".place-start").innerText(), /Unit 11/);
  assert.match(await box.innerText(), /estimate/i);
  assert.doesNotMatch(await box.innerText(), /Claude|Anthropic|\bAI\b|your account|synced|sign in/i);
  const p = await placed(t.page);
  assert.deepStrictEqual({ passed: p.passed, unit: p.unit, scores: p.scores }, { passed: 6, unit: 11, scores: [4, 4, 4, 4, 4, 4] });
  assert.ok(p.at > 0);
  await box.getByRole("button", { name: "See your path" }).click();
  await t.page.waitForSelector("#path:not([hidden]) .unit.open");
  assert.match(await t.page.locator("#path .unit.open").innerText(), /Everyday and social English/);
  assert.match(await t.page.locator("#path .unit.open .unit-chip").innerText(), /Your start/);
  assert.match(await t.page.locator("#path .place-note").innerText(), /C1/);
  await t.page.locator("#tab-today").click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  assert.match(await t.page.locator("#today .prow").first().innerText(), /Unit 11/);
  assert.strictEqual(await t.page.locator("#today .place-card").count(), 0, "the offer is gone once placed");
  assert.deepStrictEqual(t.external, []);
});

scenario("place", "knowing nothing: it stops after four questions, says so kindly, and starts at Unit 1", async (t) => {
  await enterApp(t);
  await startTest(t);
  const n = await answerTest(t, () => "idk");
  assert.strictEqual(n, 4);
  const box = t.page.locator(P);
  assert.match(await box.locator("h1").innerText(), /below B1/i);
  const text = await box.innerText();
  assert.match(text, /stopped after 4 questions/i);
  assert.match(await box.locator(".place-start").innerText(), /Unit 1\b/);
  assert.match(text, /starts a little higher|stretch/i);
  const p = await placed(t.page);
  assert.deepStrictEqual({ passed: p.passed, unit: p.unit }, { passed: 0, unit: 1 });
  // the mistakes, with the answer and the reason
  const missed = box.locator("details.place-missed");
  assert.match(await missed.locator("summary").innerText(), /\(4\)/);
  await missed.locator("summary").click();
  assert.strictEqual(await missed.locator("li").count(), 4);
  const first = await missed.locator("li").first().innerText();
  assert.match(first, /You chose: I don't know/);
  assert.match(first, /Answer: /);
});

scenario("place", "a middle learner is placed at B2 and Unit 7 without anything being marked done", async (t) => {
  await enterApp(t);
  await startTest(t);
  const n = await answerTest(t, (q) => (q.tier <= 3 ? "right" : "wrong"));
  assert.strictEqual(n, 16, "right on three levels, then none right on level 4");
  const box = t.page.locator(P);
  assert.match(await box.locator("h1").innerText(), /Estimated level: B2\b/);
  assert.match(await box.locator(".place-start").innerText(), /Unit 7/);
  const s = await saved(t.page);
  assert.strictEqual(s.placed.unit, 7);
  assert.deepStrictEqual(Object.keys(s.lessons), [], "no lesson is marked done by a test");
  assert.deepStrictEqual(s.placed.scores, [4, 4, 4, 0]);
  await box.getByRole("button", { name: /^Start Unit 7/ }).click();
  await t.page.waitForSelector("#lesson .lbar");
  await t.page.locator("#lesson").getByRole("button", { name: "Leave the lesson" }).click();
  await t.page.waitForSelector("#path:not([hidden]) .unit.open");
  // earlier units stay open to the learner
  await t.page.locator("#path .unit-head").first().click();
  assert.strictEqual(await t.page.locator("#path .lesson.done").count(), 0);
  await t.page.locator("#path .unit.open .lesson").first().click();
  await t.page.waitForSelector("#lesson .lbar");
});

scenario("place", "Settings shows the result and a retake; a retake that is not finished changes nothing", async (t) => {
  await enterApp(t);
  await startTest(t);
  await answerTest(t, (q) => (q.tier <= 3 ? "right" : "wrong"));
  await t.page.locator(P).getByRole("button", { name: "See your path" }).click();
  await t.page.locator("#tab-today").click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  await openSettings(t.page);
  const box = t.page.locator("#today .place-settings");
  assert.match(await box.innerText(), /B2/);
  assert.match(await box.innerText(), /Unit 7/);
  const before = await placed(t.page);
  await box.getByRole("button", { name: "Retake the test" }).click();
  await t.page.locator(P).getByRole("button", { name: "Start the test" }).click();
  await answerOne(t, "idk");
  await t.page.locator(P).getByRole("button", { name: "Leave the test" }).click();
  await t.page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  assert.deepStrictEqual(await placed(t.page), before, "the old result stands");
  await openSettings(t.page);
  await t.page.locator("#today .place-settings").getByRole("button", { name: "Retake the test" }).click();
  await t.page.locator(P).getByRole("button", { name: "Start the test" }).click();
  await answerTest(t, () => "right");
  assert.strictEqual((await placed(t.page)).passed, 6, "a finished retake replaces it");
});

scenario("place", "the path offers the test before the learner is placed, and states the result afterwards; both survive a reload", async (t) => {
  await enterApp(t);
  await t.page.locator("#tab-path").click();
  await t.page.waitForSelector("#path:not([hidden]) h1");
  const note = t.page.locator("#path .place-note");
  assert.match(await note.innerText(), /Not sure where to start/);
  await note.getByRole("button", { name: "Take the placement test" }).click();
  await t.page.locator(P).getByRole("button", { name: "Start the test" }).click();
  await answerTest(t, (q) => (q.tier <= 2 ? "right" : "wrong"));
  assert.match(await t.page.locator(P + " h1").innerText(), /B1\+/);
  await t.page.locator(P).getByRole("button", { name: "See your path" }).click();
  await t.page.waitForSelector("#path:not([hidden]) .unit.open");
  assert.match(await t.page.locator("#path .unit.open .unit-head").innerText(), /Give feedback and coach/);
  assert.match(await t.page.locator("#path .place-note").innerText(), /B1\+.*Unit 4/s);
  await reenter(t);
  await t.page.locator("#tab-path").click();
  await t.page.waitForSelector("#path:not([hidden]) .place-note");
  assert.match(await t.page.locator("#path .place-note").innerText(), /B1\+.*Unit 4/s);
});

scenario("place", "the test works from the keyboard alone: digits choose, Enter goes on, Esc leaves (and asks first when answers would be lost)", async (t) => {
  await enterApp(t);
  await openPlacement(t);
  await t.page.keyboard.press("Escape");
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  await startTest(t);
  const count = () => t.page.locator(P + " .lcount").innerText();
  assert.strictEqual(await count(), "1/24");
  await t.page.keyboard.press("Enter");
  assert.strictEqual(await count(), "1/24", "Enter with nothing chosen does nothing");
  await t.page.keyboard.press("3");
  await t.page.keyboard.press("Enter");
  await t.page.waitForFunction(() => document.querySelector("#place .lcount").textContent === "2/24");
  await t.page.keyboard.press("Escape");
  const dialog = t.page.getByRole("alertdialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: "Keep going" }).click();
  assert.strictEqual(await count(), "2/24", "still in the test");
  await t.page.keyboard.press("Escape");
  await t.page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  assert.strictEqual(await saved(t.page), null, "nothing was saved");
});

scenario("place", "the path shows the learner's start unit on screen, and a new learner still starts at the top", async (t) => {
  await enterApp(t);
  await t.page.locator("#tab-path").click();
  await t.page.waitForSelector("#path:not([hidden]) .unit.open");
  assert.strictEqual(await t.page.evaluate(() => Math.round(window.scrollY)), 0, "a new learner sees the top of the path");
  await t.page.locator("#tab-today").click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  await openPlacement(t);
  await t.page.locator(P).getByRole("button", { name: "Start the test" }).click();
  await answerTest(t, (q) => (q.tier <= 3 ? "right" : "wrong"));
  await t.page.locator(P).getByRole("button", { name: "See your path" }).click();
  await t.page.waitForSelector("#path:not([hidden]) .unit.open .unit-chip");
  await t.page.waitForFunction(() => {
    const r = document.querySelector("#path .unit.open .unit-head").getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
  }, null, { timeout: 4000 });
  assert.match(await t.page.locator("#path .unit.open .unit-chip").innerText(), /Your start/);
});

scenario("place", "the home page offers the placement test in three places, each a real link that opens it", async (t) => {
  await t.page.goto(t.base + ENTRY, { waitUntil: "domcontentloaded" });
  const links = t.page.locator('#landing a[href="#placement"]');
  assert.strictEqual(await links.count(), 3, "the hero, the closing section and the footer each link to the test");
  assert.match(await t.page.locator("#lx-top .lp-place").innerText(), /placement test/i);
  await t.page.locator('#lx-top a[href="#placement"]').click();
  await t.page.waitForSelector("html.mode-learn");
  await t.page.waitForSelector(P + ":not([hidden]) h1");
  assert.strictEqual((await t.page.locator(P + " h1").innerText()).trim(), "Placement test");
  assert.strictEqual(await t.page.evaluate(() => location.hash), "", "the address is cleaned, so a reload does not restart the test");
  await t.page.locator(P).getByRole("button", { name: "Not now" }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
});

scenario("place", "a link ending in #placement opens the test from a fresh page, from the open app and from the open home page", async (t) => {
  await t.page.goto(t.base + ENTRY + "#placement", { waitUntil: "domcontentloaded" });
  await t.page.waitForSelector("html.mode-learn");
  await t.page.waitForSelector(P + ":not([hidden]) h1");
  assert.strictEqual(await t.page.evaluate(() => location.hash), "");
  await t.page.locator(P).getByRole("button", { name: "Not now" }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  // pasted into the tab where the app is already open: only the fragment changes, so the page does not reload
  await t.page.evaluate(() => { location.hash = "#placement"; });
  await t.page.waitForSelector(P + ":not([hidden]) h1");
  await t.page.locator(P).getByRole("button", { name: "Not now" }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  // pasted into the tab where the home page is showing
  await t.page.evaluate(() => window.dispatchEvent(new CustomEvent("cz-home")));
  await t.page.waitForSelector("html.mode-home");
  await t.page.evaluate(() => { location.hash = "#placement"; });
  await t.page.waitForSelector("html.mode-learn");
  await t.page.waitForSelector(P + ":not([hidden]) h1");
});

scenario("place", "the link never restarts a test that is already under way", async (t) => {
  await t.page.goto(t.base + ENTRY + "#placement", { waitUntil: "domcontentloaded" });
  await t.page.waitForSelector(P + ":not([hidden]) h1");
  await t.page.locator(P).getByRole("button", { name: "Start the test" }).click();
  await t.page.waitForSelector(P + " fieldset.pq");
  await t.page.locator(P + " .popt").first().click();
  await t.page.locator(P).getByRole("button", { name: "Next" }).click();
  await t.page.waitForFunction((sel) => /^2\b/.test(document.querySelector(sel).textContent.trim()), P + " .lcount");
  await t.page.evaluate(() => { location.hash = "#placement"; });
  await t.page.waitForTimeout(300);
  assert.match((await t.page.locator(P + " .lcount").innerText()).trim(), /^2\b/, "still on question 2");
});

// ---------------------------------------------------------------- group: c1 (the C1 grammar units at the end of the path)

scenario("c1", "the path lists the three C1 units, marks them C1, and a C1 grammar lesson can be finished", async (t) => {
  await enterApp(t);
  await t.page.locator("#tab-path").click();
  await t.page.waitForSelector("#path .unit-head");
  const heads = t.page.locator("#path .unit-head");
  assert.strictEqual(await heads.count(), 15, "fifteen units on the path");
  assert.match(await t.page.locator("#path .lede").innerText(), /done of 120\./, "the path counts 120 lessons");
  for (const i of [12, 13, 14]) assert.match(await heads.nth(i).innerText(), /\bC1\b/, "unit " + (i + 1) + " is marked C1");
  assert.doesNotMatch(await heads.nth(11).innerText(), /\bC1\b/, "unit 12 is not marked");
  await heads.nth(12).click();
  const rows = t.page.locator("#path .unit.open .lesson");
  assert.strictEqual(await rows.count(), 8, "seven lessons and a checkpoint");
  assert.match(await rows.nth(0).innerText(), /Grammar · 8 min/);
  assert.match(await rows.nth(7).innerText(), /Checkpoint/);
  await rows.nth(0).click();
  await t.page.waitForSelector("#lesson .lbar");
  await finishLesson(t.page);
  assert.match(await t.page.locator("#lesson .done").innerText(), /Lesson complete/);
  assert.deepStrictEqual(Object.keys((await saved(t.page)).lessons), ["u13-g1"]);
});

scenario("c1", "the checkpoint of a C1 unit draws on the unit's own grammar", async (t) => {
  await enterApp(t);
  await t.page.locator("#tab-path").click();
  await t.page.waitForSelector("#path .unit-head");
  await t.page.locator("#path .unit-head").nth(13).click();
  await t.page.locator("#path .unit.open .lesson").nth(7).click();
  await t.page.waitForSelector("#lesson .lbar");
  const total = Number((await t.page.locator("#lesson .lcount").innerText()).split("/")[1]);
  assert.strictEqual(total, 8, "eight questions, all from the unit's grammar");
  await finishLesson(t.page);
  assert.deepStrictEqual(Object.keys((await saved(t.page)).lessons), ["u14-check"]);
});

// ---------------------------------------------------------------- group: shadow (real speakers)

// the real audio is not played in the test browser: play() is recorded, so the test sees which range and speed was asked for
async function recordPlays(t) {
  await t.page.addInitScript(() => {
    window.__plays = [];
    HTMLMediaElement.prototype.play = function () { window.__plays.push({ t: Math.round(this.currentTime * 100) / 100, r: this.playbackRate, src: this.src.split("/").pop() }); return Promise.resolve(); };
    HTMLMediaElement.prototype.pause = function () {};
    // the test browser has no MP3 decoder, so seeking is faked: remember the time that was asked for
    Object.defineProperty(HTMLMediaElement.prototype, "currentTime", {
      get() { return this._t || 0; },
      set(v) { this._t = v; setTimeout(() => this.dispatchEvent(new Event("seeked")), 0); },
    });
  });
}
const plays = (t) => t.page.evaluate(() => window.__plays);

scenario("shadow", "Speak offers real speakers, and a clip shows its credit and licence before anything else", async (t) => {
  await recordPlays(t);
  await openSpeak(t);
  await t.page.waitForSelector("#speak .shd-card");
  assert.strictEqual(await t.page.locator("#speak .shd-card").count(), 3);
  await t.page.locator("#speak .shd-card", { hasText: "Brooklyn Bridge" }).click();
  await t.page.waitForSelector("#speak .shd-credit");
  const credit = await t.page.locator("#speak .shd-credit").innerText();
  assert.match(credit, /Voice of America/);
  assert.match(credit, /Original source/);
  const href = await t.page.locator("#speak .shd-credit a").first().getAttribute("href");
  assert.match(href, /^https:\/\/learningenglish\.voanews\.com\//);
  assert.strictEqual(await t.page.locator("#speak .shd-player audio").count(), 1);
  assert.match(await t.page.locator("#speak .shd-steps .on").innerText(), /Listen/);
});

scenario("shadow", "a clip: gist, study, shadow a sentence at a chosen speed, record, test, and the day is counted", async (t) => {
  await recordPlays(t);
  await openSpeak(t);
  await t.page.waitForSelector("#speak .shd-card");
  await t.page.locator("#speak .shd-card", { hasText: "Brooklyn Bridge" }).click();
  await t.page.waitForSelector("#speak .shd-player");
  assert.strictEqual(await t.page.locator("#speak .shd-gist").count(), 0, "the gist stays hidden until asked for");
  await t.page.getByRole("button", { name: /Show the gist/ }).click();
  assert.match(await t.page.locator("#speak .shd-gist").innerText(), /Roebling/);
  await t.page.getByRole("button", { name: /Next: study/ }).click();
  assert(await t.page.locator("#speak .shd-phrases li").count() >= 4, "key phrases");
  assert.strictEqual(await t.page.locator("#speak .shd-line").count(), 5, "every sentence is on the screen");
  await t.page.locator("#speak .shd-line").nth(1).click();
  await t.page.waitForTimeout(900);
  let p = await plays(t);
  assert(p.length >= 1 && p[p.length - 1].src === "voa-bridge.mp3", "the clip's own audio was played");
  assert(Math.abs(p[p.length - 1].t - 10.21) < 0.15, "sentence two starts at 10.36 s minus a breath: " + p[p.length - 1].t);
  await t.page.getByRole("button", { name: /Next: shadow/ }).click();
  assert.match(await t.page.locator("#speak .turn-no").innerText(), /Sentence 1 of 5/);
  await t.page.getByRole("button", { name: "0.85x" }).click();
  assert.strictEqual(await t.page.getByRole("button", { name: "0.85x" }).getAttribute("aria-pressed"), "true");
  await t.page.getByRole("button", { name: "Play sentence" }).click();
  await t.page.waitForTimeout(900);
  p = await plays(t);
  assert.strictEqual(p[p.length - 1].r, 0.85, "plays at the chosen speed");
  await t.page.getByRole("button", { name: /Hide the text/ }).click();
  assert.match(await t.page.locator("#speak .shd-sent").innerText(), /Text hidden/);
  const size = await recordSomething(t, "#speak");
  assert(size > 500, "the learner's recording was made: " + size);
  for (let i = 0; i < 4; i++) { await t.page.getByRole("button", { name: /^Next sentence/ }).click(); }
  assert.match(await t.page.locator("#speak .turn-no").innerText(), /Sentence 5 of 5/);
  await t.page.getByRole("button", { name: /Finish shadowing/ }).click();
  for (let q = 0; q < 5; q++) {
    await t.page.waitForSelector("#speak .ex-mc .opt");
    await t.page.locator("#speak .ex-mc .opt").first().click();
    await t.page.locator("#speak .ex-foot .btn.primary").click();
  }
  await t.page.waitForSelector("#speak .done");
  assert.match(await t.page.locator("#speak .done").innerText(), /Clip complete/);
  const s = await saved(t.page);
  assert.deepStrictEqual(Object.keys(s.shadow), ["voa-bridge"]);
  assert.strictEqual(Object.values(s.days)[0].sp, 1, "counted as speaking practice today");
  await t.page.getByRole("button", { name: "All clips" }).last().click();
  await t.page.waitForSelector("#speak .shd-card");
  assert.match(await t.page.locator("#speak .shd-card", { hasText: "Brooklyn Bridge" }).innerText(), /done/);
});

scenario("shadow", "echo mode waits for the learner, and leaving the screen stops the audio", async (t) => {
  await recordPlays(t);
  await openSpeak(t);
  await t.page.waitForSelector("#speak .shd-card");
  await t.page.locator("#speak .shd-card", { hasText: "Brooklyn Bridge" }).click();
  await t.page.getByRole("button", { name: /Show the gist/ }).click();
  await t.page.getByRole("button", { name: /Next: study/ }).click();
  await t.page.getByRole("button", { name: /Next: shadow/ }).click();
  await t.page.getByRole("button", { name: /Echo/ }).click();
  await t.page.getByRole("button", { name: "Play sentence" }).click();
  await t.page.waitForTimeout(400);
  assert.strictEqual((await plays(t)).length, 1);
  await t.page.locator("#tab-today").click();
  await t.page.waitForSelector("#today .hero h1");
  const n = (await plays(t)).length;
  await t.page.waitForTimeout(800);
  assert.strictEqual((await plays(t)).length, n, "nothing starts playing after leaving");
});

scenario("shadow", "no shadow screen mentions Claude, an AI service or an account", async (t) => {
  await openSpeak(t);
  await t.page.waitForSelector("#speak .shd-card");
  let text = await t.page.locator("#speak").innerText();
  await t.page.locator("#speak .shd-card").nth(2).click();
  await t.page.getByRole("button", { name: /Show the gist/ }).click();
  await t.page.getByRole("button", { name: /Next: study/ }).click();
  text += await t.page.locator("#speak").innerText();
  assert.doesNotMatch(text, /Claude|Anthropic|\bAI\b|your account|synced|sign in/i);
});

// ---------------------------------------------------------------- group: a11y (what a screen reader, a keyboard and a dark screen meet)
// A full axe-core audit is run by hand (it is not a dependency of the site); these scenarios hold the findings it made.

// a second visit in the same scenario: the browser tab remembers it was in the app, so forget that first
const reenter = async (t) => { await t.page.evaluate(() => sessionStorage.clear()); await enterApp(t); };

const oneH1 = async (t, where) => {
  const n = await t.page.locator("#app h1:visible").count();
  assert.strictEqual(n, 1, where + " has " + n + " level-one headings, wanted exactly 1");
};

// every visible button and link has a name, and when it has both a label and words on it the label contains the words
const nameProblems = (page) => page.evaluate(() => {
  const norm = (s) => " " + s.toLowerCase().replace(/[^\p{L}\p{N}−+]+/gu, " ").trim() + " ";
  const out = [];
  document.querySelectorAll("#app button, #app a[href], #app [role=button]").forEach((el) => {
    if (!el.getClientRects().length || getComputedStyle(el).visibility === "hidden") return;
    if (el.closest("details:not([open])") && !el.closest("summary")) return; // folded away, nobody meets it yet
    const label = (el.getAttribute("aria-label") || "").trim();
    const words = (el.innerText || "").trim();
    if (!label && !words) out.push("no name: " + el.outerHTML.slice(0, 90));
    else if (label && words && !norm(label).includes(norm(words))) out.push('"' + label + '" leaves out the words on it, "' + words + '"');
  });
  return out;
});

// the lowest contrast ratio of any text inside the selector, against the backgrounds really stacked behind it
const worstContrast = (page, selector) => page.evaluate((sel) => {
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = (css) => { g.clearRect(0, 0, 1, 1); g.fillStyle = css; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, gg, b]) => [r, gg, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (el) => {
    const stack = [];
    for (let n = el; n; n = n.parentElement) stack.unshift(rgba(getComputedStyle(n).backgroundColor));
    return stack.reduce((under, c) => under.map((v, i) => c[i] * c[3] + v * (1 - c[3])), [255, 255, 255]);
  };
  let worst = { ratio: 99, text: "" };
  for (const root of document.querySelectorAll(sel)) {
    for (const el of [root, ...root.querySelectorAll("*")]) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(" ");
      if (!own || !el.getClientRects().length) continue;
      const cs = getComputedStyle(el);
      const fg = rgba(cs.color), bg = behind(el);
      const mixed = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
      const [a, b] = [lum(mixed), lum(bg)];
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
      const need = large ? 3 : 4.5;
      if (ratio / need < worst.ratio / (worst.need || 1) || !worst.need) worst = { ratio, need, text: own.slice(0, 40) };
    }
  }
  return worst;
}, selector);

scenario("a11y", "the landing page has one main landmark between its header and footer", async (t) => {
  await t.page.goto(t.base + ENTRY, { waitUntil: "domcontentloaded" });
  assert.strictEqual(await t.page.locator("#landing main").count(), 1);
  assert.strictEqual(await t.page.locator("#landing main #lx-top").count(), 1, "the hero belongs inside main");
  assert.strictEqual(await t.page.locator("#landing main .lx-cta").count(), 1, "the last section belongs inside main");
  assert.strictEqual(await t.page.locator("#landing main header, #landing main footer").count(), 0);
});

scenario("a11y", "the tab bar says which screen is open with aria-current, and still looks different", async (t) => {
  await enterApp(t);
  assert.strictEqual(await t.page.locator(".tab[aria-selected]").count(), 0, "aria-selected belongs to role=tab, these are buttons");
  assert.strictEqual(await t.page.locator('.tab[aria-current="page"]').count(), 1);
  const look = (id) => t.page.evaluate((i) => { const s = getComputedStyle(document.getElementById("tab-" + i)); return s.color + "|" + s.backgroundColor; }, id);
  const before = await look("path");
  await t.page.locator("#tab-path").click();
  await t.page.waitForSelector('#tab-path[aria-current="page"]');
  assert.strictEqual(await t.page.locator('.tab[aria-current="page"]').count(), 1);
  assert.notStrictEqual(await look("path"), before, "the open tab should be highlighted");
  assert.notStrictEqual(await look("path"), await look("today"), "the open tab should differ from the others");
});

scenario("a11y", "every tab screen has exactly one level-one heading", async (t) => {
  await enterApp(t);
  for (const id of ["today", "path", "stories", "words", "speak"]) {
    await t.page.locator("#tab-" + id).click();
    await t.page.waitForSelector("#" + id + ":not([hidden]) h1");
    await oneH1(t, id);
  }
});

scenario("a11y", "a conversation, a story, a lesson and a review each have exactly one level-one heading", async (t) => {
  await openSpeak(t);
  await t.page.locator("#speak button.scene-card").first().click();
  await t.page.waitForSelector("#speak .scene-head");
  await oneH1(t, "a conversation");
  await reenter(t);
  await t.page.locator("#tab-stories").click();
  await t.page.locator("#stories button.scard").first().click();
  await t.page.waitForSelector("#story .st-title");
  await oneH1(t, "a story");
  await reenter(t);
  await t.page.locator("#today .prow").first().click();
  await t.page.waitForSelector("#lesson .lbar");
  await oneH1(t, "a lesson");
  await finishLesson(t.page);
  await oneH1(t, "the end of a lesson");
  await t.page.getByRole("button", { name: /^Back to/ }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  await t.page.locator("#today .prow").nth(1).click();
  await t.page.waitForSelector("#review .lbar");
  await oneH1(t, "a review");
});

scenario("a11y", "the progress bar in a lesson and in a review has a name and a value", async (t) => {
  await enterApp(t);
  await t.page.locator("#today .prow").first().click();
  await t.page.waitForSelector("#lesson .lbar");
  const bar = t.page.locator('#lesson [role="progressbar"]');
  assert.strictEqual(await bar.count(), 1);
  assert.match(await bar.getAttribute("aria-label"), /progress/i);
  await finishLesson(t.page);
  await t.page.getByRole("button", { name: /^Back to/ }).click();
  await t.page.waitForSelector("#today:not([hidden]) .hero h1");
  await t.page.locator("#today .prow").nth(1).click();
  await t.page.waitForSelector("#review .lbar");
  const rbar = t.page.locator('#review [role="progressbar"]');
  assert.strictEqual(await rbar.count(), 1, "the review bar is a progress bar too");
  assert.match(await rbar.getAttribute("aria-label"), /progress/i);
  assert.ok((await rbar.getAttribute("aria-valuemax")) && (await rbar.getAttribute("aria-valuenow")) !== null);
});

scenario("a11y", "the placement test has one level-one heading on each step, a name for each question and a label on every answer", async (t) => {
  await enterApp(t);
  await t.page.locator("#today .place-card").getByRole("button", { name: "Take the placement test" }).click();
  await t.page.waitForSelector("#place h1");
  await oneH1(t, "the placement intro");
  assert.deepStrictEqual(await nameProblems(t.page), []);
  await t.page.locator("#place").getByRole("button", { name: "Start the test" }).click();
  await t.page.waitForSelector("#place fieldset.pq");
  await oneH1(t, "a placement question");
  const bar = t.page.locator('#place [role="progressbar"]');
  assert.strictEqual(await bar.count(), 1);
  assert.match(await bar.getAttribute("aria-label"), /progress/i);
  assert.ok((await bar.getAttribute("aria-valuemax")) && (await bar.getAttribute("aria-valuenow")) !== null);
  assert.ok((await t.page.locator("#place fieldset.pq legend").innerText()).trim().length > 5, "the question names its group");
  const unlabelled = await t.page.evaluate(() => [...document.querySelectorAll("#place input[type=radio]")].filter((r) => !(r.labels && r.labels.length === 1 && r.labels[0].innerText.trim())).length);
  assert.strictEqual(unlabelled, 0, "every answer has a label");
  assert.deepStrictEqual(await nameProblems(t.page), []);
  await answerTest(t, () => "idk");
  await oneH1(t, "the placement result");
  assert.deepStrictEqual(await nameProblems(t.page), []);
});

scenario("a11y", "on a phone every button has a name, and a label never drops the words written on the button", async (t) => {
  await enterApp(t);
  const all = [];
  const visit = async (where) => { for (const p of await nameProblems(t.page)) all.push(where + ": " + p); };
  for (const id of ["today", "path", "stories", "words", "speak"]) {
    await t.page.locator("#tab-" + id).click();
    await t.page.waitForSelector("#" + id + ":not([hidden]) h1");
    await visit(id);
  }
  await t.page.locator("#tab-stories").click();
  await t.page.locator("#stories button.scard").first().click();
  await t.page.waitForSelector("#story .st-title");
  await visit("story");
  assert.strictEqual(await t.page.getByRole("button", { name: /Listen/ }).count() >= 1, true, "the Listen button keeps a name on a phone");
  await reenter(t);
  await t.page.locator("#today .prow").first().click();
  await t.page.waitForSelector("#lesson .lbar");
  for (let i = 0; i < 4; i++) {
    await visit("lesson step " + (i + 1));
    const next = t.page.locator("#lesson .ex-foot .btn.primary, #lesson .wcard.big ~ .ex-foot .btn.primary");
    if (!(await next.count())) break;
    await next.first().click();
  }
  const found = [...new Set(all)];
  assert.ok(!found.length, "name problems: " + found.join(" ;; "));
});

scenario("a11y", "in dark mode small text stays readable (4.5:1) on the tinted boxes", async (t) => {
  await t.page.emulateMedia({ colorScheme: "dark" });
  await enterApp(t);
  await t.page.locator("#tab-path").click();
  await t.page.waitForSelector("#path .lesson.current .ltag");
  const row = await worstContrast(t.page, "#path .lesson.current");
  assert.ok(row.ratio >= row.need, "the lesson you are on: " + row.ratio.toFixed(2) + ":1 for '" + row.text + "'");
  await t.page.locator("#tab-speak").click();
  await t.page.locator("#speak button.scene-card").first().click();
  await t.page.getByRole("button", { name: /Show a model answer/ }).click();
  await t.page.waitForSelector("#speak .model-box");
  const box = await worstContrast(t.page, "#speak .model-box");
  assert.ok(box.ratio >= box.need, "the model answer box: " + box.ratio.toFixed(2) + ":1 for '" + box.text + "'");
  await t.page.locator("#tab-today").click();
  await t.page.waitForSelector("#today .place-card");
  const offer = await worstContrast(t.page, "#today .place-card");
  assert.ok(offer.ratio >= offer.need, "the placement offer: " + offer.ratio.toFixed(2) + ":1 for '" + offer.text + "'");
  await t.page.locator("#today .place-card").getByRole("button", { name: "Take the placement test" }).click();
  await t.page.locator("#place").getByRole("button", { name: "Start the test" }).click();
  await answerTest(t, () => "idk");
  const res = await worstContrast(t.page, "#place");
  assert.ok(res.ratio >= res.need, "the placement result: " + res.ratio.toFixed(2) + ":1 for '" + res.text + "'");
}, { desktop: true });

// ---------------------------------------------------------------- runner

async function main() {
  const server = await startServer(ROOT);
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const failures = [];
  const picked = scenarios.filter((s) => GROUPS.includes("all") || GROUPS.includes(s.group));
  for (const s of picked) {
    const ctx = await browser.newContext(
      s.opts.desktop
        ? { viewport: { width: 1280, height: 800 } }
        : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    );
    ctx.setDefaultTimeout(10000);
    const page = await ctx.newPage();
    const errors = [], external = [], requests = [];
    page.on("pageerror", (e) => errors.push("page error: " + e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
    ctx.on("request", (r) => requests.push(r.url()));
    await ctx.route((u) => !u.href.startsWith(server.origin), (r) => { external.push(r.request().url()); r.abort(); });
    const t = { page, ctx, base: server.base, origin: server.origin, server, errors, external, requests };
    try {
      await s.fn(t);
      const real = errors.filter((e) => !(BASELINE && /ERR_FAILED/.test(e)));
      assert.deepStrictEqual(real, [], "the page reported errors");
      console.log("PASS  [" + s.group + "] " + s.name);
    } catch (err) {
      failures.push(s.name);
      console.log("FAIL  [" + s.group + "] " + s.name + "\n      " + String(err.message).split("\n")[0].slice(0, 700));
    }
    await ctx.close();
  }
  await browser.close();
  await server.close();
  console.log("\n" + (picked.length - failures.length) + " of " + picked.length + " scenarios passed" + (BASELINE ? " (baseline: " + ENTRY + ")" : ""));
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
