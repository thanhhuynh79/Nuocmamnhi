import realAssets from 'virtual:real-assets';
import { brand } from '../content/brand';
import { products } from '../content/products';
import { $, $$ } from '../engine/dom';
import { onLangChange, t } from '../engine/i18n';
import { motion } from '../engine/env';
import { gsap, ScrollTrigger, scrollToEl } from '../engine/scroll';
import { photoImg } from '../content/photos';

/**
 * C8 Đặt mua. Product art is a real photo: the owner's product shot once dropped into
 * public/assets/products/<id>.webp, an illustrative sauce photo until then. The inquiry form never takes payment: with a contact email set it
 * opens the visitor's mail app with the message prefilled; without one it says plainly that nothing was sent.
 */
export function initShop(): void {
  const section = document.getElementById('c8');
  if (!section) return;

  for (const p of products) {
    const card = section.querySelector<HTMLElement>(`.product[data-product="${p.id}"]`);
    const art = card?.querySelector<HTMLElement>('.product__art');
    if (!card || !art) continue;
    if (realAssets.includes(p.image)) {
      art.innerHTML = `<img src="${p.image}" alt="" width="900" height="1200" loading="lazy" decoding="async" />`;
    } else {
      // No product photo yet: a real photo of the sauce, clearly marked, never a drawn bottle.
      const id = ({ everyday: 'amber-bowl', 'first-press': 'dipping-bowl', gift: 'barrel-row' } as const)[p.id as 'everyday'] ?? 'amber-bowl';
      art.innerHTML = `${photoImg(id, '(min-width: 900px) 30vw, 90vw')}<span class="product__pending label">${t('c8.photoPending')}</span>`;
      art.querySelector('img')!.loading = 'lazy';
      onLangChange(() => { art.querySelector('.product__pending')!.textContent = t('c8.photoPending'); });
    }
  }

  // Cards rise in, once.
  if (motion === 'full') {
    const cards = $$(section, '.product');
    gsap.set(cards, { opacity: 0, y: 40 });
    ScrollTrigger.create({
      trigger: section.querySelector('.products'),
      start: 'top 85%',
      once: true,
      onEnter: () => gsap.to(cards, { opacity: 1, y: 0, duration: 1.1, stagger: 0.12, ease: 'enter' }),
    });
  }

  const form = $<HTMLFormElement>(section, '.order-form');
  const giftField = $(form, '.field--gift');
  const status = $(form, '.order-form__status');
  const select = $<HTMLSelectElement>(form, '#f-product');

  const setMode = (mode: 'order' | 'gift') => {
    $<HTMLInputElement>(form, `input[name="mode"][value="${mode}"]`).checked = true;
    giftField.hidden = mode !== 'gift';
    if (mode === 'gift' && select.value !== 'gift') select.value = 'gift';
  };
  $$<HTMLInputElement>(form, 'input[name="mode"]').forEach((r) => r.addEventListener('change', () => setMode(r.value as 'order' | 'gift')));

  // CTAs that preselect a mode or a product, then bring the form into view and focus the first field.
  section.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-mode], [data-product-choose]');
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    if (a.dataset.mode) setMode(a.dataset.mode as 'order' | 'gift');
    if (a.dataset.productChoose) {
      select.value = a.dataset.productChoose;
      setMode(a.dataset.productChoose === 'gift' ? 'gift' : 'order');
    }
    scrollToEl(form);
    window.setTimeout(() => $<HTMLInputElement>(form, '#f-name').focus({ preventScroll: true }), motion === 'full' ? 900 : 0);
  });
  // The persistent CTA and the C8 "gift" link from elsewhere.
  document.querySelector('.cta-persistent')?.addEventListener('click', () => setMode('order'));

  const fieldError = (input: HTMLInputElement, key: string | null) => {
    const err = document.getElementById(`${input.id}-err`);
    input.setAttribute('aria-invalid', key ? 'true' : 'false');
    if (err) err.textContent = key ? t(key) : '';
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    status.textContent = '';
    const name = $<HTMLInputElement>(form, '#f-name');
    const email = $<HTMLInputElement>(form, '#f-email');
    let first: HTMLInputElement | null = null;
    if (!name.value.trim()) {
      fieldError(name, 'c8.form.required');
      first ??= name;
    } else fieldError(name, null);
    if (!email.value.trim()) {
      fieldError(email, 'c8.form.required');
      first ??= email;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      fieldError(email, 'c8.form.invalidEmail');
      first ??= email;
    } else fieldError(email, null);
    if (first) return first.focus();

    const data = new FormData(form);
    const mode = data.get('mode') === 'gift' ? t('c8.form.giftMode') : t('c8.form.orderMode');
    const product = t(`c8.products.${data.get('product')}.name`);
    if (brand.contactEmail) {
      const body = [
        `${t('c8.form.name')}: ${data.get('name')}`,
        `${t('c8.form.email')}: ${data.get('email')}`,
        `${t('c8.form.product')}: ${product}`,
        data.get('mode') === 'gift' ? `${t('c8.form.giftTo')}: ${data.get('giftTo')}` : '',
        '',
        String(data.get('message') ?? ''),
      ]
        .filter((l, i) => l || i === 4)
        .join('\n');
      status.textContent = t('c8.form.openingMail');
      window.location.href = `mailto:${brand.contactEmail}?subject=${encodeURIComponent(`${brand.name} · ${mode} · ${product}`)}&body=${encodeURIComponent(body)}`;
    } else {
      status.textContent = t('c8.form.sentConcept');
    }
  });

  onLangChange(() => {
    // Re-translate any visible validation messages.
    $$<HTMLInputElement>(form, 'input[aria-invalid="true"]').forEach((i) => {
      const err = document.getElementById(`${i.id}-err`);
      if (err?.textContent) fieldError(i, i.type === 'email' && i.value.trim() ? 'c8.form.invalidEmail' : 'c8.form.required');
    });
    status.textContent = '';
  });

  // Footer social links (hidden while brand.social is empty).
  if (brand.social.length) {
    const footer = document.querySelector('.footer');
    const ul = document.createElement('ul');
    ul.className = 'footer__social';
    ul.innerHTML = brand.social.map((s) => `<li><a href="${s.url}" rel="noopener" target="_blank">${s.label}</a></li>`).join('');
    footer?.append(ul);
  }
}
