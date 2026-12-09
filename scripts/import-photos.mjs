// One-off importer: converts reviewed CC photos into site WebP sizes. Usage: node scripts/import-photos.mjs <srcDir>
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const src = process.argv[2];
const out = 'public/assets/photos/story';
mkdirSync(out, { recursive: true });
const map = {
  'barrel-house': 'barrels0_b0-17',
  'barrel-row': 'barrels0_b0-0',
  'dipping-bowl': 'barrels0_b0-38',
  'table': 'fam30_f0-0',
  'family': 'fam30_f0-42',
  'clay-pot': 'food0_f0-2',
  'harbour': 'sea0_s0-24',
  'village': 'sea0_s0-7',
  'basket-dawn': 'sea0_s0-15',
  'basket-boat': 'sea0_s0-41',
  'fisherman': 'sea0_s0-47',
  'net': 'sea0_s0-44',
  'market': 'sea0_s0-16',
};
for (const [name, file] of Object.entries(map)) {
  const img = sharp(`${src}/${file}.jpg`).rotate();
  const m = await img.metadata();
  await img.clone().webp({ quality: 74 }).toFile(`${out}/${name}.webp`);
  await img.clone().resize({ width: Math.min(640, m.width) }).webp({ quality: 70 }).toFile(`${out}/${name}-640.webp`);
  console.log(name, m.width, m.height);
}
