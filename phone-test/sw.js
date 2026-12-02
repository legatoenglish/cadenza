// Service worker for the phone test page (Phase 0 spike, throwaway).
// The page and app.js go network first, so an update shows after one reload and
// the page still opens offline. The clip MP3s go cache first, with Range support
// so the audio element can seek in them offline.
const CACHE = "phone-test-v2";
const PRECACHE = ["./", "index.html", "app.js", "clips/clips.json", "clips/voa.mp3", "clips/nasa.mp3", "clips/mit.mp3"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((path) => new Request(path, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  const name = path.split("/").pop(); // "" for the folder address
  if (name === "" || name === "index.html" || name === "app.js") {
    event.respondWith(networkFirst(request));
  } else if (name === "clips.json" || path.includes("/clips/") && name.endsWith(".mp3")) {
    event.respondWith(cacheFirst(request));
  }
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // no-cache: ask the server every time, whatever max-age the host sends
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request.url, { ignoreSearch: true });
  if (!cached) return fetch(request);
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  if (!range) return cached;
  const body = await cached.arrayBuffer();
  const total = body.byteLength;
  const [, a, b] = range;
  const start = a === "" ? Math.max(0, total - Number(b)) : Number(a);
  const end = a === "" || b === "" ? total - 1 : Math.min(Number(b), total - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  return new Response(body.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${total}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}
