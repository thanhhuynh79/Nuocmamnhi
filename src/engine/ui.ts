import { lang, onLangChange, setLang, t } from './i18n';
import { getPref, setPref } from './storage';

/** Top bar controls: language, sound toggle (state only until M5), menu. */
export function initUI(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-action="lang"]').forEach((b) =>
    b.addEventListener('click', () => {
      void setLang(lang() === 'vi' ? 'en' : 'vi');
    }),
  );

  // Sound: off by default, persisted safely. Audio loads only after a user gesture (M5).
  const soundBtn = document.querySelector<HTMLButtonElement>('[data-action="sound"]');
  const syncSound = (on: boolean) => {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.setAttribute('aria-label', t(on ? 'ui.soundOff' : 'ui.soundOn'));
  };
  let soundOn = getPref('sound') === 'on';
  syncSound(soundOn);
  soundBtn?.addEventListener('click', () => {
    soundOn = !soundOn;
    setPref('sound', soundOn ? 'on' : 'off');
    syncSound(soundOn);
    document.dispatchEvent(new CustomEvent('nhi:sound', { detail: soundOn }));
  });

  // Menu
  const menuBtn = document.querySelector<HTMLButtonElement>('[data-action="menu"]');
  const menu = document.getElementById('menu');
  const setMenu = (open: boolean) => {
    if (!menuBtn || !menu) return;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', t(open ? 'ui.menuClose' : 'ui.menu'));
    document.documentElement.classList.toggle('menu-open', open);
    if (open) menu.querySelector<HTMLAnchorElement>('a')?.focus();
  };
  menuBtn?.addEventListener('click', () => setMenu(Boolean(menu?.hidden)));
  menu?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu && !menu.hidden) {
      setMenu(false);
      menuBtn?.focus();
    }
  });

  // i18n re-applies data-i18n-attr on change, which resets the stateful labels: restore them.
  onLangChange(() => {
    syncSound(soundOn);
    if (menuBtn && menu) menuBtn.setAttribute('aria-label', t(menu.hidden ? 'ui.menu' : 'ui.menuClose'));
  });
}
