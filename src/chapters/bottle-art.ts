import { brand } from '../content/brand';
import { products } from '../content/products';

/** The concept bottle, shared by C3 (fill), C4 (pour) and the shop illustrations. viewBox 0 0 200 540. */
export const BOTTLE_OUTER =
  'M86,22 L114,22 L114,128 C114,160 160,178 160,228 L160,500 C160,520 146,532 126,532 L74,532 C54,532 40,520 40,500 L40,228 C40,178 86,160 86,128 Z';
export const BOTTLE_INNER =
  'M91,30 L109,30 L109,130 C109,165 155,182 155,231 L155,498 C155,514 144,525 126,525 L74,525 C56,525 45,514 45,498 L45,231 C45,182 91,165 91,130 Z';

let uid = 0;

/** Returns SVG markup (no outer <svg>) for the bottle. `level` 0..1 sets a static fill (shop art). */
export function bottleMarkup(opts: { id?: string; level?: number; label?: boolean; degree?: number | null } = {}): string {
  const id = opts.id ?? `b${++uid}`;
  const degree = opts.degree ?? products.find((p) => p.id === 'first-press')!.degreeN;
  const level = opts.level ?? 0;
  const liquidY = 540 - level * (540 - 150);
  return `
  <defs>
    <clipPath id="${id}-inner"><path d="${BOTTLE_INNER}"/></clipPath>
    <clipPath id="${id}-label"><rect class="b-label-clip" x="50" y="292" width="100" height="${opts.label ? 152 : 0}"/></clipPath>
    <linearGradient id="${id}-liquid" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#6e370c"/><stop offset="0.35" stop-color="#c8791c"/><stop offset="0.6" stop-color="#e09a3e"/><stop offset="1" stop-color="#7a3d0e"/>
    </linearGradient>
    <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#f4efe6" stop-opacity="0.10"/><stop offset="0.2" stop-color="#f4efe6" stop-opacity="0.02"/><stop offset="0.8" stop-color="#f4efe6" stop-opacity="0.02"/><stop offset="1" stop-color="#f4efe6" stop-opacity="0.12"/>
    </linearGradient>
    <linearGradient id="${id}-hl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <ellipse cx="100" cy="534" rx="72" ry="7" fill="#000" fill-opacity="0.5"/>
  <g clip-path="url(#${id}-inner)">
    <rect class="b-stream" x="98" y="-700" width="4" height="1240" fill="#d0821f" style="transform-origin:100px -700px;transform:scaleY(0)"/>
    <g class="b-liquid" style="transform:translateY(${liquidY}px)">
      <rect x="0" y="0" width="200" height="560" fill="url(#${id}-liquid)" fill-opacity="0.94"/>
      <ellipse cx="100" cy="0" rx="58" ry="3.5" fill="#f2b860" fill-opacity="0.85"/>
    </g>
  </g>
  <path d="${BOTTLE_OUTER}" fill="url(#${id}-glass)" stroke="#f4efe6" stroke-opacity="0.38" stroke-width="1.5"/>
  <path d="M52,236 C52,200 70,186 88,170" stroke="url(#${id}-hl)" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.5"/>
  <rect x="50" y="240" width="5" height="250" fill="url(#${id}-hl)" opacity="0.55"/>
  <rect x="146" y="250" width="2.5" height="220" fill="url(#${id}-hl)" opacity="0.35"/>
  <g class="b-cap">
    <rect x="82" y="0" width="36" height="30" fill="#2a1d13"/>
    <rect x="82" y="0" width="36" height="4" fill="#4a3424"/>
    ${[6, 12, 18, 24].map((y) => `<rect x="82" y="${y}" width="36" height="0.8" fill="#120c08"/>`).join('')}
  </g>
  <g class="b-label" clip-path="url(#${id}-label)">
    <rect x="50" y="292" width="100" height="152" fill="#cbb48a"/>
    <rect x="55" y="297" width="90" height="142" fill="none" stroke="#14110f" stroke-opacity="0.55" stroke-width="0.6"/>
    <text x="100" y="342" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="300" font-size="30" fill="#14110f">${brand.name}</text>
    <line x1="80" y1="354" x2="120" y2="354" stroke="#14110f" stroke-width="0.6"/>
    <text x="100" y="370" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-weight="500" font-size="7" letter-spacing="1.4" fill="#14110f">NƯỚC MẮM NHĨ</text>
    <text x="100" y="382" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="5.6" letter-spacing="1.2" fill="#14110f" fill-opacity="0.8">${brand.village.toUpperCase()} · ${brand.city.toUpperCase()}</text>
    ${degree ? `<text x="100" y="420" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="400" font-size="18" fill="#8a3b24">${degree}°N</text>` : ''}
    <text x="100" y="434" text-anchor="middle" font-family="'Be Vietnam Pro', sans-serif" font-size="4.4" letter-spacing="1" fill="#14110f" fill-opacity="0.6">CONCEPT · QUIES STUDIO</text>
  </g>`;
}
