import 'lenis/dist/lenis.css';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/chapters.css';
import { c1 } from './chapters/c1-barrel';
import { c2 } from './chapters/c2-drop';
import { c3 } from './chapters/c3-bottle';
import { c45 } from './chapters/c45-pour-table';
import { c6 } from './chapters/c6-village';
import { c7 } from './chapters/c7-process';
import { initShop } from './chapters/c8-shop';
import { initAudio, setAmbience, type Ambience } from './engine/audio';
import { mountChapters } from './engine/chapters';
import { markEnv } from './engine/env';
import { initI18n } from './engine/i18n';
import { runLoader } from './engine/loader';
import { initProgressLine } from './engine/progress-line';
import { gsap, initScroll, ScrollTrigger } from './engine/scroll';
import { initUI } from './engine/ui';

const chapters = [c1, c2, c3, c45, c6, c7];

async function boot(): Promise<void> {
  markEnv();
  initScroll();
  initUI();
  initAudio();
  const i18n = initI18n();

  const c1el = document.getElementById('c1')!;
  await runLoader([
    { weight: 1, run: () => i18n },
    { weight: 1, run: () => document.fonts?.ready ?? Promise.resolve() },
    { weight: 3, run: (p) => c1.preload!(c1el, p) },
  ]);

  mountChapters(chapters);
  initShop();
  initProgressLine();
  initPersistentCta();
  initAmbience({ c1: 'room' }); // C5's murmur is driven by the table timeline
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

/** Ambient sound follows the chapter on screen (only audible if the visitor turned sound on). */
function initAmbience(map: Record<string, Ambience>): void {
  for (const [id, name] of Object.entries(map)) {
    const elx = document.getElementById(id);
    if (!elx) continue;
    ScrollTrigger.create({
      trigger: elx.closest('.is-pinned') ?? elx,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => setAmbience(self.isActive ? name : null),
    });
  }
}

void boot();
export { gsap };
