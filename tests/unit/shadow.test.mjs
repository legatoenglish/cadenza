// Shadow player helpers, and the contract every real-speaker clip must meet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Shadow } from '../../js/shadow.js';

const S = [
  { t0: 0.3, t1: 5.0, text: 'First sentence here.' },
  { t0: 5.4, t1: 12.0, text: 'Second one is longer than the first.' },
  { t0: 12.5, t1: 16.0, text: 'Third.' }
];

test('sentenceAt finds the sentence being spoken, and the next one in a pause', () => {
  assert.equal(Shadow.sentenceAt(S, 0.1), 0);
  assert.equal(Shadow.sentenceAt(S, 3), 0);
  assert.equal(Shadow.sentenceAt(S, 5.2), 1);
  assert.equal(Shadow.sentenceAt(S, 12.2), 2);
  assert.equal(Shadow.sentenceAt(S, 99), 2);
});

test('the echo pause gives the learner the sentence length plus a breath, at the chosen speed', () => {
  assert.equal(Shadow.echoGapMs(S[0], 1), 5500);
  assert.equal(Shadow.echoGapMs(S[0], 0.85), Math.round((4.7 / 0.85 + 0.8) * 1000));
});

test('a range always ends a little after the last word so no sound is cut off', () => {
  const r = Shadow.range(S[1], 16);
  assert.equal(r.from, 5.4 - 0.15);
  assert.equal(r.to, 12.0 + 0.2);
  assert.equal(Shadow.range(S[2], 16).to, 16);
  assert.equal(Shadow.range(S[0], 16).from, 0.15);
});

test('speeds are slow, normal and a little fast', () => {
  assert.deepEqual(Shadow.RATES, [0.85, 1, 1.1]);
});

// ---- the contract for every clip in shadow/clips.json ----
const root = path.resolve(import.meta.dirname, '../..');
const meta = JSON.parse(fs.readFileSync(path.join(root, 'shadow/clips.json'), 'utf8'));
const WORDS = /Claude|Anthropic|\bAI\b|your account|synced|sign in/i;
const BRIT = /\b(colour|favour|honour|neighbour|organis|realis|analys(e|ing)\b|centre|metre|practis)/i;

test('there is at least one clip', () => { assert.ok(meta.clips.length >= 1); });

for (const c of meta.clips) {
  const timing = JSON.parse(fs.readFileSync(path.join(root, 'shadow', c.id + '.timing.json'), 'utf8'));
  const mp3 = path.join(root, 'shadow', c.id + '.mp3');

  test(c.id + ': every clip names its source, licence and credit, and is free of third-party material', () => {
    for (const k of ['title', 'tier', 'source_page', 'licence', 'licence_page', 'credit', 'checked', 'gist', 'level']) assert.ok(c[k], k);
    assert.ok(c.source_page.startsWith('https://') && c.licence_page.startsWith('https://'));
    assert.equal(c.third_party, false);
    assert.match(c.credit, /Shortened|shortened/);
    assert.ok(['Bridge', 'Build', 'Reach'].includes(c.tier));
  });

  test(c.id + ': the audio exists, is small, and is 45 to 125 seconds', () => {
    assert.ok(fs.existsSync(mp3));
    assert.ok(fs.statSync(mp3).size < 1_200_000);
    assert.ok(timing.duration_s >= 45 && timing.duration_s <= 125, String(timing.duration_s));
  });

  test(c.id + ': sentence times are in order, inside the clip, and each is long enough to repeat', () => {
    let prev = 0;
    for (const s of timing.sentences) {
      assert.ok(s.t0 >= prev - 0.001 && s.t1 > s.t0, s.text);
      assert.ok(s.t1 <= timing.duration_s + 0.05, s.text);
      assert.ok(s.t1 - s.t0 >= 1.2, 'too short: ' + s.text);
      assert.ok(s.text.trim().length > 3);
      prev = s.t1;
    }
    assert.ok(timing.sentences.length >= 6);
  });

  test(c.id + ': key phrases each sit inside one sentence', () => {
    assert.ok(c.phrases.length >= 4 && c.phrases.length <= 8);
    for (const p of c.phrases) {
      assert.ok(p.say.length > 2 && p.note.length > 8);
      const hits = timing.sentences.filter((s) => s.text.toLowerCase().includes(p.say.toLowerCase()));
      assert.equal(hits.length >= 1, true, 'phrase not in transcript: ' + p.say);
    }
  });

  test(c.id + ': questions grade, the right answer is the first option', () => {
    assert.ok(c.questions.length >= 4 && c.questions.length <= 6);
    for (const q of c.questions) {
      assert.equal(q.a, 0);
      assert.ok(q.o.length >= 3 && new Set(q.o).size === q.o.length);
      assert.ok(q.why.length > 10);
    }
  });

  test(c.id + ': writing is American, plain, and never mentions tools or accounts', () => {
    const all = JSON.stringify([c.title, c.gist, c.phrases, c.questions, c.listenFor || []]);
    assert.ok(!WORDS.test(all));
    assert.ok(!/[–—→]/.test(all), 'no dashes or arrows');
    assert.ok(!BRIT.test(all));
  });
}
