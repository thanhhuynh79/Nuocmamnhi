import realAssets from 'virtual:real-assets';
import { $ } from '../engine/dom';
import { gsap } from '../engine/scroll';
import { t } from '../engine/i18n';
import type { Chapter } from './types';

/**
 * C3 Vào chai. A real photograph: the owner's bottle when /assets/products/bottle.webp exists,
 * otherwise an illustrative photo of the sauce itself. The camera eases in while the facts arrive.
 */
const BOTTLE_PHOTO = '/assets/products/bottle.webp';

export const c3: Chapter = {
  id: 'c3',
  pinVh: 120,
  staticAt: 1,
  setup(section) {
    const photo = $(section, '.c3-photo');
    const img = $<HTMLImageElement>(photo, 'img');
    if (realAssets.includes(BOTTLE_PHOTO)) {
      img.removeAttribute('srcset');
      img.src = BOTTLE_PHOTO;
      const note = section.querySelector<HTMLElement>('.photo-note');
      note?.setAttribute('data-i18n', 'c3.productNote');
      if (note) note.textContent = t('c3.productNote');
      photo.classList.add('is-product');
    }
    const [label, title, chips, explainer] = ['.label', '.display', '.chips', '.sub'].map((s) => $(section, `.chapter__copy > ${s}`));
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.fromTo(photo, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'enter' }, 0)
      .fromTo(img, { scale: 1.18 }, { scale: 1.02, duration: 1, ease: 'power1.out' }, 0)
      .fromTo([label, title], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.1, stagger: 0.03, ease: 'enter' }, 0.06)
      .fromTo([...chips.children], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.08, stagger: 0.04, ease: 'enter' }, 0.4)
      .fromTo(explainer, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.66)
      .to({}, { duration: 0.1 });
    return { timeline: tl };
  },
};
