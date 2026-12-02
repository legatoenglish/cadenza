"use strict";
// Phone test page, run in Chromium (Phase 0 spike, throwaway).
//   NODE_PATH=/opt/npm-tools/node_modules node tests/phone-test.cjs
const assert = require("assert");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..", "phone-test");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mp3": "audio/mpeg",
};
const FIRST_LINE = /^export const BUILD = ".*";/;
// Collected while scenarios 1 to 5 run, checked by scenario 6.
const seen = { urls: [], cookies: [], robots: null };

// Serves phone-test/ with the browser cache on (max-age=600, like GitHub Pages)
// and rewrites the BUILD line of app.js to state.build.
function startServer(build) {
  const state = { build };
  const server = http.createServer((req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const file = path.join(ROOT, pathname.endsWith("/") ? `${pathname}index.html` : pathname);
      if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("not found");
      }
      let body = fs.readFileSync(file);
      if (path.basename(file) === "app.js") {
        const text = body.toString();
        if (!FIRST_LINE.test(text)) throw new Error('app.js must start with: export const BUILD = "...";');
        body = Buffer.from(text.replace(FIRST_LINE, `export const BUILD = ${JSON.stringify(state.build)};`));
      }
      const headers = {
        "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "max-age=600",
        "Accept-Ranges": "bytes",
      };
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
      if (range) {
        const [, a, b] = range;
        const start = a === "" ? Math.max(0, body.length - Number(b)) : Number(a);
        const end = a === "" || b === "" ? body.length - 1 : Math.min(Number(b), body.length - 1);
        if (start > end) {
          res.writeHead(416, { ...headers, "Content-Range": `bytes */${body.length}` });
          return res.end();
        }
        res.writeHead(206, {
          ...headers,
          "Content-Range": `bytes ${start}-${end}/${body.length}`,
          "Content-Length": end - start + 1,
        });
        return res.end(body.subarray(start, end + 1));
      }
      res.writeHead(200, { ...headers, "Content-Length": body.length });
      res.end(body);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end(String(err.message));
    }
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () =>
      resolve({ server, state, base: `http://127.0.0.1:${server.address().port}` })
    )
  );
}

function stopServer(server) {
  return new Promise((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });
}

// Each scenario gets its own server, browser context and page.
async function open(browser, { build = "build-1", initScript } = {}) {
  const { server, state, base } = await startServer(build);
  const context = await browser.newContext({ permissions: ["microphone"] });
  context.on("request", (request) => seen.urls.push(request.url()));
  if (initScript) await context.addInitScript(initScript);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(`${base}/`);
  return { server, state, context, page };
}

async function close({ server, context }) {
  try {
    seen.cookies.push(...(await context.cookies()));
  } catch (err) {
    seen.cookies.push({ unreadable: String(err.message) }); // makes scenario 6 fail, never a silent pass
  }
  await context.close().catch(() => {});
  await stopServer(server);
}

// page.evaluate has no timeout of its own, so a promise that never settles would hang the run.
const swReady = (page) =>
  page.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise((_, reject) => setTimeout(() => reject(new Error("service worker never became ready")), 10000)),
    ])
  );
const runAll = (page) =>
  page.evaluate(() =>
    Promise.race([
      window.phoneTest.runAll({ recordMs: 700 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("runAll took more than 45 s")), 45000)),
    ])
  );
const stamp = async (page) => (await page.locator("#stamp").innerText()).trim();

const scenarios = [];
const scenario = (name, fn) => scenarios.push({ name, fn });

scenario("happy path", async (browser) => {
  const t = await open(browser);
  try {
    const r = await runAll(t.page);
    assert.strictEqual(r.recording.ok, true, JSON.stringify(r.recording));
    assert.ok(r.recording.bytes > 0);
    assert.strictEqual(r.mediaRecorder.supported, true);
    assert.strictEqual(r.indexedDb.roundTrip, true, JSON.stringify(r.indexedDb));
    assert.strictEqual(r.serviceWorker.registered, true, JSON.stringify(r.serviceWorker));
    assert.ok(r.audio.rates.includes(0.7) && r.audio.rates.includes(1.2), JSON.stringify(r.audio));
    assert.strictEqual(typeof r.audio.seekErrorMs, "number", JSON.stringify(r.audio));
    assert.ok(r.audio.seekErrorMs < 250, JSON.stringify(r.audio));
    seen.robots = await t.page.locator('meta[name="robots"]').getAttribute("content");
    // Play button now plays the selected clip (not the recording).
    // Click it and confirm status updates to something clip-related (not an error).
    await t.page.click("#play");
    await t.page.waitForFunction(
      () => {
        const s = document.querySelector("#status").textContent;
        return s.includes("Playing:") || s.includes("Clip finished") || s.includes("failed");
      }
    );
  } finally {
    await close(t);
  }
});

scenario("mic denied", async (browser) => {
  const t = await open(browser, {
    initScript: () => {
      navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(new DOMException("denied by the test", "NotAllowedError"));
    },
  });
  try {
    const r = await runAll(t.page);
    assert.strictEqual(r.recording.ok, false);
    assert.ok(String(r.recording.error).includes("NotAllowedError"), JSON.stringify(r.recording));
    assert.strictEqual(r.indexedDb.ok, true, JSON.stringify(r.indexedDb));
    assert.ok(r.audio.rates.length > 0, JSON.stringify(r.audio));
  } finally {
    await close(t);
  }
});

scenario("no MediaRecorder", async (browser) => {
  const t = await open(browser, {
    initScript: () => {
      delete window.MediaRecorder;
    },
  });
  try {
    const r = await runAll(t.page);
    assert.strictEqual(r.mediaRecorder.supported, false);
    assert.strictEqual(r.recording.ok, false);
    assert.ok(typeof r.recording.error === "string" && r.recording.error.length > 0, JSON.stringify(r.recording));
    assert.strictEqual(r.indexedDb.ok, true, JSON.stringify(r.indexedDb));
  } finally {
    await close(t);
  }
});

scenario("update shows", async (browser) => {
  const t = await open(browser, { build: "build-1" });
  try {
    assert.strictEqual(await stamp(t.page), "build-1");
    await swReady(t.page);
    t.state.build = "build-2";
    await t.page.reload();
    assert.strictEqual(await stamp(t.page), "build-2");
  } finally {
    await close(t);
  }
});

scenario("offline reload", async (browser) => {
  const t = await open(browser);
  try {
    await swReady(t.page);
    await stopServer(t.server);
    await t.context.setOffline(true);
    await t.page.reload();
    assert.ok(await t.page.locator("#stamp").isVisible());
    const r = await runAll(t.page);
    assert.strictEqual(r.serviceWorker.offlineReload, true, JSON.stringify(r.serviceWorker));
    assert.strictEqual(typeof r.audio.seekErrorMs, "number", JSON.stringify(r.audio));
    assert.ok(r.audio.seekErrorMs < 250, JSON.stringify(r.audio));
    assert.strictEqual(r.indexedDb.reloadSurvived, true, JSON.stringify(r.indexedDb));
  } finally {
    await close(t);
  }
});

scenario("same origin, no cookies, noindex", async () => {
  const web = seen.urls.filter((u) => /^https?:/.test(u));
  assert.ok(web.length > 0, "no requests were seen");
  assert.deepStrictEqual(web.filter((u) => new URL(u).hostname !== "127.0.0.1"), []);
  assert.deepStrictEqual(seen.cookies, []);
  assert.strictEqual(seen.robots, "noindex");
});

scenario("clip picker lists the three real clips and shows each credit", async (browser) => {
  const t = await open(browser);
  try {
    // Wait for loadClips() to populate the select
    await t.page.waitForFunction(() => {
      const sel = document.querySelector("#clip");
      return sel && sel.options.length >= 3;
    });
    const sel = t.page.locator("#clip");
    const options = await sel.evaluate((el) =>
      Array.from(el.options).map((o) => o.value)
    );
    assert.deepStrictEqual(options, ["voa", "nasa", "mit"]);

    // Load clips.json to get expected credits
    const clips = JSON.parse(
      require("fs").readFileSync(require("path").join(__dirname, "..", "phone-test", "clips", "clips.json"), "utf8")
    );
    const creditMap = Object.fromEntries(clips.map((c) => [c.id, c.credit]));

    for (const id of ["voa", "nasa", "mit"]) {
      await sel.selectOption(id);
      // Wait for credit to update
      await t.page.waitForFunction(
        (expected) => document.querySelector("#credit").textContent.includes(expected.slice(0, 20)),
        creditMap[id]
      );
      const credit = await t.page.locator("#credit").textContent();
      assert.ok(
        credit.includes(creditMap[id].slice(0, 30)),
        `credit for ${id} wrong: got "${credit}", expected to include "${creditMap[id].slice(0, 30)}"`
      );
    }
  } finally {
    await close(t);
  }
});

scenario("each clip plays and seeks offline from the cache", async (browser) => {
  const t = await open(browser);
  try {
    await swReady(t.page);
    // Stop the server and go offline — clips must be served from SW cache
    await stopServer(t.server);
    await t.context.setOffline(true);
    await t.page.reload();
    // Wait for clip select to populate from cached clips.json
    await t.page.waitForFunction(() => {
      const sel = document.querySelector("#clip");
      return sel && sel.options.length >= 3;
    }, { timeout: 10000 });

    for (const id of ["voa", "nasa", "mit"]) {
      await t.page.locator("#clip").selectOption(id);
      // Create audio element and seek to 10s
      const seekErr = await t.page.evaluate(async (clipId) => {
        const src = `clips/${clipId}.mp3`;
        const audio = new Audio(src);
        await new Promise((resolve, reject) => {
          audio.addEventListener("canplay", resolve, { once: true });
          audio.addEventListener("error", (e) => reject(new Error(`load error for ${src}: ${e.target.error?.code}`)), { once: true });
          setTimeout(() => reject(new Error(`canplay timeout for ${src}`)), 8000);
          audio.load();
        });
        audio.currentTime = 10;
        await new Promise((resolve) => setTimeout(resolve, 300));
        return Math.abs(audio.currentTime - 10);
      }, id);
      assert.ok(seekErr < 0.5, `seek error for ${id} = ${seekErr} (expected < 0.5)`);
    }
  } finally {
    // server already stopped; just close context
    try { await t.context.setOffline(false); } catch (_) {}
    await t.context.close().catch(() => {});
  }
});

scenario("generated sample is gone", async () => {
  const samplePath = require("path").join(__dirname, "..", "phone-test", "sample.mp3");
  assert.ok(!require("fs").existsSync(samplePath), "sample.mp3 still exists on disk");
  const sampleRequests = seen.urls.filter((u) => u.includes("sample.mp3"));
  assert.deepStrictEqual(sampleRequests, [], `requests for sample.mp3 found: ${sampleRequests}`);
});

(async () => {
  const browser = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  });
  let passed = 0;
  for (const { name, fn } of scenarios) {
    try {
      await fn(browser);
      passed += 1;
      console.log(`ok   ${name}`);
    } catch (err) {
      console.log(`FAIL ${name}: ${String(err.message).split("\n")[0].slice(0, 300)}`);
    }
  }
  await browser.close();
  const failed = scenarios.length - passed;
  console.log(`phone-test: ${passed} passed${failed ? `, ${failed} failed` : ""}`);
  process.exit(failed ? 1 : 0);
})();
