import { $ } from '../engine/dom';
import { Particles } from '../engine/particles';
import { gsap } from '../engine/scroll';
import { mountSequence, playSequences } from '../engine/sequences';
import type { SequencePlayer } from '../engine/sequence-player';
import type { Chapter } from './types';

/**
 * C1 Trong thùng. A slow push down the aisle of a barrel house, salt drifting in the light, the month
 * counter ticks 01 → 11. Real footage (slot `barrel`) replaces the photograph automatically.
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
    const photo = section.querySelector<HTMLElement>('.c1-photo');
    if (!p && photo) {
      // The barrel house: a slow push down the aisle between the vats, salt drifting in the light.
      particles = new Particles(stage, { seed: 11 });
      tl.fromTo($(photo, 'img'), { scale: 1.02 }, { scale: 1.32, ease: 'power1.in', duration: 1, transformOrigin: '42% 48%' }, 0)
        .fromTo(photo, { filter: 'brightness(0.9)' }, { filter: 'brightness(0.55)', duration: 1 }, 0)
        .fromTo(particles, { spread: 1, intensity: 0.35 }, { spread: 2.2, intensity: 0.75, duration: 1 }, 0);
    } else photo?.remove();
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
