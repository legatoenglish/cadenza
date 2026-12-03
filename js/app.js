/* Cadenza app: Today, Path, Stories, Words, Speak. One module; sections are marked app.NN. */
import { Core } from './core.js';
import { COURSE } from './course.js';
import { STORIES } from './stories.js';
import { EXTRA_SCENES, SCRIPTS } from './scenes.js';
import { Placement } from './placement.js';
import { Shadow } from './shadow.js';



/* -- app.01-util.js -- */
/* ---------- helpers: every piece of text goes in through textContent ---------- */
var doc = document;
var BOOL_PROPS = { checked: 1, disabled: 1, hidden: 1, selected: 1, required: 1, open: 1, readOnly: 1 };

function add(el, kids) {
  (Array.isArray(kids) ? kids : [kids]).forEach(function (k) {
    if (k == null || k === false) return;
    if (Array.isArray(k)) add(el, k);
    else el.appendChild(typeof k === 'object' ? k : doc.createTextNode(String(k)));
  });
}
function h(tag, a, kids) {
  var el = doc.createElement(tag);
  if (a) Object.keys(a).forEach(function (k) {
    var v = a[k];
    if (v == null || v === false) return;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'value') el.value = v;
    else if (BOOL_PROPS[k]) el[k] = !!v;
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'href') { if (/^https:\/\//.test(v)) el.setAttribute('href', v); }
    else el.setAttribute(k, v === true ? '' : String(v));
  });
  add(el, kids);
  return el;
}
function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
function $(sel, root) { return (root || doc).querySelector(sel); }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
function shuffle(arr) {
  var a = arr.slice(), i, j, t;
  for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function dateLabel(ts) {
  return new Date(ts).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}
function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

/* ---------- toast ---------- */
var toastTimer = null;
function toast(msg) {
  var t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.className = ''; }, 3200);
}

/* ---------- clipboard: only from a click, with a textarea fallback ---------- */
function copyText(text) {
  return new Promise(function (resolve) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(legacyCopy(text)); });
        return;
      }
    } catch (e) { /* fall through */ }
    resolve(legacyCopy(text));
  });
}
function legacyCopy(text) {
  try {
    var ta = h('textarea', { 'aria-hidden': 'true', tabindex: '-1', style: 'position:fixed;left:-9999px;top:0' });
    ta.value = text;
    doc.body.appendChild(ta);
    ta.select();
    var ok = doc.execCommand && doc.execCommand('copy');
    doc.body.removeChild(ta);
    return !!ok;
  } catch (e) { return false; }
}

var LOGO_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M11 8h18a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H21l-6.5 5.5V30H11a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" fill="#FFFBF0"/><circle cx="13" cy="19.5" r="2.3" fill="#A78BFA"/><circle cx="20" cy="19" r="4.3" fill="#6D28D9"/><circle cx="27" cy="19.5" r="2.3" fill="#A78BFA"/><circle cx="33.5" cy="7.5" r="3.3" fill="#14B8A6"/></svg>';
function logoSvg() { var t = doc.createElement('template'); t.innerHTML = LOGO_SVG; return t.content.firstChild; }

/* ---------- small icons for the tab bar ---------- */
var ICONS = {
  today: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  path: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z',
  words: 'M7 7h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM9 4h9M4 10v8',
  sound: 'M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  slow: 'M12 6v6l4 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6 6 18',
  stop: 'M7 7h10v10H7z',
  play: 'M8 5v14l11-7z',
  loop: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4',
  speak: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  stories: 'M7 3h10a1 1 0 0 1 1 1v17l-6-3.5L6 21V4a1 1 0 0 1 1-1z'
};
function icon(name, size) {
  var ns = 'http://www.w3.org/2000/svg';
  var svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size || 22));
  svg.setAttribute('height', String(size || 22));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.7');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  var p = doc.createElementNS(ns, 'path');
  p.setAttribute('d', ICONS[name] || '');
  svg.appendChild(p);
  return svg;
}

/* ---------- the signature: stress beats ---------- */
function beats(syl, big) {
  var list = Core.parseSyl(syl);
  if (!list.length) return null;
  var said = list.map(function (x) { return x.s === 1 ? x.t.toUpperCase() : x.t; }).join(' ');
  var wrap = h('span', { class: 'beats' + (big ? ' big' : ''), role: 'img', 'aria-label': 'Stress pattern: ' + said });
  list.forEach(function (x) {
    wrap.appendChild(h('span', { class: 'b s' + x.s, 'aria-hidden': 'true' }, [
      h('i', { class: 'dot' }),
      h('span', { class: 'syl', text: x.t })
    ]));
  });
  return wrap;
}

/* a sentence with its target word marked */
function sentence(ex, opts) {
  opts = opts || {};
  var el = h('span', { class: 'sent' });
  Core.parts(ex).forEach(function (p) {
    if (!p.m) { el.appendChild(doc.createTextNode(p.t)); return; }
    el.appendChild(opts.blank ? h('span', { class: 'blank', 'aria-label': 'blank' }, ' ') : h('mark', { class: 'mark', text: p.t }));
  });
  return el;
}


/* -- app.02-store.js -- */
/* ---------- saved state: on this device only ---------- */
var S = { st: Core.normalizeState(null), loaded: false };
var THEME_KEY = 'c1-path:theme';
var STORE_KEY = 'c1-path:v1:local';

function lsGet() { try { var r = localStorage.getItem(STORE_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function lsPut(o) { try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) { /* storage may be blocked */ } }

function loadState() {
  S.st = Core.normalizeState(lsGet());
  S.st.days = Core.compactDays(S.st.days, Date.now(), 120);
  S.loaded = true;
  return Promise.resolve();
}

function bump() {
  S.st.u = Date.now();
  lsPut(S.st);
}

/* ---------- words and the learner's deck ---------- */
var _all = null, _map = null;
function resetCards() { _all = null; _map = null; }
function allCards() {
  if (_all) return _all;
  _all = COURSE.words.map(function (w) { return Object.assign({ deck: w.set }, w); });
  S.st.custom.forEach(function (c) { _all.push(Object.assign({ pos: '', ipa: '', syl: '', note: '', def: '', ex: '' }, c, { deck: 'added' })); });
  _map = {};
  _all.forEach(function (c) { _map[c.id] = c; });
  return _all;
}
function byId(id) { allCards(); return _map[id]; }
function setList() {
  return COURSE.sets.concat([{ id: 'added', title: 'Added by you', kind: 'mine', words: S.st.custom.map(function (c) { return c.id; }) }]);
}
function setById(id) { return setList().filter(function (s) { return s.id === id; })[0]; }
function inDeck(id) { return !!S.st.cards[id]; }
function deckIds() { return Object.keys(S.st.cards).filter(function (id) { return !!byId(id); }); }
function idsIn(deck) {
  if (deck === 'mine') return deckIds();
  if (deck === 'all') return allCards().map(function (c) { return c.id; });
  var s = setById(deck);
  return s ? s.words.slice() : [];
}
function addToDeck(ids) {
  var n = 0;
  ids.forEach(function (id) { if (!S.st.cards[id] && !S.st.known[id] && byId(id)) { S.st.cards[id] = Core.newState(); n++; } });
  if (n) bump();
  return n;
}
function removeFromDeck(id) { delete S.st.cards[id]; bump(); }
function markKnown(id) { delete S.st.cards[id]; S.st.known[id] = 1; bump(); }
function stateOf(id) { return S.st.cards[id] || Core.newState(); }
function counts() {
  var now = Date.now(), ids = deckIds(), d = S.st.days[Core.dayKey(now)] || {};
  var q = Core.buildQueue({ ids: ids, states: S.st.cards, now: now, newPerDay: S.st.settings.newPerDay, newToday: d.nw || 0 });
  return { due: q.reviews.length, fresh: q.news.length, total: ids.length, queue: q, m: Core.mastery(ids, S.st.cards) };
}
function addCustom(c) { S.st.custom.push(c); resetCards(); S.st.cards[c.id] = Core.newState(); bump(); }
function removeCustom(id) {
  S.st.custom = S.st.custom.filter(function (x) { return x.id !== id; });
  delete S.st.cards[id];
  resetCards();
  bump();
}
function setTitle(id) { var s = setById(id); return s ? s.title : id; }
function bumpDay(field, n) {
  var k = Core.dayKey(Date.now());
  var d = S.st.days[k] || (S.st.days[k] = {});
  d[field] = (d[field] || 0) + (n || 1);
}

/* ---------- the path ---------- */
var _lessons = null;
function allLessons() {
  if (_lessons) return _lessons;
  _lessons = [];
  COURSE.units.forEach(function (u) { u.lessons.forEach(function (l) { _lessons.push(Object.assign({ unit: u.n }, l)); }); });
  return _lessons;
}
function lessonById(id) { return allLessons().filter(function (l) { return l.id === id; })[0]; }
function isDone(id) { return !!(S.st.lessons[id] && S.st.lessons[id].d); }
function completeLesson(id, score) {
  var L = S.st.lessons[id] || { n: 0, s: 0 };
  L.d = Date.now(); L.n++; L.s = Math.max(L.s || 0, Math.round(score || 0));
  S.st.lessons[id] = L;
  bumpDay('ls', 1);
  bump();
  if (Object.keys(S.st.lessons).filter(isDone).length === 1) keepStorage();
}
/* asks the browser not to clear this site's saved progress when it is short of space */
function keepStorage() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ } }
/* the unit the placement test chose, or 1. Earlier units stay open on the path; they are just not "next". */
function placedUnit() { var p = S.st.placed; return p && p.unit >= 1 && p.unit <= COURSE.units.length ? p.unit : 1; }
function nextLesson() {
  var from = placedUnit(), open = allLessons().filter(function (l) { return !isDone(l.id); });
  return open.filter(function (l) { return l.unit >= from; })[0] || open[0] || null;
}
function unitProgress(u) {
  var done = u.lessons.filter(function (l) { return isDone(l.id); }).length;
  return { done: done, total: u.lessons.length };
}

/* ---------- theme ---------- */
function applyTheme(t) {
  var r = doc.documentElement;
  if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t); else r.removeAttribute('data-theme');
}
function loadTheme() { try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { return 'auto'; } }
function setTheme(t) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignore */ } applyTheme(t); }

/* ---------- files: a real download from the page ---------- */
function downloadFile(filename, text, type) {
  try {
    var url = URL.createObjectURL(new Blob([text], { type: type || 'text/plain;charset=utf-8' }));
    var a = doc.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return true;
  } catch (e) { return false; }
}
function exportFile(slot, filename, text, type, onSaved) {
  clear(slot);
  if (downloadFile(filename, text, type)) { toast('Saved ' + filename); if (onSaved) onSaved(); return; }
  var ta = h('textarea', { class: 'field-box mono', readonly: '', rows: '6', 'aria-label': 'File contents' });
  ta.value = text;
  slot.appendChild(h('div', { class: 'stack' }, [
    h('p', { class: 'small mute', text: 'This browser cannot save files. Copy the text and paste it into a file named ' + filename + '.' }),
    ta,
    h('button', { class: 'btn small', type: 'button', text: 'Copy text', onclick: function () { copyText(text).then(function (ok) { toast(ok ? 'Copied' : 'Select the text and copy it by hand'); }); } })
  ]));
}


/* -- app.03-scenes.js -- */
/* ---------- scenes: the work conversations on the Speak tab ---------- */
var SCENES = (function () {
  var left = {}, out = [];
  COURSE.scenes.concat(EXTRA_SCENES).forEach(function (s) { left[s.id] = s; });
  COURSE.units.forEach(function (u) {
    u.lessons.forEach(function (l) { if (l.type === 'speak' && left[l.scene]) { out.push(left[l.scene]); delete left[l.scene]; } });
  });
  Object.keys(left).forEach(function (id) { out.push(left[id]); });
  return out;
})();
function sceneById(id) { return SCENES.filter(function (s) { return s.id === id; })[0] || null; }

var WHO = 'an English learner at B2 who is aiming for C1 and wants natural American English.';

/* optional: a prompt to paste into any AI chat that has a voice mode, so it can play the other person */
function voicePrompt(scene) {
  var due = counts().queue.reviews.slice(0, 8).map(byId).filter(Boolean);
  var words = due.length
    ? due.map(function (c) { return c.w + ' (' + c.def + ')'; }).join('; ')
    : 'no words are due today, so skip this step';
  return [
    'Let us do a spoken English practice session. Use voice mode, speak American English at a natural pace, and keep your turns short.',
    '',
    'Step 1, three minutes: review these words with me one at a time. Ask me to use each one in a sentence about my work. Words: ' + words + '.',
    '',
    'Step 2, eight minutes: role-play. You are ' + scene.ai + ' I am ' + WHO + ' Start the scene yourself with: "' + scene.open + '" Keep every turn under 30 words and ask one question at a time.',
    '',
    'After each of my turns, give one correction in one sentence (what I said, what is more natural, why), then continue the scene. If you could not understand a word I said, tell me which one.',
    '',
    'Step 3: finish with my level estimate between B2 and C1, my three most repeated mistakes, and five new words, each in a full example sentence. Skip words I already know.'
  ].join('\n');
}


/* -- app.04-audio.js -- */
/* ---------- audio: the device's American English voice ---------- */
var AUDIO = { voice: null, list: [] };
function canSpeak() { return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function'; }
function loadVoices() {
  if (!canSpeak()) return;
  var vs = speechSynthesis.getVoices() || [];
  AUDIO.list = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); });
  var pref = [/google us english/i, /samantha/i, /(aria|jenny|ava|andrew|emma|brian).*natural/i, /allison|ava|nicky|evan|zoe|joelle/i, /alex/i, /zira|david|mark/i];
  var v = AUDIO.list.filter(function (x) { return x.name === S.st.settings.voice; })[0];
  for (var i = 0; i < pref.length && !v; i++) v = AUDIO.list.filter(function (x) { return pref[i].test(x.name); })[0];
  AUDIO.voice = v || AUDIO.list[0] || null;
}
if (canSpeak()) { try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) { /* ignore */ } }
/* an online voice cannot speak with no connection, so use one stored on the device then */
function pickVoice() {
  var v = AUDIO.voice;
  if (v && v.localService === false && navigator.onLine === false) v = AUDIO.list.filter(function (x) { return x.localService; })[0] || v;
  return v;
}

function sayText(text, rate) {
  if (!canSpeak()) { toast('This device cannot play audio here.'); return; }
  if (!AUDIO.list.length) loadVoices();
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(Core.plain(text).replace(/\s*\([^)]*\)\s*/g, ' ').trim());
    u.lang = 'en-US';
    var vc = pickVoice(); if (vc) u.voice = vc;
    u.rate = rate || 0.95;
    speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}
function audioBtn(text, slow) {
  if (!canSpeak()) return null;
  return h('button', {
    class: 'audio-btn' + (slow ? ' slow' : ''), type: 'button',
    'aria-label': (slow ? 'Listen at slow speed: ' : 'Listen: ') + Core.plain(text),
    onclick: function (e) { e.stopPropagation(); sayText(text, slow ? 0.62 : 0.95); }
  }, [icon(slow ? 'slow' : 'sound', 18), slow ? h('span', { class: 'ab-t', text: 'slow' }) : null]);
}

/* ---------- recording: the learner's own voice. It stays on this screen and is never uploaded ---------- */
var REC = { rec: null, stream: null, timer: null };
function canRecord() { return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
function recMime() {
  var want = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'];
  for (var i = 0; i < want.length; i++) { try { if (MediaRecorder.isTypeSupported(want[i])) return want[i]; } catch (e) { /* ignore */ } }
  return '';
}
function stopTracks(stream) { if (stream) stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) { /* ignore */ } }); }
/* stops whatever is recording; the recorder's own stop handler then releases the microphone */
function stopRecording() {
  clearTimeout(REC.timer);
  var r = REC.rec;
  if (r && r.state !== 'inactive') { try { r.stop(); return; } catch (e) { /* fall through */ } }
  stopTracks(REC.stream);
  REC.rec = null; REC.stream = null;
}

function recorderBox(label) {
  var ctl = h('div', { class: 'rec-ctl' });
  var note = h('p', { class: 'rec-note small muted', role: 'status' });
  var box = h('div', { class: 'rec' }, [ctl, note]);
  var url = null, chunks = [];

  function say(msg) { note.textContent = msg || ''; }
  function drop() { if (url) { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } url = null; } }
  function idle() {
    clear(ctl);
    ctl.appendChild(h('button', { class: 'btn mic', type: 'button', onclick: start }, [icon('mic', 18), h('span', { text: label || 'Record your answer' })]));
  }
  function live() {
    clear(ctl);
    ctl.appendChild(h('button', { class: 'btn mic live', type: 'button', onclick: function () { stopRecording(); } }, [icon('stop', 18), h('span', { text: 'Stop recording' })]));
  }
  function played(blob) {
    drop();
    url = URL.createObjectURL(blob);
    clear(ctl);
    var au = doc.createElement('audio');
    au.controls = true; au.src = url; au.setAttribute('aria-label', 'Your recording');
    ctl.appendChild(au);
    ctl.appendChild(h('button', { class: 'btn soft small', type: 'button', text: 'Record again', onclick: start }));
  }
  function start() {
    if (!canRecord()) { say('This browser cannot record. Say your answer out loud, then compare it with the model.'); return; }
    stopRecording();
    say('');
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (!box.isConnected) { stopTracks(stream); return; }
      var mime = recMime(), rec;
      try { rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
      catch (e) { stopTracks(stream); say('Recording did not start. Say your answer out loud instead.'); return; }
      REC.stream = stream; REC.rec = rec; chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        stopTracks(stream);
        if (REC.rec === rec) { REC.rec = null; REC.stream = null; }
        clearTimeout(REC.timer);
        if (!box.isConnected) return;
        if (!chunks.length) { idle(); say('Nothing was recorded. Try again.'); return; }
        played(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }));
        say('Listen to yourself, then compare with the model.');
      };
      rec.start();
      live();
      say('Recording. Tap Stop when you are done.');
      REC.timer = setTimeout(stopRecording, 120000);
    }, function (e) {
      idle();
      var n = e && e.name;
      say(n === 'NotAllowedError' || n === 'SecurityError'
        ? 'The microphone is blocked. Allow it in your browser settings, or say your answer out loud without recording.'
        : n === 'NotFoundError' ? 'No microphone was found. Say your answer out loud instead.'
        : 'The microphone did not start. Say your answer out loud instead.');
    });
  }
  idle();
  return box;
}


/* -- app.05-exercise.js -- */
/* ---------- exercises: one question at a time, with a reason after each answer ---------- */
function blankText(q) {
  var el = h('p', { class: 'ex-q' });
  String(q).split('___').forEach(function (part, i, a) {
    if (part) el.appendChild(doc.createTextNode(part));
    if (i < a.length - 1) el.appendChild(h('span', { class: 'blank', 'aria-label': 'blank' }, ' '));
  });
  return el;
}

/* ex: { t: 'mc' | 'fill' | 'order' | 'hear' | 'say', ... }; done(ok) fires when the learner taps Continue */
function runExercise(ex, done) {
  var root = h('div', { class: 'ex ex-' + ex.t });
  var finished = false;

  function finish(ok, title, detail, extra) {
    if (finished) return;
    finished = true;
    var box = h('div', { class: 'fb ' + (ok ? 'good' : 'bad'), role: 'status' }, [
      h('p', { class: 'fb-t', text: title }),
      detail ? h('p', { class: 'fb-d', text: detail }) : null,
      extra || null
    ]);
    var go = h('button', { class: 'btn primary block', type: 'button', text: 'Continue', onclick: function () { done(ok); } });
    root.appendChild(box);
    root.appendChild(h('div', { class: 'ex-foot' }, [go]));
    try { go.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ }
  }

  if (ex.t === 'mc') {
    var opts = shuffle(ex.o.map(function (t, i) { return { t: t, ok: i === ex.a }; }));
    root.appendChild(h('p', { class: 'ex-kind', text: 'Choose the answer' }));
    root.appendChild(blankText(ex.q));
    var list = h('div', { class: 'opts' });
    opts.forEach(function (o) {
      var b = h('button', { class: 'opt', type: 'button', text: o.t });
      b.addEventListener('click', function () {
        if (finished) return;
        [].forEach.call(list.children, function (c, i) { c.disabled = true; if (opts[i].ok) c.classList.add('right'); });
        if (!o.ok) b.classList.add('wrong');
        var right = opts.filter(function (x) { return x.ok; })[0].t;
        finish(o.ok, o.ok ? 'Correct' : 'Not quite', (o.ok ? '' : 'Answer: ' + right + '. ') + (ex.why || ''));
      });
      list.appendChild(b);
    });
    root.appendChild(list);
  }

  else if (ex.t === 'fill') {
    root.appendChild(h('p', { class: 'ex-kind', text: 'Type the missing words' }));
    root.appendChild(blankText(ex.q));
    if (ex.hint) root.appendChild(h('p', { class: 'ex-hint', text: 'Hint: ' + ex.hint }));
    var inp = h('input', { class: 'field', type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Your answer', placeholder: 'Type here' });
    var chk = h('button', { class: 'btn primary block', type: 'button', text: 'Check' });
    function check() {
      if (finished) return;
      var v = Core.gradeFill(inp.value, ex.a);
      if (!inp.value.trim()) { inp.focus(); return; }
      inp.disabled = true; chk.hidden = true;
      var ok = v !== 'no';
      finish(ok, v === 'ok' ? 'Correct' : v === 'almost' ? 'Almost. Check the spelling' : 'Not quite',
        (v === 'ok' ? '' : 'Answer: ' + ex.a[0] + '. ') + (ex.why || ''));
    }
    chk.addEventListener('click', check);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    root.appendChild(inp);
    root.appendChild(chk);
    setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 50);
  }

  else if (ex.t === 'order') {
    root.appendChild(h('p', { class: 'ex-kind', text: 'Put the words in order' }));
    var picked = [], bank = shuffle(ex.w.map(function (w, i) { return { w: w, i: i }; }));
    var ans = h('div', { class: 'chips answer', 'aria-label': 'Your sentence' });
    var pool = h('div', { class: 'chips bank' });
    var go2 = h('button', { class: 'btn primary block', type: 'button', text: 'Check', disabled: true });
    function paint() {
      clear(ans); clear(pool);
      picked.forEach(function (c, k) { ans.appendChild(h('button', { class: 'chip', type: 'button', text: c.w, onclick: function () { if (finished) return; picked.splice(k, 1); bank.push(c); paint(); } })); });
      bank.forEach(function (c, k) { pool.appendChild(h('button', { class: 'chip', type: 'button', text: c.w, onclick: function () { if (finished) return; bank.splice(k, 1); picked.push(c); paint(); } })); });
      go2.disabled = bank.length > 0;
    }
    go2.addEventListener('click', function () {
      if (finished) return;
      var got = picked.map(function (c) { return c.w; }).join(' ');
      var ok = got.toLowerCase() === ex.a.toLowerCase();
      go2.hidden = true;
      finish(ok, ok ? 'Correct' : 'Not quite', (ok ? '' : 'Answer: ' + ex.a + '. ') + (ex.why || ''), audioBtn(ex.a));
    });
    root.appendChild(ans); root.appendChild(pool); root.appendChild(go2);
    paint();
  }

  else if (ex.t === 'hear') {
    root.appendChild(h('p', { class: 'ex-kind', text: ex.q }));
    var spoken = ex.o[Math.random() < 0.5 ? 0 : 1];
    var play = h('button', { class: 'play-big', type: 'button', 'aria-label': 'Play the word', onclick: function () { sayText(spoken, 0.8); } }, [icon('sound', 30)]);
    root.appendChild(play);
    var hl = h('div', { class: 'opts two' });
    shuffle(ex.o).forEach(function (t) {
      var b = h('button', { class: 'opt', type: 'button', text: t });
      b.addEventListener('click', function () {
        if (finished) return;
        var ok = t === spoken;
        [].forEach.call(hl.children, function (c) { c.disabled = true; if (c.textContent === spoken) c.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        finish(ok, ok ? 'Correct' : 'Not quite', 'You heard: ' + spoken + '.', h('div', { class: 'row' }, ex.o.map(function (w) { return h('span', { class: 'pairhear' }, [h('span', { text: w }), audioBtn(w)]); })));
      });
      hl.appendChild(b);
    });
    root.appendChild(hl);
    setTimeout(function () { sayText(spoken, 0.8); }, 250);
  }

  else if (ex.t === 'say') {
    root.appendChild(h('p', { class: 'ex-kind', text: 'Listen, then say it aloud' }));
    root.appendChild(h('p', { class: 'say-text', text: ex.say }));
    root.appendChild(h('div', { class: 'row center' }, [audioBtn(ex.say), audioBtn(ex.say, true)]));
    var status = h('p', { class: 'ex-hint center', text: 'Say it twice, with the same rhythm as the audio. Record yourself to hear how it sounds.' });
    function finishSay(ok) { if (!finished) finish(ok, ok ? 'Good' : 'Keep practising', ok ? 'Say it once more at the speed you would use at work.' : 'Listen again and say it more slowly.', null); }
    root.appendChild(h('div', { class: 'row center' }, [recorderBox('Record yourself')]));
    root.appendChild(status);
    root.appendChild(h('div', { class: 'row center self' }, [
      h('button', { class: 'btn soft', type: 'button', text: 'I said it clearly', onclick: function () { finishSay(true); } }),
      h('button', { class: 'btn soft', type: 'button', text: 'Skip', onclick: function () { if (!finished) finish(true, 'Skipped', 'Try it out loud before the next lesson.'); } })
    ]));
  }
  return root;
}

/* exercises made from a word, for lessons and review */
function exFromCard(c, kind, pool) {
  if (kind === 'type') {
    var cz = Core.cloze(c.ex);
    if (cz) return { t: 'fill', q: cz.before + '___' + cz.after, a: [cz.answer, c.w], hint: c.def, why: Core.plain(c.ex) };
    kind = 'quiz';
  }
  var rev = Math.random() < 0.5;
  var ch = Core.makeChoices(c, pool, rev ? 'def2word' : 'word2def');
  var o = [ch.options.filter(function (x) { return x.ok; })[0].text].concat(ch.options.filter(function (x) { return !x.ok; }).map(function (x) { return x.text; }));
  var why = c.w + ': ' + c.def + '. ' + Core.plain(c.ex);
  return rev ? { t: 'mc', q: 'Which word means: ' + c.def + '?', o: o, a: 0, why: why }
             : { t: 'mc', q: 'What does "' + c.w + '" mean?', o: o, a: 0, why: why };
}


/* -- app.06-lesson.js -- */
/* ---------- the lesson player ---------- */
var LP = null;

function startLesson(id) {
  var L = lessonById(id);
  if (!L) return;
  var back = window._currentScreen;
  LP = { L: L, steps: lessonSteps(L), i: 0, right: 0, graded: 0, wrong: [], retried: false, known: 0, ret: back === 'lesson' || back === 'review' ? 'path' : back || 'today' };
  navigate('lesson');
  paintLesson();
}
function endLesson() { var r = LP ? LP.ret : 'today'; LP = null; navigate(r); }

function teachPages(blocks) {
  var pages = [], cur = null;
  blocks.forEach(function (b) {
    if (b.k === 'h' || !cur) { cur = { title: b.k === 'h' ? b.t : '', blocks: [] }; pages.push(cur); if (b.k === 'h') return; }
    cur.blocks.push(b);
  });
  return pages.map(function (p) { return { kind: 'teach', page: p }; });
}
function wordPool(extra) {
  return allCards().filter(function (c) { return !c.deck || c.deck !== 'added'; });
}
function lessonSteps(L) {
  var steps = [], exs = [];
  if (L.type === 'vocab') {
    var ws = setById(L.set).words.map(byId).filter(function (c) { return c && !S.st.known[c.id]; });
    ws.forEach(function (c) { steps.push({ kind: 'word', id: c.id }); });
    var pool = wordPool();
    shuffle(ws).forEach(function (c, k) { exs.push(exFromCard(c, k % 3 === 2 ? 'type' : 'quiz', pool)); });
  } else if (L.type === 'grammar' || L.type === 'sound') {
    steps = teachPages(L.teach);
    exs = L.drill.slice();
  } else if (L.type === 'speak') {
    steps.push({ kind: 'dialog' });
    L.lines.filter(function (x) { return x[0] === L.me; }).forEach(function (x) { exs.push({ t: 'say', say: x[1] }); });
  } else if (L.type === 'check') {
    var U = COURSE.units.filter(function (u) { return u.n === L.unit; })[0], g = [], v = [];
    U.lessons.forEach(function (l) {
      if (l.drill) l.drill.forEach(function (d) { if (d.t !== 'say') g.push(d); });
      if (l.type === 'vocab') setById(l.set).words.forEach(function (id) { v.push(byId(id)); });
    });
    var pool2 = wordPool();
    exs = shuffle(g).slice(0, 8).concat(shuffle(v).slice(0, 6).map(function (c, k) { return exFromCard(c, k % 2 ? 'type' : 'quiz', pool2); }));
    exs = shuffle(exs);
  }
  exs.forEach(function (e) { steps.push({ kind: 'ex', ex: e }); });
  steps.push({ kind: 'done' });
  return steps;
}

function paintLesson() {
  var el = $('#lesson');
  if (!el || !LP) return;
  clear(el);
  var st = LP.steps[LP.i], total = LP.steps.length - 1;
  el.appendChild(h('h1', { class: 'sr-only', text: LP.L.title || 'Lesson' }));
  el.appendChild(h('div', { class: 'lbar' }, [
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Leave the lesson', onclick: endLesson }, [icon('close', 20)]),
    h('div', { class: 'track', role: 'progressbar', 'aria-label': 'Lesson progress', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(Math.min(LP.i, total)) }, [h('i', { style: 'width:' + Math.round(100 * Math.min(LP.i, total) / Math.max(1, total)) + '%' })]),
    h('span', { class: 'lcount', text: Math.min(LP.i + 1, total) + '/' + total })
  ]));
  var body = h('div', { class: 'lbody' });
  el.appendChild(body);
  if (st.kind === 'teach') paintTeach(body, st.page);
  else if (st.kind === 'word') paintWordStep(body, byId(st.id));
  else if (st.kind === 'dialog') paintDialog(body);
  else if (st.kind === 'ex') paintEx(body, st.ex);
  else paintDone(body);
  el.scrollTop = 0; window.scrollTo(0, 0);
}
function nextStep() { LP.i++; paintLesson(); }

function lessonHead(kicker, title) {
  return h('div', { class: 'lhead' }, [h('p', { class: 'kicker', text: kicker }), title ? h('h2', { text: title }) : null]);
}
function typeName(t) { return { vocab: 'Words', grammar: 'Grammar', sound: 'Sound', speak: 'Speaking', check: 'Checkpoint' }[t] || t; }

function paintTeach(body, page) {
  body.appendChild(lessonHead(typeName(LP.L.type) + ': ' + LP.L.title, page.title));
  page.blocks.forEach(function (b) {
    if (b.k === 'p') body.appendChild(h('p', { class: 'tp', text: b.t }));
    else if (b.k === 'ex') body.appendChild(h('div', { class: 'texample' }, [h('div', { class: 'te-main' }, [h('p', { class: 'te-s', text: b.t }), b.n ? h('p', { class: 'te-n', text: b.n }) : null]), audioBtn(b.t)]));
    else if (b.k === 'no') body.appendChild(h('div', { class: 'tno' }, [
      h('p', { class: 'x', text: b.wrong }), h('p', { class: 'v' }, [b.right, ' ', audioBtn(b.right)]), h('p', { class: 'why', text: b.why })]));
    else if (b.k === 'tip') body.appendChild(h('p', { class: 'ttip', text: b.t }));
    else if (b.k === 'say') body.appendChild(h('div', { class: 'texample' }, [h('div', { class: 'te-main' }, [h('p', { class: 'te-s', text: b.t })]), audioBtn(b.t), audioBtn(b.t, true)]));
    else if (b.k === 'pair') body.appendChild(h('div', { class: 'tpair' }, [pairHalf(b.a), pairHalf(b.b)]));
    else if (b.k === 'stress') body.appendChild(h('div', { class: 'tstress' }, [
      h('div', { class: 'ts-top' }, [h('span', { class: 'ts-w', text: b.t }), h('span', { class: 'ts-ipa', text: b.ipa }), audioBtn(b.t)]),
      beats(b.syl, true), b.n ? h('p', { class: 'te-n', text: b.n }) : null]));
  });
  body.appendChild(h('div', { class: 'ex-foot' }, [h('button', { class: 'btn primary block', type: 'button', text: 'Continue', onclick: nextStep })]));
}
function pairHalf(w) { return h('div', { class: 'ph' }, [h('span', { text: w }), audioBtn(w)]); }

function paintWordStep(body, c) {
  body.appendChild(lessonHead('New word', ''));
  body.appendChild(wordCard(c, true));
  body.appendChild(h('div', { class: 'ex-foot two' }, [
    h('button', { class: 'btn soft', type: 'button', text: 'I know this', onclick: function () { markKnown(c.id); LP.known++; nextStep(); } }),
    h('button', { class: 'btn primary', type: 'button', text: 'Got it', onclick: nextStep })
  ]));
}
function wordCard(c, big) {
  return h('div', { class: 'wcard' + (big ? ' big' : '') }, [
    h('div', { class: 'wc-top' }, [h('span', { class: 'wc-w', text: c.w }), audioBtn(c.w), audioBtn(c.w, true)]),
    h('p', { class: 'wc-meta' }, [h('span', { class: 'pos', text: c.pos }), ' ', h('span', { class: 'ipa', text: c.ipa })]),
    beats(c.syl, big),
    h('p', { class: 'wc-def', text: c.def }),
    h('div', { class: 'wc-ex' }, [sentence(c.ex), audioBtn(c.ex)]),
    c.note ? h('p', { class: 'wc-note', text: c.note }) : null
  ]);
}

function paintDialog(body) {
  var L = LP.L;
  body.appendChild(lessonHead('Speaking: ' + L.title, L.setup || ''));
  var chat = h('div', { class: 'chat' });
  L.lines.forEach(function (x) {
    chat.appendChild(h('div', { class: 'bub ' + (x[0] === L.me ? 'me' : 'them') }, [h('span', { class: 'who', text: x[0] }), h('p', { text: x[1] }), audioBtn(x[1])]));
  });
  body.appendChild(chat);
  if (L.keys.length) {
    body.appendChild(h('h2', { class: 'sub', text: 'Key phrases' }));
    body.appendChild(h('ul', { class: 'keys' }, L.keys.map(function (k) { return h('li', {}, [k, ' ', audioBtn(k)]); })));
  }
  body.appendChild(h('div', { class: 'ex-foot' }, [h('button', { class: 'btn primary block', type: 'button', text: 'Practise your lines', onclick: nextStep })]));
}

function paintEx(body, ex) {
  if (LP.retried) body.appendChild(h('p', { class: 'retry', text: 'Second try. Let us fix the ones you missed.' }));
  body.appendChild(runExercise(ex, function (ok) {
    if (ex.t !== 'say') {
      if (!LP.retried) { LP.graded++; if (ok) LP.right++; }
      if (!ok && !LP.retried) LP.wrong.push(ex);
    }
    var nxt = LP.steps[LP.i + 1];
    if (nxt && nxt.kind === 'done' && LP.wrong.length && !LP.retried) {
      LP.retried = true;
      LP.wrong.forEach(function (e, k) { LP.steps.splice(LP.i + 1 + k, 0, { kind: 'ex', ex: e }); });
      LP.wrong = [];
    }
    nextStep();
  }));
}

function paintDone(body) {
  var L = LP.L, pct = LP.graded ? Math.round(100 * LP.right / LP.graded) : 100;
  var added = 0;
  if (!LP.saved) {
    LP.saved = true;
    if (L.type === 'vocab') added = addToDeck(setById(L.set).words);
    completeLesson(L.id, pct);
    LP.added = added;
  }
  added = LP.added || 0;
  var nl = nextLesson();
  body.appendChild(h('div', { class: 'done' }, [
    h('div', { class: 'done-mark' }, [icon('check', 34)]),
    h('h2', { text: 'Lesson complete' }),
    LP.graded ? h('p', { class: 'score', text: LP.right + ' of ' + LP.graded + ' right first time (' + pct + '%)' }) : null,
    L.type === 'vocab' ? h('p', { class: 'muted', text: added ? plural(added, 'word') + ' added to your daily review.' : 'No new words added.' }) : null,
    L.type === 'check' && pct < 70 ? h('p', { class: 'muted', text: 'Below 70%. Repeat the lessons you found hard, then try again.' }) : null
  ]));
  setTimeout(function () { burst($('.done-mark')); }, 250);
  var foot = h('div', { class: 'ex-foot stack' });
  if (L.type === 'speak' && L.scene && sceneById(L.scene)) foot.appendChild(h('button', { class: 'btn soft block', type: 'button', text: 'Practise this conversation', onclick: function () {
    LP = null; openScene(L.scene);
  } }));
  if (nl) foot.appendChild(h('button', { class: 'btn primary block', type: 'button', text: 'Next: ' + nl.title, onclick: function () { var id = nl.id; LP = null; startLessonFresh(id); } }));
  foot.appendChild(h('button', { class: 'btn soft block', type: 'button', text: 'Back to ' + (LP.ret === 'today' ? 'Today' : 'the path'), onclick: endLesson }));
  body.appendChild(foot);
}
function startLessonFresh(id) { window._currentScreen = 'path'; startLesson(id); }


/* -- app.07-path.js -- */
/* ---------- the path: every lesson, in order ---------- */
var TYPE_TAG = { vocab: 'Words', grammar: 'Grammar', sound: 'Sound', speak: 'Speaking', check: 'Checkpoint' };

/* the path opens on the learner's unit; when that unit is far down the page, bring it up so it is the first thing seen */
function showOpenUnit() {
  var u = $('#path .unit.open');
  if (!u || u.getBoundingClientRect().top + window.scrollY <= window.innerHeight * 0.55) return;
  try { u.scrollIntoView({ block: 'start', behavior: 'instant' }); } catch (e) { try { u.scrollIntoView(true); } catch (e2) { /* ignore */ } }
}
function renderPath() {
  var el = $('#path');
  clear(el);
  var all = allLessons(), done = all.filter(function (l) { return isDone(l.id); }).length, nxt = nextLesson();
  if (el._open === undefined) el._open = nxt ? nxt.unit : 1;
  el.appendChild(h('h1', { text: 'Your path' }));
  el.appendChild(h('p', { class: 'lede', text: plural(done, 'lesson') + ' done of ' + all.length + '. Go in order. Each lesson takes about 8 minutes.' }));
  el.appendChild(h('div', { class: 'bar big' }, [h('i', { style: 'width:' + Math.round(100 * done / Math.max(1, all.length)) + '%' })]));
  el.appendChild(placeNote());

  COURSE.units.forEach(function (u) {
    var p = unitProgress(u), open = el._open === u.n;
    var head = h('button', { class: 'unit-head', type: 'button', 'aria-expanded': open ? 'true' : 'false' }, [
      h('span', { class: 'unit-n' + (p.done === p.total ? ' full' : ''), text: p.done === p.total ? '' : String(u.n) }, p.done === p.total ? [icon('check', 18)] : null),
      h('span', { class: 'unit-t' }, [S.st.placed && S.st.placed.unit === u.n ? h('span', { class: 'unit-chip', text: 'Your start' }) : (u.level ? h('span', { class: 'unit-chip c1', text: u.level }) : null), h('strong', { text: u.title }), h('span', { class: 'unit-b', text: u.blurb })]),
      h('span', { class: 'unit-p', text: p.done + '/' + p.total })
    ]);
    head.addEventListener('click', function () { el._open = open ? 0 : u.n; renderPath(); });
    var card = h('section', { class: 'unit' + (open ? ' open' : '') }, [head]);
    if (open) {
      var ul = h('ol', { class: 'lessons' });
      u.lessons.forEach(function (l) {
        var d = isDone(l.id), cur = nxt && nxt.id === l.id, sc = S.st.lessons[l.id];
        var b = h('button', { class: 'lesson' + (d ? ' done' : '') + (cur ? ' current' : ''), type: 'button' }, [
          h('span', { class: 'node' }, d ? [icon('check', 14)] : null),
          h('span', { class: 'ltxt' }, [h('span', { class: 'lt', text: l.title }), h('span', { class: 'ltag t-' + l.type, text: TYPE_TAG[l.type] + ' · ' + l.mins + ' min' + (sc && sc.s && l.type !== 'speak' ? ' · ' + sc.s + '%' : '') })])
        ]);
        b.addEventListener('click', function () { window._currentScreen = 'path'; startLesson(l.id); });
        ul.appendChild(h('li', {}, [b]));
      });
      card.appendChild(ul);
    }
    el.appendChild(card);
  });
}


/* -- app.08-words.js -- */
/* ---------- words: your deck, the packs, search ---------- */
var WORD_PAGE = 40;

function renderWords() {
  var el = $('#words');
  clear(el);
  if (el._q === undefined) { el._q = ''; el._open = ''; el._more = WORD_PAGE; el._sel = ''; }
  var c = counts(), total = allCards().length;
  el.appendChild(h('h1', { text: 'Words' }));
  el.appendChild(h('p', { class: 'lede', text: plural(total, 'word') + ' and phrases. ' + c.total + ' in your daily review.' }));
  el.appendChild(renderMasteryBar(c.m, c.total));
  if (c.due + c.fresh) el.appendChild(h('button', { class: 'btn primary block', type: 'button', text: 'Review ' + c.due + ' due' + (c.fresh ? ' + ' + c.fresh + ' new' : ''), onclick: function () { startReview(); } }));

  var search = h('input', { class: 'field', type: 'search', placeholder: 'Search words, meanings, phrases', 'aria-label': 'Search words', value: el._q });
  search.addEventListener('input', function () { el._q = search.value; el._more = WORD_PAGE; paintWordList(el, list); });
  el.appendChild(h('div', { class: 'search-row' }, [search, h('button', { class: 'btn soft', type: 'button', text: '+ Add', onclick: showAddWord })]));
  var list = h('div', { class: 'wlist' });
  el.appendChild(list);
  paintWordList(el, list);
  el.appendChild(exportBlock());
}

function paintWordList(el, list) {
  clear(list);
  var q = el._q.trim().toLowerCase();
  if (q) {
    var hits = allCards().filter(function (c) { return (c.w + ' ' + c.def).toLowerCase().indexOf(q) >= 0; });
    list.appendChild(h('p', { class: 'muted small', text: plural(hits.length, 'match', 'matches') }));
    hits.slice(0, el._more).forEach(function (c) { list.appendChild(wordRow(c, el)); });
    if (hits.length > el._more) list.appendChild(h('button', { class: 'btn soft block', type: 'button', text: 'Show more', onclick: function () { el._more += WORD_PAGE; paintWordList(el, list); } }));
    return;
  }
  var groups = [{ t: 'In your review', ids: deckIds(), id: 'mine' }];
  var rank = { path: 0, pack: 1 };
  groups = groups.concat(setList().slice().sort(function (a, b) { return (rank[a.kind] || 0) - (rank[b.kind] || 0); }).filter(function (s) { return s.kind !== 'mine' || s.words.length; }).map(function (s) { return { t: s.title, id: s.id, ids: s.words, kind: s.kind, unit: s.unit, blurb: s.blurb }; }));
  var lastKind = '';
  groups.forEach(function (g) {
    var kind = g.id === 'mine' ? 'mine' : g.kind;
    if (kind !== lastKind) { lastKind = kind; list.appendChild(h('h2', { class: 'sub', text: kind === 'mine' ? 'Your deck' : kind === 'path' ? 'Words from the path' : 'Word packs' })); }
    var open = el._open === g.id, n = g.ids.filter(inDeck).length;
    var head = h('button', { class: 'set-head', type: 'button', 'aria-expanded': open ? 'true' : 'false' }, [
      h('span', { class: 'set-t' }, [h('strong', { text: (g.unit ? 'Unit ' + g.unit + ' · ' : '') + g.t }), g.blurb ? h('span', { class: 'unit-b', text: g.blurb }) : null]),
      h('span', { class: 'unit-p', text: g.id === 'mine' ? String(g.ids.length) : n + '/' + g.ids.length })
    ]);
    head.addEventListener('click', function () { el._open = open ? '' : g.id; el._more = WORD_PAGE; paintWordList(el, list); });
    var box = h('section', { class: 'set' + (open ? ' open' : '') }, [head]);
    if (open) {
      if (g.id !== 'mine') box.appendChild(h('div', { class: 'set-act' }, [h('button', { class: 'btn soft small', type: 'button', text: n === g.ids.length ? 'All in your review' : 'Add all to review', disabled: n === g.ids.length, onclick: function () { var k = addToDeck(g.ids); toast(plural(k, 'word') + ' added'); renderWords(); } })]));
      if (!g.ids.length) box.appendChild(h('p', { class: 'muted small pad', text: 'Nothing here yet. Finish a Words lesson or add your own word.' }));
      g.ids.slice(0, el._more).forEach(function (id) { var c = byId(id); if (c) box.appendChild(wordRow(c, el)); });
      if (g.ids.length > el._more) box.appendChild(h('button', { class: 'btn soft block', type: 'button', text: 'Show more', onclick: function () { el._more += WORD_PAGE; paintWordList(el, list); } }));
    }
    list.appendChild(box);
  });
}

function wordRow(c, el) {
  var open = el._sel === c.id, d = inDeck(c.id);
  var row = h('div', { class: 'wrow' + (open ? ' open' : '') });
  var head = h('button', { class: 'wr-head', type: 'button', 'aria-expanded': open ? 'true' : 'false' }, [
    h('span', { class: 'wr-w', text: c.w }), h('span', { class: 'pos', text: c.pos }),
    d ? h('span', { class: 'dot-in', title: 'In your review', 'aria-label': 'In your review' }) : S.st.known[c.id] ? h('span', { class: 'tag-known', text: 'known' }) : null
  ]);
  head.addEventListener('click', function () { el._sel = open ? '' : c.id; row.replaceWith(wordRow(c, el)); });
  row.appendChild(head);
  if (!open) { row.appendChild(h('p', { class: 'wr-def', text: c.def })); return row; }
  row.appendChild(wordCard(c, false));
  var acts = h('div', { class: 'row' });
  if (d) acts.appendChild(h('button', { class: 'btn soft', type: 'button', text: 'Remove from review', onclick: function () { removeFromDeck(c.id); renderWords(); } }));
  else acts.appendChild(h('button', { class: 'btn primary', type: 'button', text: 'Add to review', onclick: function () { delete S.st.known[c.id]; addToDeck([c.id]); renderWords(); } }));
  if (!d && !S.st.known[c.id]) acts.appendChild(h('button', { class: 'btn soft', type: 'button', text: 'I know this', onclick: function () { markKnown(c.id); renderWords(); } }));
  if (c.deck === 'added') acts.appendChild(h('button', { class: 'btn soft', type: 'button', text: 'Delete', onclick: function () { askConfirm({ title: 'Delete this word?', body: '"' + c.w + '" will be removed from your words. This cannot be undone.', yes: 'Delete', onYes: function () { removeCustom(c.id); renderWords(); } }); } }));
  row.appendChild(acts);
  return row;
}

function renderMasteryBar(m, total) {
  var wrap = h('div', { class: 'mastery' });
  var bar = h('div', { class: 'mbar', role: 'img', 'aria-label': m.new + ' new, ' + m.learning + ' learning, ' + m.young + ' young, ' + m.mature + ' mature' });
  [['learning', 'learning'], ['young', 'young'], ['mature', 'mature'], ['new', 'new']].forEach(function (k) { if (m[k[0]]) bar.appendChild(h('i', { class: 'm-' + k[1], style: 'flex:' + m[k[0]] })); });
  if (!total) bar.appendChild(h('i', { class: 'm-new', style: 'flex:1' }));
  wrap.appendChild(bar);
  wrap.appendChild(h('p', { class: 'mlegend small muted', text: m.new + ' new · ' + m.learning + ' learning · ' + m.young + ' young · ' + m.mature + ' mature' }));
  return wrap;
}

function showAddWord(pre) {
  var f = {};
  function field(k, label, ph, area) {
    f[k] = h(area ? 'textarea' : 'input', { class: 'field', rows: area ? '2' : null, placeholder: ph || '', 'aria-label': label, maxlength: '200' });
    return h('label', { class: 'lab' }, [label, f[k]]);
  }
  var msg = h('p', { class: 'small bad-t', 'aria-live': 'polite' });
  var modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Add a word' });
  function close() { modal.remove(); }
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  modal.appendChild(h('div', { class: 'sheet' }, [
    h('h2', { text: 'Add your own word' }),
    field('w', 'Word or phrase', 'e.g. push back'), field('def', 'Meaning', 'in simple words', true),
    field('ex', 'Example sentence', 'Use the word in a sentence', true), msg,
    h('div', { class: 'row' }, [
      h('button', { class: 'btn soft', type: 'button', text: 'Cancel', onclick: close }),
      h('button', { class: 'btn primary', type: 'button', text: 'Add', onclick: function () {
        var w = f.w.value.trim(), def = f.def.value.trim(), ex = f.ex.value.trim();
        if (!w || !def) { msg.textContent = 'Add the word and its meaning.'; return; }
        var imp = Core.importRows([[w, def, ex, '']])[0];
        addCustom({ id: 'u' + uid(), w: w, pos: '', ipa: '', syl: '', def: def, ex: imp.ex, note: '' });
        close(); toast('Added: ' + w); renderWords();
      } })
    ])
  ]));
  doc.body.appendChild(modal);
  if (pre) { f.w.value = pre.w || ''; f.def.value = pre.def || ''; f.ex.value = pre.ex || ''; }
  f.w.focus();
}

function exportBlock() {
  var slot = h('div', { class: 'stack' });
  return h('details', { class: 'export' }, [h('summary', { text: 'Export your review words' }), h('p', { class: 'small muted', text: 'Anki file or spreadsheet (CSV) of the words in your daily review.' }),
    h('div', { class: 'row' }, [
      h('button', { class: 'btn soft', type: 'button', text: 'Anki file', onclick: function () { exportFile(slot, 'c1-path-words.txt', Core.ankiTSV(deckIds().map(byId))); } }),
      h('button', { class: 'btn soft', type: 'button', text: 'CSV', onclick: function () { exportFile(slot, 'c1-path-words.csv', Core.toCSV(deckIds().map(byId), [['w', 'Word'], ['pos', 'Type'], ['ipa', 'Pronunciation'], ['def', 'Meaning'], ['ex', 'Example']])); } })
    ]), slot]);
}


/* -- app.09-review.js -- */
/* ---------- daily review: spaced repetition on the words in your deck ---------- */
var RV = null;

function startReview() {
  var c = counts(), ids = c.queue.reviews.concat(c.queue.news);
  if (!ids.length) { toast('Nothing to review right now.'); return; }
  var back = window._currentScreen;
  RV = { ids: ids, i: 0, done: 0, ret: back === 'review' || back === 'lesson' ? 'today' : back || 'today' };
  navigate('review');
  paintReview();
}
function endReview() { var r = RV ? RV.ret : 'today'; RV = null; navigate(r); }

function paintReview() {
  var el = $('#review');
  if (!el || !RV) return;
  clear(el);
  el.appendChild(h('h1', { class: 'sr-only', text: 'Review your words' }));
  el.appendChild(h('div', { class: 'lbar' }, [
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop reviewing', onclick: endReview }, [icon('close', 20)]),
    h('div', { class: 'track', role: 'progressbar', 'aria-label': 'Review progress', 'aria-valuemin': '0', 'aria-valuemax': String(RV.ids.length), 'aria-valuenow': String(Math.min(RV.i, RV.ids.length)) }, [h('i', { style: 'width:' + Math.round(100 * RV.i / RV.ids.length) + '%' })]),
    h('span', { class: 'lcount', text: Math.min(RV.i + 1, RV.ids.length) + '/' + RV.ids.length })
  ]));
  var body = h('div', { class: 'lbody' });
  el.appendChild(body);
  if (RV.i >= RV.ids.length) { paintReviewDone(body); return; }
  var c = byId(RV.ids[RV.i]), st = stateOf(c.id), mode = S.st.settings.mode;
  if (st.s === 'new' || mode === 'flash' || !c.ex) paintFlash(body, c, st);
  else {
    var ex = exFromCard(c, mode, wordPool());
    body.appendChild(runExercise(ex, function (ok) { gradeReview(c, ok ? 'good' : 'again'); }));
  }
  window.scrollTo(0, 0);
}

function gradeReview(c, grade) {
  var now = Date.now(), prev = S.st.cards[c.id];
  if (!prev || prev.s === 'new') bumpDay('nw', 1);
  S.st.cards[c.id] = Core.schedule(stateOf(c.id), grade, now);
  bumpDay('rv', 1);
  bump();
  RV.done++; RV.i++;
  paintReview();
}

function paintFlash(body, c, st) {
  var shown = false;
  var area = h('div', { class: 'flash' });
  var foot = h('div', { class: 'ex-foot' });
  body.appendChild(area); body.appendChild(foot);
  function front() {
    clear(area); clear(foot);
    area.appendChild(h('p', { class: 'kicker', text: st.s === 'new' ? 'New word' : 'Do you remember it?' }));
    area.appendChild(h('div', { class: 'fw' }, [h('span', { class: 'wc-w big', text: c.w }), audioBtn(c.w)]));
    if (c.pos) area.appendChild(h('p', { class: 'pos', text: c.pos }));
    foot.appendChild(h('button', { class: 'btn primary block', type: 'button', text: 'Show answer', onclick: back }));
  }
  function back() {
    clear(area); clear(foot);
    area.appendChild(wordCard(c, true));
    var pv = Core.preview(stateOf(c.id), Date.now());
    var g = h('div', { class: 'grades' });
    [['again', 'Again'], ['hard', 'Hard'], ['good', 'Good'], ['easy', 'Easy']].forEach(function (k) {
      g.appendChild(h('button', { class: 'grade g-' + k[0], type: 'button', onclick: function () { gradeReview(c, k[0]); } }, [h('strong', { text: k[1] }), h('span', { text: pv[k[0]] })]));
    });
    foot.appendChild(g);
  }
  front();
}

function paintReviewDone(body) {
  var c = counts();
  body.appendChild(h('div', { class: 'done' }, [
    h('div', { class: 'done-mark' }, [icon('check', 34)]),
    h('h2', { text: 'Review done' }),
    h('p', { class: 'score', text: plural(RV.done, 'word') + ' reviewed.' }),
    h('p', { class: 'muted', text: c.due ? plural(c.due, 'word') + ' still due. Words you missed come back soon.' : 'Nothing else is due today.' })
  ]));
  var foot = h('div', { class: 'ex-foot stack' });
  if (c.due + c.fresh) foot.appendChild(h('button', { class: 'btn primary block', type: 'button', text: 'Keep going', onclick: function () { var r = RV.ret; RV = null; window._currentScreen = r; startReview(); } }));
  foot.appendChild(h('button', { class: 'btn soft block', type: 'button', text: 'Back', onclick: endReview }));
  body.appendChild(foot);
}


/* -- app.10-speak.js -- */
/* ---------- speak: say it out loud. A recorder and scripted work conversations; nothing to sign in to ---------- */
var SHD = { meta: null, timing: {}, id: null, c: null, t: null, stage: 'listen', i: 0, rate: 1, loop: false, echo: false, hide: false, au: null, raf: 0, wait: 0, playing: false, turn: false, q: 0, right: 0, ui: null };
var SPK = { id: null, turn: 0 };

function openScene(id) { SPK.id = id; SPK.turn = 0; navigate('speak'); }
function pickScene(id) { SPK.id = id; SPK.turn = 0; renderSpeak(); window.scrollTo(0, 0); }
function leaveScene() { SPK.id = null; renderSpeak(); window.scrollTo(0, 0); }

function renderSpeak() {
  var el = $('#speak');
  if (!el) return;
  stopRecording();
  clear(el);
  if (SHD.id) { renderShadow(el); return; }
  var sc = SPK.id ? sceneById(SPK.id) : null;
  if (!sc) { SPK.id = null; speakHome(el); }
  else if (SPK.turn >= SCRIPTS[sc.id].turns.length) speakDone(el, sc);
  else speakTurn(el, sc);
}

function speakHome(el) {
  el.appendChild(h('div', { class: 'hero' }, [
    h('p', { class: 'kicker', text: 'Speak' }),
    h('h1', { text: 'Say it out loud' }),
    h('p', { class: 'lede', text: 'Practise real work conversations. Record your answer, then compare it with a model. Recordings stay on this screen and are never uploaded.' })
  ]));
  el.appendChild(h('h2', { class: 'sub', text: 'Practise a conversation' }));
  var grid = h('div', { class: 'scene-grid' });
  SCENES.forEach(function (sc) {
    grid.appendChild(h('button', { class: 'scene-card', type: 'button', onclick: function () { pickScene(sc.id); } }, [
      h('span', { class: 'scene-name', text: sc.name }),
      h('span', { class: 'scene-ai muted small', text: SCRIPTS[sc.id].setup })
    ]));
  });
  el.appendChild(grid);

  shadowHome(el);

  el.appendChild(h('h2', { class: 'sub', text: 'Speaking lessons' }));
  var ul = h('ol', { class: 'lessons speak-lessons' });
  allLessons().filter(function (l) { return l.type === 'speak'; }).forEach(function (l) {
    var d = isDone(l.id);
    var b = h('button', { class: 'lesson' + (d ? ' done' : ''), type: 'button' }, [
      h('span', { class: 'node' }, d ? [icon('check', 14)] : null),
      h('span', { class: 'ltxt' }, [h('span', { class: 'lt', text: l.title }), h('span', { class: 'ltag t-speak', text: 'Unit ' + l.unit + ' · ' + l.mins + ' min' })])
    ]);
    b.addEventListener('click', function () { window._currentScreen = 'speak'; startLesson(l.id); });
    ul.appendChild(h('li', {}, [b]));
  });
  el.appendChild(h('section', { class: 'unit open' }, [ul]));
}

function speakTurn(el, sc) {
  var sp = SCRIPTS[sc.id], n = sp.turns.length, t = sp.turns[SPK.turn], last = SPK.turn === n - 1;
  el.appendChild(h('div', { class: 'scene-head' }, [
    h('button', { class: 'btn soft small', type: 'button', text: 'All conversations', onclick: leaveScene }),
    h('h1', { text: sc.name }),
    h('p', { class: 'setup muted', text: sp.setup })
  ]));
  el.appendChild(h('p', { class: 'turn-no kicker', text: 'Turn ' + (SPK.turn + 1) + ' of ' + n }));
  var line = SPK.turn === 0 ? sc.open : t.they;
  el.appendChild(h('div', { class: 'they-box' }, [h('p', { class: 'they', text: line }), audioBtn(line)]));
  el.appendChild(h('p', { class: 'ask' }, [h('strong', { text: 'Your turn: ' }), t.ask]));
  el.appendChild(recorderBox('Record your answer'));

  var after = h('div', { class: 'after stack' });
  function next() {
    SPK.turn++;
    if (SPK.turn >= n) { bumpDay('sp', 1); bump(); }
    renderSpeak();
    window.scrollTo(0, 0);
  }
  after.appendChild(h('button', { class: 'btn primary', type: 'button', text: 'Show a model answer', onclick: function () {
    clear(after);
    after.appendChild(h('section', { class: 'model-box' }, [
      h('h2', { class: 'sub', text: 'A model answer' }),
      h('div', { class: 'they-box' }, [h('p', { class: 'model', text: t.model }), audioBtn(t.model)]),
      h('h2', { class: 'sub', text: 'Phrases to borrow' }),
      h('ul', { class: 'useful' }, t.useful.map(function (p) { return h('li', { text: p }); })),
      h('p', { class: 'small muted', text: 'Play your recording and compare. The speaker button uses your device voice: it reads the words aloud, but it is not a model of how a native speaker sounds.' })
    ]));
    after.appendChild(h('div', { class: 'ex-foot' }, [h('button', { class: 'btn primary block', type: 'button', text: last ? 'Finish the conversation' : 'Next: turn ' + (SPK.turn + 2), onclick: next })]));
    try { after.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ignore */ }
  } }));
  el.appendChild(after);
}

function speakDone(el, sc) {
  el.appendChild(h('div', { class: 'done' }, [
    h('div', { class: 'done-mark' }, [icon('check', 34)]),
    h('h1', { text: 'Conversation complete' }),
    h('p', { class: 'muted', text: 'Now say the whole conversation again, a little faster, the way you would at work.' })
  ]));
  var vp = voicePrompt(sc);
  var ta = h('textarea', { class: 'field-ta small', readonly: '', rows: '5', 'aria-label': 'Prompt to copy' });
  ta.value = vp;
  el.appendChild(h('details', { class: 'voice-box' }, [
    h('summary', { text: 'Want a live partner?' }),
    h('p', { class: 'small', text: 'Copy this prompt into any AI chat that has a voice mode. It will play the other person and correct you as you talk.' }),
    ta,
    h('button', { class: 'btn soft small', type: 'button', text: 'Copy the prompt', onclick: function () { copyText(vp).then(function (ok) { toast(ok ? 'Copied' : 'Select the text and copy it by hand'); }); } })
  ]));
  el.appendChild(h('div', { class: 'ex-foot stack' }, [
    h('button', { class: 'btn primary block', type: 'button', text: 'Practise it again', onclick: function () { pickScene(sc.id); } }),
    h('button', { class: 'btn soft block', type: 'button', text: 'All conversations', onclick: leaveScene })
  ]));
  setTimeout(function () { burst($('.done-mark')); }, 250);
}


/* -- app.11-today.js -- */
/* ---------- today: what to do next ---------- */
function renderToday() {
  var el = $('#today');
  clear(el);
  var now = Date.now(), c = counts(), str = Core.streak(S.st.days, now), nl = nextLesson();
  var day = S.st.days[Core.dayKey(now)] || {};
  el.appendChild(h('div', { class: 'hero' }, [
    h('p', { class: 'kicker', text: dateLabel(now) }),
    h('h1', { text: str ? str + '-day streak' : 'Start your streak today' }),
    h('p', { class: 'lede', text: 'Three steps. About 20 minutes.' })
  ]));

  var plan = h('div', { class: 'plan' });
  plan.appendChild(planRow(nl ? 1 : 0, nl ? nl.title : 'Path complete', nl ? TYPE_TAG[nl.type] + ' lesson · Unit ' + nl.unit : 'Review any lesson from the path', !!day.ls, nl ? function () { window._currentScreen = 'today'; startLesson(nl.id); } : function () { navigate('path'); }));
  var rvSub = c.total ? (c.due ? plural(c.due, 'word') + ' due' : 'Nothing due') + (c.fresh ? ' · ' + plural(c.fresh, 'new word') : '') : 'Finish a Words lesson to start';
  plan.appendChild(planRow(2, 'Review your words', rvSub, !!day.rv && !c.due, c.due + c.fresh ? function () { startReview(); } : function () { navigate('words'); }));
  plan.appendChild(planRow(3, 'Say it out loud', day.sp ? 'Done today. Practise another conversation' : 'Record yourself in a work conversation', !!day.sp, function () { navigate('speak'); }));
  var tg = h('div', { class: 'tgrid' }), tr = h('div', { class: 'tright' });
  var left = h('div', { class: 'tleft' }, [plan]), nudge = backupNudge(), offer = placeOffer();
  if (offer) left.appendChild(offer);
  if (nudge) left.appendChild(nudge);
  tg.appendChild(left); tg.appendChild(tr); el.appendChild(tg);

  var tip = Core.rotate(COURSE.tips, now);
  if (tip) tr.appendChild(h('div', { class: 'tipcard' }, [h('p', { class: 'kicker', text: 'Sound tip of the day' }), h('p', { text: tip })]));

  var bars = Core.weekBars(S.st.days, now), max = Math.max.apply(null, bars.map(function (b) { return b.n; }).concat([1]));
  tr.appendChild(h('h2', { class: 'sub', text: 'This week' }));
  var week = h('div', { class: 'week', role: 'img', 'aria-label': 'Words and lessons for each of the last seven days' });
  bars.forEach(function (b) {
    week.appendChild(h('div', { class: 'wd' + (b.today ? ' today' : '') }, [h('i', { style: 'height:' + Math.max(4, Math.round(56 * b.n / max)) + 'px' }), h('span', { text: b.label })]));
  });
  tr.appendChild(week);
  if (c.total) { tr.appendChild(h('h2', { class: 'sub', text: 'Your words' })); tr.appendChild(renderMasteryBar(c.m, c.total)); }
  el.appendChild(settingsBlock());
}

function planRow(n, title, sub, done, fn) {
  var b = h('button', { class: 'prow' + (done ? ' done' : ''), type: 'button' }, [
    h('span', { class: 'pn' }, done ? [icon('check', 16)] : [String(n || '·')]),
    h('span', { class: 'pt' }, [h('strong', { text: title }), h('span', { text: sub })])
  ]);
  b.addEventListener('click', fn);
  return b;
}

/* ---------- backup: a file the learner keeps, so a browser that clears its data cannot take the progress with it ---------- */
var BACKUP_KEY = 'c1-path:backup';
function backupMeta() {
  try {
    var m = JSON.parse(localStorage.getItem(BACKUP_KEY) || 'null');
    return m && typeof m === 'object' ? { at: Number(m.at) || 0, snooze: Number(m.snooze) || 0 } : { at: 0, snooze: 0 };
  } catch (e) { return { at: 0, snooze: 0 }; }
}
function saveBackupMeta(m) { try { localStorage.setItem(BACKUP_KEY, JSON.stringify(m)); } catch (e) { /* ignore */ } }
function backupWhen(at, now) {
  if (!at) return 'No backup yet.';
  var days = Math.round((Core.startOfDay(now) - Core.startOfDay(at)) / Core.DAY);
  if (days <= 0) return 'Last backup: today.';
  if (days === 1) return 'Last backup: yesterday.';
  return 'Last backup: ' + days + ' days ago.';
}
function makeBackupFile(slot, after) {
  var now = Date.now();
  exportFile(slot, Core.backupName(now), JSON.stringify(Core.makeBackup(S.st, loadTheme(), now)), 'application/json', function () {
    saveBackupMeta({ at: now, snooze: 0 });
    if (after) after(now);
  });
}
var BACKUP_WHY = {
  'empty': 'That file is empty.',
  'too-big': 'That file is too large to be a Cadenza backup.',
  'not-json': 'That is not a Cadenza backup. Choose the .json file you saved with Back up now.',
  'not-backup': 'That is not a Cadenza backup. Choose the .json file you saved with Back up now.',
  'newer-format': 'That backup was made by a newer version of Cadenza. Reload this page to update, then try again.'
};
function readFileText(file) {
  if (file.text) return file.text();
  return new Promise(function (resolve, reject) {
    var r = new FileReader();
    r.onload = function () { resolve(String(r.result)); };
    r.onerror = function () { reject(r.error); };
    r.readAsText(file);
  });
}
function restoreFrom(file, status) {
  status.textContent = '';
  if (file.size > 5 * 1024 * 1024) { status.textContent = BACKUP_WHY['too-big']; return; }
  readFileText(file).then(function (text) {
    var r = Core.parseBackup(text);
    if (!r.ok) { status.textContent = BACKUP_WHY[r.reason] || BACKUP_WHY['not-backup']; return; }
    askConfirm({
      title: 'Restore this backup?',
      body: 'It has ' + plural(r.counts.lessons, 'lesson') + ' finished, ' + plural(r.counts.words, 'word') + ' and ' + plural(r.counts.stories, 'story', 'stories') + '. The progress on this device will be replaced.',
      yes: 'Restore',
      onYes: function () { applyBackup(r); }
    });
  }, function () { status.textContent = 'That file could not be read.'; });
}
function applyBackup(r) {
  S.st = r.state;
  S.st.u = Date.now();
  lsPut(S.st);
  setTheme(r.theme);
  saveBackupMeta({ at: r.exportedAt ? Date.parse(r.exportedAt) : Date.now(), snooze: 0 });
  resetCards();
  loadVoices();
  renderToday();
  toast('Progress restored');
}
function backupBlock() {
  var when = h('p', { class: 'backup-when small', text: backupWhen(backupMeta().at, Date.now()) });
  var status = h('p', { class: 'backup-status small', role: 'status' });
  var slot = h('div', { class: 'backup-slot' });
  var input = h('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Restore from a backup file' });
  input.addEventListener('change', function () { var f = input.files && input.files[0]; if (f) restoreFrom(f, status); input.value = ''; });
  return h('div', { class: 'backup stack' }, [
    h('h3', { class: 'sub', text: 'Back up your progress' }),
    h('p', { class: 'small muted', text: 'Your progress lives in this browser. If the browser clears its data, it is gone. A backup file brings it back, on this device or another.' }),
    when,
    h('div', { class: 'row' }, [
      h('button', { class: 'btn', type: 'button', text: 'Back up now', onclick: function () { makeBackupFile(slot, function (at) { when.textContent = backupWhen(at, at); var n = $('#today .backup-nudge'); if (n) n.remove(); }); } }),
      h('label', { class: 'btn soft file-btn' }, ['Restore from a file', input])
    ]),
    slot,
    status
  ]);
}
/* on Today, once there is progress to lose and no backup in the last week */
function backupNudge() {
  var meta = backupMeta(), now = Date.now();
  if (!Core.backupDue(S.st, meta.at, now) || now < meta.snooze) return null;
  var slot = h('div', { class: 'backup-slot' });
  var box = h('section', { class: 'backup-nudge', 'aria-label': 'Back up your progress' }, [
    h('strong', { text: 'Back up your progress' }),
    h('p', { class: 'small', text: meta.at ? 'Your last backup is more than a week old.' : 'Your progress is saved only in this browser. A backup file lets you restore it if the browser clears its data.' }),
    h('div', { class: 'row' }, [
      h('button', { class: 'btn small', type: 'button', text: 'Back up now', onclick: function () { makeBackupFile(slot, function () { box.remove(); }); } }),
      h('button', { class: 'btn soft small', type: 'button', text: 'Later', onclick: function () { saveBackupMeta({ at: meta.at, snooze: now + 3 * Core.DAY }); box.remove(); } })
    ]),
    slot
  ]);
  return box;
}

function settingsBlock() {
  var wrap = h('details', { class: 'settings' }, [h('summary', { text: 'Settings' })]);
  function sel(label, opts, cur, on) {
    var s = h('select', { class: 'field', 'aria-label': label });
    opts.forEach(function (o) { var op = h('option', { value: o[0], text: o[1] }); if (String(o[0]) === String(cur)) op.selected = true; s.appendChild(op); });
    s.addEventListener('change', function () { on(s.value); });
    return h('label', { class: 'lab' }, [label, s]);
  }
  wrap.appendChild(sel('New words per day', [3, 5, 8, 10, 15, 20].map(function (n) { return [n, String(n)]; }), S.st.settings.newPerDay, function (v) { S.st.settings.newPerDay = Number(v); bump(); renderToday(); }));
  wrap.appendChild(sel('Review style', [['flash', 'Flashcards'], ['quiz', 'Multiple choice'], ['type', 'Type the word']], S.st.settings.mode, function (v) { S.st.settings.mode = v; bump(); }));
  wrap.appendChild(sel('Appearance', [['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']], loadTheme(), function (v) { setTheme(v); }));
  if (canSpeak()) {
    loadVoices();
    var vs = AUDIO.list.map(function (v) { return [v.name, v.name + (v.localService === false ? ' (online)' : '')]; });
    if (vs.length) {
      wrap.appendChild(sel('Voice', vs, AUDIO.voice ? AUDIO.voice.name : '', function (v) { S.st.settings.voice = v; bump(); loadVoices(); sayText('Hello, this is my voice.'); }));
    }
  }
  wrap.appendChild(placeSettings());
  wrap.appendChild(backupBlock());
  wrap.appendChild(h('p', { class: 'small muted', text: 'Your progress is saved on this device only. Once the site has loaded, lessons, stories and words work offline in most browsers.' }));
  wrap.appendChild(h('p', { class: 'small muted', text: 'Pronunciations come from the CMU Pronouncing Dictionary (Carnegie Mellon University). The speaker buttons use your device\'s American English voice. Lessons are written for this site.' }));
  wrap.appendChild(h('p', { class: 'small links' }, [
    h('a', { href: 'privacy.html', text: 'Privacy' }), ' · ',
    h('a', { href: 'credits.html', text: 'Credits' }), ' · ',
    h('a', { href: 'https://github.com/legatoenglish/cadenza/issues', target: '_blank', rel: 'noopener', text: 'Report a problem' })
  ]));
  return wrap;
}


/* -- app.11b-placement.js -- */
/* ---------- the placement test: up to 24 questions, nothing marked until the end, an estimate and a starting unit ---------- */
var PL = null;
var PL_KIND = { grammar: 'Grammar', vocab: 'Vocabulary', reading: 'Reading', stress: 'Word stress', style: 'Formal or informal' };

function unitByNumber(n) { return COURSE.units.filter(function (u) { return u.n === n; })[0] || COURSE.units[0]; }
function lessonsDone() { return Object.keys(S.st.lessons).filter(isDone).length; }
function shortDate(ts) { return ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''; }
function placedPhrase(p) { return p.passed ? 'at ' + Placement.levelFor(p.passed) : 'below B1'; }
function focusEl(el) { try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }

/* where the test is offered: a card on Today until there is progress, a line on the path, a block in Settings */
function placeOffer() {
  if (S.st.placed || lessonsDone()) return null;
  return h('div', { class: 'place-card' }, [
    h('strong', { text: 'Not sure where to start?' }),
    h('p', { class: 'small', text: 'A placement test of about 10 minutes finds the unit that fits you. Or just begin with Unit 1.' }),
    h('div', { class: 'row' }, [h('button', { class: 'btn small', type: 'button', text: 'Take the placement test', onclick: function () { startPlacement(); } })])
  ]);
}
function placeNote() {
  var p = S.st.placed;
  return h('div', { class: 'place-note' }, [
    h('p', { class: 'small', text: p ? 'Placed ' + placedPhrase(p) + (p.at ? ' on ' + shortDate(p.at) : '') + '. Start: Unit ' + p.unit + '.' : 'Not sure where to start? A 10-minute placement test finds the unit that fits you.' }),
    h('button', { class: 'btn small', type: 'button', text: p ? 'Retake the test' : 'Take the placement test', onclick: function () { startPlacement(); } })
  ]);
}
function placeSettings() {
  var p = S.st.placed;
  return h('div', { class: 'place-settings' }, [
    h('strong', { text: 'Placement test' }),
    h('p', { class: 'small muted', text: p ? 'Estimated level: ' + Placement.levelFor(p.passed) + (p.at ? ', ' + shortDate(p.at) : '') + '. Start at Unit ' + p.unit + '.' : 'Not taken yet. It takes about 10 minutes.' }),
    h('button', { class: 'btn small soft', type: 'button', text: p ? 'Retake the test' : 'Take the placement test', onclick: function () { startPlacement(); } })
  ]);
}

function startPlacement() {
  var back = window._currentScreen;
  PL = { run: null, phase: 'intro', pick: null, res: null, ret: !back || back === 'place' ? 'today' : back };
  navigate('place');
  paintPlace();
}
function endPlacement() { var r = PL ? PL.ret : 'today'; PL = null; navigate(r); }
/* the cross asks first only when there are answers that would be lost */
function leavePlacement() {
  if (!PL) return;
  if (PL.phase !== 'q' || !PL.run || !PL.run.answers.length) { endPlacement(); return; }
  askConfirm({ title: 'Leave the test?', body: 'Your answers so far are not saved. You can take the test again at any time.', yes: 'Leave', no: 'Keep going', onYes: endPlacement });
}
function closeBtn(label, fn) { return h('button', { class: 'icon-btn', type: 'button', 'aria-label': label, onclick: fn }, [icon('close', 20)]); }

function paintPlace() {
  var el = $('#place');
  if (!el || !PL) return;
  clear(el);
  if (PL.phase === 'intro') placeIntro(el);
  else if (PL.phase === 'q') placeQuestion(el);
  else placeResult(el);
  window.scrollTo(0, 0);
}

function placeIntro(el) {
  var title = h('h1', { text: 'Placement test', tabindex: '-1' });
  el.appendChild(h('div', { class: 'lbar' }, [closeBtn('Close the placement test', endPlacement)]));
  el.appendChild(h('div', { class: 'lbody' }, [
    h('div', { class: 'lhead' }, [h('p', { class: 'kicker', text: 'About 10 minutes' }), title]),
    h('p', { class: 'lede', text: 'Find the unit that fits you. You will see up to 24 questions, from easier to harder. The test stops early when the questions become too hard.' }),
    h('ul', { class: 'keys' }, [
      h('li', { text: 'Nothing is marked while you answer. At the end you can review your mistakes.' }),
      h('li', { text: 'If you are not sure, choose "I don\'t know". A lucky guess can place you too high.' }),
      h('li', { text: 'It checks reading, grammar, vocabulary and word stress. It does not check listening or speaking, so the result is an estimate, not an exam.' }),
      h('li', { text: 'Nothing leaves your device. If you stop before the end, nothing is saved.' })
    ]),
    h('div', { class: 'ex-foot stack' }, [
      h('button', { class: 'btn primary block', type: 'button', text: 'Start the test', onclick: function () { PL.run = Placement.start(Math.random); PL.phase = 'q'; paintPlace(); } }),
      h('button', { class: 'btn soft block', type: 'button', text: 'Not now', onclick: endPlacement })
    ])
  ]));
  focusEl(title);
}

function placeQuestion(el) {
  var run = PL.run, q = Placement.current(run), p = Placement.progress(run);
  PL.pick = null;
  el.appendChild(h('h1', { class: 'sr-only', text: 'Placement test' }));
  el.appendChild(h('div', { class: 'lbar' }, [
    closeBtn('Leave the test', leavePlacement),
    h('div', { class: 'track', role: 'progressbar', 'aria-label': 'Test progress', 'aria-valuemin': '0', 'aria-valuemax': String(p.total), 'aria-valuenow': String(p.answered), 'aria-valuetext': 'Question ' + (p.answered + 1) + ' of up to ' + p.total }, [h('i', { style: 'width:' + Math.round(100 * p.answered / p.total) + '%' })]),
    h('span', { class: 'lcount', text: (p.answered + 1) + '/' + p.total })
  ]));
  var body = h('div', { class: 'lbody' });
  body.appendChild(h('p', { class: 'ex-kind', text: PL_KIND[q.kind] || 'Question' }));
  if (q.ctx) body.appendChild(h('blockquote', { class: 'pq-ctx', id: 'pq-ctx', text: q.ctx }));
  var legend = h('legend', { class: 'pq-q' });
  String(q.q).split('___').forEach(function (part, i, all) {
    if (part) legend.appendChild(doc.createTextNode(part));
    if (i < all.length - 1) { legend.appendChild(h('span', { class: 'blank', 'aria-hidden': 'true' }, ' ')); legend.appendChild(h('span', { class: 'sr-only', text: ' blank ' })); }
  });
  var next = h('button', { class: 'btn primary block', type: 'button', text: 'Next', disabled: true, onclick: placeNext });
  var list = h('div', { class: 'popts' });
  function opt(i, text, v) {
    var id = 'pq-' + p.answered + '-' + i;
    var inp = h('input', { type: 'radio', name: 'pq', id: id, value: String(v) });
    inp.addEventListener('change', function () { PL.pick = v; next.disabled = false; });
    return h('label', { class: 'popt' + (v === -1 ? ' idk' : ''), for: id }, [inp, h('span', { class: 'popt-t', text: text })]);
  }
  q.o.forEach(function (t, i) { list.appendChild(opt(i, t, i)); });
  list.appendChild(opt(4, 'I don\'t know', -1));
  var fs = h('fieldset', { class: 'pq', 'data-qid': q.id, tabindex: '-1', 'aria-describedby': q.ctx ? 'pq-ctx' : null }, [legend, list]);
  body.appendChild(fs);
  body.appendChild(h('div', { class: 'ex-foot' }, [next]));
  el.appendChild(body);
  focusEl(fs);
}

function placeNext() {
  if (!PL || PL.pick === null) return;
  PL.run = Placement.answer(PL.run, PL.pick);
  PL.pick = null;
  if (PL.run.done) { PL.phase = 'result'; finishPlacement(); }
  paintPlace();
}

/* the only place a result is saved: when the test is finished */
function finishPlacement() {
  var res = Placement.result(PL.run), path = $('#path');
  PL.res = res;
  S.st.placed = { at: Date.now(), passed: res.passed, unit: res.unit, scores: res.scores.slice() };
  bump();
  if (path) path._open = undefined;
}

function placeResult(el) {
  var res = PL.res, u = unitByNumber(res.unit), nl = nextLesson();
  var head = h('h1', { text: 'Estimated level: ' + res.level, tabindex: '-1' });
  el.appendChild(h('div', { class: 'lbar' }, [closeBtn('Close the result', endPlacement)]));
  var body = h('div', { class: 'lbody place-result' }, [
    h('div', { class: 'lhead' }, [h('p', { class: 'kicker', text: 'Your result' }), head]),
    h('p', { class: 'lede', text: res.correct + ' of ' + res.asked + ' answers right.' + (res.early ? ' The test stopped after ' + res.asked + ' questions because they were getting too hard.' : '') })
  ]);
  var advice = res.note === 'below'
    ? 'Everyday English is still being built, and that is fine. This course starts a little higher, so Unit 1 will be a stretch. Go slowly and repeat each lesson. You can take this test again in a month.'
    : res.note === 'top'
      ? 'You passed every level, so most units will be review. Open any unit from your path, and use the Speak tab for conversation practice.'
      : 'This is where the grammar starts to be new for you. If it feels too hard, open an earlier unit from your path. If it feels too easy, skip ahead.';
  var go = h('div', { class: 'row' });
  if (nl) go.appendChild(h('button', { class: 'btn primary', type: 'button', text: lessonsDone() ? 'Next lesson: ' + nl.title : 'Start Unit ' + nl.unit, onclick: function () { var id = nl.id; PL = null; startLessonFresh(id); } }));
  go.appendChild(h('button', { class: 'btn', type: 'button', text: 'See your path', onclick: function () { PL = null; navigate('path'); } }));
  body.appendChild(h('div', { class: 'place-start' }, [h('h2', { text: 'Start at Unit ' + u.n + ': ' + u.title }), h('p', { text: advice }), go]));
  var ol = h('ol', { class: 'pr-levels', 'aria-labelledby': 'pr-h' });
  res.scores.forEach(function (sc, i) {
    var t = Placement.TIERS[i], ok = sc >= Placement.PASS;
    ol.appendChild(h('li', { class: 'pr-level' + (ok ? ' passed' : '') }, [
      h('span', { class: 'pr-lv', text: t.level }),
      h('span', { class: 'pr-name', text: t.name }),
      h('span', { class: 'pr-score', text: sc + ' of ' + Placement.PER_TIER + (ok ? ' · passed' : '') })
    ]));
  });
  body.appendChild(h('h2', { class: 'pr-h', id: 'pr-h', text: 'Your score on each level' }));
  body.appendChild(ol);
  if (res.missed.length) {
    var list = h('ol', { class: 'pm-list' });
    res.missed.forEach(function (m) {
      var q = m.item, said = m.choice === -1 ? 'I don\'t know' : q.o[m.choice];
      list.appendChild(h('li', {}, [
        q.ctx ? h('p', { class: 'pm-ctx', text: q.ctx }) : null,
        h('p', { class: 'pm-q', text: q.q.indexOf('___') >= 0 ? q.q.replace('___', m.right) : q.q }),
        h('p', { class: 'bad-t', text: 'You chose: ' + said }),
        h('p', { text: 'Answer: ' + m.right }),
        h('p', { class: 'small', text: q.why })
      ]));
    });
    body.appendChild(h('details', { class: 'place-missed' }, [h('summary', { text: 'Review your mistakes (' + res.missed.length + ')' }), list]));
  }
  body.appendChild(h('p', { class: 'small muted', text: 'This is an estimate from reading, grammar, vocabulary and word stress. It does not check listening or speaking. The result is saved on this device with your progress.' }));
  el.appendChild(body);
  focusEl(head);
}

/* keys in the test: 1 to 4 choose an answer, 5 is "I don't know", Enter on an answer goes on, Esc leaves.
   This listener comes before the global one, which ignores keys typed on an input. */
doc.addEventListener('keydown', function (e) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (window._currentScreen !== 'place' || !PL || doc.querySelector('.modal')) return;
  if (e.key === 'Escape') { e.preventDefault(); leavePlacement(); return; }
  if (PL.phase !== 'q') return;
  if (/^[1-5]$/.test(e.key)) {
    var r = doc.querySelectorAll('#place fieldset.pq input[type=radio]')[+e.key - 1];
    if (r) { e.preventDefault(); r.click(); focusEl(r); }
  } else if (e.key === 'Enter' && e.target && e.target.type === 'radio' && PL.pick !== null) { e.preventDefault(); placeNext(); }
}, true);


/* -- app.12-main.js -- */
/* ---------- screens and start-up ---------- */
var TABS = [['today', 'Today', 'today'], ['path', 'Path', 'path'], ['stories', 'Stories', 'stories'], ['words', 'Words', 'words'], ['speak', 'Speak', 'speak']];
var FULL = ['lesson', 'review', 'story', 'place'];


/* -- app.13-stories.js -- */
/* ---------- stories: real public-domain classics, with a reader ---------- */
var SP = { id: null, fs: 1, on: false, tok: 0, u: null };

function burst(el) {
  if (!el || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var r = el.getBoundingClientRect(), cols = ['#6D28D9', '#FFD84D', '#0F766E', '#BE185D', '#B45309'];
  for (var i = 0; i < 12; i++) {
    var d = doc.createElement('i'), a = Math.PI * 2 * i / 12, dist = 56 + Math.random() * 34;
    d.className = 'burst';
    d.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;background:' + cols[i % 5] + ';--x:' + Math.round(Math.cos(a) * dist) + 'px;--y:' + Math.round(Math.sin(a) * dist) + 'px';
    doc.body.appendChild(d);
    setTimeout((function (n) { return function () { n.remove(); }; })(d), 800);
  }
}
function storyById(id) { return STORIES.filter(function (x) { return x.id === id; })[0]; }
function storyIndex(id) { for (var i = 0; i < STORIES.length; i++) if (STORIES[i].id === id) return i; return 0; }
function storyRead(id) { return !!(S.st.stories && S.st.stories[id]); }
function storyAccent(i) { return ['var(--t-vocab)', 'var(--t-sound)', 'var(--t-speak)', 'var(--t-grammar)'][i % 4]; }

function renderStories() {
  var el = $('#stories');
  clear(el);
  var read = STORIES.filter(function (x) { return storyRead(x.id); }).length;
  el.appendChild(h('h1', { text: 'Stories' }));
  el.appendChild(h('p', { class: 'lede', text: 'Classic American stories in the authors\' own words. ' + read + ' of ' + STORIES.length + ' read.' }));
  var grid = h('div', { class: 'sgrid' });
  STORIES.forEach(function (x, i) {
    var card = h('button', { class: 'scard' + (storyRead(x.id) ? ' read' : ''), type: 'button', 'data-n': ['I', 'II', 'III', 'IV'][i] || '', style: '--sc:' + storyAccent(i) + ';--i:' + i }, [
      h('span', { class: 'sc-top' }, [h('span', { class: 'sc-tag', text: x.tag }), storyRead(x.id) ? h('span', { class: 'sc-read' }, [icon('check', 14), ' Read']) : null]),
      h('strong', { class: 'sc-title', text: x.title }),
      h('span', { class: 'sc-by', text: x.author + ', ' + x.year }),
      h('span', { class: 'sc-hook', text: x.hook }),
      h('span', { class: 'sc-meta', text: 'About ' + x.mins + ' min' + (x.warn ? ' · ' + x.warn : '') })
    ]);
    card.addEventListener('click', function () { openStory(x.id); });
    grid.appendChild(card);
  });
  el.appendChild(grid);
  el.appendChild(h('p', { class: 'small muted sc-note', text: 'These stories are old, so the language is richer and harder than modern English. Read for the story first. Tap any word for help. Texts come from Wikisource and are in the public domain in the United States.' }));
}

function openStory(id) { SP.id = id; navigate('story'); paintStory(); }

function glossFor(x, low) {
  for (var i = 0; i < x.gloss.length; i++) if (low.indexOf(x.gloss[i].k) === 0) return x.gloss[i];
  return null;
}

var ABBR = /\b(Mrs|Mr|Ms|Dr|St)\./g;
function protect(t) { return t.replace(ABBR, function (m) { return m.slice(0, -1) + '․'; }); }
function unprotect(t) { return t.replace(/․/g, '.'); }
function sentSplit(t) { return (protect(t).match(/[^.!?]+[.!?]+["”’']*\s*|[^.!?]+$/g) || [protect(t)]).map(unprotect); }

function sentenceOf(span) {
  var p = span.parentNode, text = protect(p.textContent), off = 0, n = span.previousSibling;
  while (n) { off += n.textContent.length; n = n.previousSibling; }
  var re = /[^.!?]+[.!?]+["”’']*\s*|[^.!?]+$/g, m, best = text;
  while ((m = re.exec(text))) { if (off >= m.index && off < m.index + m[0].length) { best = m[0]; break; } }
  best = unprotect(best.trim());
  if (best.length > 200) {
    var parts = best.split(/(?<=[;:—,])\s+/), w = span.getAttribute('data-w'), at = 0;
    for (var i = 0; i < parts.length; i++) if (parts[i].indexOf(w) >= 0) { at = i; break; }
    var lo = at, hi = at, cur = parts[at];
    while (cur.length < 90 && (lo > 0 || hi < parts.length - 1)) {
      if (lo > 0) { lo--; cur = parts[lo] + ' ' + cur; }
      if (cur.length >= 90) break;
      if (hi < parts.length - 1) { hi++; cur = cur + ' ' + parts[hi]; }
    }
    best = (lo > 0 ? '…' : '') + cur.replace(/[,;:—]$/, '') + (hi < parts.length - 1 ? '…' : '');
  }
  return best;
}

function closeWord() {
  var pop = $('#wpop');
  if (pop) pop.hidden = true;
  var sel = doc.querySelector('.article .w.sel');
  if (sel) sel.classList.remove('sel');
}

function showWord(span, x) {
  var raw = span.getAttribute('data-w'), low = raw.toLowerCase();
  var g = glossFor(x, low);
  var sel = doc.querySelector('.article .w.sel');
  if (sel) sel.classList.remove('sel');
  span.classList.add('sel');
  var pop = $('#wpop');
  if (!pop) { pop = h('div', { id: 'wpop', class: 'wpop', role: 'dialog', 'aria-label': 'Word help' }); $('#story').appendChild(pop); }
  clear(pop);
  var sent = sentenceOf(span);
  pop.appendChild(h('div', { class: 'wp-top' }, [
    h('strong', { class: 'wp-w', text: raw }),
    audioBtn(raw),
    h('button', { class: 'icon-btn wp-x', type: 'button', 'aria-label': 'Close word help', onclick: closeWord }, [icon('close', 18)])
  ]));
  if (g) pop.appendChild(h('p', { class: 'wp-def', text: g.d }));
  pop.appendChild(h('div', { class: 'row' }, [
    h('a', { class: 'btn small soft', href: 'https://en.wiktionary.org/wiki/' + encodeURIComponent(low), target: '_blank', rel: 'noopener', text: 'Look it up' }),
    h('button', { class: 'btn small primary', type: 'button', text: 'Add to my words', onclick: function () { showAddWord({ w: g ? g.w : low, def: g ? g.d : '', ex: sent }); } })
  ]));
  pop.hidden = false;
}

function storyPara(text, x) {
  var p = h('p', { class: 'sp' });
  var re = /[A-Za-zÀ-ɏ]+(?:[’'-][A-Za-zÀ-ɏ]+)*/g, last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) p.appendChild(doc.createTextNode(text.slice(last, m.index)));
    var sp = doc.createElement('span');
    sp.className = 'w' + (glossFor(x, m[0].toLowerCase()) ? ' gl' : '');
    sp.setAttribute('data-w', m[0]);
    if (sp.className.indexOf('gl') > 0) { sp.setAttribute('tabindex', '0'); sp.setAttribute('role', 'button'); sp.setAttribute('aria-label', m[0] + ', word help'); }
    sp.textContent = m[0];
    p.appendChild(sp);
    last = m.index + m[0].length;
  }
  if (last < text.length) p.appendChild(doc.createTextNode(text.slice(last)));
  return p;
}

function stopStory() {
  SP.on = false; SP.tok++;
  try { if (canSpeak()) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  var cur = doc.querySelector('.article .sp.speaking');
  if (cur) cur.classList.remove('speaking');
  var b = $('#st-listen');
  if (b) { clear(b); b.appendChild(icon('sound', 18)); b.appendChild(h('span', { text: 'Listen' })); b.setAttribute('aria-label', 'Listen to the story'); }
}

function playStory(x) {
  if (!canSpeak()) { toast('This device cannot play audio here.'); return; }
  var ps = [].slice.call(doc.querySelectorAll('.article .sp')), start = 0;
  for (var i = 0; i < ps.length; i++) { if (ps[i].getBoundingClientRect().bottom > 90) { start = i; break; } }
  var chunks = [];
  x.paras.forEach(function (t, pi) {
    if (pi < start) return;
    sentSplit(t).forEach(function (c) { if (c.trim()) chunks.push({ pi: pi, t: c.trim() }); });
  });
  if (!AUDIO.list.length) loadVoices();
  SP.on = true; var tok = ++SP.tok, k = 0, shown = -1;
  var b = $('#st-listen');
  if (b) { clear(b); b.appendChild(icon('close', 18)); b.appendChild(h('span', { text: 'Stop' })); b.setAttribute('aria-label', 'Stop listening'); }
  try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  function next() {
    if (!SP.on || tok !== SP.tok) return;
    if (k >= chunks.length) { stopStory(); return; }
    var c = chunks[k++];
    if (c.pi !== shown) {
      var old = doc.querySelector('.article .sp.speaking');
      if (old) old.classList.remove('speaking');
      var el = ps[c.pi];
      if (el) { el.classList.add('speaking'); try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ } }
      shown = c.pi;
    }
    var u = new SpeechSynthesisUtterance(c.t);
    u.lang = 'en-US'; u.rate = 0.9;
    var vc = pickVoice(); if (vc) u.voice = vc;
    u.onend = next; u.onerror = function () { if (tok === SP.tok) next(); };
    SP.u = u;
    try { speechSynthesis.speak(u); } catch (e) { stopStory(); }
  }
  next();
}

function paintStory() {
  var x = storyById(SP.id), i = storyIndex(SP.id), el = $('#story');
  stopStory();
  clear(el);
  el.setAttribute('style', '--sc:' + storyAccent(i));
  var fill = h('i', { id: 'st-prog', style: 'width:0%' });
  var listen = h('button', { class: 'btn soft small', type: 'button', id: 'st-listen', 'aria-label': 'Listen to the story', onclick: function () { if (SP.on) stopStory(); else playStory(x); } }, [icon('sound', 18), h('span', { text: 'Listen' })]);
  function setSize(d) { SP.fs = Math.max(0, Math.min(2, SP.fs + d)); art.style.fontSize = ['1.05rem', '1.2rem', '1.4rem'][SP.fs]; }
  el.appendChild(h('div', { class: 'lbar st-bar' }, [
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Back to stories', onclick: function () { closeWord(); stopStory(); navigate('stories'); } }, [icon('close', 22)]),
    h('div', { class: 'track' }, [fill]),
    h('button', { class: 'btn soft small st-sz', type: 'button', 'aria-label': 'A−, smaller text', text: 'A−', onclick: function () { setSize(-1); } }),
    h('button', { class: 'btn soft small st-sz', type: 'button', 'aria-label': 'A+, larger text', text: 'A+', onclick: function () { setSize(1); } }),
    listen
  ]));
  var wrap = h('div', { class: 'st-wrap' });
  wrap.appendChild(h('p', { class: 'st-kicker', text: x.tag }));
  wrap.appendChild(h('h1', { class: 'st-title', text: x.title }));
  wrap.appendChild(h('p', { class: 'st-by', text: x.author + ', ' + x.year + ' · about ' + x.mins + ' min · ' + plural(x.words, 'word') }));
  wrap.appendChild(h('p', { class: 'st-hook', text: x.hook }));
  if (x.warn) wrap.appendChild(h('p', { class: 'st-warn', text: x.warn }));
  wrap.appendChild(h('p', { class: 'small muted', text: x.note + ' Tap any word to hear it, look it up or add it to your words.' }));

  var gl = h('details', { class: 'gloss', open: true }, [h('summary', { text: 'Words to notice (' + x.gloss.length + ')' })]);
  x.gloss.forEach(function (g) {
    gl.appendChild(h('div', { class: 'g-row' }, [
      h('div', { class: 'g-t' }, [h('span', { class: 'g-w', text: g.w }), h('span', { class: 'g-d', text: g.d })]),
      audioBtn(g.w),
      h('button', { class: 'btn small soft', type: 'button', 'aria-label': 'Add ' + g.w + ' to my words', text: 'Add', onclick: function () { showAddWord({ w: g.w, def: g.d, ex: g.ex }); } })
    ]));
  });
  wrap.appendChild(gl);

  var art = h('article', { class: 'article' });
  art.style.fontSize = ['1.05rem', '1.2rem', '1.4rem'][SP.fs];
  x.paras.forEach(function (t) { art.appendChild(storyPara(t, x)); });
  art.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('w')) showWord(t, x); else closeWord();
  });
  art.addEventListener('keydown', function (e) {
    var t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('w')) { e.preventDefault(); showWord(t, x); }
  });
  wrap.appendChild(art);

  var turn = h('section', { class: 'turn' }, [h('h2', { text: 'Your turn' })]);
  var ol = h('ol', { class: 'keys' });
  x.qs.forEach(function (q) { ol.appendChild(h('li', { text: q })); });
  turn.appendChild(ol);
  var readBtn = h('button', { class: 'btn primary', type: 'button', text: storyRead(x.id) ? 'Marked as read' : 'Mark as read' });
  readBtn.addEventListener('click', function () {
    if (!S.st.stories) S.st.stories = {};
    S.st.stories[x.id] = Date.now(); bump(); readBtn.textContent = 'Marked as read'; burst(readBtn); toast('Saved to your stories');
  });
  turn.appendChild(h('p', { class: 'small muted', text: 'Pick one question and answer it out loud. Then listen to yourself.' }));
  turn.appendChild(recorderBox('Record your answer'));
  turn.appendChild(h('div', { class: 'row' }, [
    readBtn,
    h('button', { class: 'btn soft', type: 'button', text: 'More stories', onclick: function () { stopStory(); navigate('stories'); } })
  ]));
  turn.appendChild(h('p', { class: 'small muted', text: 'Text: Wikisource, public domain in the United States.' }));
  wrap.appendChild(turn);
  el.appendChild(wrap);
  window.scrollTo(0, 0);
}

doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeWord(); });
window.addEventListener('cz-open', function (e) {
  var t = String(e.detail || '');
  if (t.indexOf('story:') === 0) { if (storyById(t.slice(6))) openStory(t.slice(6)); return; }
  if (t === 'place') { startPlacement(); return; }
  if (['today', 'path', 'stories', 'words', 'speak'].indexOf(t) >= 0) navigate(t);
});
window.addEventListener('scroll', function () {
  if (window._currentScreen !== 'story') return;
  var bar = $('#st-prog');
  if (!bar) return;
  var se = doc.scrollingElement || doc.documentElement, max = se.scrollHeight - window.innerHeight;
  bar.style.width = (max > 0 ? Math.min(100, Math.round(100 * se.scrollTop / max)) : 0) + '%';
}, { passive: true });


function navigate(id) {
  stopRecording();
  stopShadow(); SHD.id = null;
  if (id === 'speak' && window._currentScreen === 'speak') SPK.id = null;
  window._currentScreen = id;
  TABS.map(function (t) { return t[0]; }).concat(FULL).forEach(function (sid) { var s = $('#' + sid); if (s) s.hidden = sid !== id; });
  var full = FULL.indexOf(id) >= 0;
  var top = $('#top'), nav = $('#nav');
  if (top) top.hidden = full;
  if (nav) nav.hidden = full;
  TABS.forEach(function (t) { var b = $('#tab-' + t[0]); if (b) { if (t[0] === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } });
  if (id === 'today') renderToday();
  else if (id === 'path') renderPath();
  else if (id === 'stories') renderStories();
  else if (id === 'words') renderWords();
  else if (id === 'speak') renderSpeak();
  window.scrollTo(0, 0);
  if (id === 'path') showOpenUnit();
}

function buildShell() {
  var app = $('#app');
  app.appendChild(h('header', { id: 'top' }, [h('span', { class: 'logo-mark', 'aria-hidden': 'true' }, [logoSvg()]), h('button', { class: 'logo-name logo-btn', type: 'button', 'aria-label': 'Cadenza home', onclick: function () { window.dispatchEvent(new Event('cz-home')); }, text: COURSE.name }), h('span', { class: 'logo-sub', text: 'American English, B2 to C1' })]));
  var main = h('main', { id: 'main' });
  TABS.map(function (t) { return t[0]; }).concat(FULL).forEach(function (id) { main.appendChild(h('section', { id: id, class: FULL.indexOf(id) >= 0 ? 'full' : 'screen', hidden: true })); });
  app.appendChild(main);
  var nav = h('nav', { id: 'nav', 'aria-label': 'Main' });
  nav.appendChild(h('div', { class: 'side-brand' }, [h('span', { class: 'logo-mark', 'aria-hidden': 'true' }, [logoSvg()]), h('span', { class: 'logo-name', text: COURSE.name })]));
  TABS.forEach(function (t, i) {
    nav.appendChild(h('button', { id: 'tab-' + t[0], class: 'tab', type: 'button', 'aria-keyshortcuts': String(i + 1), onclick: function () { navigate(t[0]); } }, [icon(t[2]), h('span', { text: t[1] }), h('kbd', { class: 'kbd', 'aria-hidden': 'true', text: String(i + 1) })]));
  });
  nav.appendChild(h('div', { class: 'side-foot' }, [h('button', { class: 'btn small', type: 'button', onclick: function () { window.dispatchEvent(new Event('cz-home')); }, text: 'Back to home' }), h('button', { class: 'kb-help', type: 'button', onclick: showShortcuts }, [h('span', { text: 'Keyboard shortcuts' }), h('kbd', { class: 'kbd', 'aria-hidden': 'true', text: '?' })]), h('p', { text: 'American English, B2 to C1' })]));
  app.appendChild(nav);
  app.appendChild(h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }));
}

/* ---- keyboard first: sheets, shortcuts, confirm dialog ---- */
function openSheet(label, role, build, focusSel) {
  var last = doc.activeElement;
  var modal = h('div', { class: 'modal', role: role, 'aria-modal': 'true', 'aria-label': label });
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
  function close() { doc.removeEventListener('keydown', onKey, true); modal.remove(); if (last && last.focus) { try { last.focus(); } catch (err) {} } }
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  doc.addEventListener('keydown', onKey, true);
  modal.appendChild(h('div', { class: 'sheet' }, build(close)));
  doc.body.appendChild(modal);
  var f = focusSel && modal.querySelector(focusSel); if (f) f.focus();
  return close;
}
function showShortcuts() {
  if (doc.querySelector('.modal[aria-label="Keyboard shortcuts"]')) return;
  var rows = [
    [['1', '2', '3', '4', '5'], 'Go to Today, Path, Stories, Words or Speak'],
    [['Space'], 'Show the answer in a review'],
    [['1', '2', '3', '4'], 'Grade a review: Again, Hard, Good, Easy'],
    [['1', '2', '3', '4', '5'], 'In the placement test, choose an answer (5 means not sure)'],
    [['Esc'], 'Close a window, or leave a story or the placement test'],
    [['?'], 'Open this list']
  ];
  var dl = h('dl', { class: 'sc-list' });
  rows.forEach(function (r) {
    dl.appendChild(h('dt', {}, r[0].map(function (k) { return h('kbd', { class: 'kbd', text: k }); })));
    dl.appendChild(h('dd', { text: r[1] }));
  });
  openSheet('Keyboard shortcuts', 'dialog', function (close) {
    return [h('h2', { text: 'Keyboard shortcuts' }), dl, h('div', { class: 'row' }, [h('button', { class: 'btn primary', type: 'button', text: 'Done', onclick: close })])];
  }, '.btn.primary');
}
function askConfirm(o) {
  openSheet(o.title, 'alertdialog', function (close) {
    return [h('h2', { text: o.title }), h('p', { text: o.body }), h('div', { class: 'row' }, [
      h('button', { class: 'btn soft', type: 'button', text: o.no || 'Cancel', onclick: close }),
      h('button', { class: 'btn danger', type: 'button', text: o.yes, onclick: function () { close(); o.onYes(); } })
    ])];
  }, '.btn.soft');
}
doc.addEventListener('keydown', function (e) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (!doc.documentElement.classList.contains('mode-learn')) return;
  var t = e.target, tag = t && t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
  if (doc.querySelector('.modal')) return;
  var cur = window._currentScreen;
  if (e.key === 'Escape') {
    if (cur === 'story' && !doc.querySelector('.wpop:not([hidden])')) { e.preventDefault(); stopStory(); navigate('stories'); }
    return;
  }
  if (e.key === '?') { e.preventDefault(); showShortcuts(); return; }
  if (cur === 'review') {
    var gr = doc.querySelectorAll('.grades .grade');
    if (gr.length && /^[1-4]$/.test(e.key)) { e.preventDefault(); gr[+e.key - 1].click(); return; }
    if (e.key === ' ' && !gr.length && tag !== 'BUTTON') { var sb = doc.querySelector('#review .btn.primary.block'); if (sb) { e.preventDefault(); sb.click(); } }
    return;
  }
  if (/^[1-5]$/.test(e.key) && TABS[+e.key - 1] && TABS.some(function (x) { return x[0] === cur; })) { e.preventDefault(); navigate(TABS[+e.key - 1][0]); }
}, true);

/* the address ending in #placement opens the test: on a fresh page, and when only the fragment changes in an open tab */
function openFromAddress() {
  if (location.hash !== '#placement') return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (window._currentScreen === 'place') return;
  window.dispatchEvent(new CustomEvent('cz-learn'));
  startPlacement();
}
window.addEventListener('hashchange', openFromAddress);
function boot() {
  applyTheme(loadTheme());
  buildShell();
  navigate('today');
  loadState().then(function () { loadVoices(); resetCards(); navigate(window._currentScreen === 'speak' ? 'speak' : 'today'); openFromAddress(); }).catch(function () { navigate('today'); openFromAddress(); });
}
if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();


/* -- app.14-shadow.js -- */
/* ---------- shadow: real speakers, one sentence at a time. Recordings of real people, never a synthetic voice ---------- */

function loadShadowMeta() {
  if (SHD.meta) return Promise.resolve(SHD.meta);
  return fetch('shadow/clips.json').then(function (r) { if (!r.ok) throw new Error('missing'); return r.json(); }).then(function (j) { SHD.meta = j.clips || []; return SHD.meta; });
}
function loadShadowTiming(id) {
  if (SHD.timing[id]) return Promise.resolve(SHD.timing[id]);
  return fetch('shadow/' + id + '.timing.json').then(function (r) { if (!r.ok) throw new Error('missing'); return r.json(); }).then(function (t) { SHD.timing[id] = t; return t; });
}
function shadowDone(id) { return !!(S.st.shadow && S.st.shadow[id]); }

function shadowHome(el) {
  var wrap = h('div', { class: 'shd-home', hidden: '' });
  el.appendChild(wrap);
  wrap.appendChild(h('h2', { class: 'sub', text: 'Shadow a real speaker' }));
  wrap.appendChild(h('p', { class: 'muted small', text: 'Real recordings of real people: news, space and science. Listen, study the words, then repeat each sentence with the speaker.' }));
  var box = h('div', { class: 'scene-grid shd-list' });
  wrap.appendChild(box);
  loadShadowMeta().then(function (clips) {
    if (!clips.length) return;
    wrap.hidden = false;
    clear(box);
    clips.forEach(function (c) {
      box.appendChild(h('button', { class: 'scene-card shd-card', type: 'button', onclick: function () { openShadow(c.id); } }, [
        h('span', { class: 'scene-name', text: c.title }),
        h('span', { class: 'scene-ai muted small', text: c.tier + ' · ' + c.mins + ' min · ' + c.source + (shadowDone(c.id) ? ' · done' : '') })
      ]));
    });
  }).catch(function () { /* no clips yet, or offline before the first visit: the section stays hidden */ });
}

function openShadow(id) {
  Promise.all([loadShadowMeta(), loadShadowTiming(id)]).then(function (r) {
    var c = r[0].filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    stopShadow();
    SHD.id = id; SHD.c = c; SHD.t = r[1]; SHD.stage = 'listen'; SHD.i = 0; SHD.q = 0; SHD.right = 0; SHD.turn = false;
    SHD.au = new Audio('shadow/' + id + '.mp3');
    SHD.au.preload = 'auto';
    renderSpeak(); window.scrollTo(0, 0);
  }).catch(function () { toast('This clip could not load. Try again when you are online.'); });
}
function leaveShadow() { stopShadow(); SHD.id = null; renderSpeak(); window.scrollTo(0, 0); }

/* playback: one audio element, driven by sentence ranges */
function shdHalt() {
  cancelAnimationFrame(SHD.raf); clearTimeout(SHD.wait);
  SHD.playing = false; SHD.turn = false;
  if (SHD.au) { try { SHD.au.pause(); } catch (e) { /* ignore */ } }
}
function stopShadow() {
  shdHalt();
  if (SHD.au) { try { SHD.au.removeAttribute('src'); SHD.au.load(); } catch (e) { /* ignore */ } SHD.au = null; }
  SHD.ui = null;
}
function shdPlayRange(from, to, onend) {
  var au = SHD.au;
  if (!au) return;
  shdHalt();
  var started = false;
  function go() {
    if (started) return;
    started = true;
    au.playbackRate = SHD.rate;
    SHD.playing = true;
    var p = au.play();
    if (p && p.catch) p.catch(function () { SHD.playing = false; shdPaint(); });
    (function tick() {
      if (!SHD.playing) return;
      if (au.currentTime >= to || au.ended) { au.pause(); SHD.playing = false; if (onend) onend(); else shdPaint(); return; }
      SHD.raf = requestAnimationFrame(tick);
    })();
    shdPaint();
  }
  if (Math.abs(au.currentTime - from) > 0.03) {
    var seeked = function () { au.removeEventListener('seeked', seeked); go(); };
    au.addEventListener('seeked', seeked);
    au.currentTime = from;
    SHD.wait = setTimeout(go, 700);
  } else go();
}
function shdSay() {
  var s = SHD.t.sentences[SHD.i], r = Shadow.range(s, SHD.t.duration_s);
  shdPlayRange(r.from, r.to, function () {
    if (SHD.echo) {
      SHD.turn = true; shdPaint();
      SHD.wait = setTimeout(function () { SHD.turn = false; if (SHD.loop) shdSay(); else shdPaint(); }, Shadow.echoGapMs(s, SHD.rate));
    } else if (SHD.loop) { SHD.wait = setTimeout(shdSay, 400); }
    else shdPaint();
  });
}
function shdOnce(k) {
  SHD.i = k; SHD.ui = null;
  var r = Shadow.range(SHD.t.sentences[k], SHD.t.duration_s);
  shdPlayRange(r.from, r.to, null);
}
function shdPlayOn() {
  var s = SHD.t.sentences[SHD.i], r = Shadow.range(s, SHD.t.duration_s);
  shdPlayRange(r.from, SHD.t.duration_s, null);
}
function shdPaint() {
  var u = SHD.ui;
  if (!u) return;
  if (u.play) { u.play.textContent = SHD.playing ? 'Pause' : 'Play sentence'; u.play.classList.toggle('live', SHD.playing); }
  if (u.turn) u.turn.textContent = SHD.turn ? 'Your turn. Say it now.' : (SHD.playing ? 'Listening' : '');
}

function renderShadow(el) {
  var c = SHD.c;
  SHD.ui = null;
  el.appendChild(h('div', { class: 'scene-head' }, [
    h('button', { class: 'btn soft small', type: 'button', text: 'All clips', onclick: leaveShadow }),
    h('h1', { text: c.title }),
    h('p', { class: 'setup muted', text: c.tier + ' · about ' + c.mins + ' min · a real recording' })
  ]));
  var steps = ['listen', 'study', 'shadow', 'test'], names = ['Listen', 'Study', 'Shadow', 'Test'];
  el.appendChild(h('ol', { class: 'shd-steps', 'aria-label': 'Steps' }, steps.map(function (k, n) {
    return h('li', { class: k === SHD.stage ? 'on' : (steps.indexOf(SHD.stage) > n ? 'past' : ''), 'aria-current': k === SHD.stage ? 'step' : null, text: (n + 1) + ' ' + names[n] });
  })));
  if (SHD.stage === 'listen') shdListen(el);
  else if (SHD.stage === 'study') shdStudy(el);
  else if (SHD.stage === 'shadow') shdShadow(el);
  else if (SHD.stage === 'test') shdTest(el);
  else shdFinish(el);
  el.appendChild(h('div', { class: 'shd-credit small muted' }, [
    h('p', { text: c.credit }),
    h('p', {}, [
      h('a', { href: c.source_page, target: '_blank', rel: 'noopener', text: 'Original source' }), doc.createTextNode(' · '),
      h('a', { href: c.licence_page, target: '_blank', rel: 'noopener', text: c.licence })
    ])
  ]));
}
function shdGo(stage) { shdHalt(); SHD.stage = stage; renderSpeak(); window.scrollTo(0, 0); }

function shdListen(el) {
  el.appendChild(h('p', { class: 'ask' }, [h('strong', { text: 'Listen once without reading. ' }), 'What is it about? You do not need to understand every word.']));
  var au = doc.createElement('audio');
  au.controls = true; au.preload = 'auto'; au.src = 'shadow/' + SHD.id + '.mp3'; au.setAttribute('aria-label', 'The clip');
  el.appendChild(h('div', { class: 'shd-player' }, [au]));
  var after = h('div', { class: 'after stack' });
  after.appendChild(h('button', { class: 'btn soft block', type: 'button', text: 'Show the gist', onclick: function () {
    clear(after);
    after.appendChild(h('p', { class: 'they-box shd-gist', text: SHD.c.gist }));
    after.appendChild(h('div', { class: 'ex-foot' }, [h('button', { class: 'btn primary block', type: 'button', text: 'Next: study the words', onclick: function () { au.pause(); shdGo('study'); } })]));
  } }));
  el.appendChild(after);
}

function shdStudy(el) {
  var c = SHD.c, s = SHD.t.sentences;
  el.appendChild(h('h2', { class: 'sub', text: 'Key phrases' }));
  var ul = h('ul', { class: 'useful shd-phrases' });
  c.phrases.forEach(function (p) {
    var idx = 0;
    s.forEach(function (x, k) { if (!idx && x.text.toLowerCase().indexOf(p.say.toLowerCase()) >= 0) idx = k; });
    ul.appendChild(h('li', {}, [
      h('strong', { text: p.say }), doc.createTextNode(' ' + p.note + ' '),
      h('button', { class: 'btn soft small', type: 'button', text: 'Hear it', onclick: function () { shdOnce(idx); } })
    ]));
  });
  el.appendChild(ul);
  if (c.listenFor && c.listenFor.length) {
    el.appendChild(h('h2', { class: 'sub', text: 'Listen for' }));
    el.appendChild(h('ul', { class: 'useful' }, c.listenFor.map(function (t) { return h('li', { text: t }); })));
  }
  el.appendChild(h('h2', { class: 'sub', text: 'Transcript' }));
  el.appendChild(h('p', { class: 'muted small', text: 'Tap a sentence to hear it. This text was made by a computer from the recording and checked by hand.' }));
  var tr = h('ol', { class: 'shd-tr' });
  s.forEach(function (x, k) {
    tr.appendChild(h('li', {}, [h('button', { class: 'shd-line', type: 'button', text: x.text, onclick: function () { shdOnce(k); } })]));
  });
  el.appendChild(tr);
  el.appendChild(h('div', { class: 'ex-foot' }, [h('button', { class: 'btn primary block', type: 'button', text: 'Next: shadow it', onclick: function () { SHD.i = 0; shdGo('shadow'); } })]));
}

function shdShadow(el) {
  var s = SHD.t.sentences, n = s.length, x = s[SHD.i], last = SHD.i === n - 1;
  el.appendChild(h('p', { class: 'turn-no kicker', text: 'Sentence ' + (SHD.i + 1) + ' of ' + n }));
  var line = h('p', { class: 'they shd-sent', text: SHD.hide ? 'Text hidden. Listen, then say it.' : x.text });
  el.appendChild(h('div', { class: 'they-box' }, [line]));

  var play = h('button', { class: 'btn primary block shd-play', type: 'button', onclick: function () { if (SHD.playing || SHD.turn) { shdHalt(); shdPaint(); } else shdSay(); } });
  var turn = h('p', { class: 'shd-turn small', role: 'status' });
  SHD.ui = { play: play, turn: turn };
  shdPaint();
  el.appendChild(play);
  el.appendChild(turn);

  function toggle(label, on, fn) {
    var b = h('button', { class: 'btn soft small shd-tog', type: 'button', 'aria-pressed': on ? 'true' : 'false', text: label });
    b.addEventListener('click', function () { fn(); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
    return b;
  }
  var speeds = h('div', { class: 'shd-seg', role: 'group', 'aria-label': 'Speed' });
  Shadow.RATES.forEach(function (r) {
    var b = h('button', { class: 'btn soft small', type: 'button', 'aria-pressed': SHD.rate === r ? 'true' : 'false', text: r + 'x' });
    b.addEventListener('click', function () {
      SHD.rate = r;
      [].forEach.call(speeds.children, function (c, k) { c.setAttribute('aria-pressed', Shadow.RATES[k] === r ? 'true' : 'false'); });
      if (SHD.au) SHD.au.playbackRate = r;
    });
    speeds.appendChild(b);
  });
  el.appendChild(speeds);
  el.appendChild(h('div', { class: 'shd-seg' }, [
    toggle('Loop', SHD.loop, function () { SHD.loop = !SHD.loop; }),
    toggle('Echo: I repeat after it', SHD.echo, function () { SHD.echo = !SHD.echo; }),
    toggle('Hide the text', SHD.hide, function () { SHD.hide = !SHD.hide; line.textContent = SHD.hide ? 'Text hidden. Listen, then say it.' : x.text; })
  ]));
  el.appendChild(h('button', { class: 'btn soft small', type: 'button', text: 'Speak along from here to the end', onclick: shdPlayOn }));
  el.appendChild(recorderBox('Record this sentence'));
  el.appendChild(h('p', { class: 'small muted', text: 'Listen, record yourself, then play your recording and the speaker again. Notice where the stress and the pauses fall.' }));

  var nav = h('div', { class: 'ex-foot stack' });
  if (SHD.i > 0) nav.appendChild(h('button', { class: 'btn soft block', type: 'button', text: 'Previous sentence', onclick: function () { SHD.i--; shdHalt(); renderSpeak(); } }));
  nav.appendChild(h('button', { class: 'btn primary block', type: 'button', text: last ? 'Finish shadowing: take the test' : 'Next sentence', onclick: function () {
    if (last) { SHD.q = 0; SHD.right = 0; shdGo('test'); } else { SHD.i++; shdHalt(); renderSpeak(); window.scrollTo(0, 0); }
  } }));
  el.appendChild(nav);
}

function shdTest(el) {
  var qs = SHD.c.questions, q = qs[SHD.q];
  el.appendChild(h('p', { class: 'turn-no kicker', text: 'Question ' + (SHD.q + 1) + ' of ' + qs.length }));
  el.appendChild(runExercise({ t: 'mc', q: q.q, o: q.o, a: q.a, why: q.why }, function (ok) {
    if (ok) SHD.right++;
    SHD.q++;
    if (SHD.q >= qs.length) {
      if (!S.st.shadow) S.st.shadow = {};
      S.st.shadow[SHD.id] = Date.now(); bumpDay('sp', 1); bump();
      SHD.stage = 'done'; renderSpeak(); window.scrollTo(0, 0);
    } else renderSpeak();
  }));
}

function shdFinish(el) {
  var n = SHD.c.questions.length;
  el.appendChild(h('div', { class: 'done' }, [
    h('div', { class: 'done-mark' }, [icon('check', 34)]),
    h('h1', { text: 'Clip complete' }),
    h('p', { class: 'muted', text: 'You answered ' + SHD.right + ' of ' + n + ' correctly. Come back in a few days and shadow it again, a little faster.' })
  ]));
  el.appendChild(h('div', { class: 'ex-foot stack' }, [
    h('button', { class: 'btn primary block', type: 'button', text: 'Shadow it again', onclick: function () { SHD.i = 0; shdGo('shadow'); } }),
    h('button', { class: 'btn soft block', type: 'button', text: 'All clips', onclick: leaveShadow })
  ]));
  setTimeout(function () { burst($('.done-mark')); }, 250);
}
