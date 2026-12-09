import { brand } from '../content/brand';
import { products } from '../content/products';

/**
 * The concept bottle: short and sturdy, square shoulders, short neck, a wooden stopper tied with twine,
 * a kraft label wrapped around the body. Deliberately not a wine silhouette.
 * Shared by C3 (fill), C4 (pour) and the shop. viewBox 0 0 200 440; the mouth is at (100, 22).
 */
export const BOTTLE = { w: 200, h: 440, mouth: { x: 100, y: 22 }, liquidEmpty: 432, liquidFull: 132 };

const OUTER =
  'M78,58 L122,58 L122,92 C122,100 126,104 134,106 L170,114 C182,117 188,126 188,138 L188,410 C188,424 178,434 164,434 L36,434 C22,434 12,424 12,410 L12,138 C12,126 18,117 30,114 L66,106 C74,104 78,100 78,92 Z';
const INNER =
  'M84,62 L116,62 L116,94 C116,104 122,110 132,112 L166,119 C176,121 181,128 181,138 L181,404 C181,414 174,420 164,420 L36,420 C26,420 19,414 19,404 L19,138 C19,128 24,121 34,119 L68,112 C78,110 84,104 84,94 Z';

let uid = 0;

export function bottleMarkup(opts: { id?: string; level?: number; label?: boolean; degree?: number | null } = {}): string {
  const id = opts.id ?? `b${++uid}`;
  const degree = opts.degree ?? products.find((p) => p.id === 'first-press')!.degreeN;
  const level = opts.level ?? 0;
  const liquidY = BOTTLE.liquidEmpty - level * (BOTTLE.liquidEmpty - BOTTLE.liquidFull);
  return `
  <defs>
    <clipPath id="${id}-inner"><path d="${INNER}"/></clipPath>
    <clipPath id="${id}-label"><rect class="b-label-clip" x="10" y="196" width="180" height="${opts.label ? 150 : 0}"/></clipPath>
    <linearGradient id="${id}-liquid" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#4a2206"/><stop offset="0.18" stop-color="#8a4510"/><stop offset="0.45" stop-color="#c9791e"/>
      <stop offset="0.6" stop-color="#d98d2c"/><stop offset="0.85" stop-color="#8a4510"/><stop offset="1" stop-color="#3d1c05"/>
    </linearGradient>
    <linearGradient id="${id}-depth" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd08a" stop-opacity="0.35"/><stop offset="0.25" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/>
    </linearGradient>
    <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#d8e2dc" stop-opacity="0.22"/><stop offset="0.08" stop-color="#d8e2dc" stop-opacity="0.06"/>
      <stop offset="0.9" stop-color="#d8e2dc" stop-opacity="0.04"/><stop offset="1" stop-color="#d8e2dc" stop-opacity="0.26"/>
    </linearGradient>
    <linearGradient id="${id}-hl" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-kraft" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8f7650"/><stop offset="0.12" stop-color="#bba27a"/><stop offset="0.45" stop-color="#d3bd94"/>
      <stop offset="0.75" stop-color="#c2aa80"/><stop offset="1" stop-color="#7d6544"/>
    </linearGradient>
    <linearGradient id="${id}-wood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3b2716"/><stop offset="0.35" stop-color="#7a5636"/><stop offset="0.6" stop-color="#8d6844"/><stop offset="1" stop-color="#3a2615"/>
    </linearGradient>
    <filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
  </defs>
  <ellipse cx="100" cy="436" rx="96" ry="8" fill="#000" fill-opacity="0.55" filter="url(#${id}-soft)"/>
  <g clip-path="url(#${id}-inner)">
    <rect x="0" y="0" width="200" height="440" fill="#14110f" fill-opacity="0.35"/>
    <rect class="b-stream" x="97" y="-600" width="6" height="1100" fill="#c9791e" style="transform-origin:100px -600px;transform:scaleY(0)"/>
    <g class="b-liquid" style="transform:translateY(${liquidY}px)">
      <rect x="0" y="0" width="200" height="460" fill="url(#${id}-liquid)" fill-opacity="0.95"/>
      <rect x="0" y="0" width="200" height="460" fill="url(#${id}-depth)"/>
      <rect x="0" y="0" width="200" height="3" fill="#ffd394" fill-opacity="0.8"/>
      <ellipse cx="100" cy="300" rx="28" ry="120" fill="#ffc46a" fill-opacity="0.18" filter="url(#${id}-soft)"/>
    </g>
    <!-- thick glass base -->
    <rect x="0" y="414" width="200" height="30" fill="#2b2a22" fill-opacity="0.55"/>
    <path d="M24 418 Q100 410 176 418" stroke="#fff" stroke-opacity="0.18" stroke-width="2" fill="none"/>
  </g>
  <path d="${OUTER}" fill="url(#${id}-glass)" stroke="#e9efe9" stroke-opacity="0.42" stroke-width="1.4"/>
  <path d="${INNER}" fill="none" stroke="#000" stroke-opacity="0.25" stroke-width="1"/>
  <!-- highlights -->
  <rect x="24" y="130" width="7" height="270" rx="3.5" fill="url(#${id}-hl)" opacity="0.55"/>
  <rect x="36" y="140" width="2.5" height="250" fill="url(#${id}-hl)" opacity="0.35"/>
  <rect x="168" y="136" width="4" height="260" rx="2" fill="url(#${id}-hl)" opacity="0.4"/>
  <path d="M34 118 L70 110" stroke="#fff" stroke-opacity="0.45" stroke-width="2.5" stroke-linecap="round"/>
  <rect x="86" y="62" width="3" height="40" fill="#fff" fill-opacity="0.35"/>
  <!-- wooden stopper, twine -->
  <g class="b-cap">
    <rect x="72" y="18" width="56" height="44" rx="4" fill="url(#${id}-wood)"/>
    <rect x="72" y="18" width="56" height="6" rx="3" fill="#a07a52"/>
    ${[30, 38, 47, 55].map((y) => `<path d="M73 ${y} Q100 ${y + 1.5} 127 ${y}" stroke="#2a1a0d" stroke-opacity="0.35" stroke-width="0.8" fill="none"/>`).join('')}
    ${[0, 1, 2, 3].map((k) => `<path d="M76 ${70 + k * 4} Q100 ${73 + k * 4} 124 ${70 + k * 4}" stroke="#cdb48a" stroke-width="2.6" fill="none"/>`).join('')}
    <path d="M124 72 Q136 80 132 96 M124 76 Q140 88 138 104" stroke="#cdb48a" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>
  <!-- kraft label, wrapped -->
  <g class="b-label" clip-path="url(#${id}-label)">
    <rect x="12" y="196" width="176" height="150" fill="url(#${id}-kraft)"/>
    <rect x="12" y="196" width="176" height="150" fill="#000" fill-opacity="0.04"/>
    <line x1="12" y1="204" x2="188" y2="204" stroke="#2a1d10" stroke-opacity="0.5" stroke-width="0.6"/>
    <line x1="12" y1="338" x2="188" y2="338" stroke="#2a1d10" stroke-opacity="0.5" stroke-width="0.6"/>
    <text x="100" y="228" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-weight="500" font-size="7.5" letter-spacing="2.4" fill="#2a1d10">NƯỚC MẮM NHĨ</text>
    <text x="100" y="272" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="300" font-size="44" fill="#1a120a">${brand.name}</text>
    <text x="100" y="292" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="6.4" letter-spacing="1.6" fill="#2a1d10" fill-opacity="0.85">${brand.village.toUpperCase()} · ${brand.city.toUpperCase()}</text>
    ${degree ? `<circle cx="100" cy="314" r="13" fill="none" stroke="#6e2c18" stroke-width="1"/><text x="100" y="318" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="11" fill="#6e2c18">${degree}°N</text>` : ''}
    <text x="100" y="334" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="4.6" letter-spacing="1.2" fill="#2a1d10" fill-opacity="0.6">CONCEPT · QUIES STUDIO</text>
    <rect x="12" y="196" width="22" height="150" fill="#000" fill-opacity="0.18"/>
    <rect x="166" y="196" width="22" height="150" fill="#000" fill-opacity="0.22"/>
  </g>`;
}
