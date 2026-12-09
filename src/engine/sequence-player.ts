/**
 * Canvas image-sequence player, scrubbed by scroll.
 *
 * Why not <video>: scrubbing video.currentTime is janky on iOS Safari.
 *
 * Memory model (old iPhones are the target):
 *  - Every frame is fetched once and kept as a compressed Blob (~20–60 kB each).
 *  - Only a small window of frames around the playhead is decoded (ImageBitmap / HTMLImageElement),
 *    in an LRU capped at `maxDecoded`. A 1080p RGBA frame is 8 MB decoded; 120 of them would crash Safari.
 *  - Loading order is coarse-to-fine (every 16th frame, then 8th, 4th, 2nd, 1st), so a usable scrub
 *    exists after ~8 requests and the image sharpens in time as the rest arrives.
 */
import { env } from './env';

export interface SeqVariant {
  /** URL folder, e.g. /assets/seq/barrel/desktop/ */
  base: string;
  count: number;
  ext: string;
  width: number;
  height: number;
  /** Optional poster used in reduced-motion / data-saver mode. */
  poster?: string;
}
export interface SeqEntry {
  desktop?: SeqVariant;
  mobile?: SeqVariant;
}

type Decoded = ImageBitmap | HTMLImageElement;

export interface SequencePlayerOptions {
  /** Max decoded frames held in memory. */
  maxDecoded?: number;
  /** Parallel fetches. */
  concurrency?: number;
  /** 'cover' fills the canvas (default), 'contain' letterboxes. */
  fit?: 'cover' | 'contain';
}

export function pickVariant(entry: SeqEntry): SeqVariant | undefined {
  const portrait = window.innerHeight > window.innerWidth;
  return (env.isMobile() || portrait ? entry.mobile ?? entry.desktop : entry.desktop ?? entry.mobile) ?? undefined;
}

export function frameUrl(v: SeqVariant, i: number): string {
  return `${v.base}frame_${String(i + 1).padStart(4, '0')}.${v.ext}`;
}

export class SequencePlayer {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private v: SeqVariant;
  private blobs: (Blob | undefined)[];
  private decoded = new Map<number, Decoded>();
  private decoding = new Set<number>();
  private order: number[] = [];
  private loadedCount = 0;
  private started = false;
  private destroyed = false;
  private target = 0;
  private drawn = -1;
  private raf = 0;
  private opts: Required<SequencePlayerOptions>;
  private progressCbs = new Set<(loaded: number) => void>();
  private ro?: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, variant: SeqVariant, opts: SequencePlayerOptions = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.v = variant;
    this.blobs = new Array(variant.count);
    this.opts = {
      maxDecoded: opts.maxDecoded ?? (env.isMobile() ? 14 : 32),
      concurrency: opts.concurrency ?? 6,
      fit: opts.fit ?? 'cover',
    };
    this.order = coarseToFine(variant.count);
    this.resize();
    if (typeof ResizeObserver === 'function') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas);
    } else {
      window.addEventListener('resize', () => this.resize(), { passive: true });
    }
  }

  get frameCount(): number {
    return this.v.count;
  }

  /** Fraction of frames fetched, 0..1. */
  get loaded(): number {
    return this.loadedCount / this.v.count;
  }

  onLoadProgress(cb: (loaded: number) => void): () => void {
    this.progressCbs.add(cb);
    return () => this.progressCbs.delete(cb);
  }

  /** Resolves when the first coarse pass (every 16th frame) is fetched: enough to scrub. */
  load(): Promise<void> {
    if (this.started) return this.firstPass;
    this.started = true;
    let next = 0;
    const firstPassSize = Math.ceil(this.v.count / 16);
    let resolveFirst!: () => void;
    this.firstPass = new Promise((r) => (resolveFirst = r));
    const worker = async (): Promise<void> => {
      while (!this.destroyed && next < this.order.length) {
        const i = this.order[next++];
        try {
          const res = await fetch(frameUrl(this.v, i));
          if (!res.ok) throw new Error(String(res.status));
          this.blobs[i] = await res.blob();
        } catch {
          /* a missing frame is skipped; nearest neighbour covers it */
        }
        this.loadedCount++;
        this.progressCbs.forEach((cb) => cb(this.loaded));
        if (this.loadedCount === firstPassSize || this.loadedCount === this.v.count) resolveFirst();
        // New data near the playhead: redraw if we are showing a stand-in.
        if (Math.abs(i - this.target) <= 2 || this.drawn === -1) this.request();
      }
    };
    for (let k = 0; k < this.opts.concurrency; k++) void worker();
    return this.firstPass;
  }
  private firstPass: Promise<void> = Promise.resolve();

  /** Scrub position 0..1. Cheap to call every scroll tick. */
  setProgress(p: number): void {
    const i = Math.round(clamp(p, 0, 1) * (this.v.count - 1));
    if (i === this.target && this.drawn === i) return;
    this.target = i;
    this.request();
  }

  /** Draw one specific frame and nothing else (posters for reduced motion / data saver). */
  async showStill(p: number): Promise<void> {
    const i = Math.round(clamp(p, 0, 1) * (this.v.count - 1));
    this.target = i;
    const url = this.v.poster ?? frameUrl(this.v, i);
    const res = await fetch(url);
    if (!res.ok) return;
    this.blobs[i] = await res.blob();
    await this.decode(i);
    this.draw(i);
  }

  resize(): void {
    const w = Math.max(1, Math.round(this.canvas.clientWidth * env.dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * env.dpr));
    // Never allocate more pixels than the source can fill (saves memory on 3x phones).
    const scale = Math.min(1, Math.max(this.v.width / w, this.v.height / h));
    const cw = Math.round(w * scale);
    const ch = Math.round(h * scale);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
      this.drawn = -1;
      this.request();
    }
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.decoded.forEach((d) => 'close' in d && d.close());
    this.decoded.clear();
    this.blobs = [];
  }

  /** Free decoded frames (keep compressed blobs). Call when the scene is far off screen. */
  sleep(): void {
    this.decoded.forEach((d) => 'close' in d && d.close());
    this.decoded.clear();
    this.drawn = -1;
  }

  private request(): void {
    if (this.raf || this.destroyed) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.tick();
    });
  }

  private tick(): void {
    const t = this.target;
    // Best frame we can draw right now: exact decoded frame, else nearest decoded one.
    const best = this.nearest(t, (i) => this.decoded.has(i));
    if (best !== -1 && best !== this.drawn) this.draw(best);
    // Make sure the exact frame (and the next one in the scroll direction) get decoded.
    const exact = this.blobs[t] ? t : this.nearest(t, (i) => !!this.blobs[i]);
    if (exact !== -1 && !this.decoded.has(exact)) void this.decode(exact).then(() => this.request());
    const ahead = t + (t >= this.drawn ? 2 : -2);
    if (this.blobs[ahead] && !this.decoded.has(ahead)) void this.decode(ahead);
  }

  private nearest(t: number, ok: (i: number) => boolean): number {
    for (let d = 0; d < this.v.count; d++) {
      if (t - d >= 0 && ok(t - d)) return t - d;
      if (t + d < this.v.count && ok(t + d)) return t + d;
    }
    return -1;
  }

  private async decode(i: number): Promise<void> {
    const blob = this.blobs[i];
    if (!blob || this.decoded.has(i) || this.decoding.has(i)) return;
    this.decoding.add(i);
    try {
      let img: Decoded;
      if (env.bitmap) {
        img = await createImageBitmap(blob);
      } else {
        const el = new Image();
        el.src = URL.createObjectURL(blob);
        await el.decode();
        URL.revokeObjectURL(el.src);
        img = el;
      }
      if (this.destroyed) return void ('close' in img && img.close());
      this.decoded.set(i, img);
      this.evict();
    } catch {
      /* corrupt frame: skip */
    } finally {
      this.decoding.delete(i);
    }
  }

  /** LRU-ish: drop decoded frames farthest from the playhead. */
  private evict(): void {
    if (this.decoded.size <= this.opts.maxDecoded) return;
    const keys = [...this.decoded.keys()].sort((a, b) => Math.abs(b - this.target) - Math.abs(a - this.target));
    for (const k of keys.slice(0, this.decoded.size - this.opts.maxDecoded)) {
      if (k === this.drawn) continue;
      const d = this.decoded.get(k)!;
      if ('close' in d) d.close();
      this.decoded.delete(k);
    }
  }

  private draw(i: number): void {
    const img = this.decoded.get(i);
    if (!img) return;
    const { width: cw, height: ch } = this.canvas;
    const iw = img.width;
    const ih = img.height;
    const s = this.opts.fit === 'cover' ? Math.max(cw / iw, ch / ih) : Math.min(cw / iw, ch / ih);
    const dw = iw * s;
    const dh = ih * s;
    if (this.opts.fit === 'contain') {
      this.ctx.fillStyle = '#14110f';
      this.ctx.fillRect(0, 0, cw, ch);
    }
    this.ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    this.drawn = i;
  }
}

function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

/** 0,16,32…, then 8,24…, then 4,12…, then 2,6…, then odds. Last frame early so the end is never blank. */
export function coarseToFine(n: number): number[] {
  const seen = new Uint8Array(n);
  const out: number[] = [];
  const push = (i: number) => {
    if (i >= 0 && i < n && !seen[i]) {
      seen[i] = 1;
      out.push(i);
    }
  };
  push(0);
  push(n - 1);
  for (let step = 16; step >= 1; step /= 2) for (let i = 0; i < n; i += step) push(i);
  return out;
}
