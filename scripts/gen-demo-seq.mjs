/**
 * Generates a labelled DEMO sequence (a barrel push-in) to exercise the sequence player.
 * Lives in public/assets/seq/_demo/, used only in dev or with NHI_DEMO=1, stripped from production.
 *   npm run assets:demo-seq
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const variants = [
  { name: 'desktop', w: 1280, h: 720, count: 120 },
  { name: 'mobile', w: 540, h: 960, count: 90 },
];

// Deterministic dust specks.
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const specks = Array.from({ length: 60 }, () => ({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.8, s: 0.2 + rnd() }));

function frame(w, h, t, i, n) {
  const e = t * t * (3 - 2 * t); // smoothstep push-in
  const cx = w / 2;
  const cy = h * 0.46;
  const base = Math.min(w, h);
  const r = base * (0.16 + e * 0.95); // barrel mouth grows as camera pushes in
  const glow = 0.35 + e * 0.55;
  const staves = Array.from({ length: 28 }, (_, k) => {
    const a = (k / 28) * Math.PI * 2;
    return `<line x1="${cx + Math.cos(a) * r * 0.86}" y1="${cy + Math.sin(a) * r * 0.62}" x2="${cx + Math.cos(a) * r * 1.18}" y2="${cy + Math.sin(a) * r * 0.85}" stroke="#0c0907" stroke-width="${1 + e * 3}" stroke-opacity="0.7"/>`;
  }).join('');
  const dust = specks
    .map((p) => {
      const x = ((p.x + t * 0.08 * p.s) % 1) * w;
      const y = ((p.y - t * 0.05 * p.s + 1) % 1) * h;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(p.r * (1 + e)).toFixed(2)}" fill="#e8a649" fill-opacity="${(0.15 + 0.35 * p.s * glow).toFixed(2)}"/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <radialGradient id="room" cx="0.5" cy="0.46" r="0.8"><stop offset="0" stop-color="#2a1d12"/><stop offset="1" stop-color="#0d0b09"/></radialGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#e8a649" stop-opacity="${glow}"/><stop offset="0.5" stop-color="#c8791c" stop-opacity="${glow * 0.45}"/><stop offset="1" stop-color="#c8791c" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="wood" cx="0.5" cy="0.5" r="0.5"><stop offset="0.7" stop-color="#3a2616"/><stop offset="1" stop-color="#1a120b"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#room)"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${r * 1.25}" ry="${r * 0.9}" fill="url(#wood)"/>
  ${staves}
  <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.86}" ry="${r * 0.62}" fill="#0e0a07"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${r * 1.1}" ry="${r * 0.8}" fill="url(#glow)"/>
  ${dust}
  <text x="${w * 0.03}" y="${h - w * 0.03}" font-family="sans-serif" font-size="${Math.round(base * 0.022)}" letter-spacing="2" fill="#f4efe6" fill-opacity="0.45">DEMO SEQUENCE · ${String(i + 1).padStart(3, '0')}/${n}</text>
</svg>`;
}

for (const v of variants) {
  const dir = path.join(root, 'public/assets/seq/_demo', v.name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  let bytes = 0;
  for (let i = 0; i < v.count; i++) {
    const file = path.join(dir, `frame_${String(i + 1).padStart(4, '0')}.webp`);
    await sharp(Buffer.from(frame(v.w, v.h, i / (v.count - 1), i, v.count))).webp({ quality: 60, effort: 4 }).toFile(file);
    bytes += fs.statSync(file).size;
  }
  console.log(`_demo/${v.name}: ${v.count} frames, ${(bytes / 1024).toFixed(0)} kB`);
}
