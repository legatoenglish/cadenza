/* Cadenza core: scheduling, sentences, import/export, stats. No DOM, no network. */
export const Core = (function () {
  'use strict';

  var MIN = 60000;
  var DAY = 86400000;
  var GRADES = ['again', 'hard', 'good', 'easy'];

  /* ---------- dates (local calendar, never 24h arithmetic) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function startOfDay(ts) {
    var d = new Date(ts);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }
  function addDays(ts, n) {
    var d = new Date(ts);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
  }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function isObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

  /* ---------- spaced repetition ---------- */
  function newState() { return { e: 2.5, i: 0, r: 0, l: 0, d: 0, t: 0, s: 'new' }; }

  function schedule(card, grade, now) {
    if (GRADES.indexOf(grade) < 0) throw new Error('Unknown grade: ' + grade);
    var c = Object.assign(newState(), card);
    var wasReview = c.s === 'review';
    var e = c.e, i = c.i, r = c.r, l = c.l, s, d;

    if (grade === 'again') {
      if (wasReview) { l += 1; e = clamp(e - 0.2, 1.3, 3); }
      i = 0; r = 0; s = 'learn'; d = now + MIN;
    } else if (grade === 'hard') {
      if (wasReview) {
        e = clamp(e - 0.15, 1.3, 3);
        i = Math.min(365, Math.max(i + 1, Math.round(i * 1.2)));
        s = 'review'; d = addDays(now, i);
      } else {
        s = 'learn'; d = now + 10 * MIN;
      }
    } else if (grade === 'good') {
      var g = r === 0 ? 1 : r === 1 ? 3 : Math.max(i + 1, Math.round(i * e));
      i = Math.min(365, Math.max(1, g));
      r += 1; s = 'review'; d = addDays(now, i);
    } else {
      var n = r === 0 ? 3 : r === 1 ? 6 : Math.round(i * e * 1.3);
      i = Math.min(365, Math.max(1, n));
      e = clamp(e + 0.15, 1.3, 3);
      r += 1; s = 'review'; d = addDays(now, i);
    }
    return { e: e, i: i, r: r, l: l, d: d, t: now, s: s };
  }

  function trim1(x) {
    var s = x.toFixed(1);
    return s.slice(-2) === '.0' ? s.slice(0, -2) : s;
  }
  function fmtDays(n) {
    if (n < 30) return n + 'd';
    if (n < 365) return trim1(n / 30.4) + 'mo';
    return trim1(n / 365) + 'y';
  }
  function fmtWait(ms) {
    var m = Math.max(1, Math.round(ms / MIN));
    return m < 60 ? m + 'm' : Math.round(m / 60) + 'h';
  }
  function preview(card, now) {
    var out = {};
    GRADES.forEach(function (g) {
      var n = schedule(card, g, now);
      out[g] = n.s === 'review' ? fmtDays(n.i) : fmtWait(n.d - now);
    });
    return out;
  }
  function isDue(card, now) {
    return !!(card && card.s && card.s !== 'new' && card.d <= now);
  }

  function buildQueue(o) {
    var states = o.states, now = o.now;
    var newPerDay = o.newPerDay == null ? 5 : o.newPerDay;
    var room = Math.max(0, newPerDay - (o.newToday || 0));
    var reviews = o.ids
      .filter(function (id) { return isDue(states[id], now); })
      .sort(function (a, b) { return states[a].d - states[b].d; });
    var news = o.ids
      .filter(function (id) { return !states[id] || states[id].s === 'new'; })
      .slice(0, room);
    return { reviews: reviews, news: news };
  }

  /* ---------- sentences with {target} marks ---------- */
  function cloze(ex) {
    ex = String(ex || '');
    var m = /\{([^{}]+)\}/.exec(ex);
    if (!m) return null;
    var before = ex.slice(0, m.index).replace(/[{}]/g, '');
    var after = ex.slice(m.index + m[0].length).replace(/[{}]/g, '');
    return { text: before + '____' + after, answer: m[1], before: before, after: after };
  }
  function parts(ex) {
    ex = String(ex || '');
    var out = [], re = /\{([^{}]+)\}/g, last = 0, m;
    while ((m = re.exec(ex))) {
      if (m.index > last) out.push({ t: ex.slice(last, m.index), m: false });
      out.push({ t: m[1], m: true });
      last = m.index + m[0].length;
    }
    if (last < ex.length) out.push({ t: ex.slice(last), m: false });
    return out;
  }
  function plain(ex) { return String(ex || '').replace(/[{}]/g, ''); }

  /* ---------- typed answers ---------- */
  function editDistance(a, b) {
    a = String(a); b = String(b);
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function norm(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[‘’ʼ]/g, "'")
      .replace(/[.,!?;:"“”()\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function checkTyped(typed, answer, lemma) {
    var t = norm(typed);
    if (!t) return 'no';
    var cands = [answer, lemma].filter(Boolean).map(norm);
    if (cands.indexOf(t) >= 0) return 'ok';
    var best = 99;
    cands.forEach(function (c) { if (c.length >= 5) best = Math.min(best, editDistance(t, c)); });
    return best <= 1 ? 'almost' : 'no';
  }

  /* several accepted answers: the best verdict wins */
  function gradeFill(typed, answers) {
    var rank = { no: 0, almost: 1, ok: 2 }, best = 'no';
    (answers || []).forEach(function (a) {
      var v = checkTyped(typed, a);
      if (rank[v] > rank[best]) best = v;
    });
    return best;
  }
  /* which words of the target did the speaker say? */
  function words(s) { return norm(s).replace(/'/g, '').split(' ').filter(Boolean); }
  function diffWords(target, said) {
    var heard = {};
    words(said).forEach(function (w) { heard[w] = (heard[w] || 0) + 1; });
    var out = words(target).map(function (w) {
      var hit = heard[w] > 0;
      if (hit) heard[w]--;
      return { w: w, hit: hit };
    });
    var n = out.filter(function (x) { return x.hit; }).length;
    return { words: out, score: out.length ? n / out.length : 0 };
  }

  /* ---------- multiple choice ---------- */
  function shuffle(arr, rng) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(rng() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function makeChoices(card, pool, kind, rng) {
    rng = rng || Math.random;
    var text = function (c) { return kind === 'def2word' ? c.w : c.def; };
    var correct = text(card);
    var others = pool.filter(function (p) { return p.id !== card.id && text(p) && text(p) !== correct; });
    var rank = function (p) { return (p.pos === card.pos ? 0 : 2) + (p.deck === card.deck ? 0 : 1); };
    var ordered = shuffle(others, rng).sort(function (a, b) { return rank(a) - rank(b); });
    var seen = {}, picks = [];
    seen[correct] = true;
    for (var k = 0; k < ordered.length && picks.length < 3; k++) {
      var t = text(ordered[k]);
      if (!seen[t]) { seen[t] = true; picks.push({ text: t, ok: false }); }
    }
    return { options: shuffle([{ text: correct, ok: true }].concat(picks), rng) };
  }

  /* ---------- csv / tsv ---------- */
  function csvCell(v) {
    var s = v == null ? '' : String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCSV(rows, cols) {
    var lines = [cols.map(function (c) { return csvCell(c[1]); }).join(',')];
    rows.forEach(function (r) {
      lines.push(cols.map(function (c) { return csvCell(r[c[0]]); }).join(','));
    });
    return '﻿' + lines.join('\r\n');
  }

  function parseDelimited(text) {
    text = String(text || '').replace(/^﻿/, '');
    var lines = text.split(/\r?\n/), k = 0;
    while (k < lines.length && (/^\s*#/.test(lines[k]) || !lines[k].trim())) k++;
    if (k >= lines.length) return [];
    var first = lines[k];
    var count = function (ch) {
      var q = false, n = 0;
      for (var x = 0; x < first.length; x++) {
        if (first[x] === '"') q = !q;
        else if (first[x] === ch && !q) n++;
      }
      return n;
    };
    var cand = ['\t', ',', ';'].map(function (ch) { return [ch, count(ch)]; })
      .sort(function (a, b) { return b[1] - a[1]; });
    var delim = cand[0][1] > 0 ? cand[0][0] : '\t';

    var body = lines.slice(k).join('\n');
    var rows = [], row = [], cell = '', q = false;
    var endCell = function () { row.push(cell.trim()); cell = ''; };
    var endRow = function () {
      endCell();
      if (row.some(function (x) { return x !== ''; })) rows.push(row);
      row = [];
    };
    for (var i = 0; i < body.length; i++) {
      var c = body[i];
      if (q) {
        if (c === '"') { if (body[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"' && cell === '') q = true;
      else if (c === delim) endCell();
      else if (c === '\n' || c === '\r') { if (c === '\r' && body[i + 1] === '\n') i++; endRow(); }
      else cell += c;
    }
    endRow();
    return rows;
  }

  function importRows(rows) {
    var out = [];
    rows.forEach(function (r, idx) {
      var w = (r[0] || '').trim();
      if (!w) return;
      if (idx === 0 && /^(word|front|term|vocab(ulary)?|expression|phrase)$/i.test(w)) return;
      var ex = (r[2] || '').trim();
      if (ex && !/\{[^{}]+\}/.test(ex)) {
        var re = new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\<!-- INLINE_JS -->') + '\\w*', 'i');
        ex = ex.replace(re, function (m) { return '{' + m + '}'; });
      }
      out.push({ w: w, def: (r[1] || '').trim(), ex: ex, note: (r[3] || '').trim() });
    });
    return out;
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function oneLine(s) { return escHtml(s).replace(/\t/g, ' ').replace(/\r?\n/g, '<br>'); }
  function ankiTSV(cards) {
    var lines = ['#separator:tab', '#html:true', '#tags column:3'];
    cards.forEach(function (c) {
      var cz = cloze(c.ex);
      var front = oneLine(c.def) + (cz ? '<br><br>' + oneLine(cz.text) : '');
      var back = '<b>' + oneLine(c.w) + '</b>' +
        (c.ipa ? ' ' + oneLine(c.ipa) : '') +
        (c.ex ? '<br>' + oneLine(plain(c.ex)) : '') +
        (c.note ? '<br><i>' + oneLine(c.note) + '</i>' : '');
      lines.push([front, back, String(c.deck || 'upper-shelf').replace(/\s+/g, '_')].join('\t'));
    });
    return lines.join('\n') + '\n';
  }

  /* ---------- stats ---------- */
  function active(d) { return !!d && ((d.rv || 0) + (d.nw || 0) + (d.ls || 0) + (d.sp || 0)) > 0; }
  function streak(days, now) {
    var t = startOfDay(now), n = 0;
    if (!active(days[dayKey(t)])) t = addDays(t, -1);
    while (active(days[dayKey(t)])) { n++; t = addDays(t, -1); }
    return n;
  }
  var LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  function weekBars(days, now) {
    var out = [], today = startOfDay(now);
    for (var k = 6; k >= 0; k--) {
      var t = addDays(today, -k), key = dayKey(t), d = days[key] || {};
      out.push({ key: key, label: LETTERS[new Date(t).getDay()], n: (d.rv || 0) + (d.nw || 0), today: k === 0 });
    }
    return out;
  }
  function mastery(ids, states) {
    var m = { new: 0, learning: 0, young: 0, mature: 0 };
    ids.forEach(function (id) {
      var st = states[id];
      if (!st || st.s === 'new') m.new++;
      else if (st.s === 'learn') m.learning++;
      else if (st.i >= 21) m.mature++;
      else m.young++;
    });
    return m;
  }
  function keepMissing(ids, states, min) {
    return ids
      .filter(function (id) { return states[id] && states[id].l >= min; })
      .sort(function (a, b) { return states[b].l - states[a].l; });
  }
  function rotate(list, now) {
    if (!list.length) return undefined;
    var d = new Date(now);
    var n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
    return list[n % list.length];
  }

  /* ---------- stress display ---------- */
  function parseSyl(str) {
    if (!str) return [];
    return String(str).split('·').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
      var m = /^([ˈˌ])?(.*)$/.exec(x);
      return { t: m[2], s: m[1] === 'ˈ' ? 1 : m[1] === 'ˌ' ? 2 : 0 };
    });
  }

  /* ---------- saved state ---------- */
  /* the result of the placement test: when, how many levels were passed, the unit to start at, and the score for each level.
     A result that does not make sense is dropped rather than repaired. */
  function cleanPlaced(p) {
    if (!isObj(p)) return null;
    var passed = p.passed, unit = p.unit;
    if (!(Number.isInteger(passed) && passed >= 0 && passed <= 6)) return null;
    if (!(Number.isInteger(unit) && unit >= 1 && unit <= 99)) return null;
    var scores = Array.isArray(p.scores) ? p.scores.slice(0, 6).map(function (x) { var n = num(x, 0, 4, 0); return Math.floor(n); }) : [];
    return { at: num(p.at, 0, TS_MAX, 0), passed: passed, unit: unit, scores: scores };
  }
  function normalizeState(raw) {
    var r = isObj(raw) ? raw : {};
    var st = isObj(r.settings) ? r.settings : {};
    var n = st.newPerDay === undefined || st.newPerDay === null ? NaN : Number(st.newPerDay);
    return {
      v: 1,
      u: Number(r.u) || 0,
      placed: cleanPlaced(r.placed),
      cards: isObj(r.cards) ? r.cards : {},
      custom: Array.isArray(r.custom) ? r.custom : [],
      days: isObj(r.days) ? r.days : {},
      tried: isObj(r.tried) ? r.tried : {},
      lessons: isObj(r.lessons) ? r.lessons : {},
      stories: isObj(r.stories) ? r.stories : {},
      shadow: isObj(r.shadow) ? r.shadow : {},
      known: isObj(r.known) ? r.known : {},
      fixes: Array.isArray(r.fixes) ? r.fixes : [],
      settings: {
        newPerDay: Number.isFinite(n) ? clamp(Math.round(n), 1, 20) : 5,
        mode: ['flash', 'quiz', 'type'].indexOf(st.mode) >= 0 ? st.mode : 'flash',
        voice: typeof st.voice === 'string' ? st.voice.slice(0, 120) : ''
      }
    };
  }
  function pickNewer(a, b) {
    if (!a) return b || null;
    if (!b) return a;
    return (b.u || 0) > (a.u || 0) ? b : a;
  }
  function compactDays(days, now, keep) {
    var cutoff = dayKey(addDays(startOfDay(now), -keep)), out = {};
    Object.keys(days).sort().forEach(function (k) { if (k >= cutoff) out[k] = days[k]; });
    return out;
  }

  /* ---------- backup and restore: a file the learner keeps, so a browser that clears its data cannot take the progress with it ---------- */
  var BACKUP_MAX = 5 * 1024 * 1024;
  var BAD_KEYS = { '__proto__': 1, 'constructor': 1, 'prototype': 1 };
  var DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
  var CARD_STATES = ['new', 'learn', 'review'];
  var TS_MAX = 8.64e15;

  function num(x, lo, hi, fallback) {
    var n = typeof x === 'number' || (typeof x === 'string' && x.trim() !== '') ? Number(x) : NaN;
    return Number.isFinite(n) && n >= lo && n <= hi ? n : fallback;
  }
  function str(x, max) { return typeof x === 'string' ? x.slice(0, max) : ''; }
  function entries(map, keep) {
    var out = {};
    if (!isObj(map)) return out;
    Object.keys(map).slice(0, 50000).forEach(function (k) {
      if (BAD_KEYS[k] || k.length > 80) return;
      var v = keep(map[k], k);
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  /* the same shape as normalizeState gives, with every entry checked, so nothing on screen can break on a damaged file */
  function cleanState(raw) {
    var st = normalizeState(raw);
    st.u = num(st.u, 0, TS_MAX, 0);
    st.cards = entries(st.cards, function (c) {
      if (!isObj(c)) return undefined;
      return {
        e: num(c.e, 1, 10, 2.5), i: num(c.i, 0, 1e5, 0), r: num(c.r, 0, 1e6, 0), l: num(c.l, 0, 1e6, 0),
        d: num(c.d, 0, TS_MAX, 0), t: num(c.t, 0, TS_MAX, 0), s: CARD_STATES.indexOf(c.s) >= 0 ? c.s : 'new'
      };
    });
    st.lessons = entries(st.lessons, function (l) {
      return isObj(l) ? { n: num(l.n, 0, 1e6, 0), s: num(l.s, 0, 1000, 0), d: num(l.d, 0, TS_MAX, 0) } : undefined;
    });
    st.days = entries(st.days, function (d, k) {
      return DAY_KEY.test(k) && isObj(d) ? { ls: num(d.ls, 0, 1e5, 0), rv: num(d.rv, 0, 1e5, 0), nw: num(d.nw, 0, 1e5, 0), sp: num(d.sp, 0, 1e5, 0) } : undefined;
    });
    st.stories = entries(st.stories, function (t) { var n = num(t, 1, TS_MAX, 0); return n ? n : undefined; });
    st.shadow = entries(st.shadow, function (t) { var n = num(t, 1, TS_MAX, 0); return n ? n : undefined; });
    st.known = entries(st.known, function (v) { return v === 1 ? 1 : undefined; });
    st.tried = entries(st.tried, function (v) { var n = num(v, 0, TS_MAX, -1); return n >= 0 ? n : undefined; });
    st.custom = st.custom.filter(function (c) { return isObj(c) && typeof c.id === 'string' && c.id && c.id.length <= 64 && typeof c.w === 'string' && c.w; }).slice(0, 5000).map(function (c) {
      return { id: c.id, w: str(c.w, 80), pos: str(c.pos, 40), ipa: str(c.ipa, 120), syl: str(c.syl, 120), def: str(c.def, 500), ex: str(c.ex, 500), note: str(c.note, 500) };
    });
    st.fixes = [];
    return st;
  }
  function counts(st) {
    var done = Object.keys(st.lessons).filter(function (id) { return st.lessons[id] && st.lessons[id].d; }).length;
    return { lessons: done, words: Object.keys(st.cards).length, stories: Object.keys(st.stories).length };
  }
  function hasProgress(st) {
    if (!st) return false;
    var c = counts(normalizeState(st));
    var days = isObj(st.days) ? st.days : {};
    return c.lessons + c.words + c.stories + (Array.isArray(st.custom) ? st.custom.length : 0) > 0 || Object.keys(days).some(function (k) { return active(days[k]); });
  }
  function makeBackup(st, theme, now) {
    return { app: 'cadenza', format: 1, exportedAt: new Date(now).toISOString(), theme: theme === 'light' || theme === 'dark' ? theme : 'auto', state: normalizeState(st) };
  }
  function looksLikeState(o) {
    return o.app === undefined && ['cards', 'lessons', 'days', 'stories', 'known', 'custom'].some(function (k) { return isObj(o[k]) || Array.isArray(o[k]); });
  }
  function parseBackup(text) {
    if (typeof text !== 'string') return { ok: false, reason: 'not-json' };
    if (text.length > BACKUP_MAX) return { ok: false, reason: 'too-big' };
    if (!text.trim()) return { ok: false, reason: 'empty' };
    var data;
    try { data = JSON.parse(text); } catch (e) { return { ok: false, reason: 'not-json' }; }
    if (!isObj(data)) return { ok: false, reason: 'not-backup' };
    var raw, theme = 'auto', at = null;
    if (data.app === 'cadenza') {
      if (typeof data.format === 'number' && data.format > 1) return { ok: false, reason: 'newer-format' };
      if (data.format !== 1 || !isObj(data.state)) return { ok: false, reason: 'not-backup' };
      raw = data.state;
      if (data.theme === 'light' || data.theme === 'dark') theme = data.theme;
      if (typeof data.exportedAt === 'string' && !isNaN(Date.parse(data.exportedAt))) at = data.exportedAt;
    } else if (looksLikeState(data)) {
      raw = data; // a progress file saved by the first prototype
    } else {
      return { ok: false, reason: 'not-backup' };
    }
    var st = cleanState(raw);
    return { ok: true, state: st, theme: theme, exportedAt: at, counts: counts(st) };
  }
  function backupDue(st, last, now) {
    if (!hasProgress(st)) return false;
    if (!last) return true;
    return last <= now && now - last >= 7 * DAY;
  }
  function backupName(now) { return 'cadenza-progress-' + dayKey(now) + '.json'; }

  return {
    MIN: MIN, DAY: DAY,
    dayKey: dayKey, startOfDay: startOfDay, addDays: addDays,
    newState: newState, schedule: schedule, preview: preview, isDue: isDue, buildQueue: buildQueue,
    fmtDays: fmtDays, fmtWait: fmtWait,
    cloze: cloze, parts: parts, plain: plain,
    editDistance: editDistance, checkTyped: checkTyped, gradeFill: gradeFill, diffWords: diffWords, makeChoices: makeChoices,
    toCSV: toCSV, parseDelimited: parseDelimited, importRows: importRows, ankiTSV: ankiTSV,
    streak: streak, weekBars: weekBars, mastery: mastery, keepMissing: keepMissing, rotate: rotate,
    parseSyl: parseSyl, normalizeState: normalizeState, pickNewer: pickNewer, compactDays: compactDays,
    hasProgress: hasProgress, makeBackup: makeBackup, parseBackup: parseBackup, backupDue: backupDue, backupName: backupName
  };
})();
export default Core;
