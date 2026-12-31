import React, { useCallback, useEffect, useRef, useState } from 'react';
import '../cutscenes/clash-duel/styles.css';
import { duelSupported, prefersReducedMotion } from '../cutscenes/clash-duel/guards';
import type { ClashDuelDebugApi, ClashDuelHandle } from '../cutscenes/clash-duel';

type Phase = 'idle' | 'loading' | 'playing' | 'done' | 'blocked' | 'error';

const BEAT_LABELS: Record<string, string> = {
  faceoff: 'Face-off',
  blue: 'Limitless Blue',
  slash: 'Dismantle slash',
  brawl: 'Hand-to-hand',
  lock: 'Clash lock',
  taunt: 'Sukuna taunt',
  barrage: 'Dismantle barrage',
  red: 'Reversal Red',
  domain: 'Domain Expansion',
  exchange: 'Final exchange',
  purple: 'Hollow Purple',
  finish: 'Final blow',
};

export default function ClashDuelPreview() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<ClashDuelHandle | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [beat, setBeat] = useState('');
  const [error, setError] = useState('');
  const [blockedReason, setBlockedReason] = useState('');
  const phaseRef = useRef<Phase>('idle');
  phaseRef.current = phase;
  // Monotonic run id: a disposed/unmounted run can never finish mounting over a newer one
  // (StrictMode double-invokes the URL-param effect; this keeps it single-flight).
  const runRef = useRef(0);

  useEffect(() => {
    return () => {
      runRef.current++;
      try {
        handleRef.current?.dispose();
      } catch {
        /* ignore */
      }
      handleRef.current = null;
    };
  }, []);

  const disposeCurrent = useCallback(() => {
    try {
      handleRef.current?.dispose();
    } catch {
      /* ignore */
    }
    handleRef.current = null;
  }, []);

  const start = useCallback(
    async (opts?: { seek?: number; autoplay?: boolean }) => {
      if (phaseRef.current === 'loading' || phaseRef.current === 'playing') return;
      if (!duelSupported()) {
        const reason = prefersReducedMotion()
          ? 'Reduced motion is enabled in this browser, so the duel is skipped.'
          : 'WebGL is not available in this browser, so the duel is skipped.';
        setBlockedReason(reason);
        setPhase('blocked');
        return;
      }
      disposeCurrent();
      const run = ++runRef.current;
      setError('');
      setPhase('loading');
      try {
        const mod = await import('../cutscenes/clash-duel');
        if (run !== runRef.current) return;
        const el = containerRef.current;
        if (!el) throw new Error('Preview container missing');
        const params = new URLSearchParams(window.location.search);
        const qualityParam = params.get('quality');
        const quality = qualityParam === 'high' || qualityParam === 'low' ? qualityParam : 'auto';
        const handle = await mod.mountClashDuel(el, {
          quality,
          debug: true,
          keys: true,
          onBeat: (id) => {
            if (run === runRef.current) setBeat(BEAT_LABELS[id] ?? id);
          },
          onDone: (reason) => {
            if (run !== runRef.current) return;
            if (reason === 'skip') {
              setBeat('Skipped');
            } else if (reason === 'complete') {
              setBeat('Complete');
            }
            if ((phaseRef.current as Phase) === 'playing') setPhase('done');
          },
          onError: (err) => {
            if (run !== runRef.current) return;
            setError(String((err as Error)?.message ?? err));
            setPhase('error');
          },
        });
        if (run !== runRef.current) {
          handle.dispose();
          return;
        }
        handleRef.current = handle;
        setPhase('playing');
        if (opts?.seek !== undefined) {
          const api = (window as unknown as { __clashDuel?: ClashDuelDebugApi }).__clashDuel;
          api?.seek(opts.seek);
          setBeat(BEAT_LABELS[api?.state().beat ?? ''] ?? '');
        } else if (opts?.autoplay !== false) {
          handle.play();
        }
      } catch (err) {
        if (run !== runRef.current) return;
        setError(String((err as Error)?.message ?? err));
        setPhase('error');
      }
    },
    [disposeCurrent]
  );

  // URL debug params: ?autoplay=1 or ?t=12.5 (mount + seek for frame captures)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tParam = params.get('t');
    if (tParam !== null) {
      const t = Number(tParam);
      if (Number.isFinite(t)) {
        void start({ seek: Math.max(0, t), autoplay: false });
        return;
      }
    }
    if (params.get('autoplay') === '1') {
      void start({ autoplay: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Space / Enter on the idle screen starts playback
  useEffect(() => {
    if (phase !== 'idle' && phase !== 'done' && phase !== 'error' && phase !== 'blocked') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void start();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, start]);

  const skip = () => {
    handleRef.current?.skip();
  };

  const replay = () => {
    const api = (window as unknown as { __clashDuel?: ClashDuelDebugApi }).__clashDuel;
    if (handleRef.current && phaseRef.current === 'done') {
      setBeat('Face-off');
      setPhase('playing');
      if (api) {
        api.seek(0);
        api.play();
      } else {
        handleRef.current.play();
      }
      return;
    }
    void start();
  };

  const playing = phase === 'playing';
  const showStart = phase === 'idle' || phase === 'blocked' || phase === 'error';

  return (
    <div className="clash-preview-page">
      <title>Clash Duel Preview — Gojo vs Sukuna</title>
      <div ref={containerRef} className="absolute inset-0" />

      {(playing || phase === 'loading' || phase === 'done') && (
        <div className="clash-duel-ui">
          <div className="clash-duel-topbar">
            <span className="clash-duel-badge">
              <b>呪術廻戦</b> Clash Duel · Gojo vs Sukuna
            </span>
            {playing && (
              <button
                type="button"
                className="cd-skip-btn"
                onClick={skip}
                aria-label="Skip the clash duel"
              >
                Skip <kbd>ESC / SPACE</kbd>
              </button>
            )}
          </div>
          <div className="clash-duel-bottombar">
            <span className="clash-duel-beat" aria-live="polite">
              {phase === 'loading' ? 'Curse the clock… loading' : beat || 'Face-off'}
            </span>
            <span className="clash-duel-hint">
              {playing ? 'Esc / Space / Enter skips at any point' : ''}
            </span>
          </div>
        </div>
      )}

      {showStart && (
        <div className="clash-preview-center">
          <h1>
            GOJO <span style={{ color: '#ff3b5c' }}>VS</span> SUKUNA
          </h1>
          <p>
            五条 悟 vs 両面宿儺 — a MAPPA-style street clash in ruined Shibuya. Face-off, Limitless
            Blue, Dismantle, the clash lock, Red, Malevolent Shrine, the final exchange and Hollow
            Purple in about 37 seconds.
          </p>
          {phase === 'blocked' && <div className="clash-preview-error">{blockedReason}</div>}
          {phase === 'error' && (
            <div className="clash-preview-error">
              The duel could not start: {error || 'unknown error'}. Check WebGL and asset loading.
            </div>
          )}
          <div className="clash-preview-actions">
            <button
              type="button"
              className="cd-primary-btn"
              onClick={() => void start()}
              disabled={phase === 'blocked'}
            >
              {phase === 'blocked' ? 'Skipped by guard' : 'Play'}
            </button>
            {phase !== 'blocked' && (
              <button
                type="button"
                className="cd-ghost-btn"
                onClick={() => void start({ seek: 17.72, autoplay: false })}
              >
                Jump to Red
              </button>
            )}
            {phase !== 'blocked' && (
              <button
                type="button"
                className="cd-ghost-btn"
                onClick={() => void start({ seek: 30.74, autoplay: false })}
              >
                Jump to Purple
              </button>
            )}
          </div>
          <div className="clash-preview-status">
            {phase === 'blocked'
              ? 'duel skipped — reduced motion or no WebGL'
              : 'skippable at any point · Esc / Space / Enter'}
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="clash-preview-center" style={{ background: 'rgba(3,3,8,0.55)' }}>
          <h1 style={{ fontSize: 'clamp(22px, 3.6vw, 46px)' }}>THE CLASH ENDS</h1>
          <p>勝者 五条 悟 — the duel finished. Replay it, or head back to the game.</p>
          <div className="clash-preview-actions">
            <button type="button" className="cd-primary-btn" onClick={replay}>
              Play again
            </button>
          </div>
          <div className="clash-preview-status">duration 37.2s · plays once · skippable</div>
        </div>
      )}
    </div>
  );
}
