import type { Chapter, ChapterScene } from '../chapters/types';
import { motion } from './env';
import { ScrollTrigger, vhToPx } from './scroll';

/**
 * Mounts chapters.
 *  - Full motion: the pin track gets its height immediately (so every scroll position is final from
 *    the first frame), but each scene is only built when it comes within ~2 screens (main-thread budget).
 *  - Reduced motion: no pins; the scene is built lazily too and frozen at `staticAt`.
 */
export function mountChapters(chapters: Chapter[]): void {
  for (const ch of chapters) {
    const section = document.getElementById(ch.id);
    if (!section) continue;
    const track = (ch.pinTarget && document.querySelector<HTMLElement>(ch.pinTarget)) || section;

    if (motion === 'full' && (ch.pinVh > 0 || ch.pinPx)) {
      track.classList.add('is-pinned');
      const setPin = () => track.style.setProperty('--pin', `${Math.round(ch.pinPx ? ch.pinPx() : vhToPx(ch.pinVh))}px`);
      setPin();
      ScrollTrigger.addEventListener('refreshInit', setPin);
    }

    let built = false;
    const build = () => {
      if (built) return;
      built = true;
      const scene = ch.setup(section);
      if (motion === 'static') {
        const at = ch.staticAt ?? 1;
        scene.timeline?.progress(at).pause();
        scene.onProgress?.(at);
        scene.onNear?.();
        ch.setupStatic?.(section);
        return;
      }
      wire(track, ch, scene);
    };

    const first = chapters[0] === ch;
    if (first) build();
    else whenNear(track, build);
  }
}

function wire(track: HTMLElement, ch: Chapter, scene: ChapterScene): void {
  scene.timeline?.pause(0);
  if (ch.pinVh > 0 || ch.pinPx) {
    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      animation: scene.timeline,
      invalidateOnRefresh: true,
      onUpdate: (self) => scene.onProgress?.(self.progress),
      onRefresh: (self) => scene.onProgress?.(self.progress),
    });
    // Built mid-page (lazy): jump straight to the right state.
    scene.onProgress?.(st.progress);
  }
  if (scene.onNear) {
    ScrollTrigger.create({
      trigger: track,
      start: () => `top bottom+=${window.innerHeight * 2}`,
      end: () => `bottom top-=${window.innerHeight * 2}`,
      onToggle: (self) => self.isActive && scene.onNear?.(),
    });
  }
  if (scene.onFar) {
    ScrollTrigger.create({
      trigger: track,
      start: () => `top bottom+=${window.innerHeight * 4}`,
      end: () => `bottom top-=${window.innerHeight * 4}`,
      onToggle: (self) => !self.isActive && scene.onFar?.(),
    });
  }
}

/** Calls `fn` once, when `el` is within ~2 viewports (or right away without IntersectionObserver). */
function whenNear(el: Element, fn: () => void): void {
  if (typeof IntersectionObserver !== 'function') return fn();
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        // Yield so building never lands in the middle of a scroll frame.
        const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
        if (idle) idle(fn, { timeout: 120 });
        else setTimeout(fn, 0);
      }
    },
    { rootMargin: '200% 0px 200% 0px' },
  );
  io.observe(el);
}
