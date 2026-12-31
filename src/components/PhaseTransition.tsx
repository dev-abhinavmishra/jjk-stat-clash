import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LegacyPhaseTransition } from './PhaseTransitionLegacy';
import { canAutoPlayCutscenes } from '../cutscenes/utils';
import { CutsceneBoundary } from '../cutscenes/CutsceneBoundary';

const PhaseTransitionCutscene = lazy(
  () => import('../cutscenes/phaseTransition/PhaseTransitionCutscene')
);

interface PhaseTransitionProps {
  onPhaseSwap: () => void;
  onComplete: () => void;
  topKanji: string;
  topEnglish: string;
  bottomPhase: string;
  bottomTitle: string;
}

/** Background swap happens under cover of the 3D impact flash. */
const SWAP_AT_MS = 1500;
/** If the lazy chunk has not arrived after this long, use the classic overlay. */
const LOAD_TIMEOUT_MS = 7000;

type PhaseVariant = 'seal' | 'draft' | 'lottery';

function pickVariant(topKanji: string, topEnglish: string, bottomTitle: string): PhaseVariant {
  const hay = `${topKanji} ${topEnglish} ${bottomTitle}`.toLowerCase();
  if (/lottery|運命|抽/.test(hay)) return 'lottery';
  if (/draft|選別|選定/.test(hay)) return 'draft';
  if (/ban|封印|拒否|seal/.test(hay)) return 'seal';
  return 'seal';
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
 * - Normal devices: plays the lazy 3D cutscene (click / Space / Esc skips it).
 * - WebGL off, reduced motion, load timeout or render failure: falls back to
 *   the original TransitionFX overlay, so the draft flow never blocks.
 */
export function PhaseTransition(props: PhaseTransitionProps) {
  const { onPhaseSwap, onComplete, topKanji, topEnglish, bottomPhase, bottomTitle } = props;
  const enabled = useMemo(() => canAutoPlayCutscenes(), []);
  const [fallback, setFallback] = useState(!enabled);
  const [loaded, setLoaded] = useState(false);

  const swappedRef = useRef(false);
  const firedRef = useRef(false);
  const swapRef = useRef(onPhaseSwap);
  const completeRef = useRef(onComplete);
  swapRef.current = onPhaseSwap;
  completeRef.current = onComplete;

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

  const markLoaded = useCallback(() => setLoaded(true), []);

  // Swap the draft phase underneath the cutscene at the impact beat.
  useEffect(() => {
    if (!enabled || fallback) return;
    const timer = window.setTimeout(() => {
      if (!firedRef.current) callSwap();
    }, SWAP_AT_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, fallback, callSwap]);

  // Never hang on a slow or broken lazy chunk.
  useEffect(() => {
    if (!enabled || fallback || loaded) return;
    const timer = window.setTimeout(() => {
      if (!loaded) setFallback(true);
    }, LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, fallback, loaded]);

  if (fallback) {
    return <LegacyPhaseTransition {...props} />;
  }

  const variant = pickVariant(topKanji, topEnglish, bottomTitle);

  return (
    <CutsceneBoundary onError={() => setFallback(true)}>
      <Suspense fallback={<div className="fixed inset-0 z-[100] bg-black" aria-hidden="true" />}>
        <LoadProbe onLoad={markLoaded} />
        <PhaseTransitionCutscene
          variant={variant}
          kanji={topKanji}
          eyebrow={`${topEnglish} // ${bottomPhase}`}
          title={bottomTitle}
          subtitle={`${bottomPhase} // ${topEnglish}`}
          onClose={() => finishRef.current()}
        />
      </Suspense>
    </CutsceneBoundary>
  );
}
