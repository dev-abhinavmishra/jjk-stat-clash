import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  clashRendererPreference,
  clipsSupported,
  duelSupported,
  prefersReducedMotion,
} from './guards';
import type { ClashDuelHandle } from './index';
import { markCutsceneSeen, peekCutsceneVariant, type CutsceneVariant } from '../settings';

type GatePhase = 'loading' | 'playing' | 'fallback' | 'done';
type Renderer = 'clips' | '3d' | 'legacy' | null;

type ActiveHandle = {
  play(): void;
  pause?(): void;
  skip(): void;
  dispose(): void;
  readonly duration?: number;
};

/** Give up on a stalled chunk or first clip and fall through to the fallback. */
const LOAD_WATCHDOG_MS = 9000;

interface ClashDuelGateProps {
  /** The existing clash transition, rendered when clips, the duel and guards all fail. */
  fallback: React.ReactNode;
  onPhaseSwap: () => void;
  onComplete: () => void;
  /** Extra class for the overlay wrapper. */
  className?: string;
}

/**
 * Drop-in wrapper around the legacy clash transition.
 *
 * Default renderer: the clip cutscene (real anime clips, its own lazy chunk and
 * lazy video files). If the clips fail to load or prepare, the 3D duel takes
 * over automatically; `?clash3d=1` or localStorage 'jjk-clash-renderer' = '3d'
 * forces the 3D duel directly. If the 3D duel is unsupported (reduced motion,
 * no WebGL) or fails, the legacy CSS transition runs. onPhaseSwap fires
 * immediately and onComplete fires exactly once (finish, skip or fallback).
 */
export function ClashDuelGate({
  fallback,
  onPhaseSwap,
  onComplete,
  className,
}: ClashDuelGateProps) {
  const [phase, setPhase] = useState<GatePhase>('loading');
  const [exiting, setExiting] = useState(false);
  const [renderer, setRenderer] = useState<Renderer>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<ActiveHandle | null>(null);
  const completedRef = useRef(false);
  const swappedRef = useRef(false);
  const skippedRef = useRef(false);
  const phaseRef = useRef<GatePhase>('loading');
  const exitingRef = useRef(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const variantRef = useRef<CutsceneVariant | null>(null);
  if (variantRef.current === null) variantRef.current = peekCutsceneVariant('clash-clip');
  const runRef = useRef(0);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onPhaseSwapRef = useRef(onPhaseSwap);
  onCompleteRef.current = onComplete;
  onPhaseSwapRef.current = onPhaseSwap;
  phaseRef.current = phase;

  // Single completion owner: clips finish/skip, 3D finish/skip, fallback finish
  // and every error path all funnel through here, so onComplete fires once.
  const finishOnce = useCallback((_reason: 'complete' | 'skip' | 'fallback' | 'error') => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  // Exit with the same 180 ms wipe as the other in-game cutscenes, then complete.
  // The handle stays mounted under the wipe until the cover is complete.
  const beginExit = useCallback(
    (reason: 'complete' | 'skip' | 'fallback' | 'error') => {
      if (completedRef.current || exitingRef.current) return;
      exitingRef.current = true;
      setExiting(true);
      exitTimerRef.current = setTimeout(() => {
        exitTimerRef.current = null;
        try {
          handleRef.current?.dispose();
        } catch {
          /* ignore */
        }
        handleRef.current = null;
        setPhase('done');
        finishOnce(reason);
      }, 180);
    },
    [finishOnce]
  );

  useEffect(() => {
    // phase swap happens immediately — the cutscene is purely cosmetic
    if (!swappedRef.current) {
      swappedRef.current = true;
      onPhaseSwapRef.current();
    }
    // Reduced motion skips every animated clash renderer, as before.
    if (!clipsSupported()) {
      setRenderer('legacy');
      setPhase('fallback');
      return;
    }

    const clipVariant = variantRef.current ?? 'full';
    if (clipVariant === 'off') {
      setPhase('done');
      finishOnce('skip');
      return;
    }
    markCutsceneSeen('clash-clip');

    let cancelled = false;
    const clearWatchdog = () => {
      if (watchdogRef.current) {
        clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
    };
    const disposeHandle = () => {
      try {
        handleRef.current?.dispose();
      } catch {
        /* ignore */
      }
      handleRef.current = null;
    };
    const nextRun = () => ++runRef.current;

    const showLegacy = (run: number) => {
      if (cancelled || run !== runRef.current || completedRef.current) return;
      clearWatchdog();
      disposeHandle();
      setRenderer('legacy');
      setPhase('fallback');
    };

    const start3D = async (run: number) => {
      if (cancelled || run !== runRef.current || completedRef.current) return;
      setRenderer('3d');
      setPhase('loading');
      if (!duelSupported()) {
        showLegacy(run);
        return;
      }
      clearWatchdog();
      watchdogRef.current = setTimeout(() => {
        if (!cancelled && run === runRef.current && phaseRef.current === 'loading') {
          showLegacy(run);
        }
      }, LOAD_WATCHDOG_MS);
      try {
        const mod = await import('./index');
        if (cancelled || run !== runRef.current || skippedRef.current) return;
        const el = containerRef.current;
        if (!el) throw new Error('no-duel-container');
        const handle: ClashDuelHandle = await mod.mountClashDuel(el, {
          keys: false,
          quality: 'auto',
          debug: false,
          onDone: (reason) => {
            if (cancelled || run !== runRef.current) return;
            clearWatchdog();
            beginExit(reason);
          },
          onError: () => {
            if (!cancelled && run === runRef.current && phaseRef.current === 'playing') {
              showLegacy(run);
            }
          },
        });
        // The watchdog may have switched to the legacy fallback while the chunk
        // or models were still loading: never start an invisible duel.
        if (cancelled || run !== runRef.current || skippedRef.current) {
          try {
            handle.dispose();
          } catch {
            /* ignore */
          }
          return;
        }
        handleRef.current = handle;
        clearWatchdog();
        setPhase('playing');
        handle.play();
      } catch {
        showLegacy(run);
      }
    };

    const startClips = async (run: number) => {
      if (cancelled || run !== runRef.current || completedRef.current) return;
      setRenderer('clips');
      setPhase('loading');
      clearWatchdog();
      // Stalled clip chunk or first clip: hand over to the 3D duel fallback.
      watchdogRef.current = setTimeout(() => {
        if (cancelled || run !== runRef.current || phaseRef.current !== 'loading') return;
        disposeHandle();
        const fallbackRun = nextRun();
        void start3D(fallbackRun);
      }, LOAD_WATCHDOG_MS);
      try {
        const mod = await import('../clips');
        if (cancelled || run !== runRef.current || skippedRef.current) return;
        const el = containerRef.current;
        if (!el) throw new Error('no-clip-container');
        const handle = await mod.mountClashClips(el, {
          quality: 'auto',
          short: clipVariant === 'short',
          onDone: (reason) => {
            if (cancelled || run !== runRef.current) return;
            clearWatchdog();
            beginExit(reason);
          },
          onError: () => {
            if (cancelled || run !== runRef.current) return;
            clearWatchdog();
            disposeHandle();
            const fallbackRun = nextRun();
            void start3D(fallbackRun);
          },
        });
        // Skipped or superseded while the clip chunk / first clip was loading.
        if (cancelled || run !== runRef.current || skippedRef.current) {
          try {
            handle.dispose();
          } catch {
            /* ignore */
          }
          return;
        }
        handleRef.current = handle;
        clearWatchdog();
        setPhase('playing');
        handle.play();
      } catch {
        if (cancelled || run !== runRef.current) return;
        disposeHandle();
        const fallbackRun = nextRun();
        void start3D(fallbackRun);
      }
    };

    const initialRun = nextRun();
    if (clashRendererPreference() === '3d') {
      void start3D(initialRun);
    } else {
      void startClips(initialRun);
    }

    return () => {
      cancelled = true;
      runRef.current++;
      clearWatchdog();
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      const handle = handleRef.current;
      handleRef.current = null;
      try {
        handle?.dispose();
      } catch {
        /* ignore */
      }
    };
  }, [finishOnce, beginExit]);

  // Skip works while loading too: close the overlay at once and let any late mount dispose itself.
  const requestSkip = useCallback(() => {
    if (completedRef.current || exitingRef.current) return;
    if (phaseRef.current === 'loading') {
      skippedRef.current = true;
      runRef.current++;
      if (watchdogRef.current) {
        clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
      try {
        handleRef.current?.dispose();
      } catch {
        /* ignore */
      }
      handleRef.current = null;
      beginExit('skip');
      return;
    }
    if (phaseRef.current === 'playing') handleRef.current?.skip();
  }, [beginExit]);

  // Esc / Space / Enter skips the cutscene at any point
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'loading') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        if (e.repeat) return;
        e.preventDefault();
        e.stopPropagation();
        requestSkip();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [phase, requestSkip]);

  if (phase === 'fallback') {
    // Route the legacy animation's own completion through finishOnce as well.
    const fallbackEl = React.isValidElement(fallback)
      ? React.cloneElement(fallback as React.ReactElement<{ onComplete?: () => void }>, {
          onComplete: () => finishOnce('fallback'),
        })
      : fallback;
    return <>{fallbackEl}</>;
  }
  if (phase === 'done') return null;

  return (
    <div
      className={`cd-root fixed inset-0 z-[100] overflow-hidden ${exiting ? 'is-out' : ''} ${className ?? ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Gojo vs Sukuna clash duel"
      data-clash-duel-gate={phase}
      data-clash-renderer={renderer ?? undefined}
    >
      <div ref={containerRef} className="absolute inset-0" />
      {/* Opaque cover only while loading: no spinner, no flash of the page behind. */}
      {phase === 'loading' && (
        <div
          className="pointer-events-none absolute inset-0 z-[5] bg-[#020104]"
          aria-hidden="true"
        />
      )}
      {!exiting && (phase === 'playing' || phase === 'loading') && (
        <div className="absolute top-0 right-0 z-10 p-3 sm:p-5">
          <button
            type="button"
            className="cc-skip-btn cd-skip-btn"
            onClick={requestSkip}
            aria-label="Skip clash animation"
          >
            Skip
          </button>
        </div>
      )}
      {/* Wipe in once the clips are ready; the same layer wipes out over the last frame. */}
      {(phase === 'playing' || exiting) && <div className="cutscene-wipe" aria-hidden="true" />}
    </div>
  );
}

export default ClashDuelGate;
