/** Timeline for the Black Flash cutscene. Pure data, no Three.js. */

export const BLACK_FLASH_MIN_HITS = 1;
export const BLACK_FLASH_MAX_HITS = 5;

export function clampHits(raw: number): number {
  const n = Math.floor(Number.isFinite(raw) ? raw : BLACK_FLASH_MIN_HITS);
  return Math.min(BLACK_FLASH_MAX_HITS, Math.max(BLACK_FLASH_MIN_HITS, n));
}

export interface BlackFlashEvent {
  /** 1-based hit number. */
  index: number;
  /** Start of the whole beat (swap start for hits after the first). */
  start: number;
  swapStart: number | null;
  swapEnd: number | null;
  strikeStart: number;
  anticipationEnd: number;
  dashStart: number;
  dashEnd: number;
  impactStart: number;
  impactEnd: number;
  recoverEnd: number;
}

export interface BlackFlashTimeline {
  hits: number;
  introEnd: number;
  attackStart: number;
  attackEnd: number;
  events: BlackFlashEvent[];
  outroStart: number;
  duration: number;
}

export function buildBlackFlashTimeline(rawHits: number): BlackFlashTimeline {
  const hits = clampHits(rawHits);
  const introEnd = 3.55;
  const attackStart = introEnd;
  const attackEnd = attackStart + 0.95;

  let cursor = attackEnd;
  const events: BlackFlashEvent[] = [];

  for (let i = 1; i <= hits; i++) {
    const start = cursor;
    const swapStart = i > 1 ? cursor : null;
    const swapEnd = i > 1 ? cursor + 0.36 : null;
    if (swapEnd !== null) cursor = swapEnd;

    const strikeStart = cursor;
    const anticipationEnd = strikeStart + (i === 1 ? 0.28 : 0.16);
    const dashStart = anticipationEnd;
    const dashEnd = dashStart + (i === 1 ? 0.1 : 0.09);
    const impactStart = dashEnd;
    const impactEnd = impactStart + 0.24;
    const recoverEnd = impactEnd + (i === 1 ? 0.38 : 0.15);

    events.push({
      index: i,
      start,
      swapStart,
      swapEnd,
      strikeStart,
      anticipationEnd,
      dashStart,
      dashEnd,
      impactStart,
      impactEnd,
      recoverEnd,
    });
    cursor = recoverEnd;
  }

  const outroStart = cursor;
  // 3.0s outro: the title card appears 0.78s in and holds ~2.2s.
  const duration = outroStart + 3.0;

  return { hits, introEnd, attackStart, attackEnd, events, outroStart, duration };
}

export type BlackFlashPhase =
  'intro' | 'attack' | 'swap' | 'strike' | 'dash' | 'impact' | 'recover' | 'outro';

export type BlackFlashShot =
  | 'wide'
  | 'yuji'
  | 'hanami'
  | 'duel'
  | 'attack'
  | 'swap'
  | 'strike'
  | 'dash'
  | 'impact'
  | 'recover'
  | 'launch'
  | 'hero';

export interface BlackFlashOverlayState {
  phase: BlackFlashPhase;
  shot: BlackFlashShot;
  /** Hits landed so far (0..total). */
  hit: number;
  total: number;
  showTitle: boolean;
}
