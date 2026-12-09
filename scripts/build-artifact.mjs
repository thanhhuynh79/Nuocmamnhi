// Draft preview build for a host that serves the site from a sub-path: relative URLs everywhere.
// Usage: node scripts/build-artifact.mjs  → dist-artifact/
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const out = 'dist-artifact';
execSync(`npx vite build --base ./ --outDir ${out} --emptyOutDir`, { stdio: 'inherit' });
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const f of walk(out).filter((f) => /\.(html|js|css|json)$/.test(f))) {
  let s = readFileSync(f, 'utf8');
  const before = s;
  s = s.replace(/(["'`(\s,])\/assets\//g, '$1./assets/');
  if (f.endsWith('index.html')) {
    s = s.replace(
      /(<title>[^<]*<\/title>)/,
      '$1\n    <meta name="claude:search" content="A scroll-storytelling concept website for an artisanal Vietnamese fish sauce brand. Visitors scroll through chapters: a barrel house, the first drop, a family table with dishes to tap, a fishing village, the process and a small shop. Dark, warm, photographic, like a premium food brand site or editorial microsite.">',
    );
  }
  if (s !== before) writeFileSync(f, s);
}
console.log('artifact build ready');
