import { defineConfig, type Plugin } from 'vite';
import vi from './src/content/vi.json';
import { brand } from './src/content/brand';
import { seqManifest } from './scripts/seq-manifest-plugin';
import { products } from './src/content/products';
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
        // Products (cards and form options) from products.ts, so they exist without JS.
        html = html.replace('<!-- products: generated at build time from src/content/products.ts -->', products
          .map((p) => {
            const meta = `${p.degreeN ? `${p.degreeN}°N · ` : ''}${p.bottles > 1 ? `${p.bottles} × ` : ''}${p.volumeMl} ml`;
            return `<li class="product" data-product="${p.id}">
                <div class="product__art" aria-hidden="true"></div>
                <h3 class="product__name" data-i18n="c8.products.${p.id}.name"></h3>
                <p class="product__desc" data-i18n="c8.products.${p.id}.desc"></p>
                <p class="product__meta num"><span class="visually-hidden" data-i18n="c8.degreeLabel"></span> ${meta}</p>
                <a class="product__choose" href="#order" data-product-choose="${p.id}" data-i18n="c8.choose"></a>
              </li>`;
          })
          .join('\n              '));
        html = html.replace('<!-- product options: generated at build time -->', products.map((p) => `<option value="${p.id}" data-i18n="c8.products.${p.id}.name"></option>`).join(''));
        // Contact details from brand.ts; empty channels read "Đang cập nhật".
        const pending = '<dd data-i18n="contact.pending"></dd>';
        const row = (key: string, dd: string) => `<div><dt data-i18n="contact.${key}"></dt>${dd}</div>`;
        const map = `https://www.google.com/maps/search/?api=1&amp;query=${brand.geo.lat},${brand.geo.lng}`;
        html = html.replace('<!-- contact: generated at build time from src/content/brand.ts -->', [
          row('address', `<dd><span data-i18n="contact.addressValue"></span><br /><a href="${map}" rel="noopener" target="_blank" data-i18n="contact.map"></a></dd>`),
          row('phone', brand.phone ? `<dd><a href="tel:${brand.phone.replace(/\s/g, '')}">${brand.phone}</a></dd>` : pending),
          row('zalo', brand.zalo ? `<dd><a href="https://zalo.me/${brand.zalo}" rel="noopener" target="_blank">${brand.zalo}</a></dd>` : pending),
          row('email', brand.contactEmail ? `<dd><a href="mailto:${brand.contactEmail}">${brand.contactEmail}</a></dd>` : pending),
        ].join('\n          '));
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
