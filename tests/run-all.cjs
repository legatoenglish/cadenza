"use strict";
// Runs every check for the site, in order, and stops with a non-zero exit code if any fails.
//   NODE_PATH=/opt/npm-tools/node_modules node tests/run-all.cjs
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.join(__dirname, "..");
const steps = [
  ["unit tests", "node", ["--test", "tests/unit/*.test.mjs"], fs.existsSync(path.join(__dirname, "unit"))],
  ["site tests", "node", ["tests/site.cjs"], true],
  ["phone test page", "node", ["tests/phone-test.cjs"], true],
  ["privacy guard", "node", ["tests/privacy-guard.cjs"], fs.existsSync(path.join(__dirname, "privacy-guard.cjs"))],
];

const failed = [];
for (const [name, cmd, args, enabled] of steps) {
  if (!enabled) continue;
  console.log("\n=== " + name + " ===");
  const r = spawnSync(cmd, args, { cwd: root, stdio: "inherit", env: process.env });
  if (r.status !== 0) failed.push(name);
}
console.log("\n" + (failed.length ? "FAILED: " + failed.join(", ") : "All checks passed"));
process.exit(failed.length ? 1 : 0);
