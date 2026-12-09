import { $, seeded, svg, whileVisible } from '../engine/dom';
import { motion } from '../engine/env';
import { gsap } from '../engine/scroll';
import type { Chapter } from './types';

/**
 * C6 Làng chài Cửa Bé. From the table, the camera passes out through the window to dawn over the
 * village: hills, the river mouth, long boats and round basket boats, drying racks, barrels.
 * Layered parallax. The owner's photographs follow below the pinned scene.
 */
const GUARD = '<rect x="0" y="0" width="1600" height="1000" fill="none"/>';

function longBoat(x: number, y: number, s: number, flip = false): string {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
    <path d="M-120 0 Q-60 26 0 28 Q70 26 130 -6 L118 -2 Q60 14 0 14 Q-60 12 -112 -4 Z" fill="#1c262e"/>
    <path d="M-112 -4 Q-60 12 0 14 Q60 14 118 -2 L116 4 Q60 18 0 18 Q-60 16 -110 2 Z" fill="#3f6b6e"/>
    <rect x="-30" y="-26" width="46" height="22" fill="#2a2420"/>
    <rect x="-26" y="-22" width="14" height="8" fill="#d9a66a" fill-opacity="0.55"/>
    <line x1="40" y1="-4" x2="40" y2="-70" stroke="#1c1814" stroke-width="3"/>
    <path d="M40 -66 L80 -10" stroke="#1c1814" stroke-width="1.2"/>
  </g>`;
}

function basket(x: number, y: number, r: number): string {
  return `<g transform="translate(${x} ${y})">
    <ellipse rx="${r}" ry="${r * 0.36}" fill="#241a12"/>
    <ellipse rx="${r * 0.86}" ry="${r * 0.26}" cy="${-r * 0.06}" fill="#3a2a1b"/>
    <ellipse rx="${r}" ry="${r * 0.36}" fill="none" stroke="#5a4430" stroke-width="2"/>
    <path d="M${-r * 0.7} ${-r * 0.05} L${r * 0.7} ${-r * 0.05}" stroke="#14100c" stroke-width="2"/>
  </g>`;
}

function barrel(x: number, y: number, w: number, h: number): string {
  return `<g transform="translate(${x} ${y})">
    <path d="M${-w / 2} 0 Q${-w * 0.58} ${-h / 2} ${-w / 2} ${-h} L${w / 2} ${-h} Q${w * 0.58} ${-h / 2} ${w / 2} 0 Z" fill="#3b2818"/>
    ${[0.18, 0.5, 0.82].map((k) => `<path d="M${-w * 0.56} ${-h * k} Q0 ${-h * k + 6} ${w * 0.56} ${-h * k}" stroke="#16110c" stroke-width="5" fill="none"/>`).join('')}
    ${[-0.3, -0.1, 0.1, 0.3].map((k) => `<line x1="${w * k}" y1="0" x2="${w * k}" y2="${-h}" stroke="#2a1c11" stroke-width="1.5"/>`).join('')}
    <ellipse cy="${-h}" rx="${w / 2}" ry="${w * 0.12}" fill="#4a3322"/>
    <ellipse cy="${-h}" rx="${w / 2}" ry="${w * 0.12}" fill="none" stroke="#1a120c" stroke-width="3"/>
    <path d="M${-w * 0.25} ${-h * 0.5} Q${-w * 0.3} ${-h * 0.75} ${-w * 0.25} ${-h * 0.95}" stroke="#f2c27a" stroke-opacity="0.18" stroke-width="6" fill="none"/>
  </g>`;
}

function rack(x0: number, x1: number, y: number): string {
  const r = seeded(4);
  const fish = [];
  for (const yy of [y - 70, y - 46, y - 22]) {
    for (let x = x0 + 14; x < x1 - 10; x += 9 + r() * 4) fish.push(`<line x1="${x}" y1="${yy}" x2="${x + 1}" y2="${yy + 8 + r() * 5}" stroke="#c9b08a" stroke-opacity="0.75" stroke-width="2"/>`);
  }
  return `<g>
    ${[x0, (x0 + x1) / 2, x1].map((x) => `<line x1="${x}" y1="${y + 30}" x2="${x}" y2="${y - 92}" stroke="#1d1611" stroke-width="5"/>`).join('')}
    ${[y - 72, y - 48, y - 24].map((yy) => `<line x1="${x0 - 8}" y1="${yy}" x2="${x1 + 8}" y2="${yy}" stroke="#2a2017" stroke-width="3"/>`).join('')}
    ${fish.join('')}
  </g>`;
}

function villageSvg(): SVGSVGElement {
  const r = seeded(8);
  const reflection = Array.from({ length: 26 }, (_, i) => {
    const y = 612 + i * 9 + r() * 4;
    const w = 14 + (26 - i) * 0.8 + r() * 40;
    return `<rect x="${800 - w / 2 + (r() - 0.5) * 30}" y="${y}" width="${w}" height="2" fill="#f6cf8e" fill-opacity="${0.55 - i * 0.017}"/>`;
  }).join('');
  const birds = [
    [720, 430, 1],
    [752, 448, 0.8],
    [880, 410, 0.9],
  ]
    .map(([x, y, s]) => `<path d="M${x - 10 * s} ${y} Q${x - 4 * s} ${y - 6 * s} ${x} ${y} Q${x + 4 * s} ${y - 6 * s} ${x + 10 * s} ${y}" stroke="#2a2a2e" stroke-width="1.6" fill="none"/>`)
    .join('');
  return svg(`
<svg class="scene scene--village" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="v-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1d2630"/><stop offset="0.35" stop-color="#3e4350"/><stop offset="0.52" stop-color="#8a7266"/><stop offset="0.6" stop-color="#e3a86b"/>
    </linearGradient>
    <radialGradient id="v-sunglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd9a0" stop-opacity="0.85"/><stop offset="0.4" stop-color="#f0a866" stop-opacity="0.25"/><stop offset="1" stop-color="#f0a866" stop-opacity="0"/></radialGradient>
    <linearGradient id="v-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b7468"/><stop offset="0.25" stop-color="#4b4f57"/><stop offset="1" stop-color="#1f252b"/></linearGradient>
    <linearGradient id="v-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a2c"/><stop offset="1" stop-color="#1a140f"/></linearGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#v-sky)"/>
  <g class="v-sun">${GUARD}<circle cx="800" cy="600" r="320" fill="url(#v-sunglow)"/><circle cx="800" cy="600" r="40" fill="#fbe1b0"/></g>
  <g class="v-far">${GUARD}
    <path d="M0 560 L120 520 L260 540 L380 480 L520 520 L600 505 L700 540 L780 560 L1600 560 L1600 548 L1480 520 L1380 470 L1260 500 L1120 455 L1010 520 L900 548 Z" fill="#46495a" fill-opacity="0.8"/>
    <path d="M0 600 L0 560 L160 548 L300 572 L440 556 L560 590 L1600 600 Z" fill="#363944"/>
    <path d="M1040 600 L1120 560 L1240 570 L1340 540 L1460 566 L1600 552 L1600 600 Z" fill="#30333d"/>
    ${birds}
  </g>
  <g class="v-sea">${GUARD}
    <rect y="598" width="1600" height="402" fill="url(#v-sea)"/>
    <g class="v-reflect">${reflection}</g>
  </g>
  <g class="v-mid">${GUARD}
    ${longBoat(640, 700, 0.9)}
    ${longBoat(1000, 676, 0.55, true)}
    ${longBoat(330, 680, 0.5)}
    ${basket(880, 760, 34)}${basket(560, 790, 28)}${basket(1140, 790, 30)}${basket(760, 820, 24)}${basket(980, 840, 26)}
  </g>
  <g class="v-near">${GUARD}
    <path d="M0 880 Q400 850 800 868 Q1200 884 1600 860 L1600 1000 L0 1000 Z" fill="url(#v-sand)"/>
    ${rack(420, 760, 910)}
    <g>${[1290, 1360, 1430].map((x, i) => `<line x1="${x}" y1="${930}" x2="${x + (i - 1) * 6}" y2="${760}" stroke="#1d1611" stroke-width="4"/>`).join('')}
      <path d="M1290 770 Q1325 860 1360 776 Q1395 860 1430 770" stroke="#6b6658" stroke-opacity="0.6" stroke-width="1" fill="#4a473e" fill-opacity="0.35"/>
      ${Array.from({ length: 12 }, (_, i) => `<line x1="${1290 + i * 12}" y1="772" x2="${1292 + i * 12}" y2="${840 + Math.sin(i) * 10}" stroke="#6b6658" stroke-opacity="0.45" stroke-width="0.8"/>`).join('')}
    </g>
    ${barrel(960, 990, 120, 150)}${barrel(1090, 1000, 110, 136)}${barrel(1220, 980, 100, 120)}
  </g>
</svg>`);
}

export const c6: Chapter = {
  id: 'c6',
  pinTarget: '#c6 .c6-track',
  pinVh: 120,
  staticAt: 1,
  setup(section) {
    const stage = $(section, '.chapter__stage');
    const scene = villageSvg();
    const win = document.createElement('div');
    win.className = 'village-window';
    win.setAttribute('aria-hidden', 'true');
    win.innerHTML = '<div class="village-window__opening"><i></i><i></i></div>';
    stage.prepend(scene);
    stage.append(win);
    const q = (s: string) => $<SVGGElement>(scene, s);
    const copy = section.querySelector<HTMLElement>('.chapter__copy')!;
    const [label, title, founder, honesty, pin] = [...copy.children] as HTMLElement[];

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    // Out through the window.
    tl.fromTo(win, { scale: 1, opacity: 1 }, { scale: 5.5, duration: 0.42, ease: 'power2.in' }, 0)
      .to(win, { opacity: 0, duration: 0.1 }, 0.32)
      // Parallax: the nearer the layer, the further it travels.
      .fromTo(q('.v-far'), { scale: 1.08, transformOrigin: '50% 60%' }, { scale: 1, duration: 1 }, 0)
      .fromTo(q('.v-sea'), { scale: 1.15, transformOrigin: '50% 60%' }, { scale: 1, duration: 1 }, 0)
      .fromTo(q('.v-mid'), { scale: 1.3, y: 30, transformOrigin: '50% 70%' }, { scale: 1, y: 0, duration: 1 }, 0)
      .fromTo(q('.v-near'), { scale: 1.6, y: 120, transformOrigin: '50% 90%' }, { scale: 1, y: 0, duration: 1 }, 0)
      .fromTo(q('.v-sun'), { y: 50 }, { y: -30, duration: 1 }, 0)
      .fromTo([label, title], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.12, stagger: 0.04, ease: 'enter' }, 0.18)
      .fromTo(founder, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.14, ease: 'enter' }, 0.4)
      .fromTo(honesty, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.12, ease: 'enter' }, 0.62)
      .fromTo(pin, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.76)
      .set({}, {}, 1);

    if (motion === 'full') {
      // Light on the water shimmers.
      const shimmer = gsap.to(q('.v-reflect'), { x: 6, opacity: 0.8, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
      whileVisible(stage, () => shimmer.play(), () => shimmer.pause());
    }
    return { timeline: tl };
  },
};
