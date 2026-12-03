import test from 'node:test';
import assert from 'node:assert/strict';
import { Core } from '../../js/core.js';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 2, 9, 0, 0);

function progress() {
  const st = Core.normalizeState(null);
  st.lessons['u01-v1'] = { n: 1, s: 90, d: NOW };
  st.cards['w-alpha'] = { e: 2.5, i: 3, r: 2, l: 0, d: NOW + DAY, t: NOW, s: 'review' };
  st.stories.gift = NOW;
  st.days[Core.dayKey(NOW)] = { ls: 1, rv: 4, nw: 3, sp: 1 };
  st.settings.newPerDay = 8;
  st.settings.voice = 'Samantha';
  return st;
}

test('a backup is the whole progress plus what is needed to recognise it', () => {
  const b = Core.makeBackup(progress(), 'dark', NOW);
  assert.equal(b.app, 'cadenza');
  assert.equal(b.format, 1);
  assert.equal(b.exportedAt, new Date(NOW).toISOString());
  assert.equal(b.theme, 'dark');
  assert.equal(b.state.lessons['u01-v1'].s, 90);
});

test('a theme that is not light or dark is saved as auto', () => {
  assert.equal(Core.makeBackup(progress(), 'neon', NOW).theme, 'auto');
  assert.equal(Core.makeBackup(progress(), undefined, NOW).theme, 'auto');
});

test('restoring a backup gives back exactly the progress that was saved', () => {
  const st = progress();
  const r = Core.parseBackup(JSON.stringify(Core.makeBackup(st, 'light', NOW)));
  assert.equal(r.ok, true);
  assert.deepEqual(r.state, Core.normalizeState(st));
  assert.equal(r.theme, 'light');
  assert.equal(r.exportedAt, new Date(NOW).toISOString());
});

test('a progress file saved by the first prototype is accepted as it is', () => {
  const old = { v: 1, u: NOW, cards: { 'w-alpha': { e: 2.2, i: 6, r: 4, l: 1, d: NOW, t: NOW, s: 'review' } }, lessons: { 'u01-v1': { n: 2, s: 80, d: NOW } }, days: {}, custom: [], known: {}, tried: {}, stories: {}, fixes: [], settings: { newPerDay: 5, mode: 'flash' } };
  const r = Core.parseBackup(JSON.stringify(old));
  assert.equal(r.ok, true);
  assert.equal(r.state.cards['w-alpha'].i, 6);
  assert.equal(r.theme, 'auto');
});

test('the counts shown before restoring are lessons finished, words being learned and stories read', () => {
  const r = Core.parseBackup(JSON.stringify(Core.makeBackup(progress(), 'auto', NOW)));
  assert.deepEqual(r.counts, { lessons: 1, words: 1, stories: 1 });
});

test('things that are not a backup are refused, each for its own reason', () => {
  assert.deepEqual(Core.parseBackup(''), { ok: false, reason: 'empty' });
  assert.deepEqual(Core.parseBackup('   \n'), { ok: false, reason: 'empty' });
  assert.deepEqual(Core.parseBackup('hello there'), { ok: false, reason: 'not-json' });
  assert.deepEqual(Core.parseBackup('[1,2,3]'), { ok: false, reason: 'not-backup' });
  assert.deepEqual(Core.parseBackup('42'), { ok: false, reason: 'not-backup' });
  assert.deepEqual(Core.parseBackup('{"name":"some other file"}'), { ok: false, reason: 'not-backup' });
  assert.deepEqual(Core.parseBackup(JSON.stringify({ app: 'somethingelse', format: 1, state: {} })), { ok: false, reason: 'not-backup' });
  assert.deepEqual(Core.parseBackup(JSON.stringify({ app: 'cadenza', format: 1 })), { ok: false, reason: 'not-backup' });
});

test('a backup from a newer version of the site is refused instead of half-read', () => {
  assert.deepEqual(Core.parseBackup(JSON.stringify({ app: 'cadenza', format: 2, state: {} })), { ok: false, reason: 'newer-format' });
});

test('a file that is far too large is refused before it is parsed', () => {
  assert.deepEqual(Core.parseBackup('{"cards":{}}' + ' '.repeat(6 * 1024 * 1024)), { ok: false, reason: 'too-big' });
});

test('damaged entries are repaired or dropped so no screen can break on them', () => {
  const messy = {
    app: 'cadenza', format: 1, state: {
      cards: { good: { e: 2.5, i: 3, r: 1, l: 0, d: NOW, t: NOW, s: 'review' }, str: 'nope', nul: null, arr: [1], odd: { e: 'x', i: '4', r: -3, l: 1e99, d: 'soon', s: 'banana' } },
      lessons: { ok: { n: 2, s: 70, d: NOW }, bad: 'done', worse: { n: 'many', s: null, d: 'yes' } },
      custom: [{ id: 'u1', w: 'alpha', def: 'first' }, { w: 'no id' }, 'text', null, { id: 7, w: 'numeric id' }],
      days: { '2026-12-01': { ls: 2, rv: '5', nw: -1, sp: null, zzz: 9 }, 'not-a-day': { ls: 1 }, '2026-12-02': 'busy' },
      stories: { gift: NOW, hour: 'yes', heart: null },
      known: { a: 1, b: 'x', c: 0 },
      settings: { newPerDay: 1000, mode: 'banana', voice: 'x'.repeat(500) },
    },
  };
  const r = Core.parseBackup(JSON.stringify(messy));
  assert.equal(r.ok, true);
  const s = r.state;
  assert.deepEqual(Object.keys(s.cards).sort(), ['good', 'odd']);
  assert.deepEqual(s.cards.odd, { e: 2.5, i: 4, r: 0, l: 0, d: 0, t: 0, s: 'new' });
  assert.deepEqual(Object.keys(s.lessons).sort(), ['ok', 'worse']);
  assert.deepEqual(s.lessons.worse, { n: 0, s: 0, d: 0 });
  assert.deepEqual(s.custom.map((c) => c.id), ['u1']);
  assert.deepEqual(s.days, { '2026-12-01': { ls: 2, rv: 5, nw: 0, sp: 0 } });
  assert.deepEqual(Object.keys(s.stories), ['gift']);
  assert.deepEqual(s.known, { a: 1 });
  assert.equal(s.settings.newPerDay, 20);
  assert.equal(s.settings.mode, 'flash');
  assert.equal(s.settings.voice.length, 120);
});

test('keys that could reach into object internals are dropped', () => {
  const text = '{"app":"cadenza","format":1,"state":{"cards":{"__proto__":{"e":1},"constructor":{"e":1},"fine":{"e":2.5,"i":1,"r":1,"l":0,"d":1,"t":1,"s":"review"}},"lessons":{"__proto__":{"n":1,"s":1,"d":1}}}}';
  const r = Core.parseBackup(text);
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.state.cards), ['fine']);
  assert.deepEqual(Object.keys(r.state.lessons), []);
  assert.equal({}.e, undefined);
});

test('progress means something a learner would hate to lose', () => {
  assert.equal(Core.hasProgress(Core.normalizeState(null)), false);
  const settingsOnly = Core.normalizeState(null);
  settingsOnly.settings.newPerDay = 10;
  assert.equal(Core.hasProgress(settingsOnly), false);
  assert.equal(Core.hasProgress(progress()), true);
  const words = Core.normalizeState(null);
  words.custom.push({ id: 'u9', w: 'alpha' });
  assert.equal(Core.hasProgress(words), true);
  const spoken = Core.normalizeState(null);
  spoken.days[Core.dayKey(NOW)] = { sp: 1 };
  assert.equal(Core.hasProgress(spoken), true);
});

test('a backup is due when there is progress and none in the last week', () => {
  assert.equal(Core.backupDue(Core.normalizeState(null), 0, NOW), false, 'nothing to lose yet');
  assert.equal(Core.backupDue(progress(), 0, NOW), true, 'never backed up');
  assert.equal(Core.backupDue(progress(), NOW - 3 * DAY, NOW), false, 'three days ago');
  assert.equal(Core.backupDue(progress(), NOW - 7 * DAY, NOW), true, 'a week ago');
  assert.equal(Core.backupDue(progress(), NOW + DAY, NOW), false, 'a clock set wrongly is not a reason to nag');
});

test('backup file names carry the date', () => {
  assert.equal(Core.backupName(NOW), 'cadenza-progress-' + Core.dayKey(NOW) + '.json');
});

test('shadowed clips are kept in a backup and damaged entries are dropped', () => {
  const r = Core.parseBackup(JSON.stringify({ app: 'cadenza', format: 1, state: { shadow: { 'voa-bridge': NOW, bad: 'yes', nul: null } } }));
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.state.shadow), ['voa-bridge']);
  assert.deepEqual(Core.normalizeState({}).shadow, {});
});
