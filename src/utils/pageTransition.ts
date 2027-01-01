import type { ComponentType } from 'react';

/**
 * Landing page → game start page transition (Home → /play).
 *
 * Shared lazy loader so Home can warm the /play chunk before navigation. The
 * router uses the same loader, so once the chunk is loaded the game page can
 * render on the first commit with no Suspense fallback.
 */

/** Length of the Home exit fade in ms. Keep in sync with `.landing-root` in index.css. */
export const LANDING_EXIT_MS = 260;

type PageModule = { default: ComponentType };

let localDraftModule: PageModule | null = null;
let localDraftPromise: Promise<PageModule> | null = null;

export function loadLocalDraft(): Promise<PageModule> {
  if (!localDraftPromise) {
    localDraftPromise = import('../pages/LocalDraft')
      .then((m) => {
        localDraftModule = m as PageModule;
        return m as PageModule;
      })
      .catch((error) => {
        localDraftPromise = null;
        throw error;
      });
  }
  return localDraftPromise;
}

/** The loaded start page, or null when the chunk still needs to download. */
export function getLoadedLocalDraft(): ComponentType | null {
  return localDraftModule?.default ?? null;
}

export function preloadLocalDraft(): void {
  void loadLocalDraft().catch(() => {});
}

/**
 * Warm /play while the visitor is still on the landing page. Skips data saver
 * and 2G connections, and cleans up if Home unmounts first.
 */
export function scheduleLocalDraftPreload(): () => void {
  if (typeof window === 'undefined') return () => {};
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData || /(^|-)2g$/.test(nav.connection?.effectiveType || '')) {
    return () => {};
  }
  let cancelled = false;
  const run = () => {
    if (!cancelled) preloadLocalDraft();
  };
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof w.requestIdleCallback === 'function') {
    const id = w.requestIdleCallback(run, { timeout: 2000 });
    return () => {
      cancelled = true;
      w.cancelIdleCallback?.(id);
    };
  }
  const timer = window.setTimeout(run, 1200);
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}

// Transient flag: set right before Home navigates to /play, read once by LocalDraft.
// A module flag (not history state) keeps direct URLs and reloads on their normal intro.
let landingArrivalPending = false;

export function markLandingArrival(): void {
  landingArrivalPending = true;
}

export function isLandingArrivalPending(): boolean {
  return landingArrivalPending;
}

export function clearLandingArrival(): void {
  landingArrivalPending = false;
}
