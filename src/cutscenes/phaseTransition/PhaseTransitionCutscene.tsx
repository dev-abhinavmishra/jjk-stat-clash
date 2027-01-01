import React, { useCallback, useEffect, useRef } from 'react';
import type { CutsceneProps } from '../types';
import type { CutsceneOverlayState } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { playCutsceneCue } from '../core/audio';
import {
  beatAt,
  beatForStep,
  getSwapBeat,
  phaseBeats,
  type PhaseBeat,
  type PhaseVariant,
} from './beats';
import { getPhaseTiming } from './timings';
import { PHASE_PRESETS } from './presets';
import { PhaseEffectOverlay } from './overlays/PhaseEffectOverlay';
import './phaseTransition.css';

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
function overlayAt(variant: PhaseVariant, elapsed: number, short: boolean): CutsceneOverlayState {
  const beat = beatAt(variant, elapsed, short);
  return {
    phase: beat.id,
    shot: beat.shot,
    step: beat.step,
    showTitle: !!beat.showTitle,
  };
}

export default function PhaseTransitionCutscene({
  variant = 'seal',
  short = false,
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
  const timing = getPhaseTiming(key, short);
  const beats = phaseBeats(key, short);
  const overlayKanji = kanji || preset.kanji;
  const overlayEyebrow = eyebrow && eyebrow.includes('//') ? eyebrow : eyebrow || preset.eyebrow;
  const overlayTitle = title || preset.title;
  const overlaySubtitle = subtitle || preset.subtitle;
  const players: [string, string] = [names?.[0] || 'SORCERER ONE', names?.[1] || 'SORCERER TWO'];
  const kanjiLen: 'long' | 'short' = overlayKanji.length > 2 ? 'long' : 'short';

  // DOM-only transition: effects, timing and type. No 3D chunk, cast or props.
  const swapBeat = getSwapBeat(key, short);
  const swapFiredRef = useRef(false);
  const onSwapBeatRef = useRef(onSwapBeat);
  onSwapBeatRef.current = onSwapBeat;
  useEffect(() => {
    swapFiredRef.current = false;
  }, [key, short]);
  // The phase swap fires from the same real-time clock as the timeline.
  const handleTime = useCallback(
    (elapsed: number) => {
      if (swapFiredRef.current || elapsed < swapBeat.at) return;
      swapFiredRef.current = true;
      onSwapBeatRef.current?.();
    },
    [swapBeat.at]
  );

  const resolveOverlay = useCallback(
    (elapsed: number) => overlayAt(key, elapsed, short),
    [key, short]
  );
  const createEngine = useCallback(() => null, []);

  return (
    <CutsceneStage
      label={`${overlayTitle} transition cutscene`}
      title="PHASE TRANSITION"
      duration={timing.duration}
      onClose={onClose}
      onError={onError}
      rootClassName={() => `ph-root ph-root-${key}`}
      engineKey="dom"
      onTime={handleTime}
      resolveOverlay={resolveOverlay}
      createEngine={createEngine}
      renderOverlay={(state, low) => {
        const { step, phase } = state;
        const beat = beats.find((b) => b.id === phase) ?? beatForStep(key, step, short);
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
            <PhaseEffectOverlay
              variant={key}
              step={step}
              beatId={beat.id}
              short={short}
              low={low}
              preset={preset}
              players={players}
              kanji={overlayKanji}
              kanjiLen={kanjiLen}
              eyebrow={overlayEyebrow}
              title={overlayTitle}
              subtitle={overlaySubtitle}
            />
          </div>
        );
      }}
    />
  );
}
