import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('sw.js carries the version of the files it caches (run: npm run stamp)', () => {
  const stamp = require('../../tools/stamp.cjs');
  const { version, files } = stamp.compute(root);
  const sw = read('sw.js');
  assert.ok(sw.includes("const VERSION = '" + version + "';"), 'sw.js is stale: run npm run stamp');
  for (const f of files) assert.ok(sw.includes(JSON.stringify(f)), f + ' is missing from the cache list');
});

test('every file the home page loads is in the cache list', () => {
  const stamp = require('../../tools/stamp.cjs');
  const { files } = stamp.compute(root);
  const html = read('index.html');
  const wanted = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) if (!m[1].startsWith('data:')) wanted.add(m[1]);
  // modules import each other
  for (const f of files.filter((x) => x.endsWith('.js'))) {
    for (const m of read(f).matchAll(/from '\.\/([\w-]+\.js)'/g)) wanted.add('js/' + m[1]);
  }
  for (const w of wanted) assert.ok(files.includes(w), w + ' is loaded by the page but not cached for offline use');
});

test('the cache list has the pages and icons an installed app needs', () => {
  const stamp = require('../../tools/stamp.cjs');
  const { files } = stamp.compute(root);
  for (const f of ['index.html', 'manifest.webmanifest', 'css/site.css', 'css/fonts.css', 'js/app.js', 'js/pwa.js', 'icons/icon-192.png', 'icons/icon-512.png']) {
    assert.ok(files.includes(f), f + ' is not in the cache list');
  }
});
