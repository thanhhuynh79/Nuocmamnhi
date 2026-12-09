import { $, svg } from '../engine/dom';
import { motion } from '../engine/env';
import { Particles } from '../engine/particles';
import { gsap } from '../engine/scroll';
import { mountSequence, playSequences } from '../engine/sequences';
import type { SequencePlayer } from '../engine/sequence-player';
import type { Chapter } from './types';

/**
 * C1 Trong thùng. A slow push into the mouth of a dark barrel; amber light breathes from inside,
 * salt particles drift, the month counter ticks 01 → 11. Real footage (slot `barrel`) replaces the
 * drawn barrel automatically.
 */
let player: SequencePlayer | null = null;
let stillShown = false;
const STILL = 0.85;

function still(p: SequencePlayer | null): Promise<void> {
  if (!p || stillShown) return Promise.resolve();
  stillShown = true;
  return p.showStill(STILL);
}

function ensurePlayer(section: HTMLElement): SequencePlayer | null {
  if (!player) player = mountSequence($(section, '.chapter__stage'), 'barrel', 'barrel');
  return player;
}

function setDigits(el: HTMLElement | null, n: number): void {
  if (!el) return;
  const s = String(n).padStart(2, '0');
  const cells = el.children;
  for (let i = 0; i < cells.length; i++) if (cells[i].textContent !== s[i]) cells[i].textContent = s[i];
}

function barrelSvg(): SVGSVGElement {
  const cx = 500;
  const cy = 470;
  const staves = Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return `<line x1="${cx + c * 272}" y1="${cy + s * 198}" x2="${cx + c * 336}" y2="${cy + s * 256}"/>`;
  }).join('');
  return svg(`
<svg class="scene scene--barrel" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="c1-room" cx="0.5" cy="0.47" r="0.7">
      <stop offset="0" stop-color="#2b1d12"/><stop offset="0.55" stop-color="#17110c"/><stop offset="1" stop-color="#0a0807"/>
    </radialGradient>
    <radialGradient id="c1-wood" cx="0.5" cy="0.45" r="0.55">
      <stop offset="0.72" stop-color="#3b2717"/><stop offset="0.9" stop-color="#271a10"/><stop offset="1" stop-color="#120c08"/>
    </radialGradient>
    <radialGradient id="c1-surface" cx="0.5" cy="0.42" r="0.6">
      <stop offset="0" stop-color="#e8a649"/><stop offset="0.35" stop-color="#b8681a"/><stop offset="0.75" stop-color="#5a2f0e"/><stop offset="1" stop-color="#1c0f06"/>
    </radialGradient>
    <radialGradient id="c1-glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#e8a649" stop-opacity="0.75"/><stop offset="0.45" stop-color="#c8791c" stop-opacity="0.28"/><stop offset="1" stop-color="#c8791c" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1000" height="1000" fill="url(#c1-room)"/>
  <g class="c1-barrel" style="transform-origin:${cx}px ${cy}px">
    <ellipse cx="${cx}" cy="${cy}" rx="350" ry="270" fill="url(#c1-wood)"/>
    <g stroke="#0d0907" stroke-width="2.5" stroke-opacity="0.75">${staves}</g>
    <ellipse cx="${cx}" cy="${cy}" rx="318" ry="242" fill="none" stroke="#14100d" stroke-width="16"/>
    <ellipse cx="${cx}" cy="${cy}" rx="318" ry="242" fill="none" stroke="#5a4636" stroke-width="1.5" stroke-opacity="0.5" transform="translate(0 -6)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="272" ry="198" fill="#0b0806"/>
    <ellipse class="c1-surface" cx="${cx}" cy="${cy + 10}" rx="250" ry="176" fill="url(#c1-surface)"/>
    <ellipse cx="${cx - 40}" cy="${cy - 40}" rx="90" ry="22" fill="#f4efe6" fill-opacity="0.06"/>
  </g>
  <ellipse class="c1-glow" cx="${cx}" cy="${cy}" rx="520" ry="400" fill="url(#c1-glow)"/>
</svg>`);
}

export const c1: Chapter = {
  id: 'c1',
  pinVh: 120,
  staticAt: 0.55,
  setup(section) {
    const stage = $(section, '.chapter__stage');
    const p = ensurePlayer(section);
    const month = section.querySelector<HTMLElement>('.month__num');

    let particles: Particles | null = null;
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    if (!p) {
      const scene = barrelSvg();
      stage.prepend(scene);
      particles = new Particles(stage, { seed: 11 });
      const barrel = $<SVGGElement>(scene, '.c1-barrel');
      const glow = $<SVGEllipseElement>(scene, '.c1-glow');
      // Camera push: slow at first, the mouth fills the frame by the end.
      tl.fromTo(barrel, { scale: 1 }, { scale: 3.6, ease: 'power1.in', duration: 1 }, 0)
        .fromTo(glow, { scale: 0.9, transformOrigin: '500px 470px' }, { scale: 2.6, ease: 'power1.in', duration: 1 }, 0)
        .fromTo(particles, { spread: 1, intensity: 0.45 }, { spread: 2.4, intensity: 0.9, duration: 1 }, 0);
      // Amber light breathes (ambient, independent of scroll).
      if (motion === 'full') gsap.to(glow, { opacity: 0.65, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
    // Copy drifts up a little: depth between type and barrel.
    tl.fromTo($(section, '.chapter__copy'), { y: 0 }, { y: -40, duration: 1 }, 0);
    if (!playSequences) void still(p);

    return {
      timeline: tl,
      onProgress(prog) {
        if (playSequences) p?.setProgress(prog);
        setDigits(month, 1 + Math.min(10, Math.floor(prog * 11)));
      },
      onNear: () => void (playSequences && p?.load()),
      onFar: () => p?.sleep(),
    };
  },
  setupStatic(section) {
    setDigits(section.querySelector('.month__num'), 11);
  },
  preload(section, onProgress) {
    const p = ensurePlayer(section);
    if (!p) return Promise.resolve();
    if (!playSequences) return still(p);
    p.onLoadProgress((l) => onProgress(Math.min(1, l * 16))); // first coarse pass = 1/16 of frames
    return p.load().then(() => p.setProgress(0));
  },
};
