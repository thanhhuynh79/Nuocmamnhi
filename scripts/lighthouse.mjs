/**
 * Lighthouse (mobile preset) against `vite preview`. Usage: npm run build && npm run lh -- m2
 * Budgets: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95, LCP < 2.5 s, CLS < 0.05.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const label = process.argv[2] ?? 'latest';
const chromePath = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4174', '--strictPort'], { stdio: 'pipe' });
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('4174') && r()));
const chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'] });
try {
  const res = await lighthouse('http://localhost:4174/', { port: chrome.port, output: 'html', logLevel: 'error' }, undefined);
  const lhr = res.lhr;
  fs.mkdirSync(`shots/${label}`, { recursive: true });
  fs.writeFileSync(`shots/${label}/lighthouse.html`, res.report);
  const a = lhr.audits;
  const out = {
    performance: Math.round(lhr.categories.performance.score * 100),
    accessibility: Math.round(lhr.categories.accessibility.score * 100),
    bestPractices: Math.round(lhr.categories['best-practices'].score * 100),
    seo: Math.round(lhr.categories.seo.score * 100),
    LCP: a['largest-contentful-paint'].displayValue,
    CLS: a['cumulative-layout-shift'].displayValue,
    TBT: a['total-blocking-time'].displayValue,
    FCP: a['first-contentful-paint'].displayValue,
    transfer: a['total-byte-weight'].displayValue,
    lcpElement: a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.snippet,
    failing: Object.values(a)
      .filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== 'informative' && x.scoreDisplayMode !== 'manual' && x.scoreDisplayMode !== 'notApplicable')
      .map((x) => `${x.id}: ${x.displayValue ?? x.score}`),
  };
  fs.writeFileSync(`shots/${label}/lighthouse.json`, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
} finally {
  await chrome.kill();
  server.kill();
  process.exit(0);
}
