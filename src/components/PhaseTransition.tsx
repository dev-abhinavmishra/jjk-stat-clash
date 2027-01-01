import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { canAutoPlayCutscenes } from '../cutscenes/utils';
import { CutsceneBoundary } from '../cutscenes/CutsceneBoundary';
import { markCutsceneSeen, peekCutsceneVariant, type CutsceneVariant } from '../cutscenes/settings';

const PhaseTransitionCutscene = lazy(
  () => import('../cutscenes/phaseTransition/PhaseTransitionCutscene')
);

/** Safety timeout for the phase swap if the cutscene stalls before its swap beat. */
const SWAP_SAFETY_TIMEOUT_MS = 6500;

type PhaseVariant = 'lottery' | 'draft' | 'seal';

/** Local copy of the routing regex so `timings` stays out of ordinary play. */
function pickPhaseVariant(topKanji: string, topEnglish: string, bottomTitle: string): PhaseVariant {
  const hay = `${topKanji} ${topEnglish} ${bottomTitle}`.toLowerCase();
  if (/lottery|運命|抽/.test(hay)) return 'lottery';
  if (/draft|選別|選定/.test(hay)) return 'draft';
  return 'seal';
}

interface PhaseTransitionProps {
  onPhaseSwap: () => void;
  onComplete: () => void;
  topKanji: string;
  topEnglish: string;
  bottomPhase: string;
  bottomTitle: string;
  /** Player display names burned into the transition typography. */
  names?: string[];
}

function LoadProbe({ onLoad }: { onLoad: () => void }) {
  useEffect(() => {
    onLoad();
  }, [onLoad]);
  return null;
}

/**
 * Phase transition wrapper.
 *
 * - Normal devices: plays the lazy DOM/3D transition; click / Space / Esc skips it.
 * - Off setting, reduced motion, no WebGL, load error or render failure: cuts
 *   straight to the next state with no animation. There is no second or legacy
 *   transition animation.
 */
export function PhaseTransition(props: PhaseTransitionProps) {
  const { onPhaseSwap, onComplete, topKanji, topEnglish, bottomPhase, bottomTitle, names } = props;
  const enabled = useMemo(() => canAutoPlayCutscenes(), []);
  const [loaded, setLoaded] = useState(false);

  const swappedRef = useRef(false);
  const firedRef = useRef(false);
  const swapRef = useRef(onPhaseSwap);
  const completeRef = useRef(onComplete);
  swapRef.current = onPhaseSwap;
  completeRef.current = onComplete;

  const variant = pickPhaseVariant(topKanji, topEnglish, bottomTitle);
  const cutsceneId = `phase-${variant}`;
  const variantRef = useRef<CutsceneVariant | null>(null);
  if (variantRef.current === null) variantRef.current = peekCutsceneVariant(cutsceneId);
  const cutsceneVariant = variantRef.current;
  const cutsceneOff = cutsceneVariant === 'off';
  const canPlay = enabled && !cutsceneOff;

  const callSwap = useCallback(() => {
    if (swappedRef.current) return;
    swappedRef.current = true;
    swapRef.current();
  }, []);

  const finish = () => {
    if (firedRef.current) return;
    firedRef.current = true;
    callSwap();
    completeRef.current();
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // Off or unable to play (reduced motion / no WebGL): cut to the next state at once.
  // Otherwise remember it played once.
  useEffect(() => {
    if (canPlay) {
      markCutsceneSeen(cutsceneId);
      return;
    }
    if (firedRef.current) return;
    firedRef.current = true;
    callSwap();
    completeRef.current();
  }, [canPlay, cutsceneId, callSwap]);

  const markLoaded = useCallback(() => setLoaded(true), []);
  const skipToEnd = useCallback(() => finishRef.current(), []);

  // Safety net for the phase swap: the cutscene fires `onSwapBeat` at its own
  // beat; this timer only swaps the underlying phase if the scene stalls.
  // It never changes the animation that is playing.
  useEffect(() => {
    if (!canPlay || !loaded) return;
    const timer = window.setTimeout(() => {
      if (!firedRef.current) callSwap();
    }, SWAP_SAFETY_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [canPlay, loaded, callSwap]);

  if (!canPlay) return null;

  return (
    <CutsceneBoundary onError={skipToEnd}>
      <Suspense fallback={null}>
        <LoadProbe onLoad={markLoaded} />
        <PhaseTransitionCutscene
          onSwapBeat={callSwap}
          variant={variant}
          short={cutsceneVariant === 'short'}
          kanji={topKanji}
          eyebrow={`${topEnglish} // ${bottomPhase}`}
          title={bottomTitle}
          subtitle={`${bottomPhase} // ${topEnglish}`}
          names={names}
          onClose={skipToEnd}
          onError={skipToEnd}
        />
      </Suspense>
    </CutsceneBoundary>
  );
}
