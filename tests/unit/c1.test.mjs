// The three C1 grammar units (13 to 15): what every lesson must contain, and that its answers hold up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSE } from '../../js/course.js';
import { Core } from '../../js/core.js';

const UNITS = COURSE.units.filter((u) => u.n >= 13);
const LESSONS = UNITS.flatMap((u) => u.lessons.filter((l) => l.type === 'grammar'));
const EVERY = COURSE.units.flatMap((u) => u.lessons);
const END = /[.?!]$/;
const BLOCKS = ['h', 'p', 'ex', 'no', 'tip'];
const count = (l, k) => l.teach.filter((b) => b.k === k).length;
const kind = (l, t) => l.drill.filter((d) => d.t === t);
const plain = (s) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[.?!]+$/, '').trim();

// every string a learner can read in one lesson
function texts(l) {
  const out = [l.title];
  for (const b of l.teach) out.push(...[b.t, b.n, b.wrong, b.right, b.why].filter(Boolean));
  for (const d of l.drill) out.push(...[d.q, d.why, d.hint, d.t === 'order' ? d.a : null, ...(d.o || []), ...(Array.isArray(d.a) ? d.a : [])].filter((x) => typeof x === 'string'));
  return out;
}

test('the course has fifteen units in order, and units 13 to 15 are the C1 grammar units', () => {
  assert.deepEqual(COURSE.units.map((u) => u.n), Array.from({ length: 15 }, (_, i) => i + 1));
  assert.deepEqual(UNITS.map((u) => u.n), [13, 14, 15]);
  for (const u of UNITS) {
    assert.ok(u.title.length >= 8 && u.title.length <= 40, 'unit ' + u.n + ' title: ' + u.title);
    assert.ok(u.blurb.length >= 60 && u.blurb.length <= 200 && END.test(u.blurb), 'unit ' + u.n + ' blurb');
    assert.equal(u.level, 'C1', 'unit ' + u.n + ' is marked C1');
  }
  for (const u of COURSE.units.filter((x) => x.n < 13)) assert.equal(u.level, undefined, 'unit ' + u.n + ' is not marked');
});

test('each C1 unit has seven grammar lessons and then a checkpoint, named the way the other units are', () => {
  for (const u of UNITS) {
    assert.equal(u.lessons.length, 8, 'unit ' + u.n);
    u.lessons.slice(0, 7).forEach((l, i) => {
      assert.equal(l.type, 'grammar');
      assert.equal(l.id, 'u' + u.n + '-g' + (i + 1));
    });
    assert.deepEqual(u.lessons[7], { id: 'u' + u.n + '-check', type: 'check', title: 'Unit checkpoint', mins: 6 });
  }
  assert.equal(LESSONS.length, 21);
});

test('lesson ids are unique, and no grammar lesson repeats the title of another lesson', () => {
  const ids = EVERY.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate lesson id');
  const titles = EVERY.filter((l) => l.type !== 'check').map((l) => l.title.toLowerCase());
  assert.equal(new Set(titles).size, titles.length, 'duplicate lesson title');
});

test('a C1 lesson teaches in two to four headed pages, with examples, common mistakes and one closing tip', () => {
  for (const l of LESSONS) {
    assert.ok(l.title.length >= 8 && l.title.length <= 64, l.id + ' title length');
    assert.equal(l.mins, 8, l.id);
    const kinds = l.teach.map((b) => b.k);
    assert.equal(kinds[0], 'h', l.id + ' starts with a heading');
    assert.equal(kinds[kinds.length - 1], 'tip', l.id + ' ends with the tip');
    for (const k of kinds) assert.ok(BLOCKS.includes(k), l.id + ' uses an unknown block: ' + k);
    assert.ok(count(l, 'h') >= 2 && count(l, 'h') <= 4, l.id + ' headed pages: ' + count(l, 'h'));
    assert.ok(count(l, 'p') >= 2, l.id + ' explanations');
    assert.ok(count(l, 'ex') >= 6, l.id + ' examples: ' + count(l, 'ex'));
    assert.ok(count(l, 'no') >= 2, l.id + ' common mistakes: ' + count(l, 'no'));
    assert.equal(count(l, 'tip'), 1, l.id + ' tip');
  }
});

test('teaching blocks are complete: examples read as sentences and each mistake differs from its fix', () => {
  for (const l of LESSONS) {
    for (const b of l.teach) {
      if (b.k === 'h') assert.ok(b.t.length >= 8 && b.t.length <= 70, l.id + ' heading: ' + b.t);
      if (b.k === 'p') assert.ok(b.t.length >= 60 && b.t.length <= 620, l.id + ' explanation length ' + b.t.length);
      if (b.k === 'tip') assert.ok(b.t.length >= 40 && b.t.length <= 320, l.id + ' tip length');
      if (b.k === 'ex') {
        assert.ok(END.test(b.t), l.id + ' example does not end like a sentence: ' + b.t);
        if (b.n !== undefined) assert.ok(typeof b.n === 'string' && b.n.length >= 3, l.id + ' note');
      }
      if (b.k === 'no') {
        assert.ok(END.test(b.wrong) && END.test(b.right), l.id + ' mistake box: ' + b.wrong);
        assert.notEqual(plain(b.wrong), plain(b.right), l.id + ' the mistake equals its fix');
        assert.ok(b.why.length >= 12, l.id + ' mistake reason');
      }
    }
  }
});

test('each C1 lesson drills the point with 10 to 13 items: at least 4 choices, 3 fill-ins and 3 word orders', () => {
  for (const l of LESSONS) {
    assert.ok(l.drill.length >= 10 && l.drill.length <= 13, l.id + ' drill items: ' + l.drill.length);
    assert.ok(kind(l, 'mc').length >= 4, l.id + ' choices');
    assert.ok(kind(l, 'fill').length >= 3, l.id + ' fill-ins');
    assert.ok(kind(l, 'order').length >= 3, l.id + ' word orders');
    for (const d of l.drill) assert.ok(['mc', 'fill', 'order'].includes(d.t), l.id + ' unknown drill type ' + d.t);
  }
});

test('multiple-choice items have 3 or 4 different options, one valid answer and a reason', () => {
  for (const l of LESSONS) {
    for (const d of kind(l, 'mc')) {
      const at = l.id + ': ' + d.q;
      assert.ok(Array.isArray(d.o) && d.o.length >= 3 && d.o.length <= 4, at + ' options');
      assert.equal(new Set(d.o.map(plain)).size, d.o.length, at + ' has two equal options');
      assert.ok(Number.isInteger(d.a) && d.a >= 0 && d.a < d.o.length, at + ' answer index');
      assert.ok(d.q.split('___').length <= 2, at + ' has two blanks');
      assert.ok(d.q.includes('___') || /[?:]$/.test(d.q), at + ' is neither a blank nor a question');
      assert.ok(d.why && d.why.length >= 8, at + ' reason');
    }
  }
});

test('fill-in items have one blank, accepted answers that grade as correct, a hint that does not give the answer, and a reason', () => {
  for (const l of LESSONS) {
    for (const d of kind(l, 'fill')) {
      const at = l.id + ': ' + d.q;
      assert.equal(d.q.split('___').length, 2, at + ' needs exactly one blank');
      assert.ok(END.test(d.q.trim()), at + ' does not end like a sentence');
      assert.ok(Array.isArray(d.a) && d.a.length >= 1 && d.a.every((a) => typeof a === 'string' && a.trim()), at + ' answers');
      for (const a of d.a) assert.equal(Core.gradeFill(a, d.a), 'ok', at + ' answer "' + a + '"');
      assert.ok(d.hint && d.hint.length >= 2, at + ' hint');
      assert.ok(!d.a.some((a) => plain(a) === plain(d.hint)), at + ' the hint is the answer');
      assert.ok(d.why && d.why.length >= 8, at + ' reason');
    }
  }
});

test('word-order items rebuild their sentence exactly, from 5 to 14 words, and end like a sentence', () => {
  for (const l of LESSONS) {
    for (const d of kind(l, 'order')) {
      assert.equal(d.w.join(' '), d.a, l.id + ' words do not rebuild: ' + d.a);
      assert.ok(d.w.length >= 5 && d.w.length <= 14, l.id + ' length ' + d.w.length + ': ' + d.a);
      assert.ok(END.test(d.a), l.id + ' sentence end: ' + d.a);
      assert.ok(d.why && d.why.length >= 8, l.id + ' reason');
    }
  }
});

test('no wrong answer is a sentence the lesson itself teaches, and no right answer is a sentence it calls wrong', () => {
  for (const l of LESSONS) {
    const taught = new Set([
      ...l.teach.filter((b) => b.k === 'ex').map((b) => plain(b.t)),
      ...l.teach.filter((b) => b.k === 'no').map((b) => plain(b.right)),
      ...kind(l, 'order').map((d) => plain(d.a)),
    ]);
    const wrong = new Set(l.teach.filter((b) => b.k === 'no').map((b) => plain(b.wrong)));
    const done = (q, o) => plain(q.replace('___', o));
    for (const d of kind(l, 'mc')) {
      const fillable = d.q.includes('___');
      d.o.forEach((o, i) => {
        const s = fillable ? done(d.q, o) : plain(o);
        if (i === d.a) assert.ok(!wrong.has(s), l.id + ' right answer is taught as wrong: ' + s);
        else assert.ok(!taught.has(s), l.id + ' a wrong option is a taught sentence: ' + s);
      });
    }
    for (const d of kind(l, 'fill')) {
      d.a.forEach((a) => assert.ok(!wrong.has(plain(d.q.replace('___', a))), l.id + ' accepted answer is taught as wrong: ' + a));
    }
  }
});

test('no example sentence is taught in two different lessons', () => {
  const seen = new Map();
  for (const l of LESSONS) {
    for (const b of l.teach.filter((x) => x.k === 'ex')) {
      const s = plain(b.t);
      assert.ok(!seen.has(s) || seen.get(s) === l.id, '"' + b.t + '" is in ' + seen.get(s) + ' and ' + l.id);
      seen.set(s, l.id);
    }
  }
});

test('the text is American English with plain punctuation, and names none of the tools behind the site', () => {
  const BRITISH = /\b(colour\w*|favour\w*|honour\w*|behaviour\w*|labour\w*|neighbour\w*|organis\w*|recognis\w*|analys(?:e|ed|es|ing)|centre\w*|programme\w*|whilst|learnt|spelt|practis(?:e|es|ed|ing)|apologis\w*|emphasis(?:e|ed|es|ing)|summaris\w*|realis\w*|prioritis\w*|minimis\w*|utilis\w*|authoris\w*|criticis\w*|grey|cheque\w*|licence\w*|defence|offence|cancelled|labelled|travelling|modelling|catalogue\w*|towards|amongst)\b/i;
  for (const l of LESSONS) {
    for (const s of texts(l)) {
      assert.ok(!BRITISH.test(s), l.id + ' British spelling or word in: ' + s);
      assert.ok(!/[—–]/.test(s), l.id + ' dash in: ' + s);
      assert.ok(!/Claude|Anthropic|\bAI\b|your account|synced|sign in/i.test(s), l.id + ' mentions a tool or an account: ' + s);
      assert.ok(!/\s{2,}|\s$|^\s/.test(s), l.id + ' stray spaces in: "' + s + '"');
    }
  }
  for (const u of UNITS) assert.ok(!/Claude|Anthropic|\bAI\b|your account|synced|sign in|[—–]/i.test(u.title + ' ' + u.blurb), 'unit ' + u.n);
});

test("a unit's checkpoint has plenty to draw from: at least 60 drill items in the unit's lessons", () => {
  for (const u of UNITS) {
    const pool = u.lessons.flatMap((l) => l.drill || []).filter((d) => d.t !== 'say');
    assert.ok(pool.length >= 60, 'unit ' + u.n + ' has ' + pool.length);
  }
});
