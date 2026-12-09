import { motion } from './env';
import { gsap, lockScroll } from './scroll';

/**
 * C0 "Đang ủ…". A drop forms while real preload work runs, then falls, ripples, and the wordmark rises.
 * Minimum 1.2 s on screen so it never flashes; hard cap so a slow network never traps the visitor.
 */
const MIN_MS = 1200;
const MAX_WAIT_MS = 4500;

export interface PreloadTask {
  weight: number;
  run: (onProgress: (p: number) => void) => Promise<unknown>;
}

export async function runLoader(tasks: PreloadTask[]): Promise<void> {
  const el = document.querySelector<HTMLElement>('.loader');
  if (!el) return;
  const t0 = performance.now();
  const bar = el.querySelector<HTMLElement>('.loader__bar i')!;
  const drop = el.querySelector<SVGElement>('.loader__drop')!;
  const ripples = el.querySelectorAll<SVGElement>('.loader__ripple ellipse');
  const mark = el.querySelector<HTMLElement>('.loader__mark')!;
  const text = el.querySelector<HTMLElement>('.loader__text')!;
  lockScroll(true);
  el.classList.add('is-running');

  // Real progress, weighted. The bar eases toward the value, never jumps.
  const total = tasks.reduce((s, t) => s + t.weight, 0) || 1;
  const parts = tasks.map(() => 0);
  const setBar = gsap.quickTo(bar, 'scaleX', { duration: 0.35, ease: 'power2.out' });
  const update = () => setBar(parts.reduce((s, v, i) => s + v * tasks[i].weight, 0) / total);
  setBar(0);

  const full = motion === 'full';
  // Phase 1: the drop forms at the top and hangs, swelling slightly.
  const form = gsap.timeline();
  if (full) {
    form
      .fromTo(drop, { scale: 0, transformOrigin: '50% 0%' }, { scale: 1, duration: 0.7, ease: 'power3.out' })
      .to(drop, { scaleY: 1.08, scaleX: 0.96, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  } else {
    gsap.set(drop, { autoAlpha: 0 });
  }

  const work = Promise.all(
    tasks.map((t, i) =>
      t
        .run((p) => {
          parts[i] = Math.max(parts[i], Math.min(1, p));
          update();
        })
        .catch(() => undefined)
        .then(() => {
          parts[i] = 1;
          update();
        }),
    ),
  );
  const minDelay = full ? 500 : 250;
  await Promise.race([Promise.all([work, wait(minDelay)]), wait(MAX_WAIT_MS)]);
  parts.fill(1);
  update();
  form.kill();

  // Phase 2: fall, ripple, wordmark, fade out.
  await new Promise<void>((resolve) => {
    const tl = gsap.timeline({ onComplete: resolve });
    if (full) {
      const fallTo = el.clientHeight * 0.5 - drop.getBoundingClientRect().bottom + 8;
      tl.to(drop, { scaleX: 0.9, scaleY: 1.15, duration: 0.12, ease: 'power1.in' })
        .to(drop, { y: fallTo, scaleX: 0.8, scaleY: 1.25, duration: 0.42, ease: 'power3.in' })
        .set(drop, { autoAlpha: 0 })
        .fromTo(
          ripples,
          { scale: 0.1, autoAlpha: 0.9, transformOrigin: '50% 50%' },
          { scale: 1, autoAlpha: 0, duration: 0.9, ease: 'enter', stagger: 0.1 },
        )
        .fromTo(mark, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'expo.out' }, '<0.05')
        .to(text, { autoAlpha: 0, duration: 0.3 }, '<');
    } else {
      tl.to(mark, { autoAlpha: 1, duration: 0.2 });
    }
    // The curtain lifts while the ripple is still spreading. Never leave before MIN_MS total.
    const overlap = full ? 0.55 : 0;
    const fade = 0.5;
    const start = Math.max(0, tl.duration() - overlap);
    const endsAt = performance.now() - t0 + (start + fade) * 1000;
    const extra = Math.max(0, (MIN_MS - endsAt) / 1000);
    tl.to(el, { autoAlpha: 0, duration: fade, ease: 'move' }, start + extra);
  });

  el.remove();
  lockScroll(false);
  document.documentElement.classList.add('is-loaded');
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
