import React, { useEffect, useRef, useState } from 'react';
import type {
  CutsceneEngineCallbacks,
  CutsceneOverlayState,
  ManagedCutsceneEngine,
} from './engine';
import { isLowEndDevice } from './quality';
import './cutscene.css';

export interface CutsceneStageProps {
  /** Accessible name for the dialog (e.g. "Domain Expansion cutscene"). */
  label: string;
  /** Label for the top cinematic strip. */
  title: string;
  /** Total runtime in seconds (also drives the progress line). */
  duration: number;
  /** Called once when the cutscene ends, is skipped, or fails. */
  onClose: () => void;
  /** Builds the managed engine. Called once when the overlay mounts. */
  createEngine: (ctx: {
    container: HTMLElement;
    callbacks: CutsceneEngineCallbacks;
  }) => ManagedCutsceneEngine;
  /** Renders the DOM overlay for the current beat. */
  renderOverlay: (state: CutsceneOverlayState, low: boolean) => React.ReactNode;
  /** Optional extra class on the canvas wrapper (e.g. inversion frames). */
  canvasClassName?: (state: CutsceneOverlayState) => string;
  /** Optional extra class on the root (e.g. per-variant palette). */
  rootClassName?: (state: CutsceneOverlayState) => string;
}

const DEFAULT_STATE: CutsceneOverlayState = {
  phase: 'intro',
  shot: 'wide',
  step: 0,
  showTitle: false,
};

/**
 * Shared full-screen cutscene shell. Handles starting/stopping the engine,
 * skip input (click / Space / Esc), auto-continue on any failure, frame-guard
 * quality class, film grain, letterbox, top strip and progress line.
 */
export function CutsceneStage({
  label,
  title,
  duration,
  onClose,
  createEngine,
  renderOverlay,
  canvasClassName,
  rootClassName,
}: CutsceneStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const createRef = useRef(createEngine);
  createRef.current = createEngine;

  const [overlay, setOverlay] = useState<CutsceneOverlayState>(DEFAULT_STATE);
  const [low, setLow] = useState<boolean>(() => isLowEndDevice());
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const finishRef = useRef<() => void>(() => {});
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const skip = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    if (errorTimerRef.current !== null) window.clearTimeout(errorTimerRef.current);
    onCloseRef.current();
  };

  const finishNaturally = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onCloseRef.current();
    }, 400);
  };
  finishRef.current = finishNaturally;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let engine: ManagedCutsceneEngine | null = null;
    try {
      engine = createRef.current({
        container,
        callbacks: {
          onState: (state) => setOverlay(state),
          onFinish: () => finishRef.current(),
          onQuality: (q) => setLow(q),
        },
      });
      engine.start();
    } catch (err) {
      console.warn('Cutscene unavailable:', err);
      setError('3D cutscene could not start on this device.');
      errorTimerRef.current = window.setTimeout(() => finishRef.current(), 1500);
    }

    // Safety watchdog: a cutscene must never hold the game hostage.
    const watchdog = window.setTimeout(
      () => {
        if (!closedRef.current) finishRef.current();
      },
      Math.max(6500, duration * 2600 + 4000)
    );

    return () => {
      window.clearTimeout(watchdog);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (errorTimerRef.current !== null) window.clearTimeout(errorTimerRef.current);
      engine?.dispose();
    };
  }, [duration]);

  // Skip with Space / Escape, or any click/tap on the overlay.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === ' ' || event.key === 'Escape') {
        event.preventDefault();
        skip();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest?.('.cs-error')) return;
    event.preventDefault();
    skip();
  };

  const extraCanvas = canvasClassName?.(overlay) ?? '';
  const extraRoot = rootClassName?.(overlay) ?? '';

  return (
    <div
      className={`cs-root ${extraRoot} ${closing ? 'cs-closing' : ''} ${low ? 'cs-quality-low' : ''}`}
      data-phase={overlay.phase}
      data-shot={overlay.shot}
      data-step={overlay.step}
      onPointerDown={handlePointerDown}
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div ref={containerRef} className={`cs-canvas-wrap ${extraCanvas}`} />

      <div className="cs-grain fx-heavy" aria-hidden="true" />
      <div className="cs-vignette" aria-hidden="true" />
      <div className="cs-letterbox cs-letterbox-top" aria-hidden="true" />
      <div className="cs-letterbox cs-letterbox-bottom" aria-hidden="true" />

      {renderOverlay(overlay, low)}

      <div className="cs-topline">
        <span className="cs-topline-label">
          <span className="cs-topline-dot" />
          黒閃 <span className="cs-topline-sep">//</span> {title}{' '}
          <span className="cs-topline-sep">//</span> CUTSCENE
        </span>
        <span className="cs-topline-meta">JJK STAT CLASH · 3D ANIME CUT</span>
      </div>

      <div className="cs-progress" aria-hidden="true">
        <span style={{ animationDuration: `${duration}s` }} />
      </div>

      {!error && (
        <div className="cs-skip-hint" aria-hidden="true">
          <span>
            <kbd className="cs-kbd">SPACE</kbd>
            <kbd className="cs-kbd">ESC</kbd>
            <kbd className="cs-kbd">CLICK</kbd>
          </span>
          <span className="cs-skip-label">SKIP</span>
        </div>
      )}

      {error && (
        <div className="cs-error" onPointerDown={(e) => e.stopPropagation()}>
          <div className="cs-error-kanji">黒閃</div>
          <h2>3D cutscene unavailable</h2>
          <p>{error} The game continues automatically.</p>
          <button type="button" onClick={skip}>
            Continue now
          </button>
        </div>
      )}
    </div>
  );
}
