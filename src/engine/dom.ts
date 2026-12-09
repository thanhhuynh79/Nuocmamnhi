const SVGNS = 'http://www.w3.org/2000/svg';

/** Parse an SVG markup string into an element (markup is ours, never user input). */
export function svg(markup: string): SVGSVGElement {
  let m = markup.trim();
  if (!/^<svg[^>]*\sxmlns=/.test(m)) m = m.replace(/^<svg/, `<svg xmlns="${SVGNS}"`);
  const doc = new DOMParser().parseFromString(m, 'image/svg+xml');
  if (doc.querySelector('parsererror')) throw new Error(`[svg] parse error: ${doc.querySelector('parsererror')!.textContent}`);
  return document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, html?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (html) e.innerHTML = html;
  return e;
}

export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

export const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;
export const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => [...root.querySelectorAll<T>(sel)];

/** Deterministic random so scenes look the same on every load (and in screenshots). */
export function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Runs `fn` only while `target` is on screen. Returns a stop function. */
export function whileVisible(target: Element, onShow: () => void, onHide: () => void): () => void {
  if (typeof IntersectionObserver !== 'function') {
    onShow();
    return onHide;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) (e.isIntersecting ? onShow : onHide)();
  });
  io.observe(target);
  return () => io.disconnect();
}
