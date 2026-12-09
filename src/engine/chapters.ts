import type { Chapter, ChapterScene } from '../chapters/types';
import { motion } from './env';
import { ScrollTrigger, vhToPx } from './scroll';

/** Mounts chapters: pinned + scrubbed in full motion, static otherwise. Lazy hooks by proximity. */
export function mountChapters(chapters: Chapter[]): void {
  for (const ch of chapters) {
    const section = document.getElementById(ch.id);
    if (!section) continue;

    if (motion === 'static') {
      ch.setupStatic?.(section);
      continue;
    }

    const scene: ChapterScene = ch.setup(section);
    if (ch.pinVh > 0) {
      section.classList.add('is-pinned');
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${vhToPx(ch.pinVh)}`,
        pin: true,
        pinSpacing: true,
        scrub: true,
        animation: scene.timeline,
        invalidateOnRefresh: true,
        onUpdate: (self) => scene.onProgress?.(self.progress),
        onRefresh: (self) => scene.onProgress?.(self.progress),
      });
    }

    // Proximity: near = within 2 viewports, far = beyond 4.
    if (scene.onNear || scene.onFar) {
      ScrollTrigger.create({
        trigger: section,
        start: () => `top bottom+=${window.innerHeight * 2}`,
        end: () => `bottom top-=${window.innerHeight * 2}`,
        onToggle: (self) => (self.isActive ? scene.onNear?.() : undefined),
      });
      ScrollTrigger.create({
        trigger: section,
        start: () => `top bottom+=${window.innerHeight * 4}`,
        end: () => `bottom top-=${window.innerHeight * 4}`,
        onToggle: (self) => (!self.isActive ? scene.onFar?.() : undefined),
      });
    }
  }
}
