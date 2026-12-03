// Renders tools/og/og.html into social/og.jpg (1200 x 630), the picture that link previews show.
// A JPEG, not a PNG: the smooth gradients make a PNG five times heavier, and chat apps drop big preview pictures.
// Run after editing og.html:  NODE_PATH=/opt/npm-tools/node_modules node tools/og/render.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const root = path.join(__dirname, '..', '..');
  const out = path.join(root, 'social', 'og.jpg');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, 'og.html'));
  await page.evaluate(() => document.fonts.ready);
  const font = await page.evaluate(() => document.fonts.check("800 80px 'Schibsted Grotesk'"));
  if (!font) throw new Error('Schibsted Grotesk did not load; the picture would use a fallback font');
  await page.screenshot({ path: out, type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await browser.close();
  console.log('wrote ' + path.relative(root, out) + ' (' + Math.round(fs.statSync(out).size / 1024) + ' KB)');
})();
