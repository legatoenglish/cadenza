// Core behavior the new screens rely on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Core } from '../../js/core.js';

test('a day with only speaking practice keeps the streak alive', () => {
  const now = new Date(2026, 11, 2, 12).getTime();
  const days = {};
  days[Core.dayKey(now)] = { sp: 1 };
  assert.equal(Core.streak(days, now), 1);
});

test('speaking practice on yesterday and a lesson today make a two-day streak', () => {
  const now = new Date(2026, 11, 2, 12).getTime();
  const days = {};
  days[Core.dayKey(now)] = { ls: 1 };
  days[Core.dayKey(new Date(2026, 11, 1, 12).getTime())] = { sp: 2 };
  assert.equal(Core.streak(days, now), 2);
});

test('speaking practice does not add to the word bars on Today', () => {
  const now = new Date(2026, 11, 2, 12).getTime();
  const days = {};
  days[Core.dayKey(now)] = { sp: 3 };
  assert.equal(Core.weekBars(days, now).pop().n, 0);
});

test('the chosen voice survives a reload (normalizeState keeps it)', () => {
  assert.equal(Core.normalizeState({ settings: { voice: 'Samantha' } }).settings.voice, 'Samantha');
});

test('a voice setting that is not text is dropped, and a missing one is empty', () => {
  assert.equal(Core.normalizeState({ settings: { voice: 42 } }).settings.voice, '');
  assert.equal(Core.normalizeState(null).settings.voice, '');
});

test('an over-long voice name is cut, not kept whole', () => {
  assert.equal(Core.normalizeState({ settings: { voice: 'x'.repeat(500) } }).settings.voice.length, 120);
});
