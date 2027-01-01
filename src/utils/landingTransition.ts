import { prefersReducedMotion } from '../cutscenes/utils';
import { isLowEndDevice } from '../cutscenes/core/quality';

/**
 * Landing page → game start page transition (Home → /play).
 *
 * Tiny state machine shared by Home, LocalDraft and the app-level overlay:
 *   idle → cover  (overlay covers the landing page while /play loads and paints)
 *        → reveal (slash / fade lifts off the fully painted game page)
 *        → idle   (overlay unmounted, game interactive)
 *
 * Reduced motion and low-end devices use a plain fast fade instead of the slash.
 */

export type LandingTransitionMode = 'slash' | 'fade';
export type LandingTransitionPhase = 'idle' | 'cover' | 'reveal';

export interface LandingTransitionState {
  phase: LandingTransitionPhase;
  mode: LandingTransitionMode;
  /** Increments on each new move so the overlay restarts its animations. */
  id: number;
}

/** Keep in sync with the `.lt-*` durations in src/index.css. */
export const LT_SLASH_COVER_MS = 210;
export const LT_SLASH_REVEAL_MS = 230;
export const LT_FADE_COVER_MS = 90;
export const LT_FADE_REVEAL_MS = 180;
/** Start the reveal anyway if the game page has not signalled its first paint. */
export const LT_PAINT_WATCHDOG_MS = 1200;

function pickMode(): LandingTransitionMode {
  return prefersReducedMotion() || isLowEndDevice() ? 'fade' : 'slash';
}

/** How long the cover should hold before the route swap, so the move never flashes. */
export function landingCoverMs(mode: LandingTransitionMode): number {
  return mode === 'slash' ? LT_SLASH_COVER_MS : LT_FADE_COVER_MS;
}

export function landingRevealMs(mode: LandingTransitionMode): number {
  return mode === 'slash' ? LT_SLASH_REVEAL_MS : LT_FADE_REVEAL_MS;
}

let state: LandingTransitionState = { phase: 'idle', mode: 'slash', id: 0 };
const listeners = new Set<() => void>();
let revealTimer: ReturnType<typeof setTimeout> | null = null;
let watchdogTimer: ReturnType<typeof setTimeout> | null = null;

function setState(next: LandingTransitionState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

function clearRevealTimer(): void {
  if (revealTimer !== null) {
    clearTimeout(revealTimer);
    revealTimer = null;
  }
}

function clearWatchdog(): void {
  if (watchdogTimer !== null) {
    clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
}

export function subscribeLandingTransition(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLandingTransitionState(): LandingTransitionState {
  return state;
}

/** Start the move: the overlay covers the screen at once. Returns the chosen mode. */
export function startLandingTransition(): LandingTransitionMode {
  clearRevealTimer();
  clearWatchdog();
  const mode = pickMode();
  setState({ phase: 'cover', mode, id: state.id + 1 });
  return mode;
}

/** The router is handing over to /play: bound the wait for the first paint. */
export function noteLandingNavigated(): void {
  if (state.phase !== 'cover') return;
  clearWatchdog();
  watchdogTimer = setTimeout(() => {
    watchdogTimer = null;
    if (state.phase === 'cover') beginReveal();
  }, LT_PAINT_WATCHDOG_MS);
}

/** LocalDraft calls this after the game start screen has painted under the cover. */
export function markLandingPainted(): void {
  if (state.phase !== 'cover') return;
  beginReveal();
}

function beginReveal(): void {
  if (state.phase !== 'cover') return;
  clearWatchdog();
  clearRevealTimer();
  const { mode, id } = state;
  setState({ phase: 'reveal', mode, id });
  revealTimer = setTimeout(() => {
    revealTimer = null;
    if (state.phase === 'reveal') setState({ phase: 'idle', mode, id });
  }, landingRevealMs(mode));
}
