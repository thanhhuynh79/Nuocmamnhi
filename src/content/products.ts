/**
 * Concept SKUs.
 * CONCEPT PLACEHOLDER, only claim what is true.
 * Names, °N values and volumes are placeholders until confirmed by the owner (section 11 item 4).
 * Copy for each SKU lives in vi.json / en.json under `shop.products.<id>`.
 */
export interface Product {
  id: 'everyday' | 'first-press' | 'gift';
  /** Protein degree, grams of nitrogen per litre. CONCEPT PLACEHOLDER. */
  degreeN: number | null;
  volumeMl: number;
  bottles: number;
  /** Placeholder price in VND for JSON-LD only; never shown as an offer. */
  priceVnd: number | null;
  image: string;
}

export const products: Product[] = [
  { id: 'everyday', degreeN: 30, volumeMl: 500, bottles: 1, priceVnd: null, image: '/assets/products/everyday.webp' },
  { id: 'first-press', degreeN: 40, volumeMl: 250, bottles: 1, priceVnd: null, image: '/assets/products/first-press.webp' },
  { id: 'gift', degreeN: 40, volumeMl: 250, bottles: 2, priceVnd: null, image: '/assets/products/gift.webp' },
];
