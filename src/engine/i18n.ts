import vi from '../content/vi.json';
import { LANGS, lookup, parseAttrSpec, type Dict, type Lang } from './i18n-core';
import { getPref, setPref } from './storage';

const dicts: Partial<Record<Lang, Dict>> = { vi: vi as Dict };
let current: Lang = 'vi';
const listeners = new Set<(lang: Lang) => void>();

async function load(lang: Lang): Promise<Dict> {
  if (!dicts[lang]) {
    // English is loaded on demand so it never weighs on first load.
    dicts[lang] = (await import('../content/en.json')).default as Dict;
  }
  return dicts[lang]!;
}

export function lang(): Lang {
  return current;
}

/** Translate a key in the current language. Falls back to Vietnamese, then to the key itself. */
export function t(key: string): string {
  return lookup(dicts[current] ?? {}, key) ?? lookup(dicts.vi!, key) ?? key;
}

export function onLangChange(fn: (lang: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applyTo(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n!);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const [attr, key] of parseAttrSpec(el.dataset.i18nAttr!)) el.setAttribute(attr, t(key));
  });
}

export async function setLang(next: Lang, persist = true): Promise<void> {
  await load(next);
  current = next;
  const html = document.documentElement;
  html.lang = next;
  applyTo(document);
  if (persist) setPref('lang', next);
  listeners.forEach((fn) => fn(next));
}

export function initialLang(): Lang {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (fromUrl && (LANGS as string[]).includes(fromUrl)) return fromUrl as Lang;
  const saved = getPref('lang');
  if (saved && (LANGS as string[]).includes(saved)) return saved as Lang;
  return 'vi';
}

export async function initI18n(): Promise<void> {
  const start = initialLang();
  // HTML is pre-filled in Vietnamese at build time, so only re-render for English.
  if (start !== 'vi') await setLang(start, false);
}
