import React, { useCallback, useEffect, useRef, useState } from 'react';

interface CutsceneLoaderGateProps {
  children: React.ReactNode;
  onFallback: () => void;
  label?: string;
  /** Maximum time to wait for the loader/cutscene before continuing. */
  timeoutMs?: number;
  /** In-game preloaded path: cover the screen with no spinner or text. */
  silent?: boolean;
}

type LoaderComponent = React.ComponentType<CutsceneLoaderGateProps>;

/**
 * Tiny resilient gate in front of the lazy CutsceneLoader chunk.
 *
 * - Shows the loading panel immediately and honours click / Space / Esc and
 *   the timeout while the loader chunk itself is still downloading.
 * - Then hands off to CutsceneLoader, which watches the cutscene chunk.
 * - If the loader chunk rejects, calls onFallback once.
 */
export function CutsceneLoaderGate({
  children,
  onFallback,
  label = 'Loading cutscene',
  timeoutMs = 6000,
  silent = false,
}: CutsceneLoaderGateProps) {
  const [Loader, setLoader] = useState<LoaderComponent | null>(null);
  const [done, setDone] = useState(false);
  const firedRef = useRef(false);
  const onFallbackRef = useRef(onFallback);
  onFallbackRef.current = onFallback;

  const finish = useCallback(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    setDone(true);
    onFallbackRef.current();
  }, []);

  useEffect(() => {
    let cancelled = false;
    import('./CutsceneLoader')
      .then((m) => {
        if (!cancelled) setLoader(() => m.CutsceneLoader as LoaderComponent);
      })
      .catch(() => {
        if (!cancelled) finish();
      });
    return () => {
      cancelled = true;
    };
  }, [finish]);

  useEffect(() => {
    if (Loader || done) return;
    const timer = window.setTimeout(finish, timeoutMs);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === ' ' || event.key === 'Escape') {
        event.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [Loader, done, timeoutMs, finish]);

  if (done) return null;

  if (Loader) {
    return (
      <Loader onFallback={finish} label={label} timeoutMs={timeoutMs} silent={silent}>
        {children}
      </Loader>
    );
  }

  if (silent) {
    return (
      <div
        className="fixed inset-0 z-[20000] cursor-pointer bg-[#020104]"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-testid="cutscene-loading"
        onPointerDown={(event) => {
          event.preventDefault();
          finish();
        }}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[20000] flex flex-col items-center justify-center gap-4 cursor-pointer"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-testid="cutscene-loading"
      onPointerDown={(event) => {
        event.preventDefault();
        finish();
      }}
    >
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-900/40 bg-zinc-950/90 px-6 py-5 shadow-[0_0_40px_rgba(220,38,38,0.2)]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
        <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-zinc-300">{label}...</p>
        <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-500">
          Click · Space · Esc to continue
        </p>
      </div>
    </div>
  );
}
