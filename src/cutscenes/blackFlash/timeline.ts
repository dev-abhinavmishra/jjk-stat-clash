/** Timeline for the Black Flash cutscene. Pure data, no Three.js. */

export const BLACK_FLASH_MIN_HITS = 1;
export const BLACK_FLASH_MAX_HITS = 5;
/** Each impact freezes for 100 ms. */
export const BLACK_FLASH_IMPACT_HOLD = 0.1;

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

interface BlackFlashPacing {
  intro: number;
  attack: number;
  strike: number;
  dash: number;
  recover: number;
  swap: number;
  extraStrike: number;
  extraDash: number;
  extraRecover: number;
  outro: number;
}

/** Full: first hit at 0.78s, one hit 2.26s, +0.30s per extra hit. */
const FULL_PACING: BlackFlashPacing = {
  intro: 0.46,
  attack: 0.2,
  strike: 0.06,
  dash: 0.06,
  recover: 0.16,
  swap: 0.06,
  extraStrike: 0.04,
  extraDash: 0.04,
  extraRecover: 0.06,
  outro: 1.22,
};

/** Short: first hit at 0.46s, one hit 1.36s, +0.22s per extra hit. */
const SHORT_PACING: BlackFlashPacing = {
  intro: 0.24,
  attack: 0.14,
  strike: 0.04,
  dash: 0.04,
  recover: 0.08,
  swap: 0.04,
  extraStrike: 0.03,
  extraDash: 0.03,
  extraRecover: 0.02,
  outro: 0.72,
};

export function buildBlackFlashTimeline(rawHits: number, short = false): BlackFlashTimeline {
  const hits = clampHits(rawHits);
  const pace = short ? SHORT_PACING : FULL_PACING;
  const introEnd = pace.intro;
  const attackStart = introEnd;
  const attackEnd = attackStart + pace.attack;

  let cursor = attackEnd;
  const events: BlackFlashEvent[] = [];

  for (let i = 1; i <= hits; i++) {
    const start = cursor;
    const first = i === 1;
    const swapStart = first ? null : cursor;
    const swapEnd = first ? null : cursor + pace.swap;
    if (swapEnd !== null) cursor = swapEnd;

    const strikeStart = cursor;
    const anticipationEnd = strikeStart + (first ? pace.strike : pace.extraStrike);
    const dashStart = anticipationEnd;
    const dashEnd = dashStart + (first ? pace.dash : pace.extraDash);
    const impactStart = dashEnd;
    const impactEnd = impactStart + BLACK_FLASH_IMPACT_HOLD;
    const recoverEnd = impactEnd + (first ? pace.recover : pace.extraRecover);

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
  const duration = outroStart + pace.outro;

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
