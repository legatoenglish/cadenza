import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = ['index.html', '404.html', 'privacy.html', 'credits.html'];

const PUBLIC = ['index.html', 'privacy.html', 'credits.html'];
const HIDDEN = ['404.html', 'phone-test/index.html', 'prototype/index.v9.html'];
const SITE = 'https://legatoenglish.github.io/cadenza/';
const attr = (html, name, key) => { const m = html.match(new RegExp('<meta\\s+' + name + '="' + key + '"\\s+content="([^"]*)"', 'i')); return m ? m[1] : null; };
const robots = (html) => attr(html, 'name', 'robots') || '';
// Width and height of a baseline or progressive JPEG, read from its first "start of frame" segment.
function jpegSize(b) {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

test('every page exists, has a title and says its language', () => {
  for (const p of PAGES) {
    assert.ok(fs.existsSync(path.join(root, p)), p + ' is missing');
    const html = read(p);
    assert.match(html, /<title>[^<]+<\/title>/, p + ' has no title');
    assert.match(html, /<html lang="en"/, p + ' has no language');
  }
});

test('the public pages can be found in search; the 404 page and the developer pages cannot', () => {
  for (const p of PUBLIC) assert.doesNotMatch(robots(read(p)), /noindex|none/i, p + ' is still hidden from search');
  for (const p of HIDDEN) assert.match(robots(read(p)), /noindex/i, p + ' must stay out of search');
});

test('the home page title and description say what the course is, truthfully', () => {
  const html = read('index.html');
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const desc = attr(html, 'name', 'description') || '';
  assert.match(title, /^Cadenza\b/, 'the title starts with the name');
  assert.match(title, /English/);
  assert.ok(title.length <= 60, 'title is ' + title.length + ' characters');
  assert.ok(desc.length >= 80 && desc.length <= 160, 'description is ' + desc.length + ' characters');
  for (const word of [/free/i, /American English/, /B2/, /C1/, /placement test/i, /no sign-up/i, /no tracking/i]) assert.match(desc, word);
  assert.doesNotMatch(title + ' ' + desc, /Claude|Anthropic|\bAI\b/, 'the site works without any AI service and says nothing of one');
});

test('each public page names its own address and has its own description', () => {
  const seen = new Set();
  for (const p of PUBLIC) {
    const html = read(p);
    const want = SITE + (p === 'index.html' ? '' : p);
    const m = html.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(m, p + ' has no canonical address');
    assert.equal(m[1], want, p + ' canonical');
    const d = attr(html, 'name', 'description');
    assert.ok(d && d.length >= 40 && d.length <= 160, p + ' needs a description of 40 to 160 characters');
    assert.ok(!seen.has(d), p + ' repeats another page\'s description');
    seen.add(d);
  }
});

test('sharing the home page link shows a card with a real 1200 by 630 picture', () => {
  const html = read('index.html');
  const og = (k) => attr(html, 'property', k);
  assert.equal(og('og:type'), 'website');
  assert.equal(og('og:site_name'), 'Cadenza');
  assert.equal(og('og:locale'), 'en_US');
  assert.equal(og('og:url'), SITE);
  assert.equal(og('og:title'), html.match(/<title>([^<]+)<\/title>/)[1]);
  assert.equal(og('og:description'), attr(html, 'name', 'description'));
  assert.equal(og('og:image'), SITE + 'social/og.jpg');
  assert.equal(og('og:image:type'), 'image/jpeg');
  assert.equal(og('og:image:width'), '1200');
  assert.equal(og('og:image:height'), '630');
  assert.ok((og('og:image:alt') || '').length >= 20, 'the picture needs a real description for people who cannot see it');
  assert.equal(attr(html, 'name', 'twitter:card'), 'summary_large_image');
  const file = path.join(root, 'social', 'og.jpg');
  assert.ok(fs.existsSync(file), 'social/og.jpg is missing');
  const img = fs.readFileSync(file);
  assert.equal(img.subarray(0, 3).toString('hex'), 'ffd8ff', 'not a JPEG');
  assert.deepEqual(jpegSize(img), { w: 1200, h: 630 });
  assert.ok(img.length <= 300 * 1024, 'the picture is ' + Math.round(img.length / 1024) + ' KB; chat apps drop preview pictures over about 300 KB');
});

test('the pronunciation data licence travels with the site, in full', () => {
  const credits = read('credits.html');
  assert.match(credits, /href="licenses\/LICENSE-cmudict\.txt"/, 'credits must link the licence');
  const file = path.join(root, 'licenses', 'LICENSE-cmudict.txt');
  assert.ok(fs.existsSync(file), 'licenses/LICENSE-cmudict.txt is missing');
  const text = fs.readFileSync(file, 'utf8');
  for (const part of [/Copyright \(C\) 1993-2015 Carnegie Mellon University/, /Redistribution and use in source and binary forms/, /must reproduce the above copyright/, /THIS SOFTWARE IS PROVIDED BY CARNEGIE MELLON UNIVERSITY/, /EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE/]) assert.match(text, part);
});

test('every local link and file reference on the public pages leads to a file that exists', () => {
  const missing = [];
  for (const p of PUBLIC) {
    for (const m of read(p).matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const u = m[1];
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u)) continue;
      const file = u.split('#')[0].split('?')[0];
      if (file && !fs.existsSync(path.join(root, file))) missing.push(p + ' -> ' + u);
    }
  }
  assert.deepEqual(missing, []);
});

test('nothing is loaded from another site: no scripts, styles, fonts, images or requests', () => {
  const files = [...PAGES, ...fs.readdirSync(path.join(root, 'css')).map((f) => 'css/' + f), ...fs.readdirSync(path.join(root, 'js')).map((f) => 'js/' + f)];
  const problems = [];
  for (const f of files) {
    if (!fs.existsSync(path.join(root, f))) continue;
    const text = read(f);
    for (const m of text.matchAll(/<(?:script|img|iframe|source|audio|video|embed)\b[^>]*\bsrc=["'](https?:)?\/\//gi)) problems.push(f + ': ' + m[0].slice(0, 60));
    for (const m of text.matchAll(/<link\b[^>]*\bhref=["'](?:https?:)?\/\/[^>]*>/gi)) {
      if (/\brel="canonical"/i.test(m[0]) && m[0].includes('href="' + SITE)) continue; // a hint for search engines about this site's own address; browsers never fetch it
      problems.push(f + ': ' + m[0].slice(0, 80));
    }
    for (const m of text.matchAll(/@import[^;]*(?:https?:)?\/\//gi)) problems.push(f + ': ' + m[0].slice(0, 60));
    for (const m of text.matchAll(/url\(\s*["']?(?:https?:)?\/\/[^)]*\)/gi)) problems.push(f + ': ' + m[0].slice(0, 60));
    for (const m of text.matchAll(/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts)\s*\(\s*["'`]https?:/g)) problems.push(f + ': ' + m[0].slice(0, 60));
    for (const m of text.matchAll(/\bnew\s+(?:Image|Audio)\s*\(\s*["'`]https?:/g)) problems.push(f + ': ' + m[0].slice(0, 60));
  }
  assert.deepEqual(problems, []);
});

test('links to other sites are plain links the learner chooses to follow', () => {
  const allowed = /^https:\/\/(?:en\.wiktionary\.org|github\.com\/legatoenglish\/cadenza|github\.com\/cmusphinx\/cmudict|en\.wikisource\.org|openfontlicense\.org|docs\.github\.com\/en\/site-policy\/privacy-policies\/)/;
  const found = [];
  for (const p of PAGES) for (const m of read(p).matchAll(/<a\b[^>]*\bhref="(https?:[^"]+)"/g)) found.push([p, m[1]]);
  for (const [p, href] of found) assert.match(href, allowed, p + ' links to ' + href);
});

test('the site has no cookies, analytics or tracking code', () => {
  const words = /document\.cookie|gtag\(|googletagmanager|google-analytics|plausible|matomo|hotjar|mixpanel|segment\.com|fbq\(|clarity\.ms/i;
  const files = [...PAGES, ...fs.readdirSync(path.join(root, 'js')).map((f) => 'js/' + f)];
  for (const f of files) if (fs.existsSync(path.join(root, f))) assert.doesNotMatch(read(f), words, f);
});

test('the numbers and unit names on the home page and in the README match the course', async () => {
  const { COURSE } = await import('../../js/course.js');
  const { STORIES } = await import('../../js/stories.js');
  const html = read('index.html');
  const stat = (label) => { const m = html.match(new RegExp('<b>(\\d+)</b><span>' + label + '</span>')); return m ? Number(m[1]) : null; };
  assert.equal(stat('units'), COURSE.units.length, 'units in the hero');
  assert.equal(stat('lessons'), COURSE.units.reduce((n, u) => n + u.lessons.length, 0), 'lessons in the hero');
  assert.equal(stat('words and phrases'), COURSE.words.length, 'words in the hero');
  assert.equal(stat('classic stories'), STORIES.length, 'stories in the hero');
  const list = html.match(/<ul class="lx-unitlist">([\s\S]*?)<\/ul>/);
  assert.ok(list, 'the unit list is on the home page');
  const items = [...list[1].matchAll(/<span>(\d+)<\/span>([^<]+)<\/button>/g)].map((m) => [Number(m[1]), m[2]]);
  assert.deepEqual(items, COURSE.units.map((u) => [u.n, u.title]), 'the unit list matches the course');
  const word = { 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen' }[COURSE.units.length];
  assert.ok(word, 'a number in words for ' + COURSE.units.length + ' units');
  assert.ok(html.includes(word + '-unit course'), 'the hero says "' + word + '-unit course"');
  assert.ok(html.includes('The ' + word + ' units'), 'the units heading says "The ' + word + ' units"');
  assert.ok(read('README.md').includes(word + ' units'), 'the README says "' + word + ' units"');
});
