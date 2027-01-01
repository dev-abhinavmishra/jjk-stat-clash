import { describe, expect, it } from 'vitest';
import { advanceCutsceneClock } from '../src/cutscenes/core/engine';

describe('advanceCutsceneClock', () => {
  it('advances the timeline by the full real frame time', () => {
    // A 400 ms frame at 2.5 fps must still advance 0.4 s, not 0.2 s.
    const step = advanceCutsceneClock(0.5, 0.4, 2.5);
    expect(step.elapsed).toBeCloseTo(0.9, 5);
    expect(step.finished).toBe(false);
  });

  it('caps only the effects delta for particles', () => {
    const step = advanceCutsceneClock(0, 1.25, 5);
    expect(step.elapsed).toBeCloseTo(1.25, 5);
    expect(step.effectDt).toBeCloseTo(0.2, 5);
  });

  it('clamps at the duration and reports finish', () => {
    const step = advanceCutsceneClock(2.3, 0.5, 2.5);
    expect(step.elapsed).toBe(2.5);
    expect(step.finished).toBe(true);
  });

  it('ignores negative or non-finite frame deltas', () => {
    expect(advanceCutsceneClock(1, -0.5, 2.5)).toEqual({
      elapsed: 1,
      effectDt: 0,
      finished: false,
    });
    expect(advanceCutsceneClock(1, Number.NaN, 2.5).elapsed).toBe(1);
  });
});
