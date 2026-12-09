/** Feature detection, read once at boot. Never sniff user agents for features. */
interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

const mq = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;
const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;

export const env = {
  reducedMotion: mq('(prefers-reduced-motion: reduce)'),
  saveData: conn?.saveData === true || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g',
  /** Touch-first device: native scroll, no Lenis. */
  touch: mq('(hover: none) and (pointer: coarse)'),
  /** createImageBitmap(blob) exists (Safari 15+, Chrome, Firefox). */
  bitmap: typeof createImageBitmap === 'function',
  /** Canvas DPR is capped at 2 everywhere. */
  dpr: Math.min(window.devicePixelRatio || 1, 2),
  /** Layout breakpoint matches tokens.css. */
  isMobile: () => window.innerWidth < 900,
};

/** 'full' = pinned, scrubbed film. 'static' = reduced motion: no pinning, simple fades. */
export const motion: 'full' | 'static' = env.reducedMotion ? 'static' : 'full';

/** Sequences only play in full motion and without data saver; otherwise a single poster frame. */
export const playSequences = motion === 'full' && !env.saveData;

export function markEnv(): void {
  const c = document.documentElement.classList;
  c.toggle('motion-static', motion === 'static');
  c.toggle('motion-full', motion === 'full');
  c.toggle('save-data', env.saveData);
  c.toggle('touch', env.touch);
}
