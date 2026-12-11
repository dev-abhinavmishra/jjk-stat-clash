import type { DraftSelection } from './PlayerCard';
import { MatchCinematic } from './MatchCinematic';

export function CursedConvergenceTransition({
  players,
  ...callbacks
}: {
  players?: DraftSelection[];
  onPhaseSwap: () => void;
  onComplete: () => void;
}) {
  return (
    <MatchCinematic
      variant="clash"
      glyph="激突"
      title="Cursed Convergence"
      subtitle="Clash"
      players={players?.map((p, i) => p.playerName || `Player ${i + 1}`)}
      {...callbacks}
    />
  );
}
