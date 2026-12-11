import { MatchCinematic } from './MatchCinematic';

interface PhaseTransitionProps {
  onPhaseSwap: () => void;
  onComplete: () => void;
  topKanji: string;
  topEnglish: string;
  bottomPhase: string;
  bottomTitle: string;
}

export function PhaseTransition({
  topKanji,
  topEnglish,
  bottomPhase,
  bottomTitle,
  ...callbacks
}: PhaseTransitionProps) {
  const variant = /ban|seal/i.test(bottomTitle)
    ? 'seal'
    : /lottery/i.test(bottomTitle)
      ? 'lottery'
      : 'draft';
  return (
    <MatchCinematic
      variant={variant}
      glyph={topKanji}
      title={bottomTitle}
      subtitle={[bottomPhase, topEnglish].filter(Boolean).join(' / ')}
      {...callbacks}
    />
  );
}
