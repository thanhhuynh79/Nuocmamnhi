/**
 * Milestone screenshots: 390×844 and 1440×900, 5 scroll positions, plus checks.
 *   npm run build && npm run shots -- [label]
 * Serves dist/ with `vite preview`; type-test.html is captured from `vite dev`.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';

// Uses the machine's installed Playwright (global); add it as a devDependency if running locally.
const { chromium } = createRequire(import.meta.url)('playwright');

const label = process.argv[2] ?? 'latest';
const out = `shots/${label}`;
fs.mkdirSync(out, { recursive: true });

function serve(cmd, port) {
  const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', cmd, '--port', String(port), '--strictPort'], { stdio: 'pipe' });
  return new Promise((res) => {
    p.stdout.on('data', (d) => String(d).includes(String(port)) && res(p));
  });
}

const preview = await serve('preview', 4173);
const dev = await serve('dev', 5179);
const browser = await chromium.launch();
const sizes = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];
const report = [];

try {
  for (const s of sizes) {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (const [i, f] of [0, 0.25, 0.5, 0.75, 1].entries()) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Math.round(max * f));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${out}/${s.name}-${i + 1}-${Math.round(f * 100)}.png` });
    }
    // Language toggle check
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.click('[data-action="lang"]');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    const h1en = await page.textContent('#c1-title');
    await page.screenshot({ path: `${out}/${s.name}-en.png` });
    await page.click('[data-action="lang"]');
    await page.waitForFunction(() => document.documentElement.lang === 'vi');
    const h1vi = await page.textContent('#c1-title');
    const fonts = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`))]);
    report.push({ size: s.name, errors, h1vi: h1vi?.trim().replace(/\s+/g, ' '), h1en: h1en?.trim().replace(/\s+/g, ' '), fonts });

    // Type test page
    await page.goto('http://localhost:5179/type-test.html', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/${s.name}-typetest.png`, fullPage: true });
    await ctx.close();
  }
  // No-JS reading order
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  const text = await page.evaluate(() => document.body.innerText.length);
  await page.screenshot({ path: `${out}/nojs-mobile.png` });
  report.push({ nojs_text_chars: text });
  await ctx.close();
} finally {
  await browser.close();
  preview.kill();
  dev.kill();
}
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(0);
