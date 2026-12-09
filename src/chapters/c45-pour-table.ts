import { $ } from '../engine/dom';
import { env, motion } from '../engine/env';
import { onLangChange, t } from '../engine/i18n';
import { playCue, setAmbience } from '../engine/audio';
import { gsap } from '../engine/scroll';
import { type DishId, photoImg, photos, tableDishes } from '../content/photos';
import type { Chapter } from './types';

/**
 * C4 Rót → C5 Mâm cơm, one pinned stage (120 vh + 200 vh). Photographs only.
 *
 * The match cut: a close-up of a real chén of nước mắm. The camera pulls back and the chén shrinks to its
 * place in the middle of the family table, while the table opens around it in a widening ring. The same
 * bowl is set into the table photo, so the hand-over is exact.
 *
 * Timeline units = viewport heights / 100 (total 3.2).
 */
const TOTAL = 3.2;
const CUT = 1.0; // cut starts
const CUT_END = 1.5;
const HOTSPOTS_AT = 2.3;
/** The sauce in the close-up photo ("nuoc-cham", 1024×686): centre, radius (x) and ry/rx of its ellipse. */
const BOWL = { x: 541 / 1024, y: 350 / 686, r: 419 / 1024, k: 236 / 419 };
/** On the table (scripts/composite-table.mjs): liquid radius 46, rim 55, ry/rx 0.65. */
const TABLE = { liquid: 46 / 55, k: 0.65 };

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
  // During the pour the bowl fills the frame, a little right of centre on desktop (headline on the left).
  const closeR = portrait ? W * 0.62 : Math.min(H * 0.48, W * 0.3);
  const pour = portrait ? { x: W / 2, y: H * 0.42 } : { x: W * 0.64, y: H * 0.5 };
  return { W, H, portrait, photo: { left, top, w: pw, h: phh }, chenX, chenY, chenR, closeR, pour };
}

type Layout = ReturnType<typeof layout>;

/** The close-up chén. Sized so that at scale 1 its bowl matches the chén on the table exactly. */
function bowlMarkup(L: Layout): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'pt-bowl';
  const iw = (L.chenR * TABLE.liquid) / BOWL.r;
  const ih = (iw * photos['nuoc-cham'].h) / photos['nuoc-cham'].w;
  const left = L.chenX - BOWL.x * iw;
  const top = L.chenY - BOWL.y * ih;
  const cx = BOWL.x * iw;
  const cy = BOWL.y * ih;
  wrap.innerHTML = `<div class="pt-bowl__img" style="left:${left}px;top:${top}px;width:${iw}px;height:${ih}px;--cx:${cx}px;--cy:${cy}px;--r:${L.chenR * TABLE.liquid}px">${photoImg('nuoc-cham', `${Math.round(L.closeR / BOWL.r)}px`)}<i class="pt-bowl__ripple"></i><i class="pt-bowl__ripple"></i></div>`;
  return wrap;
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
  bowl: HTMLElement,
  photo: HTMLElement,
  L: Layout,
  copy: { c4: HTMLElement[]; c5top: HTMLElement[]; hint: HTMLElement | null; closing: HTMLElement | null; print: HTMLElement | null },
  grade: { cool: HTMLElement | null; warm: HTMLElement | null },
) {
  const bimg = $<HTMLElement>(bowl, '.pt-bowl__img');
  const ripples = [...bowl.querySelectorAll<HTMLElement>('.pt-bowl__ripple')];
  const img = $<HTMLElement>(photo, '.pt-photo__img');
  const reach = Math.hypot(L.W, L.H) * 1.1;
  const liquidR = L.chenR * TABLE.liquid;
  const K = L.closeR / liquidR;
  // Cropped to the rim from the start: a clean white chén on the dark stage, no photo edges.
  const crop = { rx: liquidR * 1.14, ry: liquidR * 1.2 * BOWL.k }; // the source photo clips the right rim at 1.18
  const origin = `${BOWL.x * 100}% ${BOWL.y * 100}%`;
  gsap.set(bimg, { transformOrigin: origin, x: L.pour.x - L.chenX, y: L.pour.y - L.chenY, scale: K * 0.92 });
  const chenOnPhoto = { x: L.chenX - L.photo.left, y: L.chenY - L.photo.top };
  gsap.set(img, { scale: 1.12, transformOrigin: `${chenOnPhoto.x}px ${chenOnPhoto.y}px` });

  // The table is revealed through a ring that opens from the chén, in screen space.
  const ring = { rx: 0, ry: 0 };
  const sync = () => {
    const v = ring.rx > 0 ? `ellipse(${ring.rx.toFixed(1)}px ${ring.ry.toFixed(1)}px at ${L.chenX.toFixed(1)}px ${L.chenY.toFixed(1)}px)` : 'ellipse(0px 0px at 50% 50%)';
    photo.style.clipPath = v;
    photo.style.setProperty('-webkit-clip-path', v);
    // The close-up is cropped down to the chén (rim included) as the camera pulls back.
    const c = `ellipse(${crop.rx.toFixed(1)}px ${crop.ry.toFixed(1)}px at ${BOWL.x * 100}% ${BOWL.y * 100}%)`;
    bimg.style.clipPath = c;
    bimg.style.setProperty('-webkit-clip-path', c);
  };
  tl.eventCallback('onUpdate', sync);

  // C4: the close-up. A slow push; drops land and ripple across the surface.
  tl.addLabel('pour', 0)
    .fromTo(copy.c4, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.12, stagger: 0.04, ease: 'enter' }, 0.02)
    .fromTo(bowl, { opacity: 0 }, { opacity: 1, duration: 0.16 }, 0)
    .to(bimg, { scale: K, duration: CUT, ease: 'none' }, 0);
  ripples.forEach((r, i) => {
    tl.fromTo(r, { scale: 0.1, opacity: 0.8 }, { scale: 1, opacity: 0, duration: 0.24, ease: 'enter' }, 0.3 + i * 0.16);
  });
  tl.call(() => { if (tl.scrollTrigger?.direction !== -1) playCue('plink'); }, undefined, 0.3)
    .to(copy.c4, { opacity: 0, y: -16, duration: 0.1, stagger: 0.02 }, 0.86);

  // THE CUT. The camera pulls back: the chén shrinks to its place on the table, which opens around it.
  const D = CUT_END - CUT;
  tl.addLabel('cut', CUT)
    .to(bimg, { x: 0, y: 0, scale: 1, scaleY: TABLE.k / BOWL.k, duration: D, ease: 'move' }, CUT)
    .fromTo(ring, { rx: L.chenR * 1.02, ry: L.chenR * TABLE.k }, { rx: reach, ry: reach, duration: D, ease: 'power2.in' }, CUT + 0.08)
    .to(bowl, { opacity: 0, duration: 0.12 }, CUT_END - 0.06)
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
      // Reduced motion: still photographs in reading order. The chén for C4, the real table for C5.
      $(c4, '.chapter__stage').innerHTML = `${photoImg('nuoc-cham', '100vw', 'still-photo')}<span class="photo-note label">${t('photo.illustrative')}</span>`;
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
    let bowl: HTMLElement | null = null;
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
      bowl?.remove();
      photo?.remove();
      const L = layout(W, H);
      photo = photoMarkup(L);
      bowl = bowlMarkup(L);
      stage.append(photo, bowl);
      buildTimeline(tl, bowl, photo, L, copy, grade);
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
