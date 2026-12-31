// One clean entry for the Gojo vs Sukuna clash duel.
// Other systems only need: mountClashDuel(container, { onDone, ... }) -> { play, skip, dispose }.
// The heavy three.js code is loaded through dynamic imports by callers so it
// only reaches a player's browser when a clash actually starts.
import './styles.css';
import {
  mountClashDuel,
  ClashDuelUnsupportedError,
  type ClashDuelHandle,
  type ClashDuelOptions,
  type ClashDuelDebugApi,
  type DoneReason,
} from './duel';
import { prefersReducedMotion, hasWebGL, duelSupported } from './guards';

export { mountClashDuel, ClashDuelUnsupportedError, prefersReducedMotion, hasWebGL, duelSupported };
export type { ClashDuelHandle, ClashDuelOptions, ClashDuelDebugApi, DoneReason };
export { DURATION, BEATS } from './timeline';
