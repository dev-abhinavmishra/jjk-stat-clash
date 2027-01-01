import React, { useEffect, useRef, useState } from 'react';
import type {
  CutsceneEngineCallbacks,
  CutsceneOverlayState,
  ManagedCutsceneEngine,
} from './engine';
import { advanceCutsceneClock } from './engine';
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
  /** Optional failure hook. Without it, a runtime failure closes immediately. */
  onError?: () => void;
  /**
   * Builds the managed engine. Called once when the overlay mounts, and again
   * when `engineKey` changes. Return null to run the light overlay clock until
   * the real engine is ready.
   */
  createEngine: (ctx: {
    container: HTMLElement;
    callbacks: CutsceneEngineCallbacks;
    startAt: number;
  }) => ManagedCutsceneEngine | null;
  /** Resolves overlay beats from elapsed time while no engine is attached. */
  resolveOverlay?: (elapsed: number) => CutsceneOverlayState;
  /** Changes when a deferred engine becomes ready; it attaches at the current time. */
  engineKey?: string | number;
  /** Renders the DOM overlay for the current beat. */
  renderOverlay: (state: CutsceneOverlayState, low: boolean) => React.ReactNode;
  /** Optional extra class on the canvas wrapper (e.g. inversion frames). */
  canvasClassName?: (state: CutsceneOverlayState) => string;
  /** Optional extra class on the root (e.g. per-variant palette). */
  rootClassName?: (state: CutsceneOverlayState) => string;
  /** Real-time timeline ticks (for swaps/cues driven by the same clock). */
  onTime?: (elapsed: number) => void;
  /** Keep the landing-page intro shell untouched (old chrome + fade, no wipe). */
  legacy?: boolean;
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
  onError,
  createEngine,
  resolveOverlay,
  engineKey,
  renderOverlay,
  canvasClassName,
  rootClassName,
  onTime,
  legacy = false,
}: CutsceneStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const createRef = useRef(createEngine);
  createRef.current = createEngine;
  const resolveRef = useRef(resolveOverlay);
  resolveRef.current = resolveOverlay;
  const onTimeRef = useRef(onTime);
  onTimeRef.current = onTime;
  const elapsedRef = useRef(0);

  const [overlay, setOverlay] = useState<CutsceneOverlayState>(DEFAULT_STATE);
  const [low, setLow] = useState<boolean>(() => isLowEndDevice());
  const [closing, setClosing] = useState(false);

  const closedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const finishRef = useRef<() => void>(() => {});
  const onCloseRef = useRef(onClose);
  const onErrorRef = useRef(onError);
  onCloseRef.current = onClose;
  onErrorRef.current = onError;

  const skip = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    onCloseRef.current();
  };

  // A failed scene must never show a broken frame or trap the player. Switch
  // to the caller's fallback (or close) immediately, with no error screen.
  const fail = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (onErrorRef.current) onErrorRef.current();
    else onCloseRef.current();
  };
  const failRef = useRef(fail);
  failRef.current = fail;

  const finishNaturally = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(
      () => {
        closeTimerRef.current = null;
        onCloseRef.current();
      },
      legacy ? 400 : 180
    );
  };
  finishRef.current = finishNaturally;

  // Own the close fade timer outside the engine effect so an engine swap
  // during the fade cannot cancel it.
  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    },
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || closedRef.current) return;
    let engine: ManagedCutsceneEngine | null = null;
    let lightFrame = 0;
    let stopLightClock: (() => void) | null = null;

    const startLightClock = () => {
      const resolve = resolveRef.current;
      if (!resolve) return;
      let lastKey = '';
      let lastTs = performance.now();
      let stopped = false;
      let paused = false;
      const emitLight = () => {
        const state = resolve(elapsedRef.current);
        const key = `${state.phase}|${state.shot}|${state.step}|${state.showTitle ? 1 : 0}`;
        if (key === lastKey) return;
        lastKey = key;
        setOverlay(state);
      };
      const onVisibility = () => {
        if (stopped) return;
        if (document.hidden) {
          paused = true;
          cancelAnimationFrame(lightFrame);
          return;
        }
        if (!paused) return;
        paused = false;
        lastTs = performance.now();
        lightFrame = requestAnimationFrame(tick);
      };
      document.addEventListener('visibilitychange', onVisibility);
      emitLight();
      const tick = (now: number) => {
        if (closedRef.current || stopped || paused) return;
        if (document.hidden) {
          onVisibility();
          return;
        }
        const step = advanceCutsceneClock(elapsedRef.current, (now - lastTs) / 1000, duration);
        lastTs = now;
        elapsedRef.current = step.elapsed;
        onTimeRef.current?.(step.elapsed);
        emitLight();
        if (step.finished) {
          stopped = true;
          document.removeEventListener('visibilitychange', onVisibility);
          finishRef.current();
          return;
        }
        lightFrame = requestAnimationFrame(tick);
      };
      lightFrame = requestAnimationFrame(tick);
      return () => {
        stopped = true;
        document.removeEventListener('visibilitychange', onVisibility);
      };
    };

    try {
      engine = createRef.current({
        container,
        startAt: elapsedRef.current,
        callbacks: {
          onState: (state) => setOverlay(state),
          onFinish: () => finishRef.current(),
          onError: () => failRef.current(),
          onQuality: (q) => setLow(q),
          onTime: (elapsed) => onTimeRef.current?.(elapsed),
        },
      });
      if (engine) engine.start();
      else stopLightClock = startLightClock() ?? null;
    } catch (err) {
      console.warn('Cutscene unavailable:', err);
      failRef.current();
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
      stopLightClock?.();
      cancelAnimationFrame(lightFrame);
      engine?.dispose();
    };
  }, [duration, engineKey]);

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
    event.preventDefault();
    skip();
  };

  const extraCanvas = canvasClassName?.(overlay) ?? '';
  const extraRoot = rootClassName?.(overlay) ?? '';

  return (
    <div
      className={`cs-root ${extraRoot} ${closing ? 'cs-closing' : ''} ${legacy ? 'cs-legacy' : ''} ${low ? 'cs-quality-low' : ''}`}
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

      {legacy && (
        <div className="cs-topline">
          <span className="cs-topline-label">
            <span className="cs-topline-dot" />
            黒閃 <span className="cs-topline-sep">//</span> {title}{' '}
            <span className="cs-topline-sep">//</span> CUTSCENE
          </span>
          <span className="cs-topline-meta">JJK STAT CLASH · 3D ANIME CUT</span>
        </div>
      )}

      <div className="cs-progress" aria-hidden="true">
        <span style={{ animationDuration: `${duration}s` }} />
      </div>

      {legacy ? (
        <div className="cs-skip-hint" aria-hidden="true">
          <span>
            <kbd className="cs-kbd">SPACE</kbd>
            <kbd className="cs-kbd">ESC</kbd>
            <kbd className="cs-kbd">CLICK</kbd>
          </span>
          <span className="cs-skip-label">SKIP</span>
        </div>
      ) : (
        <div className="cs-skip-compact" aria-hidden="true">
          SKIP
        </div>
      )}
      {!legacy && <div className="cutscene-wipe" aria-hidden="true" />}
    </div>
  );
}
