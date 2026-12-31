export type PhaseVariant = 'seal' | 'draft' | 'lottery';

export interface PhaseTiming {
  /** Total runtime in seconds. */
  duration: number;
  /** Beat (seconds) where the draft phase swaps underneath the flash. */
  swapAt: number;
}

export const PHASE_TIMINGS: Record<PhaseVariant, PhaseTiming> = {
  seal: { duration: 6.4, swapAt: 2.85 },
  draft: { duration: 6.6, swapAt: 2.55 },
  lottery: { duration: 7.2, swapAt: 4.35 },
};

export function pickPhaseVariant(
  topKanji: string,
  topEnglish: string,
  bottomTitle: string
): PhaseVariant {
  const hay = `${topKanji} ${topEnglish} ${bottomTitle}`.toLowerCase();
  if (/lottery|運命|抽/.test(hay)) return 'lottery';
  if (/draft|選別|選定/.test(hay)) return 'draft';
  return 'seal';
}
