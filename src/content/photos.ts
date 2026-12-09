/**
 * Story photographs. These are openly licensed stand-ins (Creative Commons, attribution in the footer)
 * until the owner's own photos arrive: drop a file with the same name into public/assets/photos/story/
 * (plus a -640 version for phones), update w/h and the hotspot points, and remove the credit.
 * None of these photos shows Cửa Bé or this brand; the site labels them "Ảnh minh hoạ".
 */
export interface Photo {
  w: number;
  h: number;
  title: string;
  author: string;
  license: string;
  url: string;
}

export const photos = {
  'barrel-house': { w: 683, h: 1024, title: 'IMG_6880', author: 'Peyman Zehtab Fard', license: 'CC BY 2.0', url: 'https://www.flickr.com/photos/36841771@N03/6867093467' },
  'amber-bowl': { w: 1024, h: 768, title: 'Nuoc mam', author: 'star5112', license: 'CC BY-SA 2.0', url: 'https://www.flickr.com/photos/24509941@N00/343232739' },
  'barrel-row': { w: 500, h: 375, title: 'Fish sauce barrels', author: 'thomaswanhoff', license: 'CC BY-SA 2.0', url: 'https://www.flickr.com/photos/51035727839@N01/3753742861' },
  'dipping-bowl': { w: 1024, h: 768, title: 'SANY1578 (set into the table photo)', author: 'JCHaywire', license: 'CC BY-SA 2.0', url: 'https://www.flickr.com/photos/14179298@N00/237686557' },
  table: { w: 1024, h: 683, title: 'Homestay dinner, near Sapa', author: 'Jeremy Weate', license: 'CC BY 2.0', url: 'https://www.flickr.com/photos/73542590@N00/5311574561' },
  family: { w: 500, h: 333, title: 'Untitled (Tết at home)', author: 'fridaycafe', license: 'CC BY-SA 2.0', url: 'https://www.flickr.com/photos/29298007@N00/2252334166' },
  harbour: { w: 1024, h: 576, title: 'Fishing village in Vietnam', author: '-JvL-', license: 'CC BY 2.0', url: 'https://www.flickr.com/photos/32051524@N08/10297017876' },
  village: { w: 1024, h: 768, title: 'Nha Trang fishing village', author: 'Prince Roy', license: 'CC BY 2.0', url: 'https://www.flickr.com/photos/17352537@N00/13527810955' },
  'basket-dawn': { w: 1024, h: 819, title: 'Early morning at the Doi Duong fishing village', author: 'Lucas Jans', license: 'CC BY-SA 2.0', url: 'https://www.flickr.com/photos/21077715@N00/3235356639' },
  'basket-boat': { w: 1024, h: 768, title: 'Vietnamese Fishing Boats', author: 'Mike Hauser', license: 'CC BY 2.0', url: 'https://www.flickr.com/photos/35314767@N00/8084681914' },
  fisherman: { w: 1024, h: 745, title: 'Old fisherman', author: 'Tormod Sandtorv', license: 'CC BY-SA 2.0', url: 'https://www.flickr.com/photos/14585659@N07/3803730826' },
  net: { w: 1024, h: 816, title: 'Vietnamese Fisherman', author: 'cgalvin233 Colleen', license: 'CC BY 2.0', url: 'https://www.flickr.com/photos/12855917@N07/7751492930' },
  market: { w: 1023, h: 791, title: 'Morning Meeting at the Fish Market #3', author: 'Lucas Jans', license: 'CC BY-SA 2.0', url: 'https://www.flickr.com/photos/21077715@N00/3938656172' },
  'clay-pot': { w: 1024, h: 768, title: 'Vietnamese Clay Pot Catfish (Ca Kho To)', author: 'rossination', license: 'CC BY 2.0', url: 'https://www.flickr.com/photos/92163118@N00/6434553443' },
} satisfies Record<string, Photo>;

export type PhotoId = keyof typeof photos;

export function photoSrc(id: PhotoId): { src: string; srcset: string } {
  const p = photos[id];
  const base = `/assets/photos/story/${id}`;
  return { src: `${base}.webp`, srcset: `${base}-640.webp ${Math.min(640, p.w)}w, ${base}.webp ${p.w}w` };
}

export function photoImg(id: PhotoId, sizes = '100vw', cls = ''): string {
  const { src, srcset } = photoSrc(id);
  const p = photos[id];
  return `<img class="${cls}" src="${src}" srcset="${srcset}" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="" decoding="async" draggable="false">`;
}

/** Dishes on the table photo, in photo fractions (0–1). The chén is where the pour lands. */
export type DishId = 'chen' | 'kho' | 'trung' | 'dauque' | 'bapcai' | 'dauhu' | 'com';
export const tableDishes: { id: DishId; x: number; y: number; r: number }[] = [
  { id: 'chen', x: 0.311, y: 0.512, r: 0.053 },
  { id: 'kho', x: 0.688, y: 0.476, r: 0.07 },
  { id: 'trung', x: 0.691, y: 0.392, r: 0.05 },
  { id: 'dauque', x: 0.2, y: 0.545, r: 0.055 },
  { id: 'bapcai', x: 0.532, y: 0.688, r: 0.08 },
  { id: 'dauhu', x: 0.415, y: 0.52, r: 0.06 },
  { id: 'com', x: 0.471, y: 0.875, r: 0.06 },
];
