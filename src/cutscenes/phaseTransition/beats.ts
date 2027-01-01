import type { CutsceneCueId } from '../core/audio';

export type PhaseVariant = 'seal' | 'draft' | 'lottery';

/**
 * One beat mark per story beat. The DOM overlay, the phase swap and the sound
 * cue all read from this table, so they stay on the same clock.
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
  seal: 2.4,
  draft: 2.6,
  lottery: 2.8,
};

export const PHASE_SHORT_DURATIONS: Record<PhaseVariant, number> = {
  seal: 1.25,
  draft: 1.4,
  lottery: 1.5,
};

export const PHASE_BEATS: Record<PhaseVariant, readonly PhaseBeat[]> = {
  seal: [
    { id: 'charge', shot: 'wide', step: 0, at: 0, cue: 'charge' },
    { id: 'curtain', shot: 'push', step: 1, at: 0.5, cue: 'whoosh' },
    { id: 'impact', shot: 'slam', step: 2, at: 0.95, swap: true, cue: 'impact' },
    { id: 'burn', shot: 'seal', step: 3, at: 1.25, cue: 'title' },
    { id: 'hold', shot: 'title', step: 4, at: 1.55, showTitle: true, cue: 'resolve' },
  ],
  draft: [
    { id: 'shuffle', shot: 'orbit', step: 0, at: 0, cue: 'charge' },
    { id: 'lock1', shot: 'slot1', step: 1, at: 0.55, cue: 'lock' },
    { id: 'lock2', shot: 'slot2', step: 2, at: 0.9, swap: true, cue: 'lock' },
    { id: 'lock3', shot: 'slot3', step: 3, at: 1.25, cue: 'lock' },
    { id: 'walk', shot: 'hero', step: 4, at: 1.6, cue: 'hit' },
    { id: 'hold', shot: 'title', step: 5, at: 1.95, showTitle: true, cue: 'resolve' },
  ],
  lottery: [
    { id: 'summon', shot: 'orbit', step: 0, at: 0, cue: 'charge' },
    { id: 'spin', shot: 'spin', step: 1, at: 0.5, cue: 'whoosh' },
    { id: 'drop', shot: 'ball', step: 2, at: 1.0, cue: 'tick' },
    { id: 'impact', shot: 'slam', step: 3, at: 1.45, swap: true, cue: 'impact' },
    { id: 'result', shot: 'reveal', step: 4, at: 1.7, cue: 'title' },
    { id: 'hold', shot: 'title', step: 5, at: 2.0, showTitle: true, cue: 'resolve' },
  ],
};

export const PHASE_SHORT_BEATS: Record<PhaseVariant, readonly PhaseBeat[]> = {
  seal: [
    { id: 'charge', shot: 'wide', step: 0, at: 0, cue: 'charge' },
    { id: 'curtain', shot: 'push', step: 1, at: 0.25, cue: 'whoosh' },
    { id: 'impact', shot: 'slam', step: 2, at: 0.5, swap: true, cue: 'impact' },
    { id: 'burn', shot: 'seal', step: 3, at: 0.68, cue: 'title' },
    { id: 'hold', shot: 'title', step: 4, at: 0.84, showTitle: true, cue: 'resolve' },
  ],
  draft: [
    { id: 'shuffle', shot: 'orbit', step: 0, at: 0, cue: 'charge' },
    { id: 'lock1', shot: 'slot1', step: 1, at: 0.28, cue: 'lock' },
    { id: 'lock2', shot: 'slot2', step: 2, at: 0.48, swap: true, cue: 'lock' },
    { id: 'lock3', shot: 'slot3', step: 3, at: 0.68, cue: 'lock' },
    { id: 'walk', shot: 'hero', step: 4, at: 0.88, cue: 'hit' },
    { id: 'hold', shot: 'title', step: 5, at: 1.04, showTitle: true, cue: 'resolve' },
  ],
  lottery: [
    { id: 'summon', shot: 'orbit', step: 0, at: 0, cue: 'charge' },
    { id: 'spin', shot: 'spin', step: 1, at: 0.26, cue: 'whoosh' },
    { id: 'drop', shot: 'ball', step: 2, at: 0.52, cue: 'tick' },
    { id: 'impact', shot: 'slam', step: 3, at: 0.78, swap: true, cue: 'impact' },
    { id: 'result', shot: 'reveal', step: 4, at: 0.92, cue: 'title' },
    { id: 'hold', shot: 'title', step: 5, at: 1.08, showTitle: true, cue: 'resolve' },
  ],
};

function table(variant: PhaseVariant, short: boolean): readonly PhaseBeat[] {
  return short ? PHASE_SHORT_BEATS[variant] : PHASE_BEATS[variant];
}

export function phaseBeats(variant: PhaseVariant, short = false): readonly PhaseBeat[] {
  return table(variant, short);
}

export function phaseDuration(variant: PhaseVariant, short = false): number {
  return short ? PHASE_SHORT_DURATIONS[variant] : PHASE_DURATIONS[variant];
}

export function beatAt(variant: PhaseVariant, t: number, short = false): PhaseBeat {
  const beats = table(variant, short);
  let current = beats[0];
  for (const beat of beats) {
    if (t >= beat.at) current = beat;
  }
  return current;
}

export function getBeat(variant: PhaseVariant, id: string, short = false): PhaseBeat {
  const beat = table(variant, short).find((b) => b.id === id);
  if (!beat) throw new Error(`Unknown ${variant} beat: ${id}`);
  return beat;
}

export function beatTime(variant: PhaseVariant, id: string, short = false): number {
  return getBeat(variant, id, short).at;
}

export function beatStep(variant: PhaseVariant, id: string, short = false): number {
  return getBeat(variant, id, short).step;
}

export function beatForStep(variant: PhaseVariant, step: number, short = false): PhaseBeat {
  const beats = table(variant, short);
  return beats.find((b) => b.step === step) ?? beats[0];
}

export function getSwapBeat(variant: PhaseVariant, short = false): PhaseBeat {
  const beats = table(variant, short);
  return beats.find((b) => b.swap) ?? beats[0];
}
