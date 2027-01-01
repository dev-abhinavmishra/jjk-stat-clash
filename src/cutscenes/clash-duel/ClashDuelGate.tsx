import React, { useCallback, useEffect, useRef, useState } from 'react';
import { clashRendererPreference, clipsSupported, duelSupported } from './guards';
import type { ClashDuelHandle } from './index';
import { markCutsceneSeen, peekCutsceneVariant, type CutsceneVariant } from '../settings';

type GatePhase = 'loading' | 'playing' | 'done';
type Renderer = 'clips' | '3d' | null;

type ActiveHandle = {
  play(): void;
  pause?(): void;
  skip(): void;
  dispose(): void;
  readonly duration?: number;
};

/** Give up on a stalled chunk or first clip preparation and skip cleanly. */
const LOAD_WATCHDOG_MS = 15000;

interface ClashDuelGateProps {
  onPhaseSwap: () => void;
  onComplete: () => void;
  /** Extra class for the overlay wrapper. */
  className?: string;
}

/**
 * Clash cutscene gate.
 *
 * Default renderer: the clip cutscene (real anime clips, its own lazy chunk and
 * lazy video files). `?clash3d=1` or localStorage 'jjk-clash-renderer' = '3d'
 * selects the 3D duel explicitly. There is no fallback animation: reduced
 * motion, Off, a stalled load, a missing chunk or a player error all cut
 * straight to the next state (a clean skip with the exit wipe). onPhaseSwap
 * fires immediately and onComplete fires exactly once.
 */
export function ClashDuelGate({ onPhaseSwap, onComplete, className }: ClashDuelGateProps) {
  const [phase, setPhase] = useState<GatePhase>('loading');
  const [exiting, setExiting] = useState(false);
  const [renderer, setRenderer] = useState<Renderer>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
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

  // Single completion owner: finish, skip, error and every guard funnel here,
  // so onComplete fires once.
  const finishOnce = useCallback((_reason: 'complete' | 'skip' | 'error') => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  // Exit with the same 180 ms wipe as the other in-game cutscenes, then complete.
  // The handle stays mounted under the wipe until the cover is complete.
  const beginExit = useCallback(
    (reason: 'complete' | 'skip' | 'error') => {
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
    // Reduced motion: cut straight to the next state with no animation.
    if (!clipsSupported()) {
      setPhase('done');
      finishOnce('skip');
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
    let started = false;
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

    // Clean skip from any state: stop the pending run and close with the wipe.
    const skipRun = (run: number) => {
      if (cancelled || run !== runRef.current || completedRef.current) return;
      skippedRef.current = true;
      runRef.current++;
      clearWatchdog();
      disposeHandle();
      beginExit('skip');
    };

    const start3D = async (run: number) => {
      if (cancelled || run !== runRef.current || completedRef.current) return;
      setRenderer('3d');
      setPhase('loading');
      if (!duelSupported()) {
        skipRun(run);
        return;
      }
      clearWatchdog();
      watchdogRef.current = setTimeout(() => {
        if (!cancelled && run === runRef.current && phaseRef.current === 'loading') {
          skipRun(run);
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
            if (!cancelled && run === runRef.current && !exitingRef.current) {
              clearWatchdog();
              disposeHandle();
              beginExit('error');
            }
          },
        });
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
        clearWatchdog();
        disposeHandle();
        beginExit('error');
      }
    };

    const startClips = async (run: number) => {
      if (cancelled || run !== runRef.current || completedRef.current) return;
      setRenderer('clips');
      setPhase('loading');
      clearWatchdog();
      started = true;
      // A stalled clip chunk or clip preparation never swaps to another
      // animation: it skips cleanly to the next state.
      watchdogRef.current = setTimeout(() => {
        if (cancelled || run !== runRef.current || phaseRef.current !== 'loading') return;
        skipRun(run);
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
            beginExit('error');
          },
        });
        // Skipped or superseded while the clip chunk / clips were loading.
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
        clearWatchdog();
        disposeHandle();
        beginExit('error');
      }
    };

    const initialRun = nextRun();
    if (clashRendererPreference() === '3d') {
      void start3D(initialRun);
    } else {
      void startClips(initialRun);
    }
    void started;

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

  // The gate covers the whole screen with opaque video: hide the page behind it
  // while the gate is mounted so its animations and layers cost no GPU work.
  // Everything is restored when the gate closes or unmounts.
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const hidden: Array<[HTMLElement, string]> = [];
    const skipTags = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE']);
    const hide = (el: HTMLElement) => {
      if (skipTags.has(el.tagName)) return;
      hidden.push([el, el.style.display]);
      el.style.display = 'none';
    };
    for (const c of Array.from(document.body.children)) {
      if (c !== rootEl && !c.contains(rootEl) && c instanceof HTMLElement) hide(c);
    }
    let el: HTMLElement | null = rootEl;
    while (el && el !== document.body) {
      const parent = el.parentElement;
      if (!parent) break;
      for (const c of Array.from(parent.children)) {
        if (c !== el && c instanceof HTMLElement) hide(c);
      }
      el = parent;
    }
    return () => {
      for (const [elm, prev] of hidden) elm.style.display = prev;
    };
  }, []);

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

  if (phase === 'done') return null;

  return (
    <div
      ref={rootRef}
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
        <div className="absolute top-0 right-0 z-10 p-4 sm:p-5">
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
      {/* Wipe in once the cutscene is ready; the same layer wipes out on exit. */}
      {(phase === 'playing' || exiting) && <div className="cutscene-wipe" aria-hidden="true" />}
    </div>
  );
}

export default ClashDuelGate;
