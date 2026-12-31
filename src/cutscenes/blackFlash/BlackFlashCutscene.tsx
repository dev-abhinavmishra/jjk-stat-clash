import React, { useEffect, useRef, useState } from 'react';
import { BlackFlashEngine } from './engine';
import { buildBlackFlashTimeline, clampHits, type BlackFlashOverlayState } from './timeline';
import type { CutsceneProps } from '../types';
import { isLowEndDevice } from '../core/quality';
import './blackFlash.css';

export default function BlackFlashCutscene({ hits = 1, onClose }: CutsceneProps) {
  const total = clampHits(hits);
  const timeline = React.useMemo(() => buildBlackFlashTimeline(total), [total]);
  const containerRef = useRef<HTMLDivElement>(null);
  const closedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [overlay, setOverlay] = useState<BlackFlashOverlayState>({
    phase: 'intro',
    shot: 'wide',
    hit: 0,
    total,
    showTitle: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [low, setLow] = useState<boolean>(() => isLowEndDevice());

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
    }, 240);
  };
  const finishRef = useRef(finishNaturally);
  finishRef.current = finishNaturally;

  // Mount Three.js lazily inside this overlay, and tear it down on unmount.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let engine: BlackFlashEngine | null = null;
    try {
      engine = new BlackFlashEngine({
        container,
        hits: total,
        onState: (state) => setOverlay(state),
        onFinish: () => finishRef.current(),
        onQuality: (q) => setLow(q),
      });
      engine.start();
    } catch (err) {
      console.warn('Black Flash 3D cutscene unavailable:', err);
      setError('3D cutscene could not start on this device.');
      // Auto-continue: an error must never leave the clash blocked.
      errorTimerRef.current = window.setTimeout(() => finishRef.current(), 1600);
    }
    // Safety watchdog: never hold the clash hostage if a frame or timer stalls.
    const watchdog = window.setTimeout(
      () => finishRef.current(),
      Math.max(6500, timeline.duration * 2600 + 4000)
    );
    return () => {
      window.clearTimeout(watchdog);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (errorTimerRef.current !== null) window.clearTimeout(errorTimerRef.current);
      engine?.dispose();
    };
  }, [total]);

  // Skip with Space or Escape, or any click.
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
    if (error) return;
    event.preventDefault();
    skip();
  };

  const { phase, shot, hit, showTitle } = overlay;
  const isImpact = phase === 'impact';
  const isDash = phase === 'dash';
  const showYujiPlate = phase === 'intro' && shot === 'yuji';
  const showHanamiPlate = phase === 'intro' && shot === 'hanami';
  const showSwap = phase === 'swap';
  const hitWord = total === 1 ? 'BLACK FLASH' : 'BLACK FLASHES';

  return (
    <div
      className={`bf-root ${closing ? 'bf-closing' : ''} ${low ? 'bf-quality-low' : ''}`}
      onPointerDown={handlePointerDown}
      role="dialog"
      aria-modal="true"
      aria-label={`Black Flash cutscene, ${total} ${total === 1 ? 'hit' : 'hits'}`}
    >
      <div ref={containerRef} className={`bf-canvas-wrap ${isImpact ? 'bf-impact-canvas' : ''}`} />

      {/* Atmosphere layers */}
      <div className="bf-grain fx-heavy" aria-hidden="true" />
      <div className="bf-vignette" aria-hidden="true" />
      <div className="bf-letterbox bf-letterbox-top" aria-hidden="true" />
      <div className="bf-letterbox bf-letterbox-bottom" aria-hidden="true" />

      {/* Top strip: title + progress */}
      <div className="bf-topline">
        <span className="bf-topline-label">
          黒閃 <span className="bf-topline-sep">//</span> BLACK FLASH{' '}
          <span className="bf-topline-sep">//</span> CUTSCENE
        </span>
        <span className="bf-topline-tag">YUJI × TODO × HANAMI</span>
      </div>
      <div className="bf-progress" aria-hidden="true">
        <div className="bf-progress-fill" style={{ animationDuration: `${timeline.duration}s` }} />
      </div>

      {/* Hit counter */}
      <div className="bf-counter" aria-live="polite">
        <div className="bf-counter-label">
          <span className="bf-counter-dot" /> BLACK FLASH
        </div>
        <div className="bf-counter-value" key={hit}>
          <span className="bf-counter-hit">{hit}</span>
          <span className="bf-counter-slash">/</span>
          <span className="bf-counter-total">{total}</span>
        </div>
        <div className="bf-counter-bar">
          <div className="bf-counter-bar-fill" style={{ width: `${(hit / total) * 100}%` }} />
        </div>
        <div className="bf-counter-sub">
          {hit === 0 ? 'READING CURSED ENERGY' : hit === total ? 'ALL HITS LANDED' : 'IN THE ZONE'}
        </div>
      </div>

      {/* Nameplates during intro shots */}
      {showYujiPlate && (
        <div className="bf-nameplate bf-nameplate-left" key="yuji-plate">
          <div className="bf-nameplate-kanji">虎杖悠仁</div>
          <div className="bf-nameplate-name">YUJI ITADORI</div>
          <div className="bf-nameplate-rule" />
          <div className="bf-nameplate-sub">TOKYO JUJUTSU HIGH · VESSEL OF THE KING OF CURSES</div>
        </div>
      )}
      {showHanamiPlate && (
        <div className="bf-nameplate bf-nameplate-right" key="hanami-plate">
          <div className="bf-nameplate-kanji">花御</div>
          <div className="bf-nameplate-name">HANAMI</div>
          <div className="bf-nameplate-rule" />
          <div className="bf-nameplate-sub">SPECIAL GRADE CURSED SPIRIT · DISASTER PLANT</div>
        </div>
      )}

      {/* Boogie Woogie swap stamp */}
      {showSwap && (
        <div className="bf-swap" key="boogie-woogie">
          <div className="bf-swap-kanji">不義遊戯</div>
          <div className="bf-swap-main">
            BOOGIE WOOGIE
            <span className="bf-swap-sub">東堂葵 // AOI TODO</span>
          </div>
        </div>
      )}

      {/* Speed streaks while Yuji dashes */}
      {isDash && (
        <div className="bf-dash-lines" key="dash-lines" aria-hidden="true">
          <div className="bf-dash-lines-inner" />
        </div>
      )}

      {/* Impact freeze frame */}
      {isImpact && (
        <div className="bf-impact" key={`impact-${hit}`} aria-hidden="true">
          <div className="bf-impact-flash" />
          <div className="bf-impact-speed bf-impact-speed-a" />
          <div className="bf-impact-speed bf-impact-speed-b" />
          <div className="bf-impact-slash bf-impact-slash-a" />
          <div className="bf-impact-slash bf-impact-slash-b" />
          <svg
            className="bf-impact-bolts"
            viewBox="0 0 1000 700"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {[
              'M520 350 L455 300 L474 255 L392 214 L408 165 L320 120 L336 72 L270 18',
              'M520 350 L590 310 L574 262 L660 220 L646 172 L735 128 L720 76 L804 24',
              'M520 350 L440 360 L404 328 L336 344 L292 312 L216 330 L150 298',
              'M520 350 L610 344 L648 316 L722 332 L766 300 L850 318 L930 288',
              'M520 350 L470 410 L498 452 L436 500 L456 548 L402 600 L426 654 L378 702',
              'M520 350 L580 404 L556 450 L624 496 L606 548 L668 600 L650 652 L714 702',
              'M520 350 L530 430 L512 470 L552 520 L534 570 L566 630 L548 702',
              'M520 350 L505 280 L524 235 L492 180 L512 120 L480 60 L496 8',
              'M660 220 L700 236 L724 206 L776 214',
              'M392 214 L356 226 L332 196 L286 202',
              'M436 500 L390 482 L360 512 L310 502',
              'M624 496 L668 478 L700 506 L752 494',
            ].map((d, i) => (
              <g key={i}>
                <path d={d} className="bf-bolt-ink" />
                <path d={d} className="bf-bolt-red" />
                {i % 3 === 0 && <path d={d} className="bf-bolt-core" />}
              </g>
            ))}
          </svg>
          <div className="bf-impact-kanji-wrap">
            <span className="bf-impact-kanji">黒閃</span>
            <span className="bf-impact-english">BLACK FLASH</span>
          </div>
          <div className="bf-impact-corner bf-impact-corner-tl">一撃</div>
          <div className="bf-impact-corner bf-impact-corner-br">必中</div>
        </div>
      )}

      {/* End title card */}
      {showTitle && (
        <div className="bf-title" key={`title-${total}`}>
          <div className="bf-title-backdrop" aria-hidden="true" />
          <div className="bf-title-streak bf-title-streak-a" aria-hidden="true" />
          <div className="bf-title-streak bf-title-streak-b" aria-hidden="true" />
          <div className="bf-title-kicker">
            <span>呪力</span> // CURSED ENERGY
          </div>
          <div className="bf-title-main">
            <span className="bf-title-black">BLACK</span>
            <span className="bf-title-flash">FLASH</span>
          </div>
          <div className="bf-title-row">
            <div className="bf-title-count">
              <span className="bf-title-times">×</span>
              <span className="bf-title-number">{total}</span>
            </div>
            <div className="bf-title-meta">
              <div className="bf-title-hits">
                {total} {hitWord}
              </div>
              <div className="bf-title-mini">
                虎杖悠仁 × 東堂葵 <span className="bf-title-mini-sep">//</span> HANAMI DOWN
              </div>
            </div>
            <div className="bf-title-kanji">
              {'\u9ed2\u9583'}
              <span>KOKUSEN</span>
            </div>
          </div>
        </div>
      )}

      {/* Error panel */}
      {error && (
        <div className="bf-error" onPointerDown={(e) => e.stopPropagation()}>
          <div className="bf-error-kanji">黒閃</div>
          <h2>3D cutscene unavailable</h2>
          <p>{error} The clash will continue with the normal game animation.</p>
          <button type="button" onClick={skip}>
            Continue clash
          </button>
        </div>
      )}

      {/* Skip hint */}
      {!error && (
        <div className="bf-skip" aria-hidden="true">
          <span className="bf-skip-key">SPACE</span>
          <span className="bf-skip-key">ESC</span>
          <span className="bf-skip-key">CLICK</span>
          <span className="bf-skip-label">SKIP</span>
        </div>
      )}
    </div>
  );
}
