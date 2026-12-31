import { PHASE_DURATIONS, getSwapBeat, type PhaseVariant } from './beats';

export type { PhaseVariant } from './beats';

export interface PhaseTiming {
  /** Total runtime in seconds. */
  duration: number;
  /** Beat (seconds) where the draft phase swaps underneath the flash. */
  swapAt: number;
}

/** Derived from the shared beat table so the wrapper and the scene cannot drift. */
export const PHASE_TIMINGS: Record<PhaseVariant, PhaseTiming> = {
  seal: { duration: PHASE_DURATIONS.seal, swapAt: getSwapBeat('seal').at },
  draft: { duration: PHASE_DURATIONS.draft, swapAt: getSwapBeat('draft').at },
  lottery: { duration: PHASE_DURATIONS.lottery, swapAt: getSwapBeat('lottery').at },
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
