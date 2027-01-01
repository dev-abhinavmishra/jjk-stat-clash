import { describe, expect, it } from 'vitest';
import {
  PHASE_DURATIONS,
  PHASE_SHORT_DURATIONS,
  beatAt,
  getSwapBeat,
  phaseBeats,
} from '../src/cutscenes/phaseTransition/beats';
import { PHASE_TIMINGS, getPhaseTiming } from '../src/cutscenes/phaseTransition/timings';

describe('phase transition pacing', () => {
  it('runs 2.4–2.8s full and 1.25–1.5s short', () => {
    expect(PHASE_DURATIONS).toEqual({ seal: 2.4, draft: 2.6, lottery: 2.8 });
    expect(PHASE_SHORT_DURATIONS).toEqual({ seal: 1.25, draft: 1.4, lottery: 1.5 });
  });

  it('keeps the phase swap on the shared beat table', () => {
    for (const variant of ['seal', 'draft', 'lottery'] as const) {
      const full = getSwapBeat(variant);
      const short = getSwapBeat(variant, true);
      expect(full.swap).toBe(true);
      expect(short.swap).toBe(true);
      expect(beatAt(variant, full.at).id).toBe(full.id);
      expect(beatAt(variant, short.at, true).id).toBe(short.id);
      expect(PHASE_TIMINGS[variant].swapAt).toBe(full.at);
      expect(getPhaseTiming(variant, true).swapAt).toBe(short.at);
      expect(phaseBeats(variant, true)).toHaveLength(phaseBeats(variant).length);
    }
  });

  it('resolves every beat the DOM effect overlay reads (draft included)', () => {
    const required: Record<string, string[]> = {
      seal: ['charge', 'curtain', 'burn', 'hold'],
      draft: ['shuffle', 'lock1', 'lock2', 'lock3', 'walk', 'hold'],
      lottery: ['summon', 'spin', 'impact', 'result', 'hold'],
    };
    for (const variant of ['seal', 'draft', 'lottery'] as const) {
      for (const short of [false, true]) {
        for (const id of required[variant]) {
          expect(
            phaseBeats(variant, short).some((b) => b.id === id),
            `${variant} ${short ? 'short' : 'full'} is missing beat ${id}`
          ).toBe(true);
        }
        // The impact flash always fires on the swap beat.
        expect(getSwapBeat(variant, short).swap).toBe(true);
      }
    }
  });
});
