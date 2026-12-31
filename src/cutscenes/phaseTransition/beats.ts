import type { CutsceneCueId } from '../core/audio';

export type PhaseVariant = 'seal' | 'draft' | 'lottery';

/**
 * One beat mark per story beat. The 3D scene, the DOM overlay, the phase swap
 * and the sound cue all read from this table, so they stay on the same clock.
 */
export interface PhaseBeat {
  /** Beat id, also emitted as the cutscene phase (`data-phase`). */
  id: string;
  shot: string;
  step: number;
  /** Start time in seconds. */
  at: number;
  showTitle?: boolean;
  /** Beat where the draft phase swaps underneath the flash. */
  swap?: boolean;
  /** Sound cue fired when the beat starts (routed through core/audio). */
  cue: CutsceneCueId;
}

export const PHASE_DURATIONS: Record<PhaseVariant, number> = {
  seal: 6.4,
  // Longer title holds so the final phase cards stay readable at a glance.
  draft: 6.9,
  lottery: 7.6,
};

export const PHASE_BEATS: Record<PhaseVariant, readonly PhaseBeat[]> = {
  seal: [
    { id: 'charge', shot: 'wide', step: 0, at: 0, cue: 'charge' },
    { id: 'curtain', shot: 'push', step: 1, at: 1.5, cue: 'whoosh' },
    { id: 'impact', shot: 'slam', step: 2, at: 2.52, swap: true, cue: 'impact' },
    { id: 'burn', shot: 'seal', step: 3, at: 3.12, cue: 'title' },
    { id: 'hold', shot: 'title', step: 4, at: 4.15, showTitle: true, cue: 'resolve' },
  ],
  draft: [
    { id: 'shuffle', shot: 'orbit', step: 0, at: 0, cue: 'charge' },
    { id: 'lock1', shot: 'slot1', step: 1, at: 1.6, cue: 'lock' },
    { id: 'lock2', shot: 'slot2', step: 2, at: 2.25, swap: true, cue: 'lock' },
    { id: 'lock3', shot: 'slot3', step: 3, at: 3.1, cue: 'lock' },
    { id: 'walk', shot: 'hero', step: 4, at: 4.15, cue: 'hit' },
    { id: 'hold', shot: 'title', step: 5, at: 4.95, showTitle: true, cue: 'resolve' },
  ],
  lottery: [
    { id: 'summon', shot: 'orbit', step: 0, at: 0, cue: 'charge' },
    { id: 'spin', shot: 'spin', step: 1, at: 1.45, cue: 'whoosh' },
    { id: 'drop', shot: 'ball', step: 2, at: 2.85, cue: 'tick' },
    { id: 'impact', shot: 'slam', step: 3, at: 4.35, swap: true, cue: 'impact' },
    { id: 'result', shot: 'reveal', step: 4, at: 4.69, showTitle: false, cue: 'title' },
    { id: 'hold', shot: 'title', step: 5, at: 5.6, showTitle: true, cue: 'resolve' },
  ],
};

export function beatAt(variant: PhaseVariant, t: number): PhaseBeat {
  const beats = PHASE_BEATS[variant];
  let current = beats[0];
  for (const beat of beats) {
    if (t >= beat.at) current = beat;
  }
  return current;
}

export function getBeat(variant: PhaseVariant, id: string): PhaseBeat {
  const beat = PHASE_BEATS[variant].find((b) => b.id === id);
  if (!beat) throw new Error(`Unknown ${variant} beat: ${id}`);
  return beat;
}

export function beatTime(variant: PhaseVariant, id: string): number {
  return getBeat(variant, id).at;
}

export function beatStep(variant: PhaseVariant, id: string): number {
  return getBeat(variant, id).step;
}

export function beatForStep(variant: PhaseVariant, step: number): PhaseBeat {
  const beats = PHASE_BEATS[variant];
  return beats.find((b) => b.step === step) ?? beats[0];
}

export function getSwapBeat(variant: PhaseVariant): PhaseBeat {
  return PHASE_BEATS[variant].find((b) => b.swap) ?? PHASE_BEATS[variant][0];
}
