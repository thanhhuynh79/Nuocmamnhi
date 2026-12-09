import { mountSequence, playSequences } from '../engine/sequences';
import type { SequencePlayer } from '../engine/sequence-player';
import type { Chapter } from './types';

/** C1 Trong thùng: barrel push-in (footage slot `barrel`), month counter 01 → 11. M2 adds the drawn scene. */
let player: SequencePlayer | null = null;
let stillShown = false;
const STILL = 0.85;
function still(p: SequencePlayer | null): Promise<void> {
  if (!p || stillShown) return Promise.resolve();
  stillShown = true;
  return p.showStill(STILL);
}

function setDigits(el: HTMLElement | null, n: number): void {
  if (!el) return;
  const s = String(n).padStart(2, '0');
  const cells = el.children;
  for (let i = 0; i < cells.length; i++) if (cells[i].textContent !== s[i]) cells[i].textContent = s[i];
}

function ensurePlayer(section: HTMLElement): SequencePlayer | null {
  if (!player) player = mountSequence(section.querySelector('.chapter__stage')!, 'barrel', 'barrel');
  return player;
}

export const c1: Chapter = {
  id: 'c1',
  pinVh: 120,
  setup(section) {
    const p = ensurePlayer(section);
    const month = section.querySelector<HTMLElement>('.month__num');
    if (!playSequences) void still(p); // data saver: poster only, never the full sequence
    return {
      onProgress(prog) {
        if (playSequences) p?.setProgress(prog);
        setDigits(month, 1 + Math.min(10, Math.floor(prog * 11)));
      },
      onNear: () => void (playSequences && p?.load()),
      onFar: () => p?.sleep(),
    };
  },
  setupStatic(section) {
    // Reduced motion or data saver: one still frame, counter shows the full year.
    const p = ensurePlayer(section);
    void still(p);
    setDigits(section.querySelector('.month__num'), 11);
  },
  preload(section, onProgress) {
    const p = ensurePlayer(section);
    if (!p) return Promise.resolve();
    if (!playSequences) return still(p);
    p.onLoadProgress((l) => onProgress(Math.min(1, l * 16))); // first coarse pass = 1/16 of frames
    return p.load().then(() => p.setProgress(0));
  },
};
