/**
 * Milestone screenshots and checks: 390×844 and 1440×900, 5 scroll positions, plus loader,
 * language toggle, reduced motion, data saver and no-JS.
 *   npm run build:demo && npm run shots -- m1
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';

// Uses the machine's installed Playwright (global); add it as a devDependency if running locally.
const { chromium } = createRequire(import.meta.url)('playwright');

const label = process.argv[2] ?? 'latest';
const out = `shots/${label}`;
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

function serve(cmd, port) {
  const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', cmd, '--port', String(port), '--strictPort'], { stdio: 'pipe' });
  return new Promise((res) => p.stdout.on('data', (d) => String(d).includes(String(port)) && res(p)));
}

const URL_ = 'http://localhost:4173/';
const preview = await serve('preview', 4173);
const browser = await chromium.launch();
const report = [];

async function newPage(opts = {}, init) {
  const ctx = await browser.newContext({ deviceScaleFactor: 1, ...opts });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return { ctx, page, errors };
}

const state = (page) =>
  page.evaluate(() => {
    const fill = document.querySelector('.level__fill');
    const m = fill ? getComputedStyle(fill).transform : '';
    const scaleY = m.startsWith('matrix') ? Number(m.slice(7, -1).split(',')[3]) : 0;
    const canvas = document.querySelector('canvas.seq');
    let seqPixel = null;
    if (canvas && canvas.width > 1) {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      c.getContext('2d').drawImage(canvas, canvas.width / 2, canvas.height * 0.46, 1, 1, 0, 0, 1, 1);
      seqPixel = [...c.getContext('2d').getImageData(0, 0, 1, 1).data.slice(0, 3)];
    }
    return {
      y: Math.round(scrollY),
      level: Number(scaleY.toFixed(3)),
      month: document.querySelector('.month__num')?.textContent,
      cta: document.querySelector('.cta-persistent')?.classList.contains('is-visible'),
      seqPixel,
    };
  });

async function settle(page, y) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), y);
  await page.waitForTimeout(1400); // Lenis + scrub catch up
}

try {
  for (const s of [
    { name: 'mobile', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    { name: 'desktop', viewport: { width: 1440, height: 900 } },
  ]) {
    const { ctx, page, errors } = await newPage({ viewport: s.viewport, hasTouch: s.hasTouch, isMobile: s.isMobile });
    const t0 = Date.now();
    await page.goto(URL_);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${out}/${s.name}-0-loader.png` });
    await page.waitForFunction(() => document.documentElement.classList.contains('is-loaded'), null, { timeout: 10000 });
    const loaderMs = Date.now() - t0;
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const c1len = await page.evaluate(() => {
      const st = document.getElementById('c1').parentElement; // pin-spacer
      return st.offsetHeight - innerHeight;
    });
    const positions = [
      ['c1-start', 0],
      ['c1-mid', Math.round(c1len * 0.5)],
      ['c1-end', Math.max(0, c1len - 2)],
      ['mid-page', Math.round(max * 0.5)],
      ['end', max],
    ];
    const rows = [];
    for (const [i, [name, y]] of positions.entries()) {
      await settle(page, y);
      await page.screenshot({ path: `${out}/${s.name}-${i + 1}-${name}.png` });
      rows.push({ at: name, ...(await state(page)) });
    }
    await settle(page, 0);
    await page.click('[data-action="lang"]');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    await page.screenshot({ path: `${out}/${s.name}-en.png` });
    report.push({ size: s.name, loaderMs, scrollMax: max, c1PinPx: c1len, errors, rows });
    await ctx.close();
  }

  // Reduced motion: no pin, still frame, counter at 11.
  {
    const { ctx, page, errors } = await newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await page.goto(URL_);
    await page.waitForFunction(() => document.documentElement.classList.contains('is-loaded'), null, { timeout: 10000 });
    await page.waitForTimeout(600);
    const pinned = await page.evaluate(() => !!document.querySelector('.pin-spacer'));
    await page.screenshot({ path: `${out}/reduced-motion.png` });
    report.push({ reducedMotion: { errors, pinned, ...(await state(page)) } });
    await ctx.close();
  }
  // Data saver: frames requested should be ~1 (poster only).
  {
    const { ctx, page, errors } = await newPage({ viewport: { width: 390, height: 844 } }, () => {
      Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    });
    let frames = 0;
    page.on('request', (r) => r.url().includes('/assets/seq/') && frames++);
    await page.goto(URL_);
    await page.waitForFunction(() => document.documentElement.classList.contains('is-loaded'), null, { timeout: 10000 });
    await settle(page, 600);
    report.push({ saveData: { errors, framesRequested: frames, ...(await state(page)) } });
    await ctx.close();
  }
  // No JS
  {
    const { ctx, page } = await newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    await page.goto(URL_);
    await page.screenshot({ path: `${out}/nojs-mobile.png` });
    report.push({ noJs: { textChars: await page.evaluate(() => document.body.innerText.length) } });
    await ctx.close();
  }
} finally {
  await browser.close();
  preview.kill();
}
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
process.exit(0);
