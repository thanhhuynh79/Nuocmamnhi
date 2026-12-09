// Real bottle photo (Museums Victoria, CC BY 4.0, unbranded today) → Nhĩ product shots:
// amber fish sauce poured in (multiply, keeps the glass highlights) and the old paper label replaced.
// Usage: node scripts/compose-bottle.mjs  → public/assets/products/{bottle,everyday,first-press,gift}.webp
import sharp from 'sharp';
const SRC = 'assets-src/bottle-museum.jpg'; // 600×900
const W = 600, H = 900;

function fill(level) {
  // Liquid inside the body, below the line `level` (y in px). Front face 207–405, side face 405–437.
  const y = level;
  return Buffer.from(`<svg width="${W}" height="${H}"><defs>
    <linearGradient id="a" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9a3a0c"/><stop offset="0.1" stop-color="#d06a1c"/><stop offset="0.42" stop-color="#ffb24a"/><stop offset="0.7" stop-color="#ec8f2c"/><stop offset="0.86" stop-color="#b8561a"/><stop offset="1" stop-color="#86330c"/>
    </linearGradient>
    <filter id="b"><feGaussianBlur stdDeviation="1.6"/></filter>
    <linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a2a0a" stop-opacity="0.2"/></linearGradient></defs>
    <g filter="url(#b)">
    <path d="M213 ${y} L403 ${y + 8} L431 ${y + 2} L431 756 Q420 768 400 768 L230 765 Q214 761 213 746 Z" fill="url(#a)" fill-opacity="0.92"/>
    <path d="M213 ${y} L403 ${y + 8} L431 ${y + 2} L431 756 Q420 768 400 768 L230 765 Q214 761 213 746 Z" fill="url(#d)"/>
    <path d="M213 ${y} L403 ${y + 8} L431 ${y + 2}" stroke="#f3c98a" stroke-width="2.5" fill="none"/>
    </g>
  </svg>`);
}

function shine(y) {
  // Light through the liquid: a soft glow and the glass edge highlights.
  return Buffer.from(`<svg width="${W}" height="${H}"><defs><filter id="g"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <ellipse cx="300" cy="${(y + 760) / 2 + 40}" rx="55" ry="${(760 - y) / 2.6}" fill="#ffcf8a" fill-opacity="0.45" filter="url(#g)"/>
    <rect x="222" y="${y + 10}" width="7" height="${740 - y}" rx="3" fill="#fff" fill-opacity="0.5" filter="url(#g)"/>
  </svg>`);
}

function label({ degree, volume }) {
  // Same skew as the original label (top edge 365→378 across 200 px).
  return Buffer.from(`<svg width="${W}" height="${H}"><defs>
    <linearGradient id="k" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#b79a6c"/><stop offset="0.25" stop-color="#d6bf95"/><stop offset="0.7" stop-color="#d2b98c"/><stop offset="1" stop-color="#a88b5e"/>
    </linearGradient>
    <filter id="n"><feTurbulence baseFrequency="0.9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0.09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  </defs>
  <g transform="translate(201 360) skewY(3.6)">
    <rect width="207" height="214" fill="url(#k)"/>
    <rect width="207" height="214" filter="url(#n)"/>
    <line x1="10" y1="12" x2="197" y2="12" stroke="#3a2a18" stroke-width="0.8"/>
    <line x1="10" y1="202" x2="197" y2="202" stroke="#3a2a18" stroke-width="0.8"/>
    <text x="103" y="36" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10" letter-spacing="3" fill="#3a2a18">NƯỚC MẮM NHĨ</text>
    <text x="103" y="104" text-anchor="middle" font-family="DejaVu Serif, Georgia, serif" font-size="62" fill="#1d140b">Nhĩ</text>
    <text x="103" y="128" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="8.5" letter-spacing="2" fill="#3a2a18">CỬA BÉ · NHA TRANG</text>
    <circle cx="103" cy="158" r="17" fill="none" stroke="#7a2e18" stroke-width="1.2"/>
    <text x="103" y="163" text-anchor="middle" font-family="DejaVu Serif, Georgia, serif" font-size="13" fill="#7a2e18">${degree}°N</text>
    <text x="103" y="194" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="7" letter-spacing="1.5" fill="#3a2a18" fill-opacity="0.75">${volume} · CONCEPT · QUIES STUDIO</text>
    <rect width="26" height="214" fill="#000" fill-opacity="0.12"/>
    <rect x="180" width="27" height="214" fill="#000" fill-opacity="0.16"/>
  </g></svg>`);
}

async function shot({ degree, volume, level }) {
  return sharp(SRC)
    .composite([
      { input: fill(level), blend: 'multiply' },
      { input: shine(level), blend: 'screen' },
      { input: label({ degree, volume }) },
    ])
    .toBuffer();
}

const out = 'public/assets/products';
const everyday = await shot({ degree: 30, volume: '500 ML', level: 300 });
const first = await shot({ degree: 40, volume: '250 ML', level: 315 });
await sharp(first).webp({ quality: 84 }).toFile(`${out}/bottle.webp`);
// Shop cards are 3:4.
const card = (buf) => sharp(buf).extract({ left: 60, top: 60, width: 510, height: 680 }).resize(600, 800).webp({ quality: 82 });
await card(everyday).toFile(`${out}/everyday.webp`);
await card(first).toFile(`${out}/first-press.webp`);
// Gift: two bottles side by side, edges feathered into a backdrop made from the same studio sweep.
const feather = Buffer.from(`<svg width="300" height="670"><defs><linearGradient id="h"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.12" stop-color="#fff"/><stop offset="0.88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="300" height="670" fill="url(#h)"/></svg>`);
const half = await sharp(first).extract({ left: 150, top: 60, width: 340, height: 760 }).resize(300, 670).ensureAlpha().composite([{ input: feather, blend: 'dest-in' }]).png().toBuffer();
const backdrop = await sharp(SRC).extract({ left: 0, top: 0, width: 160, height: 900 }).resize(600, 800, { fit: 'fill' }).blur(30).toBuffer();
await sharp(backdrop)
  .composite([{ input: half, left: 20, top: 80 }, { input: half, left: 280, top: 70 }])
  .webp({ quality: 82 })
  .toFile(`${out}/gift.webp`);
console.log('ok');
