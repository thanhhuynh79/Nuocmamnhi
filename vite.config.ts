import { defineConfig, type Plugin } from 'vite';
import vi from './src/content/vi.json';
import { brand } from './src/content/brand';
import { seqManifest } from './scripts/seq-manifest-plugin';
import { escapeHtml, lookup, parseAttrSpec, type Dict } from './src/engine/i18n-core';

/**
 * Pre-fills every empty `data-i18n` element and every `data-i18n-attr` with Vietnamese copy,
 * so the page has a complete, readable HTML document before (or without) JavaScript.
 */
function i18nHtml(): Plugin {
  const dict = vi as Dict;
  const tr = (key: string) => {
    const v = lookup(dict, key);
    if (v === undefined) throw new Error(`[i18n] missing key in vi.json: ${key}`);
    return v;
  };
  return {
    name: 'nhi-i18n-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        // 0. Absolute site URL for canonical, hreflang and OG.
        html = html.replace(/%SITE%/g, brand.siteUrl.replace(/\/$/, ''));
        // 1. Attributes.
        html = html.replace(/<([a-zA-Z][\w-]*)\b([^>]*?)\sdata-i18n-attr="([^"]+)"([^>]*)>/g, (_m, tag, pre, spec, post) => {
          const selfClose = /\/\s*$/.test(post);
          let attrs = `${pre} data-i18n-attr="${spec}"${post.replace(/\s*\/\s*$/, '')}`;
          for (const [attr, key] of parseAttrSpec(spec)) {
            const value = escapeHtml(tr(key));
            const re = new RegExp(`\\s${attr}="[^"]*"`);
            attrs = re.test(attrs) ? attrs.replace(re, ` ${attr}="${value}"`) : `${attrs} ${attr}="${value}"`;
          }
          return `<${tag}${attrs}${selfClose ? ' /' : ''}>`;
        });
        // 2. Text content of empty elements.
        html = html.replace(/<([a-zA-Z][\w-]*)\b([^>]*?\sdata-i18n="([^"]+)"[^>]*)>\s*<\/\1>/g, (_m, tag, attrs, key) => {
          return `<${tag}${attrs}>${escapeHtml(tr(key))}</${tag}>`;
        });
        return html;
      },
    },
  };
}

/** Preload the few font files the first screen needs (display + text, latin + vietnamese). */
function preloadFonts(): Plugin {
  const wanted = [/fraunces-latin-300-normal/, /fraunces-vietnamese-300-normal/, /be-vietnam-pro-latin-400-normal/, /be-vietnam-pro-vietnamese-400-normal/];
  return {
    name: 'nhi-preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const files = Object.keys(ctx.bundle ?? {}).filter((f) => f.endsWith('.woff2') && wanted.some((w) => w.test(f)));
        return files.map((f) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head' as const,
        }));
      },
    },
  };
}

export default defineConfig({
  plugins: [i18nHtml(), seqManifest(), preloadFonts()],
  build: {
    // iOS Safari 15+ is a hard requirement.
    target: ['es2020', 'safari15'],
    cssTarget: ['safari15'],
    assetsInlineLimit: 2048,
    rollupOptions: {
      // type-test.html is a dev-only check page; it is served by `vite dev` but not shipped.
      input: { main: 'index.html' },
    },
  },
});
