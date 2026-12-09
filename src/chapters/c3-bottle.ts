import { $, svg } from '../engine/dom';
import { env, motion } from '../engine/env';
import { gsap } from '../engine/scroll';
import { BOTTLE, bottleMarkup } from './bottle-art';
import type { Chapter } from './types';

/**
 * C3 Vào chai. A stream fills the bottle; the level is scrubbed by scroll; the label is revealed by a mask.
 * The bottle stays the hero with gentle parallax (pointer on desktop; gyroscope only where no permission
 * prompt is needed, so we never ask).
 */
export const c3: Chapter = {
  id: 'c3',
  pinVh: 120,
  staticAt: 1,
  setup(section) {
    const stage = $(section, '.chapter__stage');
    const wrap = document.createElement('div');
    wrap.className = 'bottle-wrap';
    const glow = document.createElement('div');
    glow.className = 'bottle-glow';
    wrap.append(glow, svg(`<svg class="bottle" viewBox="-10 0 220 450" aria-hidden="true" focusable="false">${bottleMarkup({ id: 'c3b' })}</svg>`));
    stage.prepend(wrap);

    const stream = $<SVGRectElement>(wrap, '.b-stream');
    const liquid = $<SVGGElement>(wrap, '.b-liquid');
    const labelClip = $<SVGRectElement>(wrap, '.b-label-clip');
    const [label, title, chips, explainer] = ['.label', '.display', '.chips', '.sub'].map((s) => $(section, `.chapter__copy > ${s}`));
    const chipItems = [...chips.children];

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.fromTo(wrap, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'enter' }, 0)
      .fromTo([label, title], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.1, stagger: 0.03, ease: 'enter' }, 0.04)
      // Stream arrives from above, the level rises (fast at first, slower near the shoulder), then the stream lets go.
      .fromTo(stream, { scaleY: 0 }, { scaleY: 1, duration: 0.08, ease: 'power2.in' }, 0.08)
      .fromTo(liquid, { y: BOTTLE.liquidEmpty }, { y: BOTTLE.liquidFull, duration: 0.48, ease: 'power1.out' }, 0.14)
      .to(stream, { y: 1240, duration: 0.08, ease: 'power2.in' }, 0.58)
      // Label reveal, top to bottom.
      .fromTo(labelClip, { attr: { height: 0 } }, { attr: { height: 150 }, duration: 0.14, ease: 'move' }, 0.62)
      .fromTo(chipItems, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.08, stagger: 0.03, ease: 'enter' }, 0.7)
      .fromTo(explainer, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.84)
      .to({}, { duration: 0.08 });

    if (motion === 'full') parallax(wrap);
    return { timeline: tl };
  },
};

function parallax(target: HTMLElement): void {
  const inner = target.querySelector<SVGSVGElement>('.bottle')!;
  const toX = gsap.quickTo(inner, 'x', { duration: 1.1, ease: 'power3.out' });
  const toY = gsap.quickTo(inner, 'y', { duration: 1.1, ease: 'power3.out' });
  const toR = gsap.quickTo(inner, 'rotation', { duration: 1.4, ease: 'power3.out' });
  if (!env.touch) {
    window.addEventListener(
      'pointermove',
      (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        toX(nx * 18);
        toY(ny * 10);
        toR(nx * 2);
      },
      { passive: true },
    );
    return;
  }
  // Gyroscope only where the browser grants it without a prompt (Android). iOS 13+ needs a permission
  // dialog; the brief says only if granted, and we do not interrupt the story to ask.
  const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (!DOE || typeof DOE.requestPermission === 'function') return;
  window.addEventListener(
    'deviceorientation',
    (e) => {
      if (e.gamma == null || e.beta == null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      toX(nx * 10);
      toY(ny * 6);
      toR(nx * 1.5);
    },
    { passive: true },
  );
}
