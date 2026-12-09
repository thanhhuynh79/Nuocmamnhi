// Sets a real bowl of nước mắm (photo "dipping-bowl") into the middle of the table photo, where the pour lands.
// Usage: node scripts/composite-table.mjs <table.jpg> <bowl.jpg>   → public/assets/photos/story/table(.webp|-640.webp)
import sharp from 'sharp';
const [tablePath, bowlPath] = process.argv.slice(2);
const out = 'public/assets/photos/story';
const C = { x: 318, y: 350 }; // on the 1024×683 table photo
const R = 54; // bowl radius in table pixels
const D = R * 2;
const H = Math.round(D * 0.8); // the table is seen at an angle: bowls read as ellipses
const RY = H / 2;
// Bowl: circle around the inside of the dish (centre 375,405, r 340 in the 1024×768 source).
const bowl = await sharp(bowlPath)
  .extract({ left: 375 - 340, top: 405 - 340, width: 680, height: 680 })
  .resize(D, H)
  .modulate({ brightness: 0.7, saturation: 1.05 })
  .linear([1.0, 0.95, 0.85], [0, 0, 0])
  .toBuffer();
const mask = Buffer.from(`<svg width="${D}" height="${H}"><defs><radialGradient id="g"><stop offset="0.92" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse cx="${R}" cy="${RY}" rx="${R}" ry="${RY}" fill="url(#g)"/></svg>`);
const cut = await sharp(bowl).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
// Rim highlight and inner shade so it reads as a ceramic chén, plus a contact shadow on the wood.
const rim = Buffer.from(`<svg width="${D}" height="${H}"><ellipse cx="${R}" cy="${RY}" rx="${R - 2}" ry="${RY - 2}" fill="none" stroke="#e9e1d2" stroke-opacity="0.6" stroke-width="3"/><ellipse cx="${R}" cy="${RY}" rx="${R - 5}" ry="${RY - 5}" fill="none" stroke="#000" stroke-opacity="0.2" stroke-width="2"/></svg>`);
const S = D + 40;
const shadow = Buffer.from(`<svg width="${S}" height="${S}"><defs><radialGradient id="s"><stop offset="0.6" stop-color="#000" stop-opacity="0.6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="${S / 2 + 6}" cy="${S / 2 + 9}" rx="${R + 14}" ry="${RY + 12}" fill="url(#s)"/></svg>`);
const img = sharp(tablePath).composite([
  { input: shadow, left: C.x - S / 2, top: C.y - S / 2 },
  { input: cut, left: C.x - R, top: C.y - RY },
  { input: rim, left: C.x - R, top: C.y - RY },
]);
const buf = await img.toBuffer();
await sharp(buf).webp({ quality: 76 }).toFile(`${out}/table.webp`);
await sharp(buf).resize({ width: 640 }).webp({ quality: 72 }).toFile(`${out}/table-640.webp`);
await sharp(buf).extract({ left: C.x - 160, top: C.y - 120, width: 320, height: 240 }).resize(640).jpeg().toFile(process.env.PREVIEW || '/dev/null');
console.log('ok');
