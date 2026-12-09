import { $, svg } from '../engine/dom';
import { env, motion } from '../engine/env';
import { onLangChange, t } from '../engine/i18n';
import { playCue, setAmbience } from '../engine/audio';
import { gsap } from '../engine/scroll';
import { BOTTLE, bottleMarkup } from './bottle-art';
import { defs } from './table-art';
import { type DishId, photoImg, photos, tableDishes } from '../content/photos';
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
const HOTSPOTS_AT = 2.3;
const K = 2.6; // close-up camera scale during the pour

/** Where the table photo sits in the frame, and where its chén lands on screen. */
function layout(W: number, H: number) {
  const portrait = H > W;
  const ph = photos.table;
  // Phones: the photo lives in the band between the headline and the closing line.
  const s = portrait ? Math.max(W / ph.w, (0.62 * H) / ph.h) : Math.max(W / ph.w, H / ph.h);
  const pw = ph.w * s;
  const phh = ph.h * s;
  // Desktop: the table sits right of centre so the headline on the left reads on dark wood/shadow.
  const left = portrait ? Math.min(0, Math.max(W - pw, W / 2 - 0.4 * pw)) : Math.max(W - pw, Math.min(W * 0.28, W * 0.68 - 0.47 * pw));
  const top = portrait ? (H - phh) / 2 + H * 0.03 : Math.min(0, Math.max(H - phh, H / 2 - 0.55 * phh));
  const chen = tableDishes.find((d) => d.id === 'chen')!;
  const chenX = left + chen.x * pw;
  const chenY = top + chen.y * phh;
  const chenR = chen.r * pw;
  // During the pour the camera sits a little right of centre (the headline is on the left).
  const pour = portrait ? { x: 0, y: H * 0.06 } : { x: Math.min(W * 0.15, W / 2 - chenR * K * 1.6), y: H * 0.02 };
  return { W, H, portrait, photo: { left, top, w: pw, h: phh }, chen: { x: chenX - W / 2, y: chenY - H / 2 }, chenR, pour };
}

type Layout = ReturnType<typeof layout>;

function sceneMarkup(L: Layout): string {
  const { W, H, chenR: R } = L;
  // Side-view bowl (pour). Rim at y=0, bowl body hangs below.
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
  const bottleScale = (R * 1.7) / BOTTLE.w;
  return `
<svg class="scene scene--pour" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" aria-hidden="true" focusable="false">
  <defs>${defs()}</defs>
  <g class="cam">
    <g class="cam-scale">
      <rect class="guard" x="-4000" y="-4000" width="8000" height="8000" fill="none"/>
      <ellipse class="p-ring" rx="0" ry="0" fill="none" stroke="#ffd58a" stroke-width="2" opacity="0"/>
      ${side}
      <g class="p-stream-wrap"><rect class="p-stream" x="${-R * 0.03}" y="${-R * 1.35}" width="${R * 0.06}" height="${R * 1.35}" fill="#d0821f"/></g>
      <g class="p-bottle-pivot">
        <rect class="guard" x="${-R * 6}" y="${-R * 6}" width="${R * 12}" height="${R * 12}" fill="none"/>
        <g class="p-bottle" transform="scale(${bottleScale}) translate(${-BOTTLE.mouth.x} ${-BOTTLE.mouth.y})">${bottleMarkup({ id: 'c4b', level: 0.72, label: true })}</g>
      </g>
    </g>
  </g>
</svg>`;
}

/** The table photograph (HTML, so it stays sharp and can be swapped by file drop). */
function photoMarkup(L: Layout): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'pt-photo';
  wrap.innerHTML = `<div class="pt-photo__img" style="left:${L.photo.left}px;top:${L.photo.top}px;width:${L.photo.w}px;height:${L.photo.h}px">${photoImg('table', `${Math.round(L.photo.w)}px`)}</div><span class="photo-note label" data-i18n="photo.illustrative">${t('photo.illustrative')}</span>`;
  return wrap;
}

function buildTimeline(
  tl: GSAPTimeline,
  root: SVGSVGElement,
  photo: HTMLElement,
  L: Layout,
  copy: { c4: HTMLElement[]; c5top: HTMLElement[]; hint: HTMLElement | null; closing: HTMLElement | null; print: HTMLElement | null },
  grade: { cool: HTMLElement | null; warm: HTMLElement | null },
) {
  const R = L.chenR;
  const q = <T extends Element = SVGElement>(s: string) => $<T>(root, s);
  const qa = (s: string) => [...root.querySelectorAll<SVGElement>(s)];
  const cam = q('.cam');
  const camScale = q('.cam-scale');
  const pivot = q('.p-bottle-pivot');
  const stream = q('.p-stream');
  const liquid = q('.p-liquid');
  const ripples = qa('.p-ripple');
  const rim = q('.p-rim');
  const inside = q('.p-inside');
  const bodies = q('.p-bodies');
  const ring = q('.p-ring');
  const bowl = q('.p-bowl');
  const img = $<HTMLElement>(photo, '.pt-photo__img');
  const reach = Math.hypot(L.W, L.H) * 1.1;

  // Pour geometry: the bottle pivots around its mouth, which hangs above and right of the bowl.
  const mouth = { x: R * 0.05, y: -R * 1.35 };
  gsap.set(cam, { x: L.pour.x, y: L.pour.y });
  gsap.set(pivot, { x: mouth.x, y: mouth.y, rotation: 70, transformOrigin: '50% 50%' });
  gsap.set(camScale, { scale: K, transformOrigin: '50% 50%' });
  gsap.set(stream, { scaleY: 0, transformOrigin: '50% 0%' });
  gsap.set(liquid, { scale: 0.25, transformOrigin: '50% 50%' });
  const chenOnPhoto = { x: L.W / 2 + L.chen.x - L.photo.left, y: L.H / 2 + L.chen.y - L.photo.top };
  gsap.set(img, { scale: 1.12, transformOrigin: `${chenOnPhoto.x}px ${chenOnPhoto.y}px` });

  // The photo is revealed through the ripple ring: the clip follows the ring in screen space.
  const sync = () => {
    const k = Number(gsap.getProperty(camScale, 'scale')) || 1;
    const cx = L.W / 2 + Number(gsap.getProperty(cam, 'x'));
    const cy = L.H / 2 + Number(gsap.getProperty(cam, 'y'));
    const rx = Number(ring.getAttribute('rx')) * k;
    const ry = Number(ring.getAttribute('ry')) * k;
    photo.style.clipPath = rx > 0 ? `ellipse(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` : 'ellipse(0px 0px at 50% 50%)';
    (photo.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = photo.style.clipPath;
  };
  tl.eventCallback('onUpdate', sync);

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

  // THE CUT. One ripple grows past the rim to fill the frame; the camera lifts to top-down and glides
  // to where the chén sits on the real table. The photo opens inside the ring.
  const D = CUT_END - CUT;
  tl.addLabel('cut', CUT)
    .set(ring, { opacity: 1 }, CUT)
    .fromTo(ring, { attr: { rx: R * 0.74, ry: R * 0.17 } }, { attr: { rx: reach, ry: reach }, duration: D, ease: 'power2.in' }, CUT)
    .to(ring, { opacity: 0, duration: 0.12 }, CUT_END - 0.1)
    .to(camScale, { scale: 1, duration: D, ease: 'move' }, CUT)
    .to(cam, { x: L.chen.x, y: L.chen.y, duration: D, ease: 'move' }, CUT)
    .to(rim, { attr: { ry: R }, duration: D, ease: 'move' }, CUT)
    .to(inside, { attr: { ry: R * 0.9 }, duration: D, ease: 'move' }, CUT)
    .to(liquid, { attr: { ry: R * 0.74 }, duration: D, ease: 'move' }, CUT)
    .to(bodies, { scaleY: 0.05, opacity: 0, transformOrigin: '50% 0%', duration: D * 0.7, ease: 'move' }, CUT)
    // Hand over to the real chén on the table, then retire the drawn bowl.
    .to(bowl, { opacity: 0, duration: 0.14 }, CUT_END - 0.1)
    // The camera keeps settling onto the table.
    .to(img, { scale: 1, duration: HOTSPOTS_AT - CUT, ease: 'power1.out' }, CUT);
  if (grade.cool) tl.fromTo(grade.cool, { opacity: 0 }, { opacity: 1, duration: 0.3 }, CUT + 0.2);

  // C5: the family table.
  tl.addLabel('table', CUT_END);
  copy.c5top.forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.14, ease: 'enter', immediateRender: true }, CUT_END + 0.05 + i * 0.05));
  tl.call(() => { if (tl.scrollTrigger?.direction !== -1) playCue('clink'); }, undefined, CUT_END + 0.3);
  if (grade.cool) tl.to(grade.cool, { opacity: 0, duration: 0.8 }, CUT_END + 0.2);
  if (grade.warm) tl.fromTo(grade.warm, { opacity: 0 }, { opacity: 1, duration: 0.9 }, CUT_END + 0.2);
  if (copy.hint) tl.fromTo(copy.hint, { opacity: 0 }, { opacity: 1, duration: 0.1 }, HOTSPOTS_AT);
  if (copy.print) tl.fromTo(copy.print, { opacity: 0, y: 60, rotation: -6 }, { opacity: 1, y: 0, rotation: -2.5, duration: 0.3, ease: 'enter' }, 2.55);
  if (copy.closing) tl.fromTo(copy.closing, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.16, ease: 'enter' }, 2.8);
  tl.set({}, {}, TOTAL); // fixed length: the last beat holds
}

/* ---------------- Hotspots and cards ---------------- */

function mountHotspots(layer: HTMLElement, L: Layout, frame: HTMLElement): { setActive: (on: boolean) => void } {
  layer.innerHTML = '';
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

  for (const p of tableDishes) {
    const id = p.id;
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
    const x = L.photo.left + p.x * L.photo.w;
    const y = L.photo.top + p.y * L.photo.h;
    // Dishes cropped out of the frame (phones) are still listed in the no-JS copy; skip their buttons.
    if (x < 24 || x > L.W - 24 || y < 24 || y > L.H - 24) continue;
    btn.style.left = `${x}px`;
    btn.style.top = `${y}px`;
    btn.style.setProperty('--r', `${Math.max(22, p.r * L.photo.w * 0.8)}px`);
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
    const print = document.createElement('figure');
    print.className = 'family-print';
    print.innerHTML = `${photoImg('family', '(min-width: 900px) 300px, 46vw')}<figcaption class="label" data-i18n="c5.printCaption">${t('c5.printCaption')}</figcaption>`;
    $<HTMLImageElement>(print, 'img').alt = t('c5.printAlt');
    onLangChange(() => {
      $<HTMLImageElement>(print, 'img').alt = t('c5.printAlt');
      $(print, 'figcaption').textContent = t('c5.printCaption');
    });
    const copy = {
      c4: [...c4.querySelectorAll<HTMLElement>('.chapter__copy > *')],
      c5top: [...c5.querySelectorAll<HTMLElement>('.chapter__copy > .label:not(.c5-hint), .chapter__copy > .display:not(.c5-closing)')],
      hint: c5.querySelector<HTMLElement>('.c5-hint'),
      closing: c5.querySelector<HTMLElement>('.c5-closing'),
      print,
    };

    if (motion === 'static') {
      // Reduced motion: still frames in reading order. Mid-pour for C4, the real table for C5.
      const s4 = $(c4, '.chapter__stage');
      const L4 = layout(s4.clientWidth || window.innerWidth, Math.min(s4.clientHeight || window.innerHeight, window.innerHeight));
      const root = svg(sceneMarkup(L4));
      s4.prepend(root);
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      buildTimeline(tl, root, document.createElement('div').appendChild(photoMarkup(L4)), L4, { c4: [], c5top: [], hint: null, closing: null, print: null }, { cool: null, warm: null });
      tl.progress(0.7 / TOTAL);
      const s5 = $(c5, '.chapter__stage');
      s5.innerHTML = `${photoImg('table', '100vw', 'still-photo')}<span class="photo-note label">${t('photo.illustrative')}</span>`;
      c5.querySelector('.chapter__copy')!.append(print);
      return {};
    }

    const stage = $(frame, '.pour-table__stage');
    const layer = $(frame, '.hotspots');
    frame.insertBefore(print, layer);
    const grade = { cool: frame.querySelector<HTMLElement>('.grade--cool'), warm: frame.querySelector<HTMLElement>('.grade--warm') };
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    let root: SVGSVGElement | null = null;
    let photo: HTMLElement | null = null;
    let hotspots: { setActive: (on: boolean) => void } | null = null;
    let size = { w: 0, h: 0 };
    let lastP = 0;

    const build = () => {
      const W = frame.clientWidth;
      const H = frame.clientHeight;
      size = { w: W, h: H };
      const keep = tl.progress();
      tl.clear();
      root?.remove();
      photo?.remove();
      const L = layout(W, H);
      photo = photoMarkup(L);
      root = svg(sceneMarkup(L));
      stage.append(photo, root);
      buildTimeline(tl, root, photo, L, copy, grade);
      hotspots = mountHotspots(layer, L, frame);
      tl.progress(keep);
      update(lastP);
    };

    let ambient: 'murmur' | null = null;
    const update = (p: number) => {
      lastP = p;
      const tt = p * TOTAL;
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
