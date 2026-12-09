import { whileVisible, seeded } from './dom';
import { env, motion } from './env';

/**
 * Fine salt-like particles drifting in warm light. Canvas, DPR-capped, runs only while visible,
 * a single static draw in reduced motion. Density scales with area and is lower on mobile.
 */
export class Particles {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private pts: { x: number; y: number; r: number; vx: number; vy: number; a: number; tw: number }[] = [];
  private raf = 0;
  private running = false;
  private last = 0;
  /** 0..1, multiplies brightness (the barrel glow breathes through this). */
  intensity = 0.6;
  /** Scale of the drift field: >1 = particles spread outward (camera push). */
  spread = 1;

  constructor(host: HTMLElement, opts: { seed?: number; density?: number } = {}) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'particles';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    const rnd = seeded(opts.seed ?? 7);
    const n = Math.round((env.isMobile() ? 45 : 110) * (opts.density ?? 1));
    for (let i = 0; i < n; i++) {
      this.pts.push({
        x: rnd(),
        y: rnd(),
        r: 0.4 + rnd() * rnd() * 2.2,
        vx: (rnd() - 0.5) * 0.004,
        vy: -0.002 - rnd() * 0.006,
        a: 0.25 + rnd() * 0.75,
        tw: rnd() * Math.PI * 2,
      });
    }
    this.resize();
    window.addEventListener('resize', () => this.resize(), { passive: true });
    if (motion === 'static') {
      requestAnimationFrame(() => this.draw(0));
      return;
    }
    whileVisible(host, () => this.start(), () => this.stop());
  }

  private resize(): void {
    const dpr = Math.min(env.dpr, env.isMobile() ? 1.5 : 2);
    this.canvas.width = Math.round(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * dpr);
    if (!this.running) this.draw(0);
  }

  private start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.draw(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private draw(dt: number): void {
    const { width: w, height: h } = this.canvas;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);
    const s = this.spread;
    const scale = Math.min(w, h) / 900;
    for (const p of this.pts) {
      p.x += p.vx * dt * 6;
      p.y += p.vy * dt * 6;
      p.tw += dt * 1.6;
      if (p.y < -0.05) p.y = 1.05;
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
      // Spread from centre when the camera pushes in.
      const x = (0.5 + (p.x - 0.5) * s) * w;
      const y = (0.5 + (p.y - 0.5) * s) * h;
      if (x < -10 || y < -10 || x > w + 10 || y > h + 10) continue;
      const a = p.a * this.intensity * (0.65 + 0.35 * Math.sin(p.tw));
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.fillStyle = p.r > 1.4 ? '#e8a649' : '#f4efe6';
      ctx.beginPath();
      ctx.arc(x, y, p.r * Math.max(1, scale * 1.4) * (0.7 + s * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
