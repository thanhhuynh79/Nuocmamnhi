import { $, svg } from '../engine/dom';
import { env, motion } from '../engine/env';
import { onLangChange, t } from '../engine/i18n';
import { playCue, setAmbience } from '../engine/audio';
import { gsap } from '../engine/scroll';
import { bottleMarkup } from './bottle-art';
import { arm, defs, dish, type DishId, wood } from './table-art';
import type { Chapter } from './types';

/**
 * C4 Rót → C5 Mâm cơm, one pinned stage (120 vh + 200 vh).
 *
 * The match cut: the chén never moves. During the pour the camera is close (scale K) and sees the bowl
 * from the side. Then one ripple grows past the rim to fill the frame while the camera lifts straight up:
 * the rim ellipse opens into a circle, the camera scale eases to 1, and the table is revealed inside the
 * growing ripple ring. The side-view bowl hands over to the top-down chén at the same size, same place.
 *
 * Timeline units = viewport heights / 100 (total 3.2).
 */
const TOTAL = 3.2;
const CUT = 1.0; // cut starts
const CUT_END = 1.5;
const HOTSPOTS_AT = 2.45;

interface Place {
  id: DishId | 'com2' | 'com3' | 'com4';
  x: number;
  y: number;
  r: number;
}

function layout(W: number, H: number) {
  const portrait = H > W;
  const S = Math.min(W, H * 0.62);
  const chenR = S * 0.075;
  const dishR = S * 0.12;
  const riceR = S * 0.085;
  let cy = H * 0.02;
  let inner: { rx: number; ry: number }, outer: { rx: number; ry: number };
  if (portrait) {
    // Phones: the table lives in the band between the headline (top ~30%) and the closing line (bottom ~18%).
    cy = H * 0.06;
    inner = { rx: W * 0.3, ry: H * 0.135 };
    outer = { rx: W / 2 - riceR - 10, ry: H * 0.2 };
  } else {
    inner = { rx: S * 0.38, ry: S * 0.3 };
    outer = { rx: Math.min(S * 0.78, W * 0.3), ry: Math.min(S * 0.66, H / 2 - riceR - 30) };
  }
  const cx = portrait ? 0 : Math.min(W * 0.15, W / 2 - outer.rx - riceR - 20);
  const ring: [DishId, number, number][] = [
    ['cakho', -90, 1.0],
    ['canhchua', -18, 1.05],
    ['trung', 54, 0.92],
    ['dualeo', 126, 0.8],
    ['raumuong', 198, 1.0],
  ];
  const places: Place[] = [{ id: 'chen', x: 0, y: 0, r: chenR }];
  for (const [id, deg, k] of ring) {
    const a = (deg * Math.PI) / 180;
    places.push({ id, x: Math.cos(a) * inner.rx, y: Math.sin(a) * inner.ry, r: dishR * k });
  }
  const riceAngles = [-135, -45, 45, 135];
  riceAngles.forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    places.push({ id: (['com', 'com2', 'com3', 'com4'] as const)[i], x: Math.cos(a) * outer.rx, y: Math.sin(a) * outer.ry, r: riceR });
  });
  return { W, H, cx, cy, S, chenR, riceR, places, portrait };
}

type Layout = ReturnType<typeof layout>;

function sceneMarkup(L: Layout): string {
  const { W, H, chenR } = L;
  const K = 2.6; // close-up camera scale during the pour
  const reach = Math.hypot(W, H);
  const dishes = L.places
    .map((p) => {
      const base = p.id.startsWith('com') ? 'com' : p.id;
      return `
      <g class="t-place" data-id="${p.id}" transform="translate(${p.x} ${p.y})">
        <ellipse class="t-shadow" rx="${p.r * 1.06}" ry="${p.r * 1.06}" fill="url(#t-shadow)" transform="translate(${p.r * 0.06} ${p.r * 0.1})"/>
        <g class="t-dish"><g transform="scale(${p.r / 100})">${dish(base as DishId)}</g></g>
      </g>`;
    })
    .join('');
  // Three people reach in; the fourth bowl is kept for whoever comes home late.
  const sleeves = [
    ['#2f3b4c', '#c98e64'],
    ['#6b3a2a', '#b67a52'],
    ['#7d6d52', '#d9a47c'],
  ];
  const armScale = (L.riceR * 1.25) / 92;
  const arms = L.places
    .filter((p) => p.id === 'com' || p.id === 'com2' || p.id === 'com3')
    .map((p, i) => {
      const ang = Math.atan2(p.y, p.x);
      const hx = p.x + Math.cos(ang) * (L.riceR + 30 * armScale);
      const hy = p.y + Math.sin(ang) * (L.riceR + 30 * armScale);
      const deg = (ang * 180) / Math.PI + 180 + (i - 1) * 8;
      return `<g class="t-arm" transform="translate(${hx} ${hy}) rotate(${deg}) scale(${armScale})"><g class="t-arm-move">${arm(sleeves[i][0], sleeves[i][1])}</g></g>`;
    })
    .join('');
  const steamFor = L.places.filter((p) => ['cakho', 'canhchua', 'com', 'com3'].includes(p.id));
  const steam = steamFor
    .map((p) =>
      [0, 1, 2]
        .map((k) => `<ellipse class="t-steam" cx="${p.x + (k - 1) * p.r * 0.35}" cy="${p.y - p.r * 0.2}" rx="${p.r * 0.55}" ry="${p.r * 0.75}" fill="url(#t-steam)" opacity="0"/>`)
        .join(''),
    )
    .join('');

  // Side-view bowl (pour). Rim at y=0, bowl body hangs below.
  const R = chenR;
  const side = `
    <g class="p-bowl">
      <g class="p-bodies">
      <path d="M${-R} 0 C${-R} ${R * 0.9} ${-R * 0.45} ${R * 1.05} ${-R * 0.32} ${R * 1.05} L${R * 0.32} ${R * 1.05} C${R * 0.45} ${R * 1.05} ${R} ${R * 0.9} ${R} 0 Z" fill="url(#t-ceramic)"/>
      <path d="M${-R * 0.92} ${R * 0.16} C${-R * 0.85} ${R * 0.42} ${R * 0.85} ${R * 0.42} ${R * 0.92} ${R * 0.16}" stroke="#2f4a6b" stroke-width="${R * 0.03}" fill="none" stroke-opacity="0.8"/>
      <rect x="${-R * 0.32}" y="${R * 1.02}" width="${R * 0.64}" height="${R * 0.1}" fill="#cfc6b4"/>
      </g>
      <ellipse class="p-rim" rx="${R}" ry="${R * 0.26}" fill="#f4eee2" stroke="#2f4a6b" stroke-width="${R * 0.05}" stroke-opacity="0.85"/>
      <ellipse class="p-inside" rx="${R * 0.9}" ry="${R * 0.21}" fill="#d9d0bf"/>
      <ellipse class="p-liquid" rx="${R * 0.74}" ry="${R * 0.17}" fill="url(#t-amber)"/>
      ${[0, 1, 2].map(() => `<ellipse class="p-ripple" rx="${R * 0.74}" ry="${R * 0.17}" fill="none" stroke="#ffd58a" stroke-width="${R * 0.02}" opacity="0"/>`).join('')}
    </g>`;
  const bottleScale = (R * 1.5) / 200;
  return `
<svg class="scene scene--table" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" aria-hidden="true" focusable="false">
  <defs>
    ${defs()}
    <radialGradient id="p-dark" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#211912"/><stop offset="1" stop-color="#0b0908"/></radialGradient>
    <clipPath id="p-reveal"><ellipse class="p-reveal" rx="0" ry="0"/></clipPath>
  </defs>
  <rect x="${-W}" y="${-H}" width="${W * 2}" height="${H * 2}" fill="url(#p-dark)"/>
  <g class="cam" transform="translate(${L.cx} ${L.cy})">
    <g class="cam-scale" data-k="${K}">
      <rect class="guard" x="-4000" y="-4000" width="8000" height="8000" fill="none"/>
      <g class="t-table" clip-path="url(#p-reveal)">
        <g class="t-wood">${wood(reach * 1.2, reach * 1.2)}</g>
        <ellipse rx="${reach * 0.55}" ry="${reach * 0.55}" fill="url(#p-dark)" opacity="0.0"/>
        ${dishes}
        <g class="t-arms">${arms}</g>
        <g class="t-steams">${steam}</g>
      </g>
      <ellipse class="p-ring" rx="0" ry="0" fill="none" stroke="#ffd58a" stroke-width="2" opacity="0"/>
      ${side}
      <g class="p-stream-wrap"><rect class="p-stream" x="${-R * 0.03}" y="${-R * 1.35}" width="${R * 0.06}" height="${R * 1.35}" fill="#d0821f"/></g>
      <g class="p-bottle-pivot">
        <rect class="guard" x="${-R * 6}" y="${-R * 6}" width="${R * 12}" height="${R * 12}" fill="none"/>
        <g class="p-bottle" transform="scale(${bottleScale}) translate(-100 -22)">${bottleMarkup({ id: 'c4b', level: 0.72, label: true })}</g>
      </g>
    </g>
  </g>
</svg>`;
}

function buildTimeline(tl: GSAPTimeline, root: SVGSVGElement, L: Layout, copy: { c4: HTMLElement[]; c5top: HTMLElement[]; hint: HTMLElement | null; closing: HTMLElement | null }, grade: { cool: HTMLElement | null; warm: HTMLElement | null }) {
  const R = L.chenR;
  const K = 2.6;
  const q = <T extends Element = SVGElement>(s: string) => $<T>(root, s);
  const qa = (s: string) => [...root.querySelectorAll<SVGElement>(s)];
  const camScale = q('.cam-scale');
  const pivot = q('.p-bottle-pivot');
  const stream = q('.p-stream');
  const liquid = q('.p-liquid');
  const ripples = qa('.p-ripple');
  const rim = q('.p-rim');
  const inside = q('.p-inside');
  const bodies = q('.p-bodies');
  const ring = q('.p-ring');
  const reveal = q('.p-reveal');
  const bowl = q('.p-bowl');
  const tableChen = q('.t-place[data-id="chen"]');
  const reach = Math.hypot(L.W, L.H) * 0.62;

  // Pour geometry: the bottle pivots around its mouth, which hangs above and right of the bowl.
  const mouth = { x: R * 0.05, y: -R * 1.35 };
  gsap.set(pivot, { x: mouth.x, y: mouth.y, rotation: 70, transformOrigin: '50% 50%' });
  gsap.set(camScale, { scale: K, transformOrigin: '50% 50%' });
  gsap.set(stream, { scaleY: 0, transformOrigin: '50% 0%' });
  gsap.set(liquid, { scale: 0.25, transformOrigin: '50% 50%' });
  gsap.set(tableChen, { opacity: 0 });

  tl.addLabel('pour', 0)
    .fromTo(copy.c4, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.12, stagger: 0.04, ease: 'enter' }, 0.02)
    .fromTo(pivot, { y: mouth.y - R * 2.2, opacity: 0 }, { y: mouth.y, opacity: 1, duration: 0.18, ease: 'power2.out' }, 0)
    .to(pivot, { rotation: 122, duration: 0.42, ease: 'power1.inOut' }, 0.08)
    .to(stream, { scaleY: 1, duration: 0.06, ease: 'power2.in' }, 0.44)
    .to(liquid, { scale: 1, duration: 0.42, ease: 'power1.out' }, 0.48);
  ripples.forEach((r, i) => {
    tl.fromTo(r, { scale: 0.15, opacity: 0.9, transformOrigin: '50% 50%' }, { scale: 1, opacity: 0, duration: 0.16, ease: 'enter' }, 0.52 + i * 0.13);
  });
  // The stream lets go: its top falls to the surface.
  tl.to(stream, { attr: { y: -R * 0.02, height: R * 0.02 }, duration: 0.07, ease: 'power2.in' }, 0.88)
    .to(pivot, { rotation: 40, y: mouth.y - R * 3, opacity: 0, duration: 0.18, ease: 'power2.in' }, 0.9)
    .to(copy.c4, { opacity: 0, y: -16, duration: 0.1, stagger: 0.02 }, 0.86);

  // THE CUT. One ripple grows past the rim to fill the frame; the camera lifts to top-down.
  tl.addLabel('cut', CUT)
    .set(ring, { opacity: 1 }, CUT)
    // The ring starts as the liquid's side-view ellipse and opens to a circle as the camera lifts.
    .fromTo(ring, { attr: { rx: R * 0.74, ry: R * 0.17 } }, { attr: { rx: reach, ry: reach }, duration: CUT_END - CUT, ease: 'power2.in' }, CUT)
    .fromTo(reveal, { attr: { rx: R * 0.74, ry: R * 0.17 } }, { attr: { rx: reach, ry: reach }, duration: CUT_END - CUT, ease: 'power2.in' }, CUT)
    .to(ring, { opacity: 0, duration: 0.12 }, CUT_END - 0.1)
    .to(camScale, { scale: 1, duration: CUT_END - CUT, ease: 'move' }, CUT)
    // Rim, inside and liquid open from side-view ellipses to circles; the body slides under the rim.
    .to(rim, { attr: { ry: R }, duration: CUT_END - CUT, ease: 'move' }, CUT)
    .to(inside, { attr: { ry: R * 0.9 }, duration: CUT_END - CUT, ease: 'move' }, CUT)
    .to(liquid, { attr: { ry: R * 0.74 }, duration: CUT_END - CUT, ease: 'move' }, CUT)
      .to(bodies, { scaleY: 0.05, opacity: 0, transformOrigin: '50% 0%', duration: (CUT_END - CUT) * 0.7, ease: 'move' }, CUT)
    // Hand over to the top-down chén (identical size and position), then retire the side bowl.
    .to(tableChen, { opacity: 1, duration: 0.08 }, CUT_END - 0.08)
    .to(bowl, { opacity: 0, duration: 0.06 }, CUT_END);
  if (grade.cool) tl.fromTo(grade.cool, { opacity: 0 }, { opacity: 1, duration: 0.3 }, CUT + 0.2);

  // C5: the family table fills.
  tl.addLabel('table', CUT_END);
  copy.c5top.forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.14, ease: 'enter', immediateRender: true }, CUT_END + 0.05 + i * 0.05));
  const order = ['cakho', 'canhchua', 'raumuong', 'trung', 'dualeo', 'com', 'com2', 'com3', 'com4'];
  let clinked = false;
  order.forEach((id, i) => {
    const place = root.querySelector<SVGGElement>(`.t-place[data-id="${id}"]`);
    if (!place) return;
    const p = L.places.find((x) => x.id === id)!;
    const ang = Math.atan2(p.y, p.x);
    const d = $(place, '.t-dish');
    const sh = $(place, '.t-shadow');
    const at = CUT_END + 0.12 + i * 0.09;
    const rot = (i % 2 ? 1 : -1) * (5 + (i % 3) * 2);
    tl.fromTo(d, { opacity: 0, x: Math.cos(ang) * p.r * 0.7, y: Math.sin(ang) * p.r * 0.7 - p.r * 0.25, rotation: rot, scale: 1.08, transformOrigin: '50% 50%' }, { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: 0.2, ease: 'enter' }, at)
      .fromTo(sh, { opacity: 0, x: p.r * 0.35, y: p.r * 0.45, scale: 1.2, transformOrigin: '50% 50%' }, { opacity: 1, x: p.r * 0.06, y: p.r * 0.1, scale: 1, duration: 0.24, ease: 'enter' }, at + 0.02);
    if (id === 'com') tl.call(() => { if (!clinked && tl.scrollTrigger?.direction !== -1) playCue('clink'); clinked = true; }, undefined, at + 0.15);
  });
  // Hands arrive, then reach in with chopsticks.
  qa('.t-arm-move').forEach((a, i) => {
    tl.fromTo(a, { x: -620 }, { x: 0, duration: 0.3, ease: 'enter' }, CUT_END + 0.95 + i * 0.1)
      .to(a, { x: 120, duration: 0.14, ease: 'sine.inOut', yoyo: true, repeat: 1 }, CUT_END + 1.32 + i * 0.12);
  });
  if (grade.cool) tl.to(grade.cool, { opacity: 0, duration: 0.8 }, CUT_END + 0.2);
  if (grade.warm) tl.fromTo(grade.warm, { opacity: 0 }, { opacity: 1, duration: 0.9 }, CUT_END + 0.2);
  if (copy.hint) tl.fromTo(copy.hint, { opacity: 0 }, { opacity: 1, duration: 0.1 }, HOTSPOTS_AT);
  if (copy.closing) tl.fromTo(copy.closing, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.16, ease: 'enter' }, 2.85);
  tl.set({}, {}, TOTAL); // fixed length: the last beat holds
}

/** Ambient steam (independent of scroll), only while the table is on screen. */
function steamLoop(root: SVGSVGElement): GSAPTimeline {
  const loop = gsap.timeline({ paused: true, repeat: -1 });
  root.querySelectorAll<SVGEllipseElement>('.t-steam').forEach((s, i) => {
    const ry = Number(s.getAttribute('ry'));
    loop.fromTo(
      s,
      { y: 0, scaleX: 0.7, opacity: 0, transformOrigin: '50% 100%' },
      { y: -ry * 1.6, scaleX: 1.5, opacity: 0.7, duration: 1.6, ease: 'sine.out', yoyo: false },
      (i % 3) * 1.1 + Math.floor(i / 3) * 0.35,
    ).to(s, { opacity: 0, duration: 1.4, ease: 'sine.in' }, '>-0.2');
  });
  return loop;
}

/* ---------------- Hotspots and cards ---------------- */

function mountHotspots(layer: HTMLElement, L: Layout, frame: HTMLElement): { setActive: (on: boolean) => void } {
  layer.innerHTML = '';
  const ids: DishId[] = ['chen', 'cakho', 'canhchua', 'raumuong', 'trung', 'dualeo', 'com'];
  const card = document.createElement('div');
  card.className = 'dish-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'false');
  card.hidden = true;
  card.innerHTML = `<button class="dish-card__close ui-btn" type="button"><span aria-hidden="true">×</span></button><h3 class="dish-card__name" id="dish-card-name"></h3><p class="dish-card__memory"></p><p class="dish-card__how-label label"></p><p class="dish-card__how"></p>`;
  card.setAttribute('aria-labelledby', 'dish-card-name');
  layer.append(card);
  let openBtn: HTMLButtonElement | null = null;

  const close = () => {
    if (card.hidden) return;
    card.hidden = true;
    openBtn?.setAttribute('aria-expanded', 'false');
    openBtn?.focus();
    openBtn = null;
  };
  const open = (btn: HTMLButtonElement, id: DishId) => {
    if (openBtn === btn) return close();
    openBtn?.setAttribute('aria-expanded', 'false');
    openBtn = btn;
    btn.setAttribute('aria-expanded', 'true');
    $(card, '.dish-card__name').textContent = t(`c5.dishes.${id}.name`);
    $(card, '.dish-card__memory').textContent = t(`c5.dishes.${id}.memory`);
    $(card, '.dish-card__how-label').textContent = t('c5.howLabel');
    $(card, '.dish-card__how').textContent = t(`c5.dishes.${id}.how`);
    $(card, '.dish-card__close').setAttribute('aria-label', t('c5.close'));
    card.hidden = false;
    // Desktop: beside the dish. Mobile: bottom sheet (CSS).
    if (!L.portrait) {
      const bx = btn.offsetLeft;
      const by = btn.offsetTop;
      const right = bx > frame.clientWidth * 0.6;
      card.style.left = `${right ? bx - 340 : bx + 40}px`;
      card.style.top = `${Math.min(Math.max(by - 60, 90), frame.clientHeight - 260)}px`;
    } else {
      card.style.left = '';
      card.style.top = '';
    }
    $<HTMLButtonElement>(card, '.dish-card__close').focus();
    if (motion === 'full') gsap.fromTo(card, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35, ease: 'enter' });
  };
  $(card, '.dish-card__close').addEventListener('click', close);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  document.addEventListener('pointerdown', (e) => {
    const tg = e.target as Element;
    if (!card.hidden && !card.contains(tg) && !tg.closest('.hotspot')) close();
  });

  for (const id of ids) {
    const p = L.places.find((x) => x.id === id)!;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot';
    btn.dataset.dish = id;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `<span class="hotspot__ring" aria-hidden="true"></span><span class="hotspot__name"></span>`;
    const label = () => {
      const name = t(`c5.dishes.${id}.name`);
      $(btn, '.hotspot__name').textContent = name;
    };
    label();
    onLangChange(() => {
      label();
      close();
    });
    btn.style.left = `${L.W / 2 + L.cx + p.x}px`;
    btn.style.top = `${L.H / 2 + L.cy + p.y}px`;
    btn.style.setProperty('--r', `${Math.max(22, p.r * 0.8)}px`);
    btn.addEventListener('click', () => open(btn, id));
    layer.append(btn);
  }
  return {
    setActive(on: boolean) {
      layer.classList.toggle('is-active', on);
      if (!on) close();
    },
  };
}

/* ---------------- Chapter ---------------- */

export const c45: Chapter = {
  id: 'c4',
  pinTarget: '.pour-table',
  pinVh: 320,
  staticAt: 1,
  setup() {
    const frame = document.querySelector<HTMLElement>('.pour-table__frame')!;
    const c4 = document.getElementById('c4')!;
    const c5 = document.getElementById('c5')!;
    const copy = {
      c4: [...c4.querySelectorAll<HTMLElement>('.chapter__copy > *')],
      c5top: [...c5.querySelectorAll<HTMLElement>('.chapter__copy > .label:not(.c5-hint), .chapter__copy > .display:not(.c5-closing)')],
      hint: c5.querySelector<HTMLElement>('.c5-hint'),
      closing: c5.querySelector<HTMLElement>('.c5-closing'),
    };

    if (motion === 'static') {
      // Reduced motion: two still frames in reading order. Mid-pour for C4, the full table for C5.
      for (const [sec, at] of [
        [c4, 0.7 / TOTAL],
        [c5, 1],
      ] as const) {
        const stage = $(sec, '.chapter__stage');
        const W = stage.clientWidth || window.innerWidth;
        const H = Math.min(stage.clientHeight || window.innerHeight, window.innerHeight * 1.2);
        const L = layout(W, H);
        const root = svg(sceneMarkup(L));
        stage.prepend(root);
        const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
        buildTimeline(tl, root, L, { c4: [], c5top: [], hint: null, closing: null }, { cool: null, warm: null });
        tl.progress(at);
      }
      return {};
    }

    const stage = $(frame, '.pour-table__stage');
    const layer = $(frame, '.hotspots');
    const grade = { cool: frame.querySelector<HTMLElement>('.grade--cool'), warm: frame.querySelector<HTMLElement>('.grade--warm') };
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    let root: SVGSVGElement | null = null;
    let steam: GSAPTimeline | null = null;
    let hotspots: { setActive: (on: boolean) => void } | null = null;
    let size = { w: 0, h: 0 };
    let lastP = 0;

    const build = () => {
      const W = frame.clientWidth;
      const H = frame.clientHeight;
      size = { w: W, h: H };
      const keep = tl.progress();
      tl.clear();
      steam?.kill();
      root?.remove();
      const L = layout(W, H);
      root = svg(sceneMarkup(L));
      stage.append(root);
      buildTimeline(tl, root, L, copy, grade);
      steam = steamLoop(root);
      hotspots = mountHotspots(layer, L, frame);
      tl.progress(keep);
      update(lastP);
    };

    let ambient: 'murmur' | null = null;
    const update = (p: number) => {
      lastP = p;
      const tt = p * TOTAL;
      const onTable = tt > CUT_END + 0.1;
      if (steam) onTable ? steam.play() : steam.pause();
      hotspots?.setActive(tt >= HOTSPOTS_AT);
      const want = tt > CUT + 0.3 ? 'murmur' : null;
      if (want !== ambient) {
        ambient = want;
        setAmbience(want);
      }
    };

    build();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = window.setTimeout(() => {
        const dw = Math.abs(frame.clientWidth - size.w);
        const dh = Math.abs(frame.clientHeight - size.h);
        // Ignore the iOS address bar; rebuild only for real size changes.
        if (dw > 2 || dh > size.h * 0.15) build();
      }, 200);
    });

    return {
      timeline: tl,
      onProgress: update,
    };
  },
};

export { env };
