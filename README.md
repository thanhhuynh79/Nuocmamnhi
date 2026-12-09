# Nhĩ — concept site

Scroll-storytelling site for a concept fish sauce brand from Cửa Bé, Nha Trang.
**Concept project by Quies Studio. Not a real product.**

## Run

```bash
npm install
npm run dev          # http://localhost:5173  (type check page: /type-test.html)
npm run build        # type-check + production build to dist/
npm run preview      # serve dist/
npm run shots -- m0  # screenshots at 390×844 and 1440×900 into shots/m0 (needs Playwright)
```

## Deploy (Cloudflare Pages)

Connect the repo in the Cloudflare dashboard with build command `npm run build` and output `dist`, or:

```bash
npm run build && npx wrangler pages deploy
```

Set the real domain in `src/content/brand.ts` (`siteUrl`) first.

## Change copy or brand

- Brand name, tagline choice, contact email, map pin: `src/content/brand.ts`
- All text: `src/content/vi.json` and `src/content/en.json` (same keys in both). Use `{brand}` instead of the name.
- Products: `src/content/products.ts`
- In HTML, mark text with `data-i18n="key"` and attributes with `data-i18n-attr="alt:key;aria-label:key"`. Never write copy in components.

## Swap an asset

Drop the real file at the same path, with the same name and format. That's it.

| Slot | Path | Size |
|---|---|---|
| Cửa Bé photos | `public/assets/photos/cuabe/01.webp` … `10.webp` | 1600×1067 (3:2) |
| Products | `public/assets/products/{everyday,first-press,gift}.webp` | 900×1200 |
| Social card | `public/assets/social/og.jpg` | 1200×630 |
| Footage sequences | `public/assets/seq/<barrel|drop|bottle|pour|table>/` | wired in M1 |

`npm run assets:placeholders` fills any missing slot and lists what is still a placeholder in
`public/assets/placeholders.json`. It never overwrites a real file.

See `DECISIONS.md` for everything decided along the way.
