import type { DraftSelection } from './PlayerCard';
import { ClashDuelGate } from '../cutscenes/clash-duel/ClashDuelGate';

/**
 * Clash start transition: plays the Gojo vs Sukuna clip cutscene (or the 3D
 * duel when explicitly selected with ?clash3d=1 / localStorage). On reduced
 * motion, Off, a load error or a render failure it cuts straight to the next
 * state with no animation — there is no legacy fallback animation.
 */
export function CursedConvergenceTransition(props: {
  players?: DraftSelection[];
  onPhaseSwap: () => void;
  onComplete: () => void;
}) {
  return <ClashDuelGate onPhaseSwap={props.onPhaseSwap} onComplete={props.onComplete} />;
}
