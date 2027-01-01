import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CutsceneBoundary } from './CutsceneBoundary';

interface CutsceneLoaderProps {
  children: React.ReactNode;
  /** Called once when the chunk fails, stalls, or the player skips the loader. */
  onFallback: () => void;
  label?: string;
  /** Maximum time to wait for the lazy cutscene chunk before continuing. */
  timeoutMs?: number;
  /** In-game preloaded path: cover the screen with no spinner or text. */
  silent?: boolean;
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
  silent = false,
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
          silent ? (
            <div
              className="fixed inset-0 z-[20000] cursor-pointer bg-[#020104]"
              role="dialog"
              aria-modal="true"
              aria-label={label}
              data-testid="cutscene-loading"
              onPointerDown={(event) => {
                event.preventDefault();
                fallback();
              }}
            />
          ) : (
            <div
              className="fixed inset-0 z-[20000] flex flex-col items-center justify-center gap-4 cursor-pointer"
              role="dialog"
              aria-modal="true"
              aria-label={label}
              data-testid="cutscene-loading"
              onPointerDown={(event) => {
                event.preventDefault();
                fallback();
              }}
            >
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-900/40 bg-zinc-950/90 px-6 py-5 shadow-[0_0_40px_rgba(220,38,38,0.2)]">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
                <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-zinc-300">
                  {label}...
                </p>
                <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-500">
                  Click · Space · Esc to continue
                </p>
              </div>
            </div>
          )
        }
      >
        <LoadedProbe onLoad={markLoaded} />
        {children}
      </Suspense>
    </CutsceneBoundary>
  );
}
