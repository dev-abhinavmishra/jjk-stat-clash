export const STAT_ROW_MIN_MS = 1000;
export const STAT_ROW_MAX_MS = 1800;

/**
 * How long a stat row holds before the clash moves on.
 * Blowouts (margin >= 50% of the winning value) hold about 1s; close rows
 * (small margin or a tie) stretch toward ~1.8s so the result stays readable.
 */
export function statRowHoldMs(margin: number, topValue: number, tied = false): number {
  if (tied) return STAT_ROW_MAX_MS;
  const ratio = Math.max(0, margin) / Math.max(1, topValue);
  const closeness = Math.max(0, Math.min(1, 1 - ratio / 0.5));
  return Math.round(STAT_ROW_MIN_MS + (STAT_ROW_MAX_MS - STAT_ROW_MIN_MS) * closeness);
}
