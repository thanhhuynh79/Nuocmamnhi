import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { env, motion } from './env';

gsap.registerPlugin(ScrollTrigger, CustomEase);
// The two eases of the motion system (tokens.css --ease-out / --ease-inout), usable as ease: 'enter' | 'move'.
CustomEase.create('enter', '.22,1,.36,1');
CustomEase.create('move', '.65,0,.35,1');

let lenis: Lenis | null = null;

/**
 * Smooth scroll on desktop only (Lenis). Touch devices keep native scroll: it is what iOS users expect
 * and it is the only way to get reliable momentum on old iOS Safari.
 */
export function initScroll(): void {
  ScrollTrigger.config({ ignoreMobileResize: true }); // iOS address bar must not re-layout pins
  gsap.defaults({ ease: 'power2.out' });

  if (motion === 'full' && !env.touch) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis?.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add('lenis');
  }

  // In-page links go through Lenis when present, and always move focus for keyboard users.
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href')!.slice(1);
    const target = id ? document.getElementById(id) : document.body;
    if (!target) return;
    e.preventDefault();
    scrollToEl(target);
    history.replaceState(null, '', id ? `#${id}` : location.pathname + location.search);
  });
}

export function scrollToEl(target: HTMLElement): void {
  const focus = () => {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.4, onComplete: focus });
  } else {
    target.scrollIntoView({ behavior: motion === 'full' ? 'smooth' : 'auto' });
    focus();
  }
}

export function lockScroll(locked: boolean): void {
  document.documentElement.classList.toggle('scroll-locked', locked);
  if (lenis) (locked ? lenis.stop() : lenis.start());
}

/** Calls back with whole-page progress 0..1. */
export function onPageProgress(cb: (p: number) => void): void {
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => cb(self.progress) });
}

/** Pin length in px from viewport heights; shorter on mobile per brief. */
export function vhToPx(vh: number): number {
  const factor = env.isMobile() ? 0.75 : 1;
  return (window.innerHeight * vh * factor) / 100;
}

export { gsap, ScrollTrigger };
