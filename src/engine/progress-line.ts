import { gsap, onPageProgress } from './scroll';

/** Thin vertical "liquid level" on the right edge. Fill rises from the bottom with scroll progress. */
export function initProgressLine(): void {
  const el = document.querySelector<HTMLElement>('.level');
  const fill = el?.querySelector<HTMLElement>('.level__fill');
  const meniscus = el?.querySelector<HTMLElement>('.level__meniscus');
  if (!el || !fill || !meniscus) return;
  const setScale = gsap.quickSetter(fill, 'scaleY');
  const setY = gsap.quickSetter(meniscus, 'y', 'px');
  let h = el.clientHeight;
  window.addEventListener('resize', () => (h = el.clientHeight), { passive: true });
  onPageProgress((p) => {
    setScale(p);
    setY(-p * h);
  });
}
