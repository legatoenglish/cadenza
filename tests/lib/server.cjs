"use strict";
// Static file server for the tests. It serves a folder under a URL prefix, the way
// GitHub Pages serves a project site (https://user.github.io/cadenza/), so a path
// that starts with "/" instead of being relative fails here as it would live.
// Cache-Control matches GitHub Pages (max-age=600).
const fs = require("fs");
const http = require("http");
const path = require("path");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
};

// Tests can switch the server off (a phone with no signal) and rewrite a file on its way out
// (a new version going live): setOffline(true), rewrite("/cadenza/sw.js", (buffer) => buffer).
function startServer(root, prefix = "/cadenza/") {
  root = path.resolve(root);
  const hits = [];
  const state = { offline: false, rewrites: new Map() };
  const server = http.createServer((req, res) => {
    if (state.offline) { req.socket.destroy(); return; }
    const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
    hits.push(pathname);
    let file = null;
    if (pathname.startsWith(prefix)) {
      const rel = pathname.slice(prefix.length);
      file = path.join(root, rel === "" || rel.endsWith("/") ? rel + "index.html" : rel);
    }
    const found = file && file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile();
    if (!found) {
      const page = path.join(root, "404.html");
      const body = fs.existsSync(page) ? fs.readFileSync(page) : Buffer.from("not found");
      res.writeHead(404, { "Content-Type": fs.existsSync(page) ? TYPES[".html"] : "text/plain" });
      return res.end(body);
    }
    let body = fs.readFileSync(file);
    if (state.rewrites.has(pathname)) body = state.rewrites.get(pathname)(body);
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
      "Content-Length": body.length,
      "Cache-Control": "max-age=600",
    });
    res.end(body);
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => {
      const origin = `http://127.0.0.1:${server.address().port}`;
      resolve({
        origin, base: origin + prefix, hits,
        setOffline: (value) => { state.offline = !!value; },
        rewrite: (pathname, fn) => { state.rewrites.set(pathname, fn); },
        close: () => new Promise((r) => { server.closeAllConnections && server.closeAllConnections(); server.close(r); }),
      });
    })
  );
}

module.exports = { startServer };
