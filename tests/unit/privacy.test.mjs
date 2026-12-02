import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { scanText } = createRequire(import.meta.url)("../privacy-guard.cjs");
// the words are written in pieces so this file does not contain what the guard forbids
const j = (...p) => p.join("");
const family = j("Gam", "al"), employer = j("Telep", "erformance"), initials = j("T", "P"), digits = j("05", "57"), given = j("Moh", "amed");

test("a family name, the employer, its initials, the number prefix and a given name are all caught", () => {
  for (const [text, rule] of [
    ["Written by " + family, "family name"],
    ["Notes from " + employer.toUpperCase(), "employer"],
    ["Ask " + initials + " about it", "employer initials"],
    ["Call " + digits + "123456", "phone number"],
    [given + " was here", "first name"],
  ]) {
    const hits = scanText("notes.md", text);
    assert.deepEqual(hits.map((h) => h.rule), [rule], text);
  }
});

test("it reports the file and the line, not the words it found", () => {
  const hits = scanText("docs/a.md", "fine\nfine\nsigned " + family + "\n");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].file, "docs/a.md");
  assert.equal(hits[0].line, 3);
  assert.ok(!JSON.stringify(hits).toLowerCase().includes(family.toLowerCase()));
});

test("ordinary text that only looks similar is left alone", () => {
  for (const ok of [
    "loudnorm=I=-16:" + initials + "=-1.5:LRA=11",   // an audio filter setting
    ".tp { color: red }",                              // a CSS class
    "output" + digits.slice(1) + "x",                  // digits inside a longer word
    "a" + digits + "f hash",                           // digits inside a hash
    "Teleport the " + "tpl",                           // other words
    "The Gift of the Magi, 1905",
  ]) assert.deepEqual(scanText("x.txt", ok), [], ok);
});

test("a file name can be the problem too", () => {
  assert.deepEqual(scanText(family + ".txt", "").map((h) => h.rule), ["family name"]);
});
