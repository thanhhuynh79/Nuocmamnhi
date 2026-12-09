import manifest from 'virtual:seq-manifest';
import { env, playSequences } from './env';
import { pickVariant, SequencePlayer, type SeqVariant } from './sequence-player';

/**
 * Footage slot lookup. A real sequence at public/assets/seq/<name>/ always wins;
 * the generated `_demo` stands in for `barrel` only in dev / demo builds.
 */
export function findSequence(name: string): SeqVariant | undefined {
  const entry = manifest[name] ?? (name === 'barrel' ? manifest._demo : undefined);
  return entry ? pickVariant(entry) : undefined;
}

/** Puts a canvas into `stage` and returns a player, or null if no footage exists for this slot. */
export function mountSequence(stage: HTMLElement, name: string, label: string): SequencePlayer | null {
  const v = findSequence(name);
  if (!v) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'seq';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.seq = label;
  stage.append(canvas);
  const player = new SequencePlayer(canvas, v);
  stage.classList.add('has-seq');
  return player;
}

export { playSequences, env };
