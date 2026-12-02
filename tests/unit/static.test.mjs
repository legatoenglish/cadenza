import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = ['index.html', '404.html', 'privacy.html', 'credits.html'];

test('every page exists, stays out of search results and says what it is', () => {
  for (const p of PAGES) {
    assert.ok(fs.existsSync(path.join(root, p)), p + ' is missing');
    const html = read(p);
    assert.match(html, /<meta name="robots" content="noindex/i, p + ' is not noindex');
    assert.match(html, /<title>[^<]+<\/title>/, p + ' has no title');
    assert.match(html, /<html lang="en"/, p + ' has no language');
  }
});

test('nothing is loaded from another site: no scripts, styles, fonts, images or requests', () => {
  const files = [...PAGES, ...fs.readdirSync(path.join(root, 'css')).map((f) => 'css/' + f), ...fs.readdirSync(path.join(root, 'js')).map((f) => 'js/' + f)];
  const problems = [];
  for (const f of files) {
    if (!fs.existsSync(path.join(root, f))) continue;
    const text = read(f);
    for (const m of text.matchAll(/<(?:script|img|iframe|source|audio|video|embed)\b[^>]*\bsrc=["'](https?:)?\/\//gi)) problems.push(f + ': ' + m[0].slice(0, 60));
    for (const m of text.matchAll(/<link\b[^>]*\bhref=["'](?:https?:)?\/\/[^>]*>/gi)) problems.push(f + ': ' + m[0].slice(0, 80));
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
