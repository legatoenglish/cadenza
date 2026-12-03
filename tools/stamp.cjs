#!/usr/bin/env node
"use strict";
// Lists the files that make up the offline copy of the site and gives that set a version,
// so a visitor's saved copy is replaced exactly when something in it changed.
//   node tools/stamp.cjs           rewrite the list and the version in sw.js
//   node tools/stamp.cjs --check   exit 1 when sw.js is out of date
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PAGES = ["index.html", "404.html", "privacy.html", "credits.html", "manifest.webmanifest"];
const FOLDERS = [["css", /\.css$/], ["js", /\.js$/], ["shadow", /\.(mp3|json)$/], ["fonts", /\.woff2$/], ["icons", /\.png$/]];
const BEGIN = "/* stamp:begin */";
const END = "/* stamp:end */";

function listFiles(root) {
  const files = PAGES.filter((f) => fs.existsSync(path.join(root, f)));
  for (const [dir, pattern] of FOLDERS) {
    const folder = path.join(root, dir);
    if (!fs.existsSync(folder)) continue;
    for (const name of fs.readdirSync(folder).sort()) if (pattern.test(name)) files.push(dir + "/" + name);
  }
  return files;
}

function compute(root) {
  const files = listFiles(root);
  const hash = crypto.createHash("sha256");
  for (const f of files) {
    hash.update(f + "\0");
    hash.update(fs.readFileSync(path.join(root, f)));
    hash.update("\0");
  }
  return { files, version: hash.digest("hex").slice(0, 12) };
}

function render({ files, version }) {
  return [BEGIN, "const VERSION = '" + version + "';", "const FILES = [", files.map((f) => "  " + JSON.stringify(f)).join(",\n"), "];", END].join("\n");
}

function stamp(root, { check = false } = {}) {
  const file = path.join(root, "sw.js");
  const text = fs.readFileSync(file, "utf8");
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  if (a < 0 || b < a) throw new Error("sw.js has no stamp markers");
  const next = text.slice(0, a) + render(compute(root)) + text.slice(b + END.length);
  if (next === text) return false;
  if (!check) fs.writeFileSync(file, next);
  return true;
}

module.exports = { compute, render, stamp };

if (require.main === module) {
  const root = path.join(__dirname, "..");
  const check = process.argv.includes("--check");
  const changed = stamp(root, { check });
  if (check && changed) { console.error("sw.js is out of date: run npm run stamp"); process.exit(1); }
  console.log(changed ? "sw.js stamped " + compute(root).version : "sw.js already up to date " + compute(root).version);
}
