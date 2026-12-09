import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { $, svg } from '../engine/dom';
import { gsap } from '../engine/scroll';
import { playCue } from '../engine/audio';
import type { Chapter } from './types';

gsap.registerPlugin(MorphSVGPlugin);

/**
 * C2 Giọt đầu tiên. Tilt down to the tap; one viscous drop swells, hangs, detaches with a small
 * overshoot and falls. The page then holds a beat. Shapes are local to the nozzle tip at (50, 0).
 */
const SHAPES = {
  bead: 'M50,0 C55,0 58,3 58,7 C58,11 54,14 50,14 C46,14 42,11 42,7 C42,3 45,0 50,0 Z',
  swell: 'M50,0 C60,2 66,13 66,24 C66,34 59,41 50,41 C41,41 34,34 34,24 C34,13 40,2 50,0 Z',
  hang: 'M50,0 C53,12 65,30 65,45 C65,55 58,62 50,62 C42,62 35,55 35,45 C35,30 47,12 50,0 Z',
  neck: 'M50,0 C51,22 64,44 64,58 C64,68 58,75 50,75 C42,75 36,68 36,58 C36,44 49,22 50,0 Z',
  fall: 'M50,34 C53,44 63,56 63,65 C63,73 57,79 50,79 C43,79 37,73 37,65 C37,56 47,44 50,34 Z',
  round: 'M50,46 C57,48 63,55 63,63 C63,72 57,78 50,78 C43,78 37,72 37,63 C37,55 43,48 50,46 Z',
};

function dropSvg(): SVGSVGElement {
  const staves = Array.from({ length: 22 }, (_, i) => `<rect x="${i * 46}" y="-200" width="44" height="520" fill="${i % 3 === 0 ? '#2e1f13' : i % 3 === 1 ? '#34241a' : '#2a1c11'}"/>`).join('');
  return svg(`
<svg class="scene scene--drop" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="c2-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b140f"/><stop offset="1" stop-color="#0c0a08"/></linearGradient>
    <linearGradient id="c2-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.6"/><stop offset="0.8" stop-color="#000" stop-opacity="0.1"/><stop offset="1" stop-color="#000" stop-opacity="0.75"/></linearGradient>
    <radialGradient id="c2-liquid" cx="0.42" cy="0.62" r="0.65">
      <stop offset="0" stop-color="#f2b860"/><stop offset="0.35" stop-color="#d0821f"/><stop offset="0.8" stop-color="#8a4610"/><stop offset="1" stop-color="#4a2206"/>
    </radialGradient>
    <linearGradient id="c2-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4dc" stop-opacity="0.9"/><stop offset="0.45" stop-color="#fff4dc" stop-opacity="0"/><stop offset="0.8" stop-color="#ffcf7a" stop-opacity="0.0"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0.7"/></linearGradient>
    <radialGradient id="c2-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#e8a649" stop-opacity="0.35"/><stop offset="1" stop-color="#e8a649" stop-opacity="0"/></radialGradient>
    <linearGradient id="c2-tap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1b10"/><stop offset="0.45" stop-color="#6b4a2e"/><stop offset="1" stop-color="#22160d"/></linearGradient>
  </defs>
  <rect width="1000" height="1000" fill="url(#c2-bg)"/>
  <g class="c2-rig">
    <g class="c2-barrel">
      <g>${staves}</g>
      <path d="M0 320 Q500 380 1000 320 L1000 -200 L0 -200 Z" fill="url(#c2-shade)"/>
      <path d="M0 250 Q500 300 1000 250" stroke="#100b08" stroke-width="18" fill="none"/>
      <path d="M0 320 Q500 380 1000 320" stroke="#0d0a08" stroke-width="6" fill="none"/>
      <rect x="474" y="232" width="52" height="66" fill="url(#c2-tap)"/>
      <rect x="468" y="226" width="64" height="12" fill="#3d2a1b"/>
      <path d="M487 296 L513 296 L511 330 Q500 336 489 330 Z" fill="url(#c2-tap)"/>
    </g>
    <ellipse class="c2-halo" cx="500" cy="420" rx="200" ry="200" fill="url(#c2-halo)"/>
    <g class="c2-drop" transform="translate(400 330) scale(2)">
      <g class="c2-drop-move">
        <path class="c2-shape" d="${SHAPES.bead}" fill="url(#c2-liquid)"/>
        <path class="c2-rim" d="${SHAPES.bead}" fill="none" stroke="url(#c2-rim)" stroke-width="0.9"/>
        <ellipse class="c2-spec" cx="45" cy="8" rx="2.4" ry="3.6" fill="#fff8ea" fill-opacity="0.85"/>
      </g>
      <circle class="c2-bead" cx="50" cy="2" r="0" fill="#c8791c"/>
    </g>
  </g>
</svg>`);
}

export const c2: Chapter = {
  id: 'c2',
  pinVh: 100,
  staticAt: 0.42, // reduced motion: the drop hanging, about to fall
  setup(section) {
    const stage = $(section, '.chapter__stage');
    const scene = dropSvg();
    stage.prepend(scene);
    const shape = $<SVGPathElement>(scene, '.c2-shape');
    const rim = $<SVGPathElement>(scene, '.c2-rim');
    const spec = $<SVGEllipseElement>(scene, '.c2-spec');
    const move = $<SVGGElement>(scene, '.c2-drop-move');
    const bead = $<SVGCircleElement>(scene, '.c2-bead');
    const halo = $<SVGEllipseElement>(scene, '.c2-halo');
    const barrel = $<SVGGElement>(scene, '.c2-barrel');
    const copy = [...section.querySelectorAll<HTMLElement>('.chapter__copy > *')];

    const morph = (to: string, d: number, at: number | string, ease = 'sine.inOut') => {
      tl.to(shape, { morphSVG: to, duration: d, ease }, at).to(rim, { morphSVG: to, duration: d, ease }, '<');
    };
    let fell = false;
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    // Tilt down: the barrel rises out of frame, we arrive at the tap.
    tl.fromTo(barrel, { y: 260 }, { y: 0, duration: 0.22, ease: 'power2.out' }, 0)
      .fromTo(halo, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.12);
    // Swell and hang: viscous, slow.
    morph(SHAPES.swell, 0.14, 0.2, 'power1.inOut');
    tl.to(spec, { attr: { cx: 43, cy: 20, ry: 5 }, duration: 0.14 }, '<');
    morph(SHAPES.hang, 0.1, '>');
    tl.to(spec, { attr: { cy: 38 }, duration: 0.1 }, '<');
    morph(SHAPES.neck, 0.06, '>', 'power2.in');
    tl.to(spec, { attr: { cy: 52 }, duration: 0.06 }, '<');
    // Detach: neck snaps, a bead stays on the nozzle, the drop overshoots round and settles.
    morph(SHAPES.fall, 0.03, '>', 'power3.out');
    tl.to(bead, { attr: { r: 3.2 }, duration: 0.03 }, '<')
      .to(spec, { attr: { cy: 56 }, duration: 0.03 }, '<')
      .call(() => {
        if (!fell) playCue('plink');
        fell = true;
      }, undefined, '<')
      .to(move, { scaleX: 1.06, scaleY: 0.94, transformOrigin: '50px 64px', duration: 0.03, ease: 'sine.out' }, '>')
      .to(move, { scaleX: 1, scaleY: 1, duration: 0.04, ease: 'back.out(3)' }, '>');
    morph(SHAPES.round, 0.05, '<');
    // Fall, accelerating, out of frame. The bead on the tap shrinks back.
    tl.to(move, { y: 420, duration: 0.16, ease: 'power2.in' }, '>')
      .to(bead, { attr: { r: 2.2 }, duration: 0.1 }, '<')
      .to(halo, { opacity: 0.35, duration: 0.16 }, '<');
    // Copy arrives with the detach; the timeline then holds a beat.
    tl.fromTo(copy, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.12, stagger: 0.04, ease: 'enter' }, 0.5);
    tl.to({}, { duration: 0.12 });
    return { timeline: tl, onProgress: (p) => p < 0.5 && (fell = false) };
  },
};
