/* Cadenza service worker. It keeps a complete copy of the site on the device, so Cadenza opens and works with no connection.
   The list of files and the version are written by tools/stamp.cjs (npm run stamp).
   A new version installs quietly in the background and takes over only when the learner taps Reload,
   so a lesson is never swapped for a different one halfway through. */

/* stamp:begin */
const VERSION = '86c9cd42a76b';
const FILES = [
  "index.html",
  "404.html",
  "privacy.html",
  "credits.html",
  "manifest.webmanifest",
  "css/fonts.css",
  "css/site.css",
  "js/app.js",
  "js/c1-13.js",
  "js/c1-14.js",
  "js/c1-15.js",
  "js/c1-kit.js",
  "js/core.js",
  "js/course.js",
  "js/landing.js",
  "js/placement.js",
  "js/pwa.js",
  "js/scenes.js",
  "js/shadow.js",
  "js/stories.js",
  "shadow/clips.json",
  "shadow/last-build.json",
  "shadow/mit-thinking.mp3",
  "shadow/mit-thinking.timing.json",
  "shadow/nasa-home.mp3",
  "shadow/nasa-home.timing.json",
  "shadow/voa-bridge.mp3",
  "shadow/voa-bridge.timing.json",
  "fonts/gentium-plus-greek-400-italic.woff2",
  "fonts/gentium-plus-greek-400-normal.woff2",
  "fonts/gentium-plus-greek-700-normal.woff2",
  "fonts/gentium-plus-latin-400-italic.woff2",
  "fonts/gentium-plus-latin-400-normal.woff2",
  "fonts/gentium-plus-latin-700-normal.woff2",
  "fonts/gentium-plus-latin-ext-400-italic.woff2",
  "fonts/gentium-plus-latin-ext-400-normal.woff2",
  "fonts/gentium-plus-latin-ext-700-normal.woff2",
  "fonts/ipa-marks.woff2",
  "fonts/schibsted-grotesk-latin-ext-wght-normal.woff2",
  "fonts/schibsted-grotesk-latin-wght-normal.woff2",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png"
];
/* stamp:end */

const CACHE = 'cadenza-' + VERSION;

self.addEventListener('install', (event) => {
  // cache: 'reload' goes to the network, not to the browser's own 10-minute cache, so the saved copy is never a mix of two versions
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cadenza-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const name = url.pathname.slice(scope.pathname.length) || 'index.html';
  // anything that is not part of the site itself (the phone test page, clips, notes) goes straight to the network
  if (!FILES.includes(name)) return;
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(name)).then((hit) => hit || fetch(request)));
});
