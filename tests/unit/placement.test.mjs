import test from 'node:test';
import assert from 'node:assert/strict';
import { Placement } from '../../js/placement.js';
import { COURSE } from '../../js/course.js';

/* a small seeded generator, so a "random" test is the same test every time */
function seeded(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* answer a whole run: score(tier, indexInTier) says whether that answer is right (true), wrong (false) or "I don't know" (null) */
function play(rng, score) {
  let run = Placement.start(rng), guard = 0;
  while (!run.done) {
    if (++guard > 40) throw new Error('the test never finished');
    const p = Placement.progress(run);
    const item = Placement.current(run);
    const s = score(p.tier, p.inTier, item);
    let choice;
    if (s === null) choice = -1;
    else if (s) choice = item.a;
    else choice = [0, 1, 2, 3].filter((i) => i !== item.a)[0];
    run = Placement.answer(run, choice);
  }
  return run;
}
const right = () => true;
const wrong = () => false;

/* ---------- the question bank ---------- */

test('the bank has at least five questions at each of the six levels', () => {
  for (let t = 1; t <= 6; t++) {
    const n = Placement.BANK.filter((q) => q.tier === t).length;
    assert.ok(n >= 5, 'level ' + t + ' has only ' + n + ' questions');
  }
});

test('every question has a unique id, four different answers, one right answer and a reason', () => {
  assert.deepEqual(Placement.validateBank(Placement.BANK), []);
});

test('validateBank names each kind of mistake in a bank', () => {
  const ok = { id: 'a1', tier: 1, kind: 'grammar', q: 'I ___ tea.', o: ['like', 'likes', 'liking', 'liked'], a: 0, why: 'Use like with I.' };
  const bad = [
    ok,
    Object.assign({}, ok, { id: 'a1' }),                              // same id again
    Object.assign({}, ok, { id: 'a2', o: ['x', 'y', 'z'] }),           // three answers
    Object.assign({}, ok, { id: 'a3', o: ['x', 'x', 'y', 'z'] }),      // two answers the same
    Object.assign({}, ok, { id: 'a4', a: 4 }),                         // answer points nowhere
    Object.assign({}, ok, { id: 'a5', why: '' }),                      // no reason
    Object.assign({}, ok, { id: 'a6', tier: 7 }),                      // no such level
    Object.assign({}, ok, { id: 'a7', kind: 'trivia' }),               // a kind the screen cannot show
    Object.assign({}, ok, { id: 'a8', q: '' })                         // no question
  ];
  const problems = Placement.validateBank(bad).join('\n');
  for (const word of ['duplicate id a1', 'a2: needs four answers', 'a3: two answers are the same', 'a4: the answer index', 'a5: needs a reason', 'a6: level', 'a7: kind', 'a8: needs a question']) {
    assert.match(problems, new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'missing: ' + word);
  }
});

test('no question or answer is too long to read comfortably on a phone', () => {
  for (const q of Placement.BANK) {
    assert.ok(q.q.length <= 160, q.id + ': question is ' + q.q.length + ' characters');
    assert.ok(!q.ctx || q.ctx.length <= 420, q.id + ': passage is ' + (q.ctx || '').length + ' characters');
    assert.ok(q.why.length <= 200, q.id + ': reason is ' + q.why.length + ' characters');
    for (const o of q.o) assert.ok(o.length <= 80, q.id + ': an answer is ' + o.length + ' characters');
  }
});

test('a reading question has a passage and the others have none', () => {
  for (const q of Placement.BANK) {
    if (q.kind === 'reading') assert.ok(q.ctx && q.ctx.length > 20, q.id + ' has no passage');
    else assert.equal(q.ctx, undefined, q.id + ' should not have a passage');
  }
});

test('a gap sentence has exactly one gap', () => {
  for (const q of Placement.BANK.filter((x) => x.kind === 'grammar' || x.kind === 'vocab')) {
    assert.equal(q.q.split('___').length - 1, 1, q.id + ': ' + q.q);
  }
});

/* ---------- building a test ---------- */

test('a test has four questions for each of the six levels, the easiest level first', () => {
  const run = Placement.start(seeded(1));
  assert.equal(run.items.length, 24);
  run.items.forEach((q, i) => assert.equal(q.tier, Math.floor(i / 4) + 1, 'question ' + (i + 1)));
  assert.equal(new Set(run.items.map((q) => q.id)).size, 24);
});

test('the same random numbers give the same test and different ones give a different mix', () => {
  const ids = (s) => Placement.start(seeded(s)).items.map((q) => q.id).join(',');
  assert.equal(ids(7), ids(7));
  assert.notEqual(ids(7), ids(8));
});

test('the answers are shuffled and the right answer still points at the right words', () => {
  const run = Placement.start(seeded(3));
  let moved = 0;
  for (const q of run.items) {
    const orig = Placement.BANK.find((b) => b.id === q.id);
    assert.equal(q.o[q.a], orig.o[orig.a], q.id + ' lost its right answer');
    assert.deepEqual(q.o.slice().sort(), orig.o.slice().sort(), q.id + ' changed its answers');
    if (q.a !== orig.a) moved++;
  }
  assert.ok(moved >= 5, 'only ' + moved + ' of 24 right answers moved');
});

test('building a test does not change the bank', () => {
  const before = JSON.stringify(Placement.BANK);
  Placement.start(seeded(5));
  assert.equal(JSON.stringify(Placement.BANK), before);
});

/* ---------- running a test ---------- */

test('a new test starts on the first question of level 1 with nothing answered', () => {
  const run = Placement.start(seeded(1));
  assert.equal(run.done, false);
  assert.equal(Placement.current(run).id, run.items[0].id);
  assert.deepEqual(Placement.progress(run), { answered: 0, total: 24, tier: 1, inTier: 1 });
});

test('answering moves on one question and does not change the run it was given', () => {
  const run = Placement.start(seeded(1));
  const next = Placement.answer(run, run.items[0].a);
  assert.equal(next.answers.length, 1);
  assert.equal(run.answers.length, 0);
  assert.equal(Placement.current(next).id, run.items[1].id);
  assert.deepEqual(Placement.progress(next), { answered: 1, total: 24, tier: 1, inTier: 2 });
});

test('the fifth answer is the first question of level 2', () => {
  let run = Placement.start(seeded(1));
  for (let i = 0; i < 4; i++) run = Placement.answer(run, run.items[i].a);
  assert.deepEqual(Placement.progress(run), { answered: 4, total: 24, tier: 2, inTier: 1 });
});

test('a choice must be one of the four answers or "I don\'t know"', () => {
  const run = Placement.start(seeded(1));
  for (const bad of [4, -2, 1.5, NaN, '1', null, undefined]) assert.throws(() => Placement.answer(run, bad), RangeError, String(bad));
  assert.doesNotThrow(() => Placement.answer(run, -1));
  assert.doesNotThrow(() => Placement.answer(run, 3));
});

test('answering a finished test changes nothing', () => {
  const run = play(seeded(1), right);
  assert.equal(run.done, true);
  assert.equal(Placement.answer(run, 0), run);
  assert.equal(Placement.current(run), null);
});

/* ---------- when the test stops ---------- */

test('a learner who is right every time answers all 24 questions and reaches the top', () => {
  const run = play(seeded(2), right);
  assert.equal(run.answers.length, 24);
  const r = Placement.result(run);
  assert.equal(r.passed, 6);
  assert.equal(r.level, 'C1');
  assert.equal(r.correct, 24);
  assert.equal(r.early, false);
  assert.equal(r.note, 'top');
});

test('the test stops after a level with one right answer or fewer', () => {
  const run = play(seeded(2), (tier, i) => tier <= 2 || i === 1); // levels 1 and 2 perfect, level 3 one right
  assert.equal(run.answers.length, 12);
  const r = Placement.result(run);
  assert.deepEqual(r.scores, [4, 4, 1]);
  assert.equal(r.passed, 2);
  assert.equal(r.early, true);
});

test('the test stops after two levels in a row with two right or fewer', () => {
  const run = play(seeded(2), (tier, i) => tier <= 2 || i <= 2); // level 3 and level 4: two right each
  assert.equal(run.answers.length, 16);
  assert.deepEqual(Placement.result(run).scores, [4, 4, 2, 2]);
});

test('one level with two right does not end the test', () => {
  const run = play(seeded(2), (tier, i) => tier !== 3 || i <= 2); // only level 3 has two right
  assert.equal(run.answers.length, 24);
  assert.deepEqual(Placement.result(run).scores, [4, 4, 2, 4, 4, 4]);
});

test('two levels with two right that are not next to each other do not end the test', () => {
  const run = play(seeded(2), (tier, i) => (tier === 2 || tier === 4) ? i <= 2 : true);
  assert.equal(run.answers.length, 24);
});

test('a learner who gets nothing right stops after the first level', () => {
  const run = play(seeded(2), wrong);
  assert.equal(run.answers.length, 4);
  const r = Placement.result(run);
  assert.equal(r.passed, 0);
  assert.equal(r.note, 'below');
  assert.equal(r.unit, 1);
});

test('"I don\'t know" counts as a wrong answer', () => {
  const run = play(seeded(2), () => null);
  assert.equal(run.answers.length, 4);
  assert.deepEqual(run.answers, [-1, -1, -1, -1]);
  assert.equal(Placement.result(run).correct, 0);
});

/* ---------- what the result says ---------- */

test('a level is passed with three right answers out of four', () => {
  const two = Placement.result(play(seeded(4), (t, i) => t > 1 || i <= 2));
  const three = Placement.result(play(seeded(4), (t, i) => t > 1 || i <= 3));
  assert.equal(two.scores[0], 2);
  assert.equal(three.scores[0], 3);
  assert.ok(three.passed >= 1);
  const onlyFirstTwo = Placement.result(play(seeded(4), (t, i) => t === 1 ? i <= 2 : t === 2 ? i <= 2 : false));
  assert.equal(onlyFirstTwo.passed, 0);
});

test('the level is the highest level passed, and the starting unit follows it', () => {
  const table = [
    // passed, level, start unit
    [0, 'Below B1', 1],
    [1, 'B1', 1],
    [2, 'B1+', 4],
    [3, 'B2', 7],
    [4, 'B2+', 9],
    [5, 'Early C1', 11],
    [6, 'C1', 11]
  ];
  for (const [passed, level, unit] of table) {
    assert.equal(Placement.levelFor(passed), level);
    assert.equal(Placement.unitFor(passed), unit);
  }
  // play a learner who passes exactly `passed` levels, then fails the rest completely
  for (const [passed, level, unit] of table) {
    const r = Placement.result(play(seeded(9), (tier) => tier <= passed));
    assert.equal(r.passed, passed, 'passed');
    assert.equal(r.level, level);
    assert.equal(r.unit, unit);
  }
});

test('a harder level that is passed counts even if an easier level had only two right', () => {
  const r = Placement.result(play(seeded(9), (tier, i) => tier === 2 ? i <= 2 : tier <= 3));
  assert.deepEqual(r.scores.slice(0, 3), [4, 2, 4]);
  assert.equal(r.passed, 3);
});

test('every starting unit is a real unit of the course, and a harder level never starts earlier', () => {
  const units = new Set(COURSE.units.map((u) => u.n));
  let last = 0;
  for (let p = 0; p <= 6; p++) {
    const u = Placement.unitFor(p);
    assert.ok(units.has(u), 'unit ' + u + ' is not in the course');
    assert.ok(u >= last, 'level ' + p + ' starts earlier than level ' + (p - 1));
    last = u;
  }
});

test('the result lists the missed questions with what the learner chose', () => {
  const run = play(seeded(6), (tier, i) => tier === 1 ? (i === 1 ? null : i === 2 ? false : true) : false);
  const r = Placement.result(run);
  assert.equal(r.missed.length, r.asked - r.correct);
  const first = r.missed[0];
  assert.equal(first.item.tier, 1);
  assert.equal(first.choice, -1);
  assert.equal(first.right, first.item.o[first.item.a]);
  assert.ok(first.item.why.length > 0);
  const second = r.missed[1];
  assert.notEqual(second.choice, second.item.a);
  assert.ok(second.choice >= 0 && second.choice <= 3);
});

test('a partly finished test gives a result from the levels that are finished', () => {
  let run = Placement.start(seeded(1));
  for (let i = 0; i < 6; i++) run = Placement.answer(run, run.items[i].a);
  const r = Placement.result(run);
  assert.deepEqual(r.scores, [4]);
  assert.equal(r.asked, 6);
  assert.equal(r.correct, 6);
  assert.equal(r.passed, 1);
});

test('the level names cover every level the test can give', () => {
  assert.equal(Placement.TIERS.length, 6);
  assert.deepEqual(Placement.TIERS.map((t) => t.level), ['B1', 'B1+', 'B2', 'B2+', 'Early C1', 'C1']);
  for (const t of Placement.TIERS) assert.ok(t.name && t.name.length > 3, 'level ' + t.n + ' has no name');
});

/* ---------- is the estimate any good? a model of learners, answered by the real test ---------- */

test('learners who know the first k levels are placed at k, or one level off, nearly every time', () => {
  const rng = seeded(2026);
  for (let k = 0; k <= 6; k++) {
    let exact = 0, near = 0, N = 600;
    for (let n = 0; n < N; n++) {
      // sure of every level up to k, half sure of the next, guessing after that
      const run = play(rng, (tier) => rng() < (tier <= k ? 0.92 : tier === k + 1 ? 0.5 : 0.25));
      const d = Math.abs(Placement.result(run).passed - k);
      if (d === 0) exact++;
      if (d <= 1) near++;
    }
    assert.ok(exact / N >= 0.5, 'k=' + k + ': exactly right only ' + Math.round(100 * exact / N) + '%');
    assert.ok(near / N >= 0.9, 'k=' + k + ': within one level only ' + Math.round(100 * near / N) + '%');
  }
});

test('a learner who guesses everything at random is almost never placed above B1', () => {
  const rng = seeded(77);
  let high = 0, N = 1000;
  for (let n = 0; n < N; n++) {
    const run = play(rng, () => rng() < 0.25);
    if (Placement.result(run).passed >= 2) high++;
  }
  assert.ok(high / N <= 0.03, Math.round(100 * high / N) + '% were placed at B1+ or higher by guessing');
});
