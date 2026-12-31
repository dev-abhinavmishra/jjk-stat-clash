import React, { useEffect, useRef } from 'react';
import type { CutsceneProps } from '../types';
import { CutsceneEngine, type CutsceneSetupContext } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { SpeedLines } from '../core/SpeedLines';
import { playCutsceneCue } from '../core/audio';
import { PHASE_BEATS, beatForStep, beatStep, type PhaseBeat, type PhaseVariant } from './beats';
import { PHASE_TIMINGS } from './timings';
import { setupSeal } from './seal';
import { setupDraft } from './draft';
import { setupLottery } from './lottery';
import { PHASE_PRESETS, type PhasePreset } from './shared';
import './phaseTransition.css';

export { PHASE_PRESETS };
export type { PhasePreset };

/* ------------------------------------------------------------------ */
/* Component + overlay                                                 */
/* ------------------------------------------------------------------ */

// Slot lock steps come from the shared beat table so the overlay and 3D scene
// cannot disagree about which lock is on screen.
const DRAFT_SLOTS = [
  { kanji: '力', en: 'STRENGTH', at: beatStep('draft', 'lock1') },
  { kanji: '速', en: 'SPEED', at: beatStep('draft', 'lock2') },
  { kanji: '耐', en: 'DURABILITY', at: beatStep('draft', 'lock3') },
];

function InvertFrame() {
  return <div className="ph-invert-frame" />;
}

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
}: CutsceneProps) {
  const key: PhaseVariant = variant === 'draft' || variant === 'lottery' ? variant : 'seal';
  const preset = PHASE_PRESETS[key];
  const timing = PHASE_TIMINGS[key];
  const overlayKanji = kanji || preset.kanji;
  const overlayEyebrow = eyebrow && eyebrow.includes('//') ? eyebrow : eyebrow || preset.eyebrow;
  const overlayTitle = title || preset.title;
  const overlaySubtitle = subtitle || preset.subtitle;
  const players = [names?.[0] || 'SORCERER ONE', names?.[1] || 'SORCERER TWO'];
  const kanjiLen = overlayKanji.length > 2 ? 'long' : 'short';

  // Overlay steps, taken from the shared beat table so the DOM and 3D scene
  // cannot drift when a beat moves.
  const SEAL_CURTAIN = beatStep('seal', 'curtain');
  const SEAL_IMPACT = beatStep('seal', 'impact');
  const SEAL_BURN = beatStep('seal', 'burn');
  const SEAL_HOLD = beatStep('seal', 'hold');
  const DRAFT_LOCK1 = beatStep('draft', 'lock1');
  const DRAFT_LOCK2 = beatStep('draft', 'lock2');
  const DRAFT_LOCK3 = beatStep('draft', 'lock3');
  const DRAFT_WALK = beatStep('draft', 'walk');
  const DRAFT_HOLD = beatStep('draft', 'hold');
  const LOT_SPIN = beatStep('lottery', 'spin');
  const LOT_DROP = beatStep('lottery', 'drop');
  const LOT_IMPACT = beatStep('lottery', 'impact');
  const LOT_RESULT = beatStep('lottery', 'result');
  const LOT_HOLD = beatStep('lottery', 'hold');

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
            {/* ---------------- BARRIER ---------------- */}
            {key === 'seal' && (
              <>
                {step >= SEAL_CURTAIN && step <= SEAL_BURN && (
                  <SpeedLines
                    seed={step === SEAL_IMPACT ? 44 : 27}
                    count={step === SEAL_IMPACT ? 64 : step === SEAL_CURTAIN ? 40 : 26}
                    accent={preset.primary}
                    className={`ph-speed ${step === SEAL_BURN ? 'is-fading' : ''}`}
                    inner={step === SEAL_IMPACT ? 235 : 300}
                  />
                )}
                {step <= SEAL_IMPACT && (
                  <div className="ph-eyebrow">
                    <span className="ph-eyebrow-chip">PHASE SHIFT // 結界</span>
                    <span className="ph-eyebrow-text">{overlayEyebrow}</span>
                  </div>
                )}
                {step >= SEAL_CURTAIN && (
                  <div className="ph-name-cols">
                    <div className="ph-name-col ph-name-col-left">
                      <span className="ph-name-seal">封</span>
                      <span className="ph-name-text">{players[0]}</span>
                      <span className="ph-name-rule" />
                    </div>
                    <div className="ph-name-col ph-name-col-right">
                      <span className="ph-name-seal">封</span>
                      <span className="ph-name-text">{players[1]}</span>
                      <span className="ph-name-rule" />
                    </div>
                  </div>
                )}
                {step === SEAL_IMPACT && (
                  <>
                    <div className="cs-flash-white" />
                    <div
                      className="cs-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 48%, #fff, ${preset.primary} 42%, transparent 74%)`,
                      }}
                    />
                    <InvertFrame />
                    <div className="ph-impact-mark">封</div>
                    <div
                      className="cs-slashbar"
                      style={{ top: '46%', transform: 'rotate(-4deg)' }}
                    />
                    <div
                      className="cs-slashbar cs-slashbar-b"
                      style={{ top: '54%', transform: 'rotate(3deg)' }}
                    />
                  </>
                )}
                {step >= SEAL_BURN && (
                  <div className={`ph-title-block ${step >= SEAL_HOLD ? 'is-settled' : 'is-slam'}`}>
                    <div className="ph-seal-chip">BARRIER SEALED // 結界完成</div>
                    <div className={`ph-kanji is-${kanjiLen}`}>{overlayKanji}</div>
                    <div className="ph-title">{overlayTitle}</div>
                    <div className="ph-rule" />
                    <div className="ph-subtitle">
                      <span className="ph-sub-dot">◆</span>
                      {overlaySubtitle}
                      <span className="ph-sub-dot">◆</span>
                    </div>
                  </div>
                )}
                {step <= SEAL_CURTAIN && (
                  <div className="ph-charge-label">{preset.chargeLabel}</div>
                )}
              </>
            )}

            {/* ---------------- DRAFT ---------------- */}
            {key === 'draft' && (
              <>
                {step >= DRAFT_LOCK1 && step <= DRAFT_LOCK3 && (
                  <SpeedLines
                    key={`draft-speed-${step}`}
                    seed={step === DRAFT_LOCK1 ? 13 : step === DRAFT_LOCK2 ? 29 : 41}
                    count={step === DRAFT_LOCK3 ? 54 : 42}
                    accent={preset.primary}
                    className="ph-speed ph-speed-lock"
                    inner={step === DRAFT_LOCK1 ? 250 : step === DRAFT_LOCK2 ? 265 : 240}
                  />
                )}
                {step <= DRAFT_LOCK1 && (
                  <div className="ph-eyebrow">
                    <span className="ph-eyebrow-chip">PHASE SHIFT // 選定</span>
                    <span className="ph-eyebrow-text">{overlayEyebrow}</span>
                  </div>
                )}
                {beat.id === 'shuffle' && (
                  <div className="ph-charge-label">{preset.chargeLabel}</div>
                )}
                {step >= DRAFT_LOCK1 && step <= DRAFT_LOCK3 && (
                  <React.Fragment key={`draft-impact-${step}`}>
                    <div className="cs-flash-white" />
                    <InvertFrame />
                    <div
                      className="cs-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 44%, #fff, ${preset.primary} 40%, transparent 72%)`,
                      }}
                    />
                  </React.Fragment>
                )}
                {step >= DRAFT_LOCK1 && (
                  <div className={`ph-draft-slots ${step >= DRAFT_WALK ? 'is-settled' : ''}`}>
                    {DRAFT_SLOTS.map((slot) => {
                      const locked = step >= slot.at;
                      return (
                        <div
                          key={slot.kanji}
                          className={`ph-draft-slot ${locked ? 'is-locked' : ''} ${
                            step === slot.at ? 'is-locking' : ''
                          }`}
                        >
                          <span className="ph-draft-slot-kanji">{slot.kanji}</span>
                          <span className="ph-draft-slot-en">{slot.en}</span>
                          <span className="ph-draft-slot-stamp">確定</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {step >= DRAFT_WALK && (
                  <div
                    className={`ph-title-block ph-draft-title ${step >= DRAFT_HOLD ? 'is-settled' : 'is-slam'}`}
                  >
                    <div className="ph-kanji is-short">{overlayKanji}</div>
                    <div className="ph-title">{overlayTitle}</div>
                    <div className="ph-rule" />
                    <div className="ph-subtitle">
                      <span className="ph-sub-dot">◆</span>
                      {overlaySubtitle}
                      <span className="ph-sub-dot">◆</span>
                    </div>
                  </div>
                )}
                {step >= DRAFT_LOCK2 && step <= DRAFT_WALK && (
                  <div className="ph-draft-ticker">
                    <span>{players[0]}</span>
                    <span className="ph-draft-ticker-vs">VS</span>
                    <span>{players[1]}</span>
                  </div>
                )}
              </>
            )}

            {/* ---------------- LOTTERY ---------------- */}
            {key === 'lottery' && (
              <>
                {step >= LOT_SPIN && step <= LOT_IMPACT && (
                  <SpeedLines
                    seed={step === LOT_DROP ? 57 : 35}
                    count={step === LOT_IMPACT ? 68 : step === LOT_DROP ? 40 : 30}
                    accent={preset.accent}
                    className={`ph-speed ${step === LOT_IMPACT ? 'is-fading' : ''}`}
                    inner={step === LOT_IMPACT ? 245 : 295}
                  />
                )}
                {step <= LOT_DROP && (
                  <div className="ph-eyebrow">
                    <span className="ph-eyebrow-chip">PHASE SHIFT // 抽選</span>
                    <span className="ph-eyebrow-text">{overlayEyebrow}</span>
                  </div>
                )}
                {step === LOT_SPIN && <div className="ph-charge-label">SPINNING // 運命回転</div>}
                {step === LOT_DROP && <div className="ph-charge-label">BALL DROP // 抽選中</div>}
                {step >= LOT_SPIN && step <= LOT_IMPACT && (
                  <div className="ph-lottery-ticker">
                    <span className="ph-lottery-ticker-label">FATE DRAWS</span>
                    <span>{players[0]}</span>
                    <span className="ph-lottery-ticker-dot">●</span>
                    <span>{players[1]}</span>
                  </div>
                )}
                {step === LOT_IMPACT && (
                  <>
                    <div className="cs-flash-white" />
                    <div
                      className="cs-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 44%, #fff, ${preset.primary} 40%, ${preset.accent} 62%, transparent 78%)`,
                      }}
                    />
                    <InvertFrame />
                    <div className="ph-impact-mark ph-impact-mark-gold">当</div>
                    <div
                      className="cs-slashbar"
                      style={{ top: '44%', transform: 'rotate(-11deg)' }}
                    />
                    <div
                      className="cs-slashbar cs-slashbar-b"
                      style={{ top: '55%', transform: 'rotate(7deg)' }}
                    />
                  </>
                )}
                {step >= LOT_RESULT && (
                  <div
                    className={`ph-title-block ph-lottery-title ${step >= LOT_HOLD ? 'is-settled' : 'is-slam'}`}
                  >
                    <div className="ph-lottery-chip">JACKPOT SEALED // 当選</div>
                    <div className={`ph-kanji is-${kanjiLen}`}>{overlayKanji}</div>
                    <div className="ph-title">{overlayTitle}</div>
                    <div className="ph-rule" />
                    <div className="ph-subtitle">
                      <span className="ph-sub-dot">◆</span>
                      {overlaySubtitle}
                      <span className="ph-sub-dot">◆</span>
                    </div>
                    <div className="ph-lottery-names">
                      <span>{players[0]}</span>
                      <span className="ph-lottery-vs">✦ VS ✦</span>
                      <span>{players[1]}</span>
                    </div>
                  </div>
                )}
                {beat.id === 'summon' && !low && (
                  <div className="ph-charge-label">{preset.chargeLabel}</div>
                )}
              </>
            )}
          </div>
        );
      }}
    />
  );
}
