export const BUILD = "build-3";
// Phone test page (Phase 0 spike, throwaway): can this phone record, play back,
// store audio and keep working offline? Every check reports its own result and
// none of them can stop another.

const RATES = [0.7, 0.85, 1, 1.1, 1.2];
const RECORD_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
const SEEK_TO_S = 7.5;

let last = null; // Results of the latest run, shown on the page
let lastBlob = null; // the latest recording
let clips = []; // loaded from clips/clips.json

const $ = (selector) => document.querySelector(selector);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const describe = (err) => `${err?.name || "Error"}: ${err?.message || err}`;

function setStatus(text) {
  const status = $("#status");
  if (status) status.textContent = text;
}

function render() {
  const out = $("#out");
  if (out && last) out.textContent = JSON.stringify(last, null, 2);
}

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function once(element, eventName, ms) {
  return new Promise((resolve, reject) => {
    const finish = (settle, value) => {
      clearTimeout(timer);
      element.removeEventListener(eventName, onEvent);
      element.removeEventListener("error", onError);
      settle(value);
    };
    const onEvent = () => finish(resolve);
    const onError = () => finish(reject, new Error(`media error code ${element.error ? element.error.code : "?"}`));
    const timer = setTimeout(() => finish(reject, new Error(`no "${eventName}" event within ${ms} ms`)), ms);
    element.addEventListener(eventName, onEvent, { once: true });
    element.addEventListener("error", onError, { once: true });
  });
}

// ---- IndexedDB: one store of key/value pairs --------------------------------

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("phone-test", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("kv");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("opening IndexedDB was blocked"));
  });
}

function kv(db, mode, run) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", mode);
    const request = run(tx.objectStore("kv"));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
  });
}
const idbGet = (db, key) => kv(db, "readonly", (store) => store.get(key));
const idbPut = (db, key, value) => kv(db, "readwrite", (store) => store.put(value, key));

// ---- Clip picker ------------------------------------------------------------

function selectedClip() {
  const sel = $("#clip");
  if (!sel || !clips.length) return null;
  return clips[sel.selectedIndex] || clips[0];
}

async function loadClips() {
  try {
    const res = await fetch("clips/clips.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    clips = await res.json();
    const sel = $("#clip");
    if (!sel) return;
    sel.innerHTML = "";
    for (const clip of clips) {
      const opt = document.createElement("option");
      opt.value = clip.id;
      opt.textContent = clip.title;
      sel.appendChild(opt);
    }
    updateCredit();
  } catch (err) {
    clips = [];
    const sel = $("#clip");
    if (sel) {
      sel.innerHTML = "";
      const opt = document.createElement("option");
      opt.textContent = "Could not load clips";
      sel.appendChild(opt);
    }
  }
}

function updateCredit() {
  const creditEl = $("#credit");
  if (!creditEl) return;
  const clip = selectedClip();
  if (clip) {
    creditEl.textContent = clip.credit;
  } else {
    creditEl.textContent = "";
  }
}

// ---- Start-up: token, offline flag, service worker --------------------------

const boot = { reloadSurvived: null, swRegistered: false, swError: null };

async function startUp() {
  try {
    const db = await openDb();
    try {
      if (await idbGet(db, "token")) boot.reloadSurvived = true; // saved on an earlier load
      else await idbPut(db, "token", crypto.randomUUID ? crypto.randomUUID() : String(Math.random()));
      if (navigator.onLine === false) await idbPut(db, "offlineLoad", true);
    } finally {
      db.close();
    }
  } catch (err) {
    boot.dbError = describe(err);
  }
  try {
    if (!("serviceWorker" in navigator)) throw new Error("service workers are not available");
    await navigator.serviceWorker.register("sw.js");
    await withTimeout(navigator.serviceWorker.ready, 10000, "service worker activation");
    boot.swRegistered = true;
  } catch (err) {
    boot.swError = describe(err);
  }
}
const started = startUp();

// ---- The checks -------------------------------------------------------------

function checkMediaRecorder(section) {
  section.supported = typeof window.MediaRecorder === "function";
  if (section.supported) section.types = RECORD_TYPES.filter((type) => MediaRecorder.isTypeSupported(type));
}

async function checkRecording(results, recordMs) {
  const rec = results.recording;
  if (!results.mediaRecorder.supported) throw new Error("MediaRecorder is not available");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error("getUserMedia is not available (it needs https)");
  }
  setStatus("Allow the microphone if the phone asks.");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const mimeType = results.mediaRecorder.types[0];
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
    const stopped = new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = (event) => reject(event.error || new Error("the recorder failed"));
    });
    const startedAt = performance.now();
    recorder.start();
    setStatus(`Recording: speak now for ${Math.round(recordMs / 1000)} seconds.`);
    await sleep(recordMs);
    recorder.stop();
    await stopped;
    const blob = new Blob(chunks, { type: recorder.mimeType });
    lastBlob = blob;
    rec.mime = recorder.mimeType;
    rec.bytes = blob.size;
    rec.ms = Math.round(performance.now() - startedAt);
    rec.ok = blob.size > 0;
    if (!rec.ok) rec.error = "the recording is empty";
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

const sameBytes = (a, b) => {
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  return x.length === y.length && x.every((value, i) => value === y[i]);
};

async function checkIndexedDb(results) {
  const section = results.indexedDb;
  section.reloadSurvived = boot.reloadSurvived;
  const db = await openDb();
  try {
    // The real recording when there is one, else a small stand-in, so a failed recording does not hide a storage problem.
    const blob = lastBlob || new Blob([Uint8Array.from({ length: 2048 }, (_, i) => i % 251)], { type: "audio/webm" });
    await idbPut(db, "recording", blob);
    const back = await idbGet(db, "recording");
    section.ok = true;
    section.roundTrip =
      back instanceof Blob && back.size === blob.size && sameBytes(await blob.arrayBuffer(), await back.arrayBuffer());
  } finally {
    db.close();
  }
}

async function checkStorage(section) {
  if (!navigator.storage) throw new Error("navigator.storage is not available");
  if (navigator.storage.persist) section.persisted = await navigator.storage.persist();
  if (navigator.storage.estimate) {
    const estimate = await navigator.storage.estimate();
    section.quotaMB = Math.round(estimate.quota / 1048576);
    section.usageMB = Math.round((estimate.usage / 1048576) * 100) / 100;
  }
}

async function checkServiceWorker(section) {
  section.registered = boot.swRegistered;
  if (boot.swError) section.error = boot.swError;
  const db = await openDb();
  try {
    section.offlineReload = (await idbGet(db, "offlineLoad")) === true;
  } finally {
    db.close();
  }
}

async function checkAudio(section) {
  const clip = selectedClip();
  const src = clip ? `clips/${clip.file}` : null;
  if (!src) {
    section.error = "no clip selected";
    return;
  }
  section.clipId = clip.id;
  const audio = new Audio();
  audio.preload = "auto";
  for (const rate of RATES) {
    audio.playbackRate = rate;
    if (audio.playbackRate === rate) section.rates.push(rate);
  }
  audio.playbackRate = 1;
  const pitch = audio.preservesPitch ?? audio.webkitPreservesPitch ?? audio.mozPreservesPitch;
  section.preservesPitch = typeof pitch === "boolean" ? pitch : null;
  try {
    audio.src = src;
    await once(audio, "loadedmetadata", 10000);
    audio.currentTime = SEEK_TO_S;
    await once(audio, "seeked", 10000);
    section.seekErrorMs = Math.round(Math.abs(audio.currentTime - SEEK_TO_S) * 1000);
  } finally {
    audio.removeAttribute("src");
    audio.load();
  }
}

async function guard(section, check) {
  try {
    await check();
  } catch (err) {
    section.error = describe(err);
  }
  render();
}

export async function runAll({ recordMs = 5000 } = {}) {
  const results = {
    build: BUILD,
    ua: navigator.userAgent,
    platformVersion: null, // the ua string freezes the Android version, this does not
    mediaRecorder: { supported: false, types: [] },
    recording: { ok: false },
    indexedDb: { ok: false, roundTrip: false, reloadSurvived: null },
    storage: { persisted: null, quotaMB: null, usageMB: null },
    serviceWorker: { registered: false, offlineReload: false },
    audio: { rates: [], seekErrorMs: null, preservesPitch: null },
  };
  last = results;
  lastBlob = null;
  render();
  try {
    const high = await navigator.userAgentData.getHighEntropyValues(["platformVersion"]);
    results.platformVersion = high.platformVersion || null;
  } catch {
    // not available in this browser
  }
  await withTimeout(started, 15000, "page start-up").catch(() => {});
  await guard(results.mediaRecorder, () => checkMediaRecorder(results.mediaRecorder));
  await guard(results.recording, () => checkRecording(results, recordMs));
  await guard(results.indexedDb, () => checkIndexedDb(results));
  await guard(results.storage, () => checkStorage(results.storage));
  await guard(results.serviceWorker, () => checkServiceWorker(results.serviceWorker));
  await guard(results.audio, () => checkAudio(results.audio));
  setStatus("Done. Tap Play recording, then Copy results.");
  render();
  return results;
}

// ---- Buttons ----------------------------------------------------------------

async function playRecording() {
  const rec = last && last.recording;
  if (!rec || !lastBlob) {
    setStatus("There is no recording yet. Tap Run all checks first.");
    return;
  }
  const url = URL.createObjectURL(lastBlob);
  const audio = new Audio(url);
  try {
    setStatus("Playing your recording.");
    await audio.play();
    await withTimeout(
      new Promise((resolve, reject) => {
        audio.addEventListener("ended", resolve, { once: true });
        audio.addEventListener("error", () => reject(new Error("playback error")), { once: true });
      }),
      (rec.ms || 5000) + 5000,
      "playback"
    );
    rec.playbackOk = audio.currentTime > 0;
    delete rec.playbackError;
    setStatus("Playback finished. Did you hear yourself?");
  } catch (err) {
    rec.playbackOk = false;
    rec.playbackError = describe(err);
    setStatus("Playback failed.");
  } finally {
    URL.revokeObjectURL(url);
    render();
  }
}

async function playClip() {
  const clip = selectedClip();
  if (!clip) {
    setStatus("No clip selected.");
    return;
  }
  const audio = new Audio(`clips/${clip.file}`);
  const btn = $("#play");
  if (btn) btn.disabled = true;
  try {
    setStatus(`Playing: ${clip.title}`);
    await audio.play();
    await withTimeout(
      new Promise((resolve, reject) => {
        audio.addEventListener("ended", resolve, { once: true });
        audio.addEventListener("error", () => reject(new Error("playback error")), { once: true });
      }),
      (clip.duration_s || 60) * 1000 + 5000,
      "clip playback"
    );
    setStatus("Clip finished.");
  } catch (err) {
    setStatus(`Clip playback failed: ${describe(err)}`);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function copyResults() {
  if (!last) {
    setStatus("There is nothing to copy yet. Tap Run all checks first.");
    return;
  }
  try {
    await navigator.clipboard.writeText(JSON.stringify(last, null, 2));
    setStatus("Copied. Paste it into the chat.");
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("#out"));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    setStatus("Copying failed. The text is selected: use your phone's copy option.");
  }
}

$("#stamp").textContent = BUILD;
$("#clip").addEventListener("change", updateCredit);
$("#run").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await runAll();
  } finally {
    button.disabled = false;
  }
});
$("#play").addEventListener("click", playClip);
$("#copy").addEventListener("click", copyResults);
window.phoneTest = { runAll };

loadClips();
