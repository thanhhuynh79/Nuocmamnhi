import { $ } from '../engine/dom';
import { gsap } from '../engine/scroll';
import type { Chapter } from './types';

/**
 * C6 Làng chài. From the table, the camera passes out through the window to dawn on the beach:
 * basket boats pulled up on the sand. The photographs follow below the pinned scene.
 */
export const c6: Chapter = {
  id: 'c6',
  pinTarget: '#c6 .c6-track',
  pinVh: 120,
  staticAt: 1,
  setup(section) {
    const stage = $(section, '.chapter__stage');
    const photo = $(stage, '.c6-photo');
    const img = $<HTMLImageElement>(photo, 'img');
    img.loading = 'eager';
    const win = document.createElement('div');
    win.className = 'village-window';
    win.setAttribute('aria-hidden', 'true');
    win.innerHTML = '<div class="village-window__opening"><i></i><i></i></div>';
    stage.append(win);
    const copy = section.querySelector<HTMLElement>('.chapter__copy')!;
    const [label, title, founder, honesty, pin] = [...copy.children] as HTMLElement[];

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    // Out through the window.
    tl.fromTo(win, { scale: 1, opacity: 1 }, { scale: 5.5, duration: 0.42, ease: 'power2.in' }, 0)
      .to(win, { opacity: 0, duration: 0.1 }, 0.32)
      // The beach comes forward slowly, light rising.
      .fromTo(img, { scale: 1.35, transformOrigin: '50% 70%' }, { scale: 1.04, duration: 1 }, 0)
      .fromTo(photo, { filter: 'brightness(0.6)' }, { filter: 'brightness(1)', duration: 0.6 }, 0)
      .fromTo([label, title], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.12, stagger: 0.04, ease: 'enter' }, 0.18)
      .fromTo(founder, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.14, ease: 'enter' }, 0.4)
      .fromTo(honesty, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.12, ease: 'enter' }, 0.62)
      .fromTo(pin, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.76)
      .set({}, {}, 1);

    return { timeline: tl };
  },
};
