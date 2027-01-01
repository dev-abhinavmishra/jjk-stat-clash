import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { canAutoPlayCutscenes } from '../cutscenes/utils';
import { CutsceneBoundary } from '../cutscenes/CutsceneBoundary';
import { markCutsceneSeen, peekCutsceneVariant, type CutsceneVariant } from '../cutscenes/settings';

const PhaseTransitionCutscene = lazy(
  () => import('../cutscenes/phaseTransition/PhaseTransitionCutscene')
);
const LegacyPhaseTransition = lazy<React.ComponentType<PhaseTransitionProps>>(async () => {
  try {
    const m = await import('./PhaseTransitionLegacy');
    return { default: m.LegacyPhaseTransition };
  } catch {
    return {
      default: function FailedLegacyTransition(props) {
        const fired = React.useRef(false);
        React.useEffect(() => {
          if (fired.current) return;
          fired.current = true;
          props.onPhaseSwap();
          props.onComplete();
        }, [props]);
        return null;
      },
    };
  }
});

/** Safety timeout for a cutscene that stalls before/after its own swap beat. */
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

/** If the lazy chunk has not arrived after this long, use the classic overlay. */
const LOAD_TIMEOUT_MS = 7000;

function LoadProbe({ onLoad }: { onLoad: () => void }) {
  useEffect(() => {
    onLoad();
  }, [onLoad]);
  return null;
}

/**
 * Shown while the lazy transition chunk loads. The backdrop stays transparent
 * (no black frame); a small hint fades in only if the wait is noticeable and
 * a tap / Space / Esc jumps straight to the classic overlay.
 */
export function PhaseLoadingFallback({
  onSkip,
  hint = 'Loading transition',
  timeoutMs,
}: {
  onSkip: () => void;
  hint?: string;
  /** Auto-continue if the pending chunk never arrives. */
  timeoutMs?: number;
}) {
  const [showHint, setShowHint] = useState(false);
  const skipRef = useRef(onSkip);
  skipRef.current = onSkip;
  useEffect(() => {
    const timer = window.setTimeout(() => setShowHint(true), 250);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === ' ' || event.key === 'Escape') {
        event.preventDefault();
        skipRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, []);
  useEffect(() => {
    if (!timeoutMs) return;
    const timer = window.setTimeout(() => skipRef.current(), timeoutMs);
    return () => window.clearTimeout(timer);
  }, [timeoutMs]);
  return (
    <div
      className="fixed inset-0 z-[100] cursor-pointer"
      role="status"
      aria-live="polite"
      aria-label={hint}
      data-testid="phase-loading"
      onPointerDown={(event) => {
        event.preventDefault();
        skipRef.current();
      }}
    >
      {showHint && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-red-900/40 bg-zinc-950/90 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-300">
          {hint} · Tap to continue
        </div>
      )}
    </div>
  );
}

/**
 * Phase transition wrapper.
 *
 * - Normal devices: plays the lazy 3D cutscene (click / Space / Esc skips it).
 * - WebGL off, reduced motion, load timeout or render failure: falls back to
 *   the original TransitionFX overlay, so the draft flow never blocks.
 */
export function PhaseTransition(props: PhaseTransitionProps) {
  const { onPhaseSwap, onComplete, topKanji, topEnglish, bottomPhase, bottomTitle, names } = props;
  const enabled = useMemo(() => canAutoPlayCutscenes(), []);
  const [fallback, setFallback] = useState(!enabled);
  const [loaded, setLoaded] = useState(false);
  const [legacyLoaded, setLegacyLoaded] = useState(false);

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
  const cutsceneOff = enabled && cutsceneVariant === 'off';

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

  // Off skips the transition at once (no legacy wait); otherwise remember it played once.
  useEffect(() => {
    if (!enabled) return;
    if (!cutsceneOff) {
      markCutsceneSeen(cutsceneId);
      return;
    }
    if (firedRef.current) return;
    firedRef.current = true;
    callSwap();
    completeRef.current();
  }, [enabled, cutsceneOff, cutsceneId, callSwap]);

  const markLoaded = useCallback(() => setLoaded(true), []);
  const markLegacyLoaded = useCallback(() => setLegacyLoaded(true), []);
  const fallbackNow = useCallback(() => setFallback(true), []);
  const skipToEnd = useCallback(() => finishRef.current(), []);

  // While the legacy chunk itself downloads (or stalls), keep a skip panel and
  // auto-continue so the draft flow still never hangs.
  useEffect(() => {
    if (!fallback || legacyLoaded) return;
    const timer = window.setTimeout(() => {
      if (!firedRef.current) finishRef.current();
    }, SWAP_SAFETY_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [fallback, legacyLoaded]);

  // Safety net for the phase swap: the cutscene fires `onSwapBeat` at its own
  // impact beat (after it has actually loaded); this timer only covers a scene
  // that stalls mid-way, and starts counting once the chunk is mounted.
  useEffect(() => {
    if (!enabled || fallback || !loaded) return;
    const timer = window.setTimeout(() => {
      if (!firedRef.current) callSwap();
    }, SWAP_SAFETY_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, fallback, loaded, callSwap]);

  // Never hang on a slow or broken lazy chunk.
  useEffect(() => {
    if (!enabled || fallback || loaded) return;
    const timer = window.setTimeout(() => {
      if (!loaded) setFallback(true);
    }, LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, fallback, loaded]);

  if (cutsceneOff) return null;

  if (fallback) {
    return (
      <Suspense
        fallback={<PhaseLoadingFallback hint="Loading legacy transition" onSkip={skipToEnd} />}
      >
        <LoadProbe onLoad={markLegacyLoaded} />
        <LegacyPhaseTransition {...props} />
      </Suspense>
    );
  }

  return (
    <CutsceneBoundary onError={fallbackNow}>
      <Suspense fallback={<PhaseLoadingFallback onSkip={fallbackNow} />}>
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
          onClose={() => finishRef.current()}
          onError={fallbackNow}
        />
      </Suspense>
    </CutsceneBoundary>
  );
}
