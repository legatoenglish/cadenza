"use strict";
// Refuses a tree or a history that names the owner or the employer.
//   node tests/privacy-guard.cjs
// It reads every file git knows about (tracked, or new and not ignored), every file name and every commit message.
// The patterns are written in pieces so that this file does not contain what it forbids.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const j = (...p) => p.join("");
const RULES = [
  { rule: "family name", re: new RegExp(j("gam", "al"), "i") },
  { rule: "employer", re: new RegExp(j("telep", "erformance"), "i") },
  { rule: "employer initials", re: new RegExp(j("\\b", "T", "P", "\\b(?!=)")) }, // capitals only; "TP=" in an audio filter is fine
  { rule: "phone number", re: new RegExp(j("(?<!\\w)05", "57")) },
  { rule: "first name", re: new RegExp(j("moh", "amed"), "i") },
];

// returns [{ file, line, rule }]; line 0 means the file name itself. Never returns the words it found.
function scanText(file, text) {
  const hits = [];
  const seen = new Set();
  const check = (s, line) => {
    for (const { rule, re } of RULES) {
      const key = rule + ":" + line;
      if (!seen.has(key) && re.test(s)) { seen.add(key); hits.push({ file, line, rule }); }
    }
  };
  check(file, 0);
  String(text).split("\n").forEach((l, i) => check(l, i + 1));
  return hits;
}

function main() {
  const root = path.join(__dirname, "..");
  const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  const files = git("ls-files", "-co", "--exclude-standard", "-z").split("\0").filter(Boolean);
  const hits = [];
  let read = 0;
  for (const f of files) {
    let buf;
    try { buf = fs.readFileSync(path.join(root, f)); } catch (e) { hits.push(...scanText(f, "")); continue; } // deleted, but still named
    if (buf.subarray(0, 8000).includes(0)) { hits.push(...scanText(f, "")); continue; }                       // binary: its name only
    read++;
    hits.push(...scanText(f, buf.toString("utf8")));
  }
  const commits = git("log", "--all", "--format=%H%x00%B%x01").split("\x01").map((c) => c.trim()).filter(Boolean);
  for (const c of commits) {
    const [sha, body] = c.split("\0");
    hits.push(...scanText("commit " + sha.slice(0, 7), body || ""));
  }
  if (hits.length) {
    for (const h of hits) console.log("FAIL  " + h.file + (h.line ? ":" + h.line : "") + "  (" + h.rule + ")");
    console.log("\nprivacy guard: " + hits.length + " finding(s). Take the words out, and rewrite history if a commit message has them.");
    process.exit(1);
  }
  console.log("privacy guard: " + read + " files, " + files.length + " names and " + commits.length + " commits checked, nothing found");
}

module.exports = { scanText, RULES };
if (require.main === module) main();
