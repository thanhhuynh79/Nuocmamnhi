/**
 * Top-down family table, drawn at radius 100 around the origin; callers scale.
 * Ceramics carry a thin cobalt rim, like everyday Vietnamese men lam bowls.
 * Everything deterministic (seeded) so it looks identical on every load.
 */
import { seeded } from '../engine/dom';

export type DishId = 'chen' | 'cakho' | 'canhchua' | 'raumuong' | 'trung' | 'dualeo' | 'com';

const CERAMIC = '#ebe4d6';
const COBALT = '#2f4a6b';

export function defs(): string {
  return `
  <radialGradient id="t-ceramic" cx="0.42" cy="0.38" r="0.7"><stop offset="0" stop-color="#f7f2e8"/><stop offset="0.75" stop-color="${CERAMIC}"/><stop offset="1" stop-color="#cfc6b4"/></radialGradient>
  <radialGradient id="t-amber" cx="0.4" cy="0.38" r="0.7"><stop offset="0" stop-color="#f0b45a"/><stop offset="0.5" stop-color="#c8791c"/><stop offset="1" stop-color="#7a3d0e"/></radialGradient>
  <radialGradient id="t-caramel" cx="0.45" cy="0.4" r="0.7"><stop offset="0" stop-color="#8a3f12"/><stop offset="0.7" stop-color="#5a240a"/><stop offset="1" stop-color="#341405"/></radialGradient>
  <radialGradient id="t-broth" cx="0.45" cy="0.4" r="0.7"><stop offset="0" stop-color="#e9a04a"/><stop offset="0.7" stop-color="#c7772a"/><stop offset="1" stop-color="#9a5418"/></radialGradient>
  <radialGradient id="t-rice" cx="0.42" cy="0.38" r="0.7"><stop offset="0" stop-color="#fffdf7"/><stop offset="0.7" stop-color="#f1ebdd"/><stop offset="1" stop-color="#d9d0bd"/></radialGradient>
  <radialGradient id="t-egg" cx="0.45" cy="0.42" r="0.65"><stop offset="0" stop-color="#f6d070"/><stop offset="0.65" stop-color="#e3a944"/><stop offset="1" stop-color="#a8641f"/></radialGradient>
  <radialGradient id="t-clay" cx="0.45" cy="0.4" r="0.7"><stop offset="0" stop-color="#7a4429"/><stop offset="1" stop-color="#3f2014"/></radialGradient>
  <radialGradient id="t-shadow" cx="0.5" cy="0.5" r="0.5"><stop offset="0.6" stop-color="#000" stop-opacity="0.55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <radialGradient id="t-steam" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="0.32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <linearGradient id="t-plank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a3324"/><stop offset="0.5" stop-color="#553b29"/><stop offset="1" stop-color="#47301f"/></linearGradient>`;
}

/** Wooden table top, planks running horizontally, centred on origin, covers w×h. */
export function wood(w: number, h: number, seed = 3): string {
  const r = seeded(seed);
  const plank = Math.max(60, Math.min(w, h) / 7);
  const rows: string[] = [];
  for (let y = -h / 2 - plank; y < h / 2 + plank; y += plank) {
    const tone = ['#4b3323', '#51382a', '#45301f', '#4e3626'][Math.floor(r() * 4)];
    rows.push(`<rect x="${-w / 2}" y="${y}" width="${w}" height="${plank - 2}" fill="${tone}"/>`);
    for (let k = 0; k < 5; k++) {
      const gy = y + 6 + r() * (plank - 14);
      const amp = 2 + r() * 5;
      rows.push(`<path d="M${-w / 2} ${gy} C${-w / 6} ${gy - amp} ${w / 6} ${gy + amp} ${w / 2} ${gy}" stroke="#2c1d13" stroke-opacity="${0.12 + r() * 0.18}" stroke-width="${0.6 + r() * 1.2}" fill="none"/>`);
    }
    rows.push(`<rect x="${-w / 2}" y="${y + plank - 2}" width="${w}" height="2" fill="#1d130c" fill-opacity="0.8"/>`);
  }
  return rows.join('');
}

function bowl(inner: string, opts: { rim?: number } = {}): string {
  const rim = opts.rim ?? 100;
  return `
  <circle r="${rim}" fill="url(#t-ceramic)"/>
  <circle r="${rim - 4}" fill="none" stroke="${COBALT}" stroke-width="2.2" stroke-opacity="0.85"/>
  <circle r="${rim - 9}" fill="none" stroke="${COBALT}" stroke-width="0.8" stroke-opacity="0.5"/>
  ${inner}
  <path d="M${-rim * 0.62} ${-rim * 0.62} A${rim * 0.88} ${rim * 0.88} 0 0 1 ${rim * 0.2} ${-rim * 0.86}" stroke="#fff" stroke-opacity="0.55" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}

function plate(inner: string, rx = 100, ry = 100): string {
  return `
  <ellipse rx="${rx}" ry="${ry}" fill="url(#t-ceramic)"/>
  <ellipse rx="${rx - 5}" ry="${ry - 5}" fill="none" stroke="${COBALT}" stroke-width="2" stroke-opacity="0.75"/>
  <ellipse rx="${rx * 0.74}" ry="${ry * 0.74}" fill="#e2dacb" fill-opacity="0.6"/>
  ${inner}`;
}

const art: Record<DishId, () => string> = {
  chen: () => {
    const r = seeded(21);
    const bits = Array.from({ length: 14 }, (_, i) => {
      const a = r() * Math.PI * 2;
      const d = r() * 52;
      const chili = i % 3 === 0;
      return `<ellipse cx="${Math.cos(a) * d}" cy="${Math.sin(a) * d}" rx="${chili ? 5 : 3.5}" ry="${chili ? 2.2 : 2.8}" transform="rotate(${r() * 180} ${Math.cos(a) * d} ${Math.sin(a) * d})" fill="${chili ? '#c0391f' : '#f3ead2'}" fill-opacity="0.92"/>`;
    }).join('');
    return bowl(`<circle r="74" fill="url(#t-amber)"/><circle class="t-surface" r="74" fill="none" stroke="#ffd58a" stroke-opacity="0.35" stroke-width="1.2"/>${bits}<ellipse cx="-22" cy="-26" rx="18" ry="6" transform="rotate(-35 -22 -26)" fill="#fff" fill-opacity="0.35"/>`);
  },
  cakho: () => {
    const r = seeded(5);
    const steaks = [
      [-28, -14, 18],
      [26, -20, -12],
      [-4, 30, 6],
    ]
      .map(
        ([x, y, rot]) => `
      <g transform="translate(${x} ${y}) rotate(${rot})">
        <rect x="-30" y="-22" width="60" height="44" rx="18" fill="#7a3a14"/>
        <rect x="-25" y="-17" width="50" height="34" rx="14" fill="#9a5222"/>
        <rect x="-18" y="-10" width="36" height="20" rx="9" fill="#b0672e" fill-opacity="0.7"/>
        <circle r="3.5" fill="#e8d6b0"/>
        <path d="M-25 -17 Q0 -26 25 -17" stroke="#3a1606" stroke-width="3" fill="none" stroke-opacity="0.6"/>
      </g>`,
      )
      .join('');
    const pepper = Array.from({ length: 26 }, () => `<circle cx="${(r() - 0.5) * 130}" cy="${(r() - 0.5) * 130}" r="${0.9 + r() * 1.2}" fill="#140904"/>`).join('');
    const onion = Array.from({ length: 9 }, () => `<rect x="${(r() - 0.5) * 110}" y="${(r() - 0.5) * 110}" width="7" height="3" rx="1.5" fill="#5f9a3a" transform="rotate(${r() * 180})"/>`).join('');
    return `
    <circle r="100" fill="url(#t-clay)"/>
    <circle r="100" fill="none" stroke="#2a140b" stroke-width="5"/>
    <circle r="86" fill="#2b130a"/>
    <circle r="82" fill="url(#t-caramel)"/>
    ${steaks}${pepper}${onion}
    <ellipse cx="-34" cy="-40" rx="22" ry="7" transform="rotate(-30 -34 -40)" fill="#fff" fill-opacity="0.12"/>`;
  },
  canhchua: () => {
    const r = seeded(9);
    const tomato = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 42;
      const y = Math.sin(a) * 42;
      return `<path d="M-13 0 A13 13 0 0 1 13 0 Q0 6 -13 0Z" fill="#c8432b" transform="translate(${x} ${y}) rotate(${(a * 180) / Math.PI})"/>`;
    }).join('');
    const pine = Array.from({ length: 6 }, () => `<path d="M0 -7 L7 5 L-7 5Z" fill="#e8c24c" transform="translate(${(r() - 0.5) * 100} ${(r() - 0.5) * 100}) rotate(${r() * 360})"/>`).join('');
    const okra = Array.from({ length: 5 }, () => {
      const x = (r() - 0.5) * 90;
      const y = (r() - 0.5) * 90;
      return `<g transform="translate(${x} ${y})"><circle r="8" fill="#6d9a3a"/><circle r="5" fill="#c9dc8a"/><circle r="1.6" fill="#f0f0d0"/></g>`;
    }).join('');
    const herbs = Array.from({ length: 14 }, () => `<ellipse rx="6" ry="2.6" fill="${r() > 0.5 ? '#3f7a2c' : '#5c9a3a'}" transform="translate(${(r() - 0.5) * 120} ${(r() - 0.5) * 120}) rotate(${r() * 180})"/>`).join('');
    return bowl(`<circle r="78" fill="url(#t-broth)"/>${tomato}${pine}${okra}${herbs}<circle r="78" fill="none" stroke="#fff" stroke-opacity="0.12" stroke-width="2"/>`);
  },
  raumuong: () => {
    const r = seeded(13);
    const strands = Array.from({ length: 34 }, () => {
      const x0 = -95 + r() * 40;
      const y0 = (r() - 0.5) * 60;
      const x1 = 95 - r() * 40;
      const y1 = (r() - 0.5) * 60;
      const c = r() > 0.4 ? '#4b7a2a' : '#6e9e3e';
      return `<path d="M${x0} ${y0} C${x0 + 50} ${y0 + (r() - 0.5) * 60} ${x1 - 50} ${y1 + (r() - 0.5) * 60} ${x1} ${y1}" stroke="${c}" stroke-width="${3 + r() * 2.5}" fill="none" stroke-linecap="round"/>`;
    }).join('');
    const leaves = Array.from({ length: 10 }, () => `<path d="M0 0 Q10 -6 20 0 Q10 6 0 0Z" fill="#3d6b22" transform="translate(${(r() - 0.5) * 140} ${(r() - 0.5) * 60}) rotate(${r() * 360})"/>`).join('');
    return plate(`<g transform="scale(0.95 0.78)">${strands}${leaves}</g>`, 120, 82);
  },
  trung: () => {
    const r = seeded(17);
    const pts = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const d = 62 + r() * 16;
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + 'Z';
    const onion = Array.from({ length: 12 }, () => `<rect width="6" height="2.6" rx="1.3" fill="#4f8a2f" transform="translate(${(r() - 0.5) * 90} ${(r() - 0.5) * 90}) rotate(${r() * 180})"/>`).join('');
    return plate(`<path d="${d}" fill="#a8641f" stroke="#8a4c17" stroke-width="4" stroke-linejoin="round"/><path d="${d}" fill="url(#t-egg)" transform="scale(0.9)"/>${onion}`);
  },
  dualeo: () => {
    const r = seeded(29);
    const slices = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const x = Math.cos(a) * 42 + (r() - 0.5) * 8;
      const y = Math.sin(a) * 42 + (r() - 0.5) * 8;
      const seeds = Array.from({ length: 5 }, (_, k) => `<ellipse cx="${Math.cos((k / 5) * 6.28) * 6}" cy="${Math.sin((k / 5) * 6.28) * 6}" rx="1.8" ry="1" fill="#eef3d6" transform="rotate(${(k / 5) * 360} ${Math.cos((k / 5) * 6.28) * 6} ${Math.sin((k / 5) * 6.28) * 6})"/>`).join('');
      return `<g transform="translate(${x} ${y})"><circle r="20" fill="#2f5a22"/><circle r="17.5" fill="#cfe0a8"/><circle r="10" fill="#bcd38e"/>${seeds}</g>`;
    }).join('');
    return plate(`${slices}<g transform="translate(0 0)"><circle r="20" fill="#2f5a22"/><circle r="17.5" fill="#d6e6b2"/></g>`, 90, 90);
  },
  com: () => {
    const r = seeded(31);
    const grains = Array.from({ length: 70 }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 66;
      return `<ellipse cx="${Math.cos(a) * d}" cy="${Math.sin(a) * d}" rx="3.6" ry="1.5" transform="rotate(${r() * 180} ${Math.cos(a) * d} ${Math.sin(a) * d})" fill="#fffdf6" stroke="#d8cfbc" stroke-width="0.4"/>`;
    }).join('');
    return bowl(`<circle r="74" fill="url(#t-rice)"/>${grains}`);
  },
};

export function dish(id: DishId): string {
  return art[id]();
}

/** Chopsticks, pointing along +x, tips at the origin. */
export function chopsticks(len = 230, color = '#b48a55'): string {
  return `<g><rect x="${-len}" y="-7" width="${len}" height="4.5" rx="2" fill="${color}"/><rect x="${-len}" y="3" width="${len}" height="4.5" rx="2" fill="${color}" transform="rotate(-2.5)"/>
  <rect x="${-len}" y="-7" width="${len * 0.32}" height="4.5" rx="2" fill="#7a5532"/><rect x="${-len}" y="3" width="${len * 0.32}" height="4.5" rx="2" fill="#7a5532" transform="rotate(-2.5)"/></g>`;
}

/**
 * An arm seen from above, reaching along +x: the hand sits at the origin holding chopsticks, the sleeve
 * runs back off-frame. No faces, ever. Muted sleeves; a few skin tones.
 */
export function arm(sleeve: string, skin: string, cuff = '#00000033'): string {
  return `
  <g class="t-arm-inner">
    <rect x="-2050" y="-46" width="2000" height="92" rx="40" fill="${sleeve}"/>
    <rect x="-2050" y="-40" width="2000" height="18" fill="#fff" fill-opacity="0.06"/>
    <rect x="-80" y="-48" width="30" height="96" rx="14" fill="${cuff}"/>
    <ellipse cx="-30" cy="0" rx="40" ry="34" fill="${skin}"/>
    <ellipse cx="2" cy="-14" rx="22" ry="11" fill="${skin}" transform="rotate(-12 2 -14)"/>
    <ellipse cx="6" cy="8" rx="18" ry="9" fill="${skin}" transform="rotate(10 6 8)"/>
    <ellipse cx="-36" cy="-12" rx="18" ry="12" fill="#000" fill-opacity="0.08"/>
    <g transform="translate(150 -6) rotate(-4)">${chopsticks(210)}</g>
  </g>`;
}
