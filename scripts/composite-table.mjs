// Sets the real white chén of nước chấm (photo "nuoc-cham", assets-src/nuoc-cham-white.jpg) into the
// middle of the table photo, where the pour lands. Usage: node scripts/composite-table.mjs
import sharp from 'sharp';
const out = 'public/assets/photos/story';
const TABLE = 'assets-src/table-original.jpg'; // 1024×683
const BOWL = 'assets-src/nuoc-cham-white.jpg'; // 1024×686; liquid ellipse centre (541,350) rx 419 ry 236
export const SQUASH = 0.65; // ry/rx of the chén on the table
const C = { x: 318, y: 350 };
const RL = 46; // liquid radius (x) on the table
const RIM = 9; // white rim thickness
const RX = RL + RIM;
const RY = Math.round(RX * SQUASH);
const D = RX * 2, H = RY * 2;
const liquid = await sharp(BOWL)
  .extract({ left: 541 - 419, top: 350 - 236, width: 838, height: 472 })
  .resize(RL * 2, Math.round(RL * 2 * SQUASH), { fit: 'fill' })
  .modulate({ brightness: 0.78 })
  .toBuffer();
const lh = Math.round(RL * 2 * SQUASH);
const lmask = Buffer.from(`<svg width="${RL * 2}" height="${lh}"><ellipse cx="${RL}" cy="${lh / 2}" rx="${RL - 0.5}" ry="${lh / 2 - 0.5}" fill="#fff"/></svg>`);
const liq = await sharp(liquid).composite([{ input: lmask, blend: 'dest-in' }]).png().toBuffer();
// The porcelain: rim lit from the top-left, inner wall in shade.
const bowl = Buffer.from(`<svg width="${D}" height="${H + 14}"><defs>
  <linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dcd4c4"/><stop offset="1" stop-color="#958d7f"/></linearGradient>
  <linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a69d8e"/><stop offset="1" stop-color="#5f584e"/></linearGradient></defs>
  <path d="M0 ${RY} Q0 ${H + 12} ${RX} ${H + 12} Q${D} ${H + 12} ${D} ${RY} Z" fill="url(#w)"/>
  <ellipse cx="${RX}" cy="${RY}" rx="${RX}" ry="${RY}" fill="url(#r)"/>
  <ellipse cx="${RX}" cy="${RY + 1}" rx="${RL + 1}" ry="${lh / 2 + 1}" fill="#6b5a45"/>
</svg>`);
const S = D + 50;
const shadow = Buffer.from(`<svg width="${S}" height="${S}"><defs><radialGradient id="s"><stop offset="0.55" stop-color="#000" stop-opacity="0.65"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="${S / 2 + 8}" cy="${S / 2 + 14}" rx="${RX + 18}" ry="${RY + 16}" fill="url(#s)"/></svg>`);
const buf = await sharp(TABLE)
  .composite([
    { input: shadow, left: C.x - S / 2, top: C.y - S / 2 },
    { input: bowl, left: C.x - RX, top: C.y - RY },
    { input: liq, left: C.x - RL, top: C.y - Math.round(lh / 2) + 1 },
  ])
  .toBuffer();
await sharp(buf).webp({ quality: 76 }).toFile(`${out}/table.webp`);
await sharp(buf).resize({ width: 640 }).webp({ quality: 72 }).toFile(`${out}/table-640.webp`);
if (process.env.PREVIEW) await sharp(buf).extract({ left: C.x - 160, top: C.y - 120, width: 320, height: 240 }).resize(640).jpeg().toFile(process.env.PREVIEW);
// The close-up for C4.
const cu = sharp(BOWL);
await cu.clone().webp({ quality: 80 }).toFile(`${out}/nuoc-cham.webp`);
await cu.clone().resize({ width: 640 }).webp({ quality: 74 }).toFile(`${out}/nuoc-cham-640.webp`);
console.log('ok', { RL, RX, RY });
