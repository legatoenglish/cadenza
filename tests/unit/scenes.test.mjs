// The scripted conversations that replace the AI role-play: every scene needs a full script.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSE } from '../../js/course.js';
import { EXTRA_SCENES, SCRIPTS } from '../../js/scenes.js';

const scenes = [...COURSE.scenes, ...EXTRA_SCENES];
const words = (s) => s.trim().split(/\s+/).length;

test('scene ids are unique', () => {
  const ids = scenes.map((s) => s.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('every scene has an opening line, a setup and three scripted turns', () => {
  for (const s of scenes) {
    const sc = SCRIPTS[s.id];
    assert.ok(s.open && words(s.open) >= 1, s.id + ': opening line');
    assert.ok(sc, s.id + ': script exists');
    assert.ok(sc.setup && words(sc.setup) >= 6, s.id + ': setup sentence');
    assert.equal(sc.turns.length, 3, s.id + ': three turns');
  }
});

test('every speaking lesson points at a scene that can be practised', () => {
  const ids = new Set(scenes.map((s) => s.id));
  const lessons = COURSE.units.flatMap((u) => u.lessons).filter((l) => l.type === 'speak');
  assert.ok(lessons.length >= 12);
  for (const l of lessons) assert.ok(ids.has(l.scene), l.id + ' -> ' + l.scene);
});

test('each turn gives a task, a model answer and useful phrases; later turns also say what the other person says', () => {
  for (const s of scenes) {
    SCRIPTS[s.id].turns.forEach((t, i) => {
      const at = s.id + ' turn ' + (i + 1);
      assert.ok(words(t.ask) >= 5, at + ': ask');
      assert.ok(words(t.model) >= 12 && words(t.model) <= 60, at + ': model answer length ' + words(t.model));
      assert.ok(Array.isArray(t.useful) && t.useful.length >= 2 && t.useful.length <= 3, at + ': useful phrases');
      t.useful.forEach((p) => assert.ok(words(p) >= 2, at + ': phrase "' + p + '"'));
      if (i === 0) assert.equal(t.they, undefined, at + ': the first line is the scene opener');
      else assert.ok(words(t.they) >= 3, at + ': what they say');
    });
  }
});

test('useful phrases come from the model answer (the learner can find them there)', () => {
  const clean = (x) => x.toLowerCase().replace(/[……]|\.\.\./g, ' ').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const bad = [];
  for (const s of scenes) {
    SCRIPTS[s.id].turns.forEach((t, i) => {
      const model = ' ' + clean(t.model) + ' ';
      t.useful.forEach((p) => {
        // phrases may use "…" for the gap; each stretch between gaps must appear in the model answer
        const parts = p.split(/…|\.\.\./).map(clean).filter((x) => x.length > 2);
        if (!parts.every((x) => model.includes(' ' + x + ' ') || model.includes(' ' + x))) bad.push(s.id + ' ' + (i + 1) + ': ' + p);
      });
    });
  }
  assert.deepEqual(bad, []);
});

test('nothing the learner reads in the scripts talks about an AI or Claude', () => {
  // the "ai" key is only the role description used by the copy-a-prompt box; the learner reads the values
  const texts = [];
  (function walk(v) {
    if (typeof v === 'string') texts.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (k !== 'ai') walk(x); });
  })([SCRIPTS, EXTRA_SCENES]);
  assert.ok(texts.length > 100);
  assert.doesNotMatch(texts.join('\n'), /\bAI\b|Claude|chatbot|Anthropic/i);
});
