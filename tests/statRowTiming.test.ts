import { describe, expect, it } from 'vitest';
import { STAT_ROW_MAX_MS, STAT_ROW_MIN_MS, statRowHoldMs } from '../src/utils/statRowTiming';

describe('stat row timing', () => {
  it('holds about 1s for blowouts', () => {
    expect(statRowHoldMs(80, 100)).toBe(STAT_ROW_MIN_MS);
    expect(statRowHoldMs(50, 100)).toBe(1000);
  });

  it('holds longer for close rows and ties', () => {
    expect(statRowHoldMs(5, 100)).toBeGreaterThan(1600);
    expect(statRowHoldMs(0, 100, true)).toBe(STAT_ROW_MAX_MS);
    expect(statRowHoldMs(20, 100)).toBeGreaterThan(statRowHoldMs(40, 100));
  });
});
