import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { $, svg } from '../engine/dom';
import { gsap } from '../engine/scroll';
import type { Chapter } from './types';

gsap.registerPlugin(DrawSVGPlugin);

/**
 * C7 Từ biển đến chai. Five steps scroll sideways while the page scrolls down; each line icon draws
 * itself (stroke) as its step arrives.
 */
const ICONS: string[] = [
  // 1 anchovies + wave
  `<path d="M6 26 C16 16 34 16 46 24 L56 18 L54 28 L58 36 L46 30 C34 38 16 36 6 26 Z"/><circle cx="14" cy="25" r="1.4"/><path d="M22 24 C28 22 34 22 40 25"/>
   <path d="M10 46 C16 42 22 50 28 46 C34 42 40 50 46 46 C50 43 54 46 58 46"/><path d="M4 54 C10 50 16 58 22 54 C28 50 34 58 40 54"/>`,
  // 2 fish + salt mound
  `<path d="M8 50 C14 34 24 26 32 26 C40 26 50 34 56 50 Z"/><path d="M22 40 l3 -3 l3 3 l-3 3 Z"/><path d="M36 34 l3 -3 l3 3 l-3 3 Z"/><path d="M30 46 l3 -3 l3 3 l-3 3 Z"/>
   <path d="M10 16 C16 10 26 10 32 15 L38 11 L37 18 L39 24 L32 20 C26 25 16 24 10 16 Z"/><path d="M48 10 l2 4 M54 14 l-3 2 M46 20 l3 1"/>`,
  // 3 barrel with stone weights
  `<path d="M14 18 Q10 36 14 56 L50 56 Q54 36 50 18 Z"/><ellipse cx="32" cy="18" rx="18" ry="4"/><path d="M12 28 Q32 31 52 28"/><path d="M12 46 Q32 49 52 46"/>
   <path d="M24 14 Q24 8 30 8 Q36 8 36 13"/><path d="M34 12 Q36 6 42 8 Q46 10 44 15"/>`,
  // 4 tap + drop
  `<path d="M6 8 L6 30 L44 30 L44 8"/><path d="M6 20 L44 20"/><path d="M20 30 L20 38 L30 38 L30 34 L36 34 L36 42 L40 42"/>
   <path d="M38 48 C38 48 33 54 33 57 A5 5 0 0 0 43 57 C43 54 38 48 38 48 Z"/>`,
  // 5 bottle
  `<path d="M28 6 L36 6 L36 18 C36 22 44 24 44 32 L44 56 C44 58 42 60 40 60 L24 60 C22 60 20 58 20 56 L20 32 C20 24 28 22 28 18 Z"/><path d="M26 4 L38 4"/>
   <rect x="23" y="36" width="18" height="14"/><path d="M27 41 L37 41 M28 45 L36 45"/>`,
];

export const c7: Chapter = {
  id: 'c7',
  pinVh: 0,
  pinPx() {
    const track = document.querySelector<HTMLElement>('#c7 .steps');
    if (!track) return 0;
    return Math.max(0, track.scrollWidth - window.innerWidth + 32) * 1.1;
  },
  staticAt: 1,
  setup(section) {
    const track = $(section, '.steps');
    const items = [...track.children] as HTMLElement[];
    const paths: SVGElement[][] = [];
    items.forEach((li, i) => {
      const icon = svg(`<svg class="step-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[i] ?? ''}</g></svg>`);
      li.prepend(icon);
      paths.push([...icon.querySelectorAll<SVGElement>('path, circle, ellipse, rect')]);
    });
    const [label, title] = ['.label', '.display'].map((s) => $(section, `.chapter__copy > ${s}`));
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 32);

    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.fromTo([label, title], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.08, stagger: 0.03, ease: 'enter' }, 0)
      .fromTo(track, { x: 0 }, { x: () => -distance(), duration: 1 }, 0.04);
    items.forEach((li, i) => {
      const at = Math.max(0.02, (i / items.length) * 0.92);
      tl.fromTo(paths[i], { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.16, stagger: 0.02, ease: 'move' }, at).fromTo(
        li.querySelectorAll('h3, p'),
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.08, stagger: 0.03, ease: 'enter' },
        at + 0.06,
      );
    });
    tl.set({}, {}, 1.12);
    return { timeline: tl };
  },
};
