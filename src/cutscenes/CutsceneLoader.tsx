import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CutsceneBoundary } from './CutsceneBoundary';

interface CutsceneLoaderProps {
  children: React.ReactNode;
  /** Called once when the chunk fails, stalls, or the player skips the loader. */
  onFallback: () => void;
  label?: string;
  /** Maximum time to wait for the lazy cutscene chunk before continuing. */
  timeoutMs?: number;
}

function LoadedProbe({ onLoad }: { onLoad: () => void }) {
  useEffect(() => {
    onLoad();
  }, [onLoad]);
  return null;
}

/**
 * Resilient lazy-cutscene host.
 *
 * - Shows a loading panel until the lazy chunk resolves.
 * - Calls `onFallback` if the chunk rejects (error boundary) or stalls past
 *   `timeoutMs`, so a match, the Home redirect or the archive never hangs.
 * - The loading panel honours click / Space / Esc so a player can skip a slow
 *   download immediately.
 */
export function CutsceneLoader({
  children,
  onFallback,
  label = 'Loading cutscene',
  timeoutMs = 6000,
}: CutsceneLoaderProps) {
  const [loaded, setLoaded] = useState(false);
  const firedRef = useRef(false);
  const fallbackRef = useRef(onFallback);
  fallbackRef.current = onFallback;

  const fallback = useCallback(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    fallbackRef.current();
  }, []);

  // Loading timeout: a stalled chunk must never hold the game hostage.
  useEffect(() => {
    if (loaded) return;
    const timer = window.setTimeout(() => {
      if (!firedRef.current) fallback();
    }, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [loaded, timeoutMs, fallback]);

  // Click / Space / Esc on the loading panel continues immediately.
  useEffect(() => {
    if (loaded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === ' ' || event.key === 'Escape') {
        event.preventDefault();
        fallback();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [loaded, fallback]);

  const markLoaded = useCallback(() => setLoaded(true), []);

  return (
    <CutsceneBoundary onError={fallback}>
      <Suspense
        fallback={
          <div
            className="fixed inset-0 z-[20000] bg-black flex flex-col items-center justify-center gap-4 cursor-pointer"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onPointerDown={(event) => {
              event.preventDefault();
              fallback();
            }}
          >
            <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
            <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-zinc-500">
              {label}...
            </p>
            <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">
              Click · Space · Esc to continue
            </p>
          </div>
        }
      >
        <LoadedProbe onLoad={markLoaded} />
        {children}
      </Suspense>
    </CutsceneBoundary>
  );
}
