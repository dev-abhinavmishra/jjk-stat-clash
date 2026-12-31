import React, { useCallback, useEffect, useRef, useState } from 'react';
import { duelSupported } from './guards';
import type { ClashDuelHandle } from './index';

type GatePhase = 'loading' | 'playing' | 'fallback' | 'done';

interface ClashDuelGateProps {
  /** The existing clash transition, rendered when the duel is skipped by guards or errors. */
  fallback: React.ReactNode;
  onPhaseSwap: () => void;
  onComplete: () => void;
  /** Extra class for the overlay wrapper. */
  className?: string;
}

/**
 * Drop-in replacement around the legacy clash transition. It calls onPhaseSwap
 * right away (so scoring/phase logic never waits on the duel), loads the 3D duel
 * lazily only when supported, and falls back to the legacy animation on any guard
 * failure or error. onComplete fires exactly once, on finish, skip or fallback.
 */
export function ClashDuelGate({
  fallback,
  onPhaseSwap,
  onComplete,
  className,
}: ClashDuelGateProps) {
  const [phase, setPhase] = useState<GatePhase>('loading');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<ClashDuelHandle | null>(null);
  const completedRef = useRef(false);
  const swappedRef = useRef(false);
  const phaseRef = useRef<GatePhase>('loading');
  const onCompleteRef = useRef(onComplete);
  const onPhaseSwapRef = useRef(onPhaseSwap);
  onCompleteRef.current = onComplete;
  onPhaseSwapRef.current = onPhaseSwap;
  phaseRef.current = phase;

  const finishOnce = useCallback((reason: 'complete' | 'skip' | 'fallback' | 'error') => {
    void reason;
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    // phase swap happens immediately — the duel is purely cosmetic
    if (!swappedRef.current) {
      swappedRef.current = true;
      onPhaseSwapRef.current();
    }
    // guards: reduced motion or missing WebGL -> skip the 3D duel entirely
    if (!duelSupported()) {
      setPhase('fallback');
      return;
    }
    let cancelled = false;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    const startFallback = () => {
      if (cancelled || completedRef.current) return;
      try {
        handleRef.current?.dispose();
      } catch {
        /* ignore */
      }
      handleRef.current = null;
      setPhase('fallback');
    };

    const boot = async () => {
      try {
        const mod = await import('./index');
        if (cancelled) return;
        const el = containerRef.current;
        if (!el) throw new Error('no-duel-container');
        const handle = await mod.mountClashDuel(el, {
          keys: false,
          quality: 'auto',
          debug: false,
          onDone: (reason) => {
            if (cancelled) return;
            try {
              handleRef.current?.dispose();
            } catch {
              /* ignore */
            }
            handleRef.current = null;
            setPhase('done');
            finishOnce(reason);
          },
          onError: () => {
            if (!cancelled) startFallback();
          },
        });
        if (cancelled) {
          handle.dispose();
          return;
        }
        handleRef.current = handle;
        setPhase('playing');
        handle.play();
      } catch (err) {
        if (!cancelled) {
          // dynamic import failed, WebGL context failed, GLB failed to load, etc.
          void err;
          startFallback();
        }
      }
    };
    watchdog = setTimeout(() => {
      // never let a stuck loader freeze the clash transition
      if (phaseRef.current === 'loading') startFallback();
    }, 9000);
    void boot();

    return () => {
      cancelled = true;
      if (watchdog) clearTimeout(watchdog);
      if (phaseRef.current === 'playing' || phaseRef.current === 'loading') {
        try {
          handleRef.current?.dispose();
        } catch {
          /* ignore */
        }
        handleRef.current = null;
      }
    };
  }, [finishOnce]);

  // Esc / Space / Enter skips the duel at any point
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        if (e.repeat) return;
        e.preventDefault();
        e.stopPropagation();
        handleRef.current?.skip();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [phase]);

  if (phase === 'fallback') return <>{fallback}</>;
  if (phase === 'done') return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-black overflow-hidden ${className ?? ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Gojo vs Sukuna clash duel"
      data-clash-duel-gate={phase}
    >
      <div ref={containerRef} className="absolute inset-0" />
      {phase === 'playing' && (
        <div className="absolute top-0 right-0 z-10 p-3 sm:p-5">
          <button
            type="button"
            className="cd-skip-btn"
            onClick={() => handleRef.current?.skip()}
            aria-label="Skip clash animation"
          >
            Skip <kbd>ESC</kbd>
          </button>
        </div>
      )}
    </div>
  );
}

export default ClashDuelGate;
