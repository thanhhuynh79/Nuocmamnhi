import files from 'virtual:audio-manifest';
import { getPref } from './storage';

/**
 * Sound: off by default, never autoplays, nothing loads until the visitor turns it on (a user gesture).
 * Real files in public/assets/audio/<name>.mp3 are used when present; otherwise each sound is a quiet
 * synthesized stand-in so the experience is complete from day one.
 *
 * Ambiences: room (C1 barrel house), murmur (C5 family table). Cues: plink (C2 drop), clink (C5 bowls).
 */
export type Ambience = 'room' | 'murmur';
export type Cue = 'plink' | 'clink';

type AC = AudioContext;
let ctx: AC | null = null;
let master: GainNode | null = null;
let enabled = false;
const buffers = new Map<string, AudioBuffer>();
const loops = new Map<Ambience, { gain: GainNode; src: AudioBufferSourceNode }>();
let wanted: Ambience | null = null;

const AmbientLevel: Record<Ambience, number> = { room: 0.5, murmur: 0.45 };

export function initAudio(): void {
  enabled = getPref('sound') === 'on';
  document.addEventListener('nhi:sound', (e) => setEnabled((e as CustomEvent<boolean>).detail));
  // A saved "on" preference still waits for a real gesture before any sound starts.
  const firstGesture = () => {
    if (enabled) void start();
  };
  window.addEventListener('pointerdown', firstGesture, { once: true, passive: true });
  window.addEventListener('keydown', firstGesture, { once: true });
}

function setEnabled(on: boolean): void {
  enabled = on;
  if (on) void start();
  else if (master && ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
}

async function start(): Promise<void> {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') await ctx.resume();
    master!.gain.setTargetAtTime(0.9, ctx.currentTime, 0.3);
    setAmbience(wanted);
  } catch {
    /* audio is decoration: never break the page */
  }
}

async function buffer(name: string): Promise<AudioBuffer | null> {
  if (!ctx) return null;
  if (buffers.has(name)) return buffers.get(name)!;
  let b: AudioBuffer | null = null;
  const url = files[name];
  if (url) {
    try {
      const data = await (await fetch(url)).arrayBuffer();
      b = await new Promise<AudioBuffer>((res, rej) => ctx!.decodeAudioData(data, res, rej)); // callback form for old Safari
    } catch {
      b = null;
    }
  }
  b ??= synth(ctx, name);
  buffers.set(name, b);
  return b;
}

/** Fades the current ambience to `name` (or silence). Called by chapters as they enter. */
export function setAmbience(name: Ambience | null): void {
  wanted = name;
  if (!ctx || !enabled) return;
  const c = ctx;
  for (const [k, l] of loops) {
    if (k !== name) {
      l.gain.gain.setTargetAtTime(0, c.currentTime, 0.6);
      const old = l;
      setTimeout(() => old.src.stop(), 3000);
      loops.delete(k);
    }
  }
  if (!name || loops.has(name)) return;
  void buffer(name).then((b) => {
    if (!b || wanted !== name || loops.has(name)) return;
    const src = c.createBufferSource();
    src.buffer = b;
    src.loop = true;
    const gain = c.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(master!);
    src.start();
    gain.gain.setTargetAtTime(AmbientLevel[name], c.currentTime, 0.8);
    loops.set(name, { gain, src });
  });
}

export function playCue(name: Cue): void {
  if (!ctx || !enabled) return;
  const c = ctx;
  void buffer(name).then((b) => {
    if (!b) return;
    const src = c.createBufferSource();
    src.buffer = b;
    const g = c.createGain();
    g.gain.value = 0.6;
    src.connect(g).connect(master!);
    src.start();
  });
}

/* ---------- Synthesized stand-ins (quiet, warm, never harsh) ---------- */

function synth(c: AC, name: string): AudioBuffer {
  const sr = c.sampleRate;
  const make = (sec: number) => c.createBuffer(1, Math.round(sr * sec), sr);
  if (name === 'plink') {
    const b = make(0.9);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const f = 620 + 900 * Math.exp(-t * 28); // fast downward chirp: a drop meeting liquid
      const env = Math.min(1, t * 400) * Math.exp(-t * 7);
      d[i] = 0.35 * env * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2.7 * t) * Math.exp(-t * 20));
    }
    return b;
  }
  if (name === 'clink') {
    const b = make(1.2);
    const d = b.getChannelData(0);
    const partials = [1840, 2950, 4420, 5710];
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      let v = 0;
      partials.forEach((f, k) => (v += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (5 + k * 4)) / (k + 1)));
      d[i] = 0.12 * v * Math.min(1, t * 2000);
    }
    return b;
  }
  // Loops: 8 s of shaped noise with a seamless crossfaded seam.
  const sec = 8;
  const b = make(sec);
  const d = b.getChannelData(0);
  let last = 0;
  let bp1 = 0;
  let bp2 = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const white = Math.random() * 2 - 1;
    if (name === 'room') {
      last = (last + 0.02 * white) / 1.02; // brown noise: low, soft
      d[i] = last * 2.2 * (0.85 + 0.15 * Math.sin(2 * Math.PI * 0.11 * t));
    } else {
      // murmur: band-passed noise with syllable-rate swells, plus the odd bowl clink
      bp1 += 0.08 * (white - bp1);
      bp2 += 0.08 * (bp1 - bp2);
      const voices = 0.55 + 0.45 * Math.sin(2 * Math.PI * 3.1 * t) * Math.sin(2 * Math.PI * 0.37 * t + 1) ;
      d[i] = (bp1 - bp2) * 3.2 * Math.max(0, voices) * 0.6;
      for (const at of [1.7, 5.2]) {
        const u = t - at;
        if (u > 0 && u < 0.6) d[i] += 0.05 * Math.sin(2 * Math.PI * 2600 * u) * Math.exp(-u * 12);
      }
    }
  }
  // Crossfade the last 0.5 s into the start so the loop never clicks.
  const fade = Math.round(sr * 0.5);
  for (let i = 0; i < fade; i++) {
    const a = i / fade;
    d[i] = d[i] * a + d[d.length - fade + i] * (1 - a);
  }
  return trim(c, d, d.length - fade, sr);
}

function trim(c: AC, d: Float32Array, n: number, sr: number): AudioBuffer {
  const out = c.createBuffer(1, n, sr);
  out.getChannelData(0).set(d.subarray(0, n));
  return out;
}
