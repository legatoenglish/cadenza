/* Cadenza placement test: the questions and the scoring. No DOM, no network, no sound.
   Six levels of four questions each, easiest first. A level is passed with three right.
   The test stops when the questions are clearly too hard. The estimate comes from reading,
   grammar, vocabulary and word stress only, so the screen calls it an estimate, not an exam. */
export const Placement = (function () {
  'use strict';

  var PER_TIER = 4;      // questions asked at each level
  var PASS = 3;          // right answers needed to pass a level
  var TIER_COUNT = 6;
  var KINDS = ['grammar', 'vocab', 'reading', 'stress', 'style'];

  /* what each level checks; levels 2 to 6 match the grammar of the course units named in UNITS */
  var TIERS = [
    { n: 1, level: 'B1', name: 'Everyday grammar and words' },
    { n: 2, level: 'B1+', name: 'Past tenses and polite questions' },
    { n: 3, level: 'B2', name: 'Reported speech, conditionals and linking' },
    { n: 4, level: 'B2+', name: 'Relative clauses and unreal pasts' },
    { n: 5, level: 'Early C1', name: 'Emphasis and guessing about the past' },
    { n: 6, level: 'C1', name: 'Formal style and inversion' }
  ];
  var LEVELS = ['Below B1'].concat(TIERS.map(function (t) { return t.level; }));
  /* where to start after passing 0 to 6 levels: the first unit of the next band
     (units 1-3, 4-6, 7-8, 9-10, 11-12). Passing nothing or only level 1 starts at unit 1. */
  var UNITS = [1, 1, 4, 7, 9, 11, 11];

  /* t: level. a: index of the right answer in o. ctx: a short text to read first (reading only). */
  var BANK = [
    /* ---- level 1: B1 ---- */
    { id: 't1-g1', tier: 1, kind: 'grammar', q: 'I ___ in this city since 2019.', o: ['live', 'lived', 'have lived', 'am living'], a: 2,
      why: 'With since, use the present perfect: have lived.' },
    { id: 't1-g2', tier: 1, kind: 'grammar', q: 'If it rains tomorrow, we ___ the meeting inside.', o: ['will have', 'would have', 'had', 'have had'], a: 0,
      why: 'For a real future possibility, use if + present simple, then will + verb.' },
    { id: 't1-g3', tier: 1, kind: 'grammar', q: 'You ___ wear a seat belt in the car. It is the law.', o: ['must', 'can', 'might', 'would'], a: 0,
      why: 'Must shows a rule or a duty.' },
    { id: 't1-v1', tier: 1, kind: 'vocab', q: 'My flight was ___ because of the storm, so I arrived six hours late.', o: ['canceled', 'delayed', 'missed', 'closed'], a: 1,
      why: 'Delayed means it left later than planned. A canceled flight does not leave at all.' },
    { id: 't1-r1', tier: 1, kind: 'reading', ctx: 'Hi Sara, I can\'t be at the 3 o\'clock meeting because my train is late. I will join at 3:30. Please start without me. Omar',
      q: 'What will Omar do?', o: ['Miss the meeting', 'Join the meeting late', 'Move the meeting to 3:30', 'Start the meeting without Sara'], a: 1,
      why: 'He says he will join at 3:30 and asks them to start without him.' },

    /* ---- level 2: B1+ (units 1 to 3) ---- */
    { id: 't2-g1', tier: 2, kind: 'grammar', q: 'We ___ the report yesterday, so you can read it now.', o: ['finished', 'have finished', 'had finished', 'finish'], a: 0,
      why: 'Yesterday names a finished time, so use the past simple.' },
    { id: 't2-g2', tier: 2, kind: 'grammar', q: 'When I called the customer, she ___ to work, so I left a message.', o: ['drove', 'was driving', 'has driven', 'drives'], a: 1,
      why: 'She was in the middle of driving. Use the past continuous for an action in progress.' },
    { id: 't2-g3', tier: 2, kind: 'grammar', q: 'Could you tell me where ___?', o: ['is the manager\'s office', 'the manager\'s office is', 'does the manager\'s office is', 'the manager\'s office be'], a: 1,
      why: 'In an indirect question, keep statement order: where the office is.' },
    { id: 't2-v1', tier: 2, kind: 'vocab', q: 'We need to ___ a decision by Friday.', o: ['do', 'make', 'put', 'hold'], a: 1,
      why: 'The usual phrase is make a decision.' },
    { id: 't2-s1', tier: 2, kind: 'stress', q: 'Which word is stressed on the second syllable?', o: ['table', 'answer', 'reply', 'office'], a: 2,
      why: 'reply is re-PLY. The others are stressed on the first syllable: TA-ble, AN-swer, OF-fice.' },

    /* ---- level 3: B2 (units 4 to 6) ---- */
    { id: 't3-g1', tier: 3, kind: 'grammar', q: 'She asked me ___ the report.', o: ['if I had finished', 'if had I finished', 'that I had finished', 'did I finish'], a: 0,
      why: 'A reported yes/no question uses if and statement order, and the tense moves back: if I had finished.' },
    { id: 't3-g2', tier: 3, kind: 'grammar', q: 'If I ___ you, I would talk to the manager first.', o: ['am', 'were', 'will be', 'would be'], a: 1,
      why: 'For an unreal situation, use were after if: If I were you.' },
    { id: 't3-g3', tier: 3, kind: 'grammar', q: 'The new system ___ by the end of next month.', o: ['will install', 'will be installed', 'is installing', 'installs'], a: 1,
      why: 'The system receives the action, so use the passive: will be installed.' },
    { id: 't3-g4', tier: 3, kind: 'grammar', q: '___ the heavy traffic, we arrived on time.', o: ['Despite', 'Although', 'However', 'Because'], a: 0,
      why: 'Despite is followed by a noun phrase. Although needs a full clause: Although the traffic was heavy, ...' },
    { id: 't3-v1', tier: 3, kind: 'vocab', q: 'Before the client call, the manager asked us to ___ the details one more time.', o: ['go through', 'go across', 'go off', 'go by'], a: 0,
      why: 'Go through means to check something carefully, from start to finish.' },

    /* ---- level 4: B2+ (units 7 and 8) ---- */
    { id: 't4-g1', tier: 4, kind: 'grammar', q: 'The agent ___ performance improved the most this quarter will get the award.', o: ['who', 'whose', 'which', 'whom'], a: 1,
      why: 'Whose shows ownership: the agent\'s performance.' },
    { id: 't4-g2', tier: 4, kind: 'grammar', q: '___ the report, she realized that the numbers were wrong.', o: ['Reading', 'Read', 'To read', 'Having been read'], a: 0,
      why: 'An -ing clause shares the subject of the main clause: she was reading the report.' },
    { id: 't4-g3', tier: 4, kind: 'grammar', q: 'If we ___ the problem earlier, we would not have lost the client.', o: ['noticed', 'had noticed', 'would notice', 'have noticed'], a: 1,
      why: 'For an unreal past, use the third conditional: if + past perfect, would have + past participle.' },
    { id: 't4-v1', tier: 4, kind: 'vocab', q: 'We need a ___ that works for everyone. Neither side gets everything, but both get something.', o: ['compromise', 'competition', 'comparison', 'compliment'], a: 0,
      why: 'A compromise is an agreement in which each side accepts less than it wanted.' },
    { id: 't4-s1', tier: 4, kind: 'stress', q: 'Which word is stressed on the second syllable?', o: ['category', 'particular', 'necessary', 'comfortable'], a: 1,
      why: 'particular is par-TIC-u-lar. The other three are stressed on the first syllable.' },

    /* ---- level 5: early C1 (units 9 and 10) ---- */
    { id: 't5-g1', tier: 5, kind: 'grammar', q: '___ I need is a clear answer by Friday.', o: ['What', 'That', 'It', 'Which'], a: 0,
      why: 'A what-clause puts the focus on the idea: What I need is ...' },
    { id: 't5-g2', tier: 5, kind: 'grammar', q: 'The server is not responding. Someone ___ the cable by accident.', o: ['must have unplugged', 'must be unplugging', 'should have unplugged', 'would unplug'], a: 0,
      why: 'Use must have + past participle for a strong guess about the past.' },
    { id: 't5-g3', tier: 5, kind: 'grammar', q: 'She ___ me to double-check the figures.', o: ['suggested', 'insisted', 'advised', 'mentioned'], a: 2,
      why: 'Advise is followed by a person and to + verb. Suggest, insist and mention are not.' },
    { id: 't5-v1', tier: 5, kind: 'vocab', q: 'The results were absolutely ___. Nobody expected such a big improvement.', o: ['good', 'fantastic', 'very good', 'quite good'], a: 1,
      why: 'Absolutely goes with extreme adjectives like fantastic, not with ordinary ones like good.' },
    { id: 't5-r1', tier: 5, kind: 'reading', ctx: 'Fewer customers are writing to complain, yet the number of people closing their accounts has not dropped. We should not assume that silence means satisfaction.',
      q: 'What is the writer\'s point?', o: ['Complaints are the best measure of satisfaction.', 'Fewer complaints do not prove that customers are happy.', 'More people are closing accounts than before.', 'Customers who stay silent are always satisfied.'], a: 1,
      why: 'The writer warns that a fall in complaints does not show that customers are satisfied.' },

    /* ---- level 6: C1 (units 11 and 12) ---- */
    { id: 't6-g1', tier: 6, kind: 'grammar', q: 'Had I known about the delay, I ___ the client earlier.', o: ['would have called', 'would call', 'had called', 'will call'], a: 0,
      why: 'Had I known means If I had known. The result needs would have + past participle.' },
    { id: 't6-g2', tier: 6, kind: 'grammar', q: 'It was not until the client complained ___ we noticed the error.', o: ['that', 'when', 'than', 'which'], a: 0,
      why: 'The pattern is It was not until ... that ...' },
    { id: 't6-v1', tier: 6, kind: 'vocab', q: 'The consultant\'s advice was too ___. It applied to every department but did not help ours.', o: ['generic', 'genuine', 'gradual', 'generous'], a: 0,
      why: 'Generic describes something general that is not specific to one case.' },
    { id: 't6-v2', tier: 6, kind: 'vocab', q: 'She tried to ___ the tension in the room with a joke.', o: ['defuse', 'define', 'deserve', 'descend'], a: 0,
      why: 'To defuse the tension means to make a tense situation calmer.' },
    { id: 't6-y1', tier: 6, kind: 'style', q: 'Which sentence is the most appropriate in a formal email to a client?',
      o: ['I would be grateful if you could confirm the delivery date.', 'Tell me the delivery date ASAP.', 'Can you just say when it is coming?', 'I want to know the delivery date now.'], a: 0,
      why: 'A formal request is polite and indirect: I would be grateful if you could ...' },
    { id: 't6-r1', tier: 6, kind: 'reading', ctx: 'Although the project was technically completed on time, the team had to drop two of its core features to meet the deadline.',
      q: 'What does the writer suggest?', o: ['The team missed the deadline.', 'The project was a complete success.', 'Meeting the deadline came at a cost.', 'The two features were not important.'], a: 2,
      why: 'Technically signals a catch: the deadline was met, but only by dropping core features.' }
  ];

  function norm(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }

  /* a list of plain-words problems; empty when the bank is sound */
  function validateBank(bank) {
    var problems = [], seen = {};
    (Array.isArray(bank) ? bank : []).forEach(function (q, idx) {
      var id = q && typeof q.id === 'string' && q.id ? q.id : '';
      if (!id) { problems.push('item ' + (idx + 1) + ': needs an id'); id = '#' + (idx + 1); }
      else if (seen[id]) problems.push('duplicate id ' + id);
      seen[id] = true;
      if (!q || typeof q !== 'object') { problems.push(id + ': is not an object'); return; }
      if (!(Number.isInteger(q.tier) && q.tier >= 1 && q.tier <= TIER_COUNT)) problems.push(id + ': level must be 1 to ' + TIER_COUNT);
      if (KINDS.indexOf(q.kind) < 0) problems.push(id + ': kind must be one of ' + KINDS.join(', '));
      if (typeof q.q !== 'string' || !q.q.trim()) problems.push(id + ': needs a question');
      if (!Array.isArray(q.o) || q.o.length !== 4) problems.push(id + ': needs four answers');
      else {
        if (q.o.some(function (o) { return typeof o !== 'string' || !o.trim(); })) problems.push(id + ': every answer needs text');
        else if (q.o.map(norm).filter(function (x, i, a) { return a.indexOf(x) === i; }).length !== 4) problems.push(id + ': two answers are the same');
      }
      if (!(Number.isInteger(q.a) && q.a >= 0 && q.a <= 3)) problems.push(id + ': the answer index must be 0 to 3');
      if (typeof q.why !== 'string' || !q.why.trim()) problems.push(id + ': needs a reason');
    });
    return problems;
  }

  function shuffled(arr, rng) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* a copy of a question with its answers in a new order; a still points at the right words */
  function mixed(q, rng) {
    var order = shuffled([0, 1, 2, 3], rng), out = { id: q.id, tier: q.tier, kind: q.kind, q: q.q, o: order.map(function (i) { return q.o[i]; }), a: order.indexOf(q.a), why: q.why };
    if (q.ctx) out.ctx = q.ctx;
    return out;
  }

  /* a new test: four questions from each level, easiest level first. rng() gives a number from 0 up to 1. */
  function start(rng, bank) {
    var r = typeof rng === 'function' ? rng : Math.random, src = bank || BANK, items = [];
    for (var t = 1; t <= TIER_COUNT; t++) {
      shuffled(src.filter(function (q) { return q.tier === t; }), r).slice(0, PER_TIER).forEach(function (q) { items.push(mixed(q, r)); });
    }
    return { items: items, answers: [], done: false };
  }

  /* right answers in each finished level, in order; a level that is not finished yet is left out */
  function tierScores(items, answers) {
    var out = [], t, k, n;
    for (t = 0; (t + 1) * PER_TIER <= answers.length; t++) {
      for (n = 0, k = t * PER_TIER; k < (t + 1) * PER_TIER; k++) if (answers[k] === items[k].a) n++;
      out.push(n);
    }
    return out;
  }
  /* stop when the last level had one right or none, or the last two levels each had two or fewer */
  function tooHard(scores) {
    var n = scores.length;
    if (!n) return false;
    if (scores[n - 1] <= 1) return true;
    return n >= 2 && scores[n - 1] <= 2 && scores[n - 2] <= 2;
  }
  function highestPassed(scores) {
    for (var i = scores.length - 1; i >= 0; i--) if (scores[i] >= PASS) return i + 1;
    return 0;
  }

  function current(run) { return run.done ? null : run.items[run.answers.length] || null; }
  function progress(run) {
    var n = run.answers.length, k = run.done && n ? n - 1 : n;
    return { answered: n, total: run.items.length, tier: Math.floor(k / PER_TIER) + 1, inTier: (k % PER_TIER) + 1 };
  }
  /* choice: 0 to 3 for an answer, -1 for "I don't know". Returns a new run; the old one is not changed. */
  function answer(run, choice) {
    if (run.done) return run;
    if (!Number.isInteger(choice) || choice < -1 || choice > 3) throw new RangeError('choice must be -1 ("I don\'t know") or 0 to 3');
    var answers = run.answers.concat([choice]);
    var done = answers.length >= run.items.length || tooHard(tierScores(run.items, answers));
    return { items: run.items, answers: answers, done: done };
  }

  function levelFor(passed) { return LEVELS[passed] || ''; }
  function unitFor(passed) { return UNITS[passed] || 1; }

  function result(run) {
    var scores = tierScores(run.items, run.answers), passed = highestPassed(scores), correct = 0, missed = [];
    run.answers.forEach(function (c, i) {
      var q = run.items[i];
      if (c === q.a) correct++; else missed.push({ item: q, choice: c, right: q.o[q.a] });
    });
    return {
      scores: scores, passed: passed, level: levelFor(passed), unit: unitFor(passed),
      asked: run.answers.length, correct: correct, missed: missed,
      early: run.done && run.answers.length < run.items.length,
      note: passed === 0 ? 'below' : passed === TIER_COUNT ? 'top' : 'ok'
    };
  }

  return {
    PER_TIER: PER_TIER, PASS: PASS, TIERS: TIERS, BANK: BANK, KINDS: KINDS,
    validateBank: validateBank, start: start, current: current, progress: progress, answer: answer, result: result,
    levelFor: levelFor, unitFor: unitFor
  };
})();
export default Placement;
