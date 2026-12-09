/**
 * Pure i18n helpers, shared by the browser runtime and the Vite build plugin
 * (the plugin pre-fills index.html with Vietnamese so the page reads without JS).
 */
import { brand } from '../content/brand';

export type Lang = 'vi' | 'en';
export const LANGS: Lang[] = ['vi', 'en'];
export type Dict = Record<string, unknown>;

/** Look up a dotted key: "c7.steps.0.title". Virtual keys: "brand.name", and "tagline.current" (follows brand.taglineIndex). */
export function lookup(dict: Dict, key: string): string | undefined {
  if (key === 'brand.name') return brand.name;
  const path = key === 'tagline.current' ? `tagline.options.${brand.taglineIndex}` : key;
  let node: unknown = dict;
  for (const part of path.split('.')) {
    if (node == null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? interpolate(node) : undefined;
}

/** Tokens allowed inside copy: {brand}, {village}, {city}, {studio}. */
export function interpolate(s: string): string {
  return s
    .replace(/\{brand\}/g, brand.name)
    .replace(/\{village\}/g, brand.village)
    .replace(/\{city\}/g, brand.city)
    .replace(/\{studio\}/g, brand.studio);
}

/** Parse data-i18n-attr="content:meta.description;aria-label:ui.menu". */
export function parseAttrSpec(spec: string): [attr: string, key: string][] {
  return spec
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const i = p.indexOf(':');
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()] as [string, string];
    });
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
