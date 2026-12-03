// The colours that carry text must stay readable on every surface they can land on, including the
// lilac a row turns when the pointer is over it. WCAG AA: 4.5 to 1 for normal text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../css/site.css', import.meta.url), 'utf8');

function block(start) {
  const i = css.indexOf(start);
  assert.ok(i >= 0, 'missing ' + start);
  return css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i));
}
function tokens(text) {
  const out = {};
  for (const m of text.matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) out[m[1]] = m[2];
  return out;
}
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const LIGHT = tokens(block(':root {'));
const DARK = tokens(block(':root[data-theme="dark"]'));
const TAGS = ['--t-vocab', '--t-grammar', '--t-sound', '--t-speak', '--t-check'];
const SURFACES = ['--paper', '--card', '--soft'];

for (const [name, set] of [['light', LIGHT], ['dark', DARK]]) {
  for (const tag of TAGS) {
    for (const surface of SURFACES) {
      test(`${name}: ${tag} text is readable on ${surface} (4.5:1)`, () => {
        assert.ok(set[tag] && set[surface], `${tag} and ${surface} are defined`);
        const r = ratio(set[tag], set[surface]);
        assert.ok(r >= 4.5, `${tag} ${set[tag]} on ${surface} ${set[surface]} is ${r.toFixed(2)}:1`);
      });
    }
  }
}
