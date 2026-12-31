import React, { useEffect, useRef } from 'react';
import type { CutsceneProps } from '../types';
import { CutsceneEngine, type CutsceneSetupContext } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { playCutsceneCue } from '../core/audio';
import { PHASE_BEATS, beatForStep, type PhaseBeat, type PhaseVariant } from './beats';
import { PHASE_TIMINGS } from './timings';
import { setupSeal } from './seal';
import { setupDraft } from './draft';
import { setupLottery } from './lottery';
import { PHASE_PRESETS, type PhasePreset } from './shared';
import { SealOverlay } from './overlays/SealOverlay';
import { DraftOverlay } from './overlays/DraftOverlay';
import { LotteryOverlay } from './overlays/LotteryOverlay';
import type { PhaseOverlayProps } from './overlays/types';
import './phaseTransition.css';

export { PHASE_PRESETS };
export type { PhasePreset };

/* ------------------------------------------------------------------ */
/* Component + overlay                                                 */
/* ------------------------------------------------------------------ */

/**
 * Fires the phase swap and the beat's sound cue when the scene reaches a new
 * beat. Both come from the shared beat table.
 */
function BeatSync({ beat, onSwap }: { beat: PhaseBeat; onSwap?: () => void }) {
  // Guards against StrictMode's double effect run firing the first cue twice.
  const firedRef = useRef<string | null>(null);
  useEffect(() => {
    if (firedRef.current === beat.id) return;
    firedRef.current = beat.id;
    if (beat.swap && onSwap) onSwap();
    playCutsceneCue(beat.cue);
  }, [beat.id, beat.swap, beat.cue, onSwap]);
  return null;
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

  const setup = (ctx: CutsceneSetupContext) => {
    if (key === 'draft') return setupDraft(ctx, preset);
    if (key === 'lottery') return setupLottery(ctx, preset);
    return setupSeal(ctx, preset);
  };

  return (
    <CutsceneStage
      label={`${overlayTitle} transition cutscene`}
      title="PHASE TRANSITION"
      duration={timing.duration}
      onClose={onClose}
      onError={onError}
      rootClassName={() => `ph-root ph-root-${key}`}
      canvasClassName={(state) => (state.phase === 'impact' && key === 'seal' ? 'cs-invert' : '')}
      createEngine={({ container, callbacks }) =>
        new CutsceneEngine({
          container,
          duration: timing.duration,
          callbacks,
          setup,
        })
      }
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
            <BeatSync beat={beat} onSwap={onSwapBeat} />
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
