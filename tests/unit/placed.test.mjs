import test from 'node:test';
import assert from 'node:assert/strict';
import { Core } from '../../js/core.js';

const NOW = Date.UTC(2026, 11, 3, 9, 0, 0);
const GOOD = { at: NOW, passed: 3, unit: 7, scores: [4, 3, 3, 1] };

test('a new learner has no placement result', () => {
  assert.equal(Core.normalizeState(null).placed, null);
  assert.equal(Core.normalizeState({ lessons: {} }).placed, null);
});

test('a saved placement result comes back exactly as it was saved', () => {
  assert.deepEqual(Core.normalizeState({ placed: GOOD }).placed, GOOD);
});

test('a damaged placement result is dropped, not repaired into something the learner never got', () => {
  const bad = [null, 'B2', 7, [], {}, { passed: 9, unit: 7 }, { passed: -1, unit: 1 }, { passed: 'a', unit: 4 }, { passed: 2, unit: 0 }, { passed: 2, unit: 4.5 }, { passed: 2 }, { unit: 4 }];
  for (const b of bad) assert.equal(Core.normalizeState({ placed: b }).placed, null, JSON.stringify(b));
});

test('a placement result keeps only plain numbers: the date, and up to six scores from 0 to 4', () => {
  const p = Core.normalizeState({ placed: { at: 'yesterday', passed: 2, unit: 4, scores: [4, 9, -1, 'x', 3, 2, 2, 1], extra: 'ignored' } }).placed;
  assert.deepEqual(p, { at: 0, passed: 2, unit: 4, scores: [4, 0, 0, 0, 3, 2] });
  assert.deepEqual(Core.normalizeState({ placed: { at: NOW, passed: 1, unit: 1, scores: 'many' } }).placed.scores, []);
});

test('a backup carries the placement result and restoring gives it back', () => {
  const st = Core.normalizeState({ placed: GOOD });
  const r = Core.parseBackup(JSON.stringify(Core.makeBackup(st, 'auto', NOW)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.state.placed, GOOD);
});

test('a backup made before the placement test existed restores with no result', () => {
  const old = { app: 'cadenza', format: 1, exportedAt: new Date(NOW).toISOString(), theme: 'auto', state: { v: 1, lessons: { 'u01-v1': { n: 1, s: 80, d: NOW } } } };
  const r = Core.parseBackup(JSON.stringify(old));
  assert.equal(r.ok, true);
  assert.equal(r.state.placed, null);
  assert.equal(r.counts.lessons, 1);
});

test('a damaged placement result inside a backup file is dropped when restoring', () => {
  const file = { app: 'cadenza', format: 1, exportedAt: new Date(NOW).toISOString(), theme: 'auto', state: { v: 1, placed: { passed: 99, unit: 7 } } };
  const r = Core.parseBackup(JSON.stringify(file));
  assert.equal(r.ok, true);
  assert.equal(r.state.placed, null);
});

test('taking the placement test alone is not progress, so it does not start the backup reminder', () => {
  const st = Core.normalizeState({ placed: GOOD });
  assert.equal(Core.hasProgress(st), false);
  assert.equal(Core.backupDue(st, 0, NOW), false);
});
