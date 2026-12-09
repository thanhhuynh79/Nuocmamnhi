import 'lenis/dist/lenis.css';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/chapters.css';
import { c1 } from './chapters/c1-barrel';
import { mountChapters } from './engine/chapters';
import { markEnv } from './engine/env';
import { initI18n } from './engine/i18n';
import { runLoader } from './engine/loader';
import { initProgressLine } from './engine/progress-line';
import { gsap, initScroll, ScrollTrigger } from './engine/scroll';
import { initUI } from './engine/ui';

const chapters = [c1];

async function boot(): Promise<void> {
  markEnv();
  initScroll();
  initUI();
  const i18n = initI18n();

  const c1el = document.getElementById('c1')!;
  await runLoader([
    { weight: 1, run: () => i18n },
    { weight: 1, run: () => document.fonts?.ready ?? Promise.resolve() },
    { weight: 3, run: (p) => c1.preload!(c1el, p) },
  ]);

  mountChapters(chapters);
  initProgressLine();
  initPersistentCta();
  // Fonts and pins can shift layout: measure once everything is in place.
  ScrollTrigger.refresh();
}

/** The quiet order button appears from Chapter 3 onward. */
function initPersistentCta(): void {
  const cta = document.querySelector<HTMLElement>('.cta-persistent');
  const c3 = document.getElementById('c3');
  if (!cta || !c3) return;
  ScrollTrigger.create({
    trigger: c3,
    start: 'top 60%',
    onEnter: () => cta.classList.add('is-visible'),
    onLeaveBack: () => cta.classList.remove('is-visible'),
  });
}

void boot();
export { gsap };
