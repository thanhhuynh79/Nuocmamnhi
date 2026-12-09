# Decisions

Decisions made without asking, per brief section 9.4. Newest at the bottom of each milestone.

## M0

| # | Decision | Why |
|---|---|---|
| 1 | Brand `Nhĩ`, tagline option 1 (“Một giọt từ biển. Cả mâm cơm quây quần.”) for first review | Defaults approved to start. Change in `src/content/brand.ts` (`name`, `taglineIndex`). |
| 2 | Copy uses tokens `{brand}`, `{village}`, `{city}`, `{studio}`; virtual keys `brand.name`, `tagline.current` | Renaming the brand touches one file, not every string. |
| 3 | Build-time i18n: a Vite plugin fills every `data-i18n` / `data-i18n-attr` in `index.html` with Vietnamese | Full readable page without JS, correct SEO text, no flash of empty copy. English loads on demand (separate 2.4 kB chunk). |
| 4 | English URL is `/?lang=en` (hreflang points there) for now | Simplest static setup. Revisit in M6: a pre-rendered `/en/` page may score better for SEO. |
| 5 | Language persists in localStorage; `?lang=` wins over storage | Shareable English links. All storage wrapped in try/catch (`engine/storage.ts`). |
| 6 | Fonts via `@fontsource` (self-hosted woff2, `font-display: swap`, latin + latin-ext + vietnamese with `unicode-range`) | Only needed subsets download. Weights: Fraunces 300, 300 italic, 400; Be Vietnam Pro 400, 500, 600. |
| 7 | Counters use fixed-width digit cells (`.digits`) instead of `tnum` | Measured: Fraunces web build has no tabular figures (“01” 119 px vs “11” 97 px). Cells keep the month counter still. |
| 8 | `--rust` (2.45:1 on ink) is decorative only, never for text | Fails AA. Other palette colours pass AA on `--ink` (amber 5.56, kraft 9.34, salt 16.4). |
| 9 | Chapter stages have zero-byte CSS placeholders now; real scenes are canvas/SVG from M2 | Whole scroll runs from day one at no download cost. |
| 10 | Image placeholders are generated files at the real path (`npm run assets:placeholders`), tracked by SHA-1 in `public/assets/placeholders.json` | Swapping in a real asset is a file drop. The script never overwrites a file whose hash it did not write. |
| 11 | Footage sequences are optional enhancements, not requirements; scenes always have a drawn (SVG/canvas) version | Brief section 10. Sequence slots are detected from files on disk (wired in M1). |
| 12 | Build target `es2020` + `safari15` | iOS Safari 15 is a hard floor. |
| 13 | Cloudflare Pages: `wrangler.toml` + `public/_headers` (immutable cache for hashed assets, 7 days for swappable media) | Media in `/assets/photos|seq|audio` keep stable names, so they cannot be cached forever. |
| 14 | `type-test.html` is served by `vite dev` only, not shipped | M0 acceptance page for diacritics, numerals, contrast and grid. |
| 15 | Placeholder domain `https://nhi.quies.studio` in `brand.siteUrl` | Needed for absolute canonical / OG URLs. Set the real one before deploy. |
| 16 | Product names (Thường Ngày / Giọt Đầu / Hộp Quà Quây Quần), °N values, and the claims “muối Hòn Khói”, “3:1”, “11–15 tháng”, “Không phụ gia” are **CONCEPT PLACEHOLDERS** | Waiting for owner confirmation (section 11 item 4). |
