import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CutsceneProps } from '../types';
import type { CutsceneEngineCallbacks, CutsceneOverlayState } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { playCutsceneCue } from '../core/audio';
import {
  PHASE_BEATS,
  beatAt,
  beatForStep,
  getSwapBeat,
  type PhaseBeat,
  type PhaseVariant,
} from './beats';
import { PHASE_TIMINGS } from './timings';
import { PHASE_PRESETS } from './presets';
import { SealOverlay } from './overlays/SealOverlay';
import { DraftOverlay } from './overlays/DraftOverlay';
import { LotteryOverlay } from './overlays/LotteryOverlay';
import type { PhaseOverlayProps } from './overlays/types';
import './phaseTransition.css';

type PhaseSceneModule = typeof import('./PhaseScene');

/* ------------------------------------------------------------------ */
/* Component + overlay                                                 */
/* ------------------------------------------------------------------ */

/** Fires each beat's sound cue when the scene reaches it. */
function BeatSync({ beat }: { beat: PhaseBeat }) {
  // Guards against StrictMode's double effect run firing the first cue twice.
  const firedRef = useRef<string | null>(null);
  useEffect(() => {
    if (firedRef.current === beat.id) return;
    firedRef.current = beat.id;
    playCutsceneCue(beat.cue);
  }, [beat.id, beat.cue]);
  return null;
}

/** Resolves the overlay beat from a plain timeline clock (no Three.js). */
function overlayAt(variant: PhaseVariant, elapsed: number): CutsceneOverlayState {
  const beat = beatAt(variant, elapsed);
  return {
    phase: beat.id,
    shot: beat.shot,
    step: beat.step,
    showTitle: !!beat.showTitle,
  };
}

export default function PhaseTransitionCutscene({
  variant = 'seal',
  kanji,
  eyebrow,
  title,
  subtitle,
  names,
  onSwapBeat,
  onClose,
  onError,
}: CutsceneProps) {
  const key: PhaseVariant = variant === 'draft' || variant === 'lottery' ? variant : 'seal';
  const preset = PHASE_PRESETS[key];
  const timing = PHASE_TIMINGS[key];
  const overlayKanji = kanji || preset.kanji;
  const overlayEyebrow = eyebrow && eyebrow.includes('//') ? eyebrow : eyebrow || preset.eyebrow;
  const overlayTitle = title || preset.title;
  const overlaySubtitle = subtitle || preset.subtitle;
  const players: [string, string] = [names?.[0] || 'SORCERER ONE', names?.[1] || 'SORCERER TWO'];
  const kanjiLen: 'long' | 'short' = overlayKanji.length > 2 ? 'long' : 'short';

  // The overlay timeline runs on this light chunk from the first paint. The
  // 3D scene (and Three.js) joins through a dynamic import when it arrives.
  const [scene, setScene] = useState<PhaseSceneModule | null>(null);
  const swapBeat = getSwapBeat(key);
  const swapFiredRef = useRef(false);
  const onSwapBeatRef = useRef(onSwapBeat);
  onSwapBeatRef.current = onSwapBeat;
  useEffect(() => {
    swapFiredRef.current = false;
  }, [key]);
  // The phase swap fires from the same real-time clock as the timeline.
  const handleTime = useCallback(
    (elapsed: number) => {
      if (swapFiredRef.current || elapsed < swapBeat.at) return;
      swapFiredRef.current = true;
      onSwapBeatRef.current?.();
    },
    [swapBeat.at]
  );
  const onErrorRef = useRef(onError);
  const onCloseRef = useRef(onClose);
  onErrorRef.current = onError;
  onCloseRef.current = onClose;

  useEffect(() => {
    let cancelled = false;
    import('./PhaseScene')
      .then((mod) => {
        if (!cancelled) setScene(mod);
      })
      .catch((err) => {
        console.warn('Phase 3D scene unavailable:', err);
        if (cancelled) return;
        if (onErrorRef.current) onErrorRef.current();
        else onCloseRef.current();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resolveOverlay = useCallback((elapsed: number) => overlayAt(key, elapsed), [key]);

  const createEngine = useCallback(
    ({
      container,
      callbacks,
      startAt,
    }: {
      container: HTMLElement;
      callbacks: CutsceneEngineCallbacks;
      startAt: number;
    }) => {
      if (!scene) return null;
      return scene.createPhaseEngine({ container, callbacks, variant: key, preset, startAt });
    },
    [scene, key, preset]
  );

  return (
    <CutsceneStage
      label={`${overlayTitle} transition cutscene`}
      title="PHASE TRANSITION"
      duration={timing.duration}
      onClose={onClose}
      onError={onError}
      rootClassName={() => `ph-root ph-root-${key}`}
      canvasClassName={(state) => (state.phase === 'impact' && key === 'seal' ? 'cs-invert' : '')}
      engineKey={scene ? '3d' : 'dom'}
      onTime={handleTime}
      resolveOverlay={resolveOverlay}
      createEngine={createEngine}
      renderOverlay={(state, low) => {
        const { step, phase } = state;
        const beat = PHASE_BEATS[key].find((b) => b.id === phase) ?? beatForStep(key, step);
        const overlayProps: PhaseOverlayProps = {
          step,
          beatId: beat.id,
          low,
          preset,
          players,
          kanji: overlayKanji,
          kanjiLen,
          eyebrow: overlayEyebrow,
          title: overlayTitle,
          subtitle: overlaySubtitle,
        };
        return (
          <div
            className={`ph-overlay ph-overlay-${key}`}
            data-variant={key}
            data-beat={step}
            data-phase={phase}
            data-cue={beat.cue}
            style={
              {
                '--ph-primary': preset.primary,
                '--ph-accent': preset.accent,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            <BeatSync beat={beat} />
            {/* Final beat: title lands, one last slash bloom carries the eye into the game. */}
            {beat.id === 'hold' && (
              <div className="ph-final-bloom" aria-hidden="true">
                <span className="ph-final-bloom-glow" />
                <span className="ph-final-bar" />
                <span className="ph-final-bar ph-final-bar-b" />
              </div>
            )}
            {key === 'seal' && <SealOverlay {...overlayProps} />}
            {key === 'draft' && <DraftOverlay {...overlayProps} />}
            {key === 'lottery' && <LotteryOverlay {...overlayProps} />}
          </div>
        );
      }}
    />
  );
}
