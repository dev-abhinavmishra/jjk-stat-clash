import React, { useCallback, useEffect, useRef, useState } from 'react';

interface CutsceneLoaderGateProps {
  children: React.ReactNode;
  onFallback: () => void;
  label?: string;
  /** Maximum time to wait for the loader/cutscene before continuing. */
  timeoutMs?: number;
}

type LoaderComponent = React.ComponentType<CutsceneLoaderGateProps>;

const COVER_CLASS = 'fixed inset-0 z-[20000] cursor-pointer bg-[#020104]';

/**
 * Tiny resilient gate in front of the lazy CutsceneLoader chunk.
 *
 * - Holds a plain opaque cover (no spinner, no text) while the loader chunk
 *   itself downloads; click / Space / Esc and the timeout continue immediately.
 * - Then hands off to CutsceneLoader, which watches the cutscene chunk.
 * - If the loader chunk rejects, calls onFallback once.
 */
export function CutsceneLoaderGate({
  children,
  onFallback,
  label = 'Loading cutscene',
  timeoutMs = 6000,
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
      <Loader onFallback={finish} label={label} timeoutMs={timeoutMs}>
        {children}
      </Loader>
    );
  }

  return (
    <div
      className={COVER_CLASS}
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
