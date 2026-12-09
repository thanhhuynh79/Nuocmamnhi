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

## M1

| # | Decision | Why |
|---|---|---|
| 17 | Lenis smooth scroll only on non-touch devices in full motion; native scroll on touch | Native momentum is what iOS users expect and the most reliable on old Safari. |
| 18 | Sequence player keeps every frame as a compressed Blob and decodes only a window around the playhead (LRU: 32 desktop, 14 mobile) | A decoded 1080p frame is 8 MB; 120 of them would crash old iPhones. |
| 19 | Frames load coarse-to-fine (every 16th, 8th, 4th, 2nd, then all) | Scrubbing works after ~8 requests; the loader waits only for that first pass. |
| 20 | Canvas backing size never exceeds the source frame size (and DPR is capped at 2) | No wasted memory on 3× phones. |
| 21 | Sequences are discovered by a Vite plugin (`virtual:seq-manifest`) from `public/assets/seq/` | Adding footage is a file drop. |
| 22 | The generated `_demo` barrel sequence is used only in dev and `npm run build:demo`, stripped from production, and git-ignored | It is a test asset, not a placeholder to ship. Production C1 shows the CSS stage until M2's drawn scene or real footage. |
| 23 | Pin lengths are in viewport heights, ×0.75 on mobile; `ignoreMobileResize` on | Shorter film on phones; iOS address bar does not re-layout pins. |
| 24 | Eases registered as GSAP CustomEase `enter` (.22,1,.36,1) and `move` (.65,0,.35,1) | One motion system in CSS and JS. |
| 25 | Loader: drop forms while real work loads (i18n, fonts, C1 first pass), min 1.2 s, cap 4.5 s, CSS failsafe hides it after 7 s if JS dies | Never flashes, never traps. Measured 2.2 s total on a local server. |
| 26 | Reduced motion: no pinning, no Lenis, one still frame, counter shows 11. Data saver: one still frame only | Measured: data saver requests exactly 1 frame. |
| 27 | Liquid-level line fills from the bottom up, with a small glowing meniscus | It reads as a liquid rising, not a generic scrollbar. Decorative, `aria-hidden`. |
| 28 | Persistent order button appears once C3 is 40% into view and stays to the end | Brief: CTA from Chapter 3 onward. |

## M2

| # | Decision | Why |
|---|---|---|
| 29 | Pins are CSS `position: sticky` inside a taller track; ScrollTrigger only scrubs | GSAP's pin wraps elements in a new node, which made the C1 headline repaint after the loader (LCP 3.4 s). Sticky: LCP 0.8 s, and native, jitter-free pinning on iOS Safari. |
| 30 | Scenes are built lazily when within ~2 screens (idle callback); track heights are set up front | Scroll positions are final from the first frame; main-thread work at load dropped (TBT 230 → 60 ms). |
| 31 | Preload 4 font files (Fraunces 300 + Be Vietnam Pro 400, latin + vietnamese) | First screen renders in the right fonts without a late swap. |
| 32 | C1 drawn barrel: SVG mouth with staves and hoop, breathing amber glow, canvas salt particles that spread as the camera pushes | Reads as "inside the barrel" without footage. Footage replaces it automatically. |
| 33 | C2 drop: 6 hand-drawn shapes morphed with MorphSVG (bead → swell → hang → neck → detach → round), a residual bead stays on the tap, squash-and-settle overshoot, then an accelerating fall and a held beat | Viscous, never linear. The "plink" cue fires once at detach. |
| 34 | C3 bottle: one shared SVG bottle (also used in C4 and the shop), liquid level and stream scrubbed, label revealed by a clip rect | The label text is product packaging, so it stays in Vietnamese in both languages; it is marked "CONCEPT · QUIES STUDIO". |
| 35 | Parallax: pointer on desktop; gyroscope only on browsers that grant it without a prompt (Android). iOS is never asked | Brief: gyroscope only with permission; we do not interrupt the story with a dialog. |
| 36 | Sound: Web Audio, off by default, starts only after a gesture; real files in `public/assets/audio/<room|murmur|plink|clink>.mp3` win, otherwise quiet synthesized stand-ins | Complete experience from day one, nothing loads unless sound is on. |

Lighthouse mobile at M2: Performance 97, Accessibility 100, Best Practices 100, SEO 100, LCP 0.8 s, CLS 0, TBT 60 ms.

## Photo-led pivot (owner feedback: drawn scenes felt fake; bottle read as wine; no family, no real food)
37. Story scenes now use real photographs (Creative Commons, from Openverse/Flickr), listed with author, licence and link in src/content/photos.ts and the footer "Nguồn ảnh". All marked "Ảnh minh hoạ"; captions no longer claim Cửa Bé. Owner swaps by dropping files with the same names into public/assets/photos/story/.
38. C1 = barrel house photo (push-in). C5 = top-down home dinner photo with hands reaching in, hotspots on real dishes; a framed three-generation Tết photo arrives with the closing line. C6 = dawn basket boats + 6-photo grid.
39. A real bowl of nước chấm (photo "dipping-bowl") is composited into the centre of the table photo (scripts/composite-table.mjs) so the pour lands on a visible chén; disclosed in the footer note.
40. Bottle redrawn: squat, square-shouldered, short neck, wooden stopper with twine, wrapped kraft label.
41. Faces shown, multi-generation (owner decision, overrides the earlier "hands only" brief).
- Lighthouse after pivot (mobile): Perf 98, A11y 100, BP 100, SEO 100, LCP 0.8 s, CLS 0, 520 KiB.
42. Owner: "no drawn or fake bottle". No open-licence photo of an unbranded fish-sauce bottle exists (all show real brands), so the drawn bottle is removed everywhere. C4 is now a real close-up chén of nước chấm that pulls back into the table photo; C3 and the shop show real sauce photos labelled "ảnh chai thật / ảnh sản phẩm đang cập nhật". Owner's bottle shot goes in public/assets/products/bottle.webp (C3) and <product-id>.webp (shop) and is picked up automatically.
43. Owner asked to use a competitor's bottle photo with the Nhĩ label: declined (their copyright and packaging; the brief forbids imitating real brands). Instead: a real antique, unbranded square-shouldered bottle with a cork (Museums Victoria, CC BY 4.0), filled amber and relabelled Nhĩ by scripts/compose-bottle.mjs → products/bottle.webp (C3), everyday/first-press/gift.webp (shop). Credited and disclosed in the footer. Replace with a real product shot when it exists.

44. **C4 chén (Dec 2026).** Owner disliked the amber bowl; C4 now uses a white porcelain chén of chili nước chấm (avlxyz, CC BY-SA 2.0), cropped to its rim so no photo edges show, composited into the table photo. A competitor bottle (Hạnh Quyên) was shared as reference: only the genre idea was taken (round glass bottle, white dish, garlic and chili); no label, colours, logo or name copied.
45. **From concept to business site.** Owner confirmed Nhĩ is their own fish-sauce business. Removed every "concept / not a real product" line, the "CONCEPT · QUIES STUDIO" text on the bottle label, and the concept order-form copy. Added: always-visible top navigation on wide screens, a two-group menu (shop links + story chapters), a hero "Xem sản phẩm" button, and four plain sections with no scroll effects: Vì sao chọn Nhĩ, Đại lý & nhà hàng, Hỏi đáp, Liên hệ. Phone, Zalo and email live in brand.ts and read "Đang cập nhật" until filled. No new claims added (no hours, delivery promises or additive claims); FAQ answers are general fish-sauce facts. Lighthouse mobile: Perf 98, A11y 100, BP 100, SEO 100, LCP 0.8 s, CLS 0, 539 KiB.
