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
  await page.waitForTimeout(1100); // Lenis + scrub catch up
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
      const sp = document.getElementById('c1').closest('.is-pinned');
      return sp ? sp.offsetHeight - innerHeight : 0;
    });
    // One or two frames per chapter: inside pins at 35% and 92%, else at the section top.
    const positions = await page.evaluate(() => {
      const out = [];
      const seen = new Set();
      for (const id of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']) {
        const sec = document.getElementById(id);
        const sp = sec.closest('.is-pinned');
        if (sp && seen.has(sp)) continue;
        if (sp) {
          seen.add(sp);
          const top = sp.getBoundingClientRect().top + scrollY;
          const len = sp.offsetHeight - innerHeight;
          const at = sp.classList.contains('pour-table') ? [0.12, 0.22, 0.3, 0.36, 0.42, 0.55, 0.8, 0.98] : [0.35, 0.92];
          for (const f of at) out.push([`${id}-${Math.round(f * 100)}`, Math.round(top + len * f)]);
        } else {
          out.push([id, Math.round(sec.getBoundingClientRect().top + scrollY)]);
        }
      }
      out.push(['end', document.documentElement.scrollHeight - innerHeight]);
      return out;
    });
    const rows = [];
    for (const [i, [name, y]] of positions.entries()) {
      await settle(page, y);
      await page.screenshot({ path: `${out}/${s.name}-${String(i + 1).padStart(2, '0')}-${name}.png` });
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
    const pinned = await page.evaluate(() => !!document.querySelector('.is-pinned'));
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
