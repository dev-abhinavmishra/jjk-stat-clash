import React from 'react';
import { SpeedLines } from '../../core/SpeedLines';
import { beatStep, getSwapBeat } from '../beats';
import type { PhasePreset } from '../presets';
import type { PhaseVariant } from '../beats';

export interface PhaseEffectOverlayProps {
  variant: PhaseVariant;
  step: number;
  beatId: string;
  short: boolean;
  low: boolean;
  preset: PhasePreset;
  players: [string, string];
  kanji: string;
  kanjiLen: 'long' | 'short';
  eyebrow: string;
  title: string;
  subtitle: string;
}

/** Soft glow and light streak opening. No props, no characters. */
function OpeningBurst({ kanji, variant }: { kanji: string; variant: PhaseVariant }) {
  return (
    <div className={`ph-fx-open ph-fx-open-${variant}`} aria-hidden="true">
      <span className="ph-fx-halo" />
      <span className="ph-fx-halo ph-fx-halo-b" />
      <span className="ph-fx-crest">{kanji}</span>
      <span className="ph-fx-flare" />
    </div>
  );
}

function nameStyle(name: string): React.CSSProperties | undefined {
  if (name.length <= 18) return undefined;
  return { fontSize: 'clamp(12px, 1.8vw, 24px)' };
}

/**
 * Phase transitions are effects, timing and type only: no people, items or
 * props. The cast is implied by the player names, never by a borrowed model.
 */
export function PhaseEffectOverlay({
  variant,
  step,
  beatId,
  short,
  preset,
  players,
  kanji,
  kanjiLen,
  eyebrow,
  title,
  subtitle,
}: PhaseEffectOverlayProps) {
  const B = (id: string) => beatStep(variant, id, short);
  const opening = variant === 'seal' ? 'charge' : variant === 'draft' ? 'shuffle' : 'summon';
  const first = variant === 'seal' ? B('curtain') : variant === 'draft' ? B('lock1') : B('spin');
  // The impact flash lands on the shared swap beat (seal impact, draft lock2, lottery impact).
  const impact = getSwapBeat(variant, short).step;
  const reveal = variant === 'seal' ? B('burn') : variant === 'draft' ? B('walk') : B('result');
  const hold = B('hold');
  const speedEnd = variant === 'seal' ? B('burn') : variant === 'draft' ? B('lock3') : impact;

  return (
    <>
      <div className="ph-fx-ambient" aria-hidden="true">
        <span className="ph-fx-glow ph-fx-glow-a" />
        <span className="ph-fx-glow ph-fx-glow-b" />
      </div>

      {beatId === opening && <OpeningBurst kanji={preset.kanji} variant={variant} />}

      {step >= first && step <= speedEnd && (
        <SpeedLines
          key={`${variant}-speed-${step}`}
          seed={step === impact ? 44 : step === first ? 27 : 31}
          count={step === impact ? 60 : 38}
          accent={preset.primary}
          className={`ph-speed ${variant === 'seal' && step === speedEnd ? 'is-fading' : ''}`}
          inner={step === impact ? 235 : 295}
        />
      )}

      {step <= impact && (
        <div className="ph-eyebrow">
          <span className="ph-eyebrow-chip">PHASE SHIFT // 転換</span>
          <span className="ph-eyebrow-text">{eyebrow}</span>
        </div>
      )}

      {beatId === opening && <div className="ph-charge-label">{preset.chargeLabel}</div>}

      {/* Names are typography only, never tied to a model. */}
      {(variant === 'seal' || variant === 'draft' || variant === 'lottery') &&
        step >= first &&
        step < reveal && (
          <div className={`ph-fx-names ph-fx-names-${variant}`}>
            <span style={nameStyle(players[0])}>{players[0]}</span>
            <span className="ph-fx-names-vs">//</span>
            <span style={nameStyle(players[1])}>{players[1]}</span>
          </div>
        )}

      {step === impact && (
        <>
          <div className="cs-flash-white" />
          <div
            className="cs-flash"
            style={{
              background: `radial-gradient(circle at 50% 46%, #fff, ${preset.primary} 42%, transparent 74%)`,
            }}
          />
          <div className="ph-impact-mark">
            {variant === 'lottery' ? '当' : variant === 'seal' ? '封' : '選'}
          </div>
          <div className="cs-slashbar" style={{ top: '46%', transform: 'rotate(-4deg)' }} />
          <div
            className="cs-slashbar cs-slashbar-b"
            style={{ top: '54%', transform: 'rotate(3deg)' }}
          />
        </>
      )}

      {step >= reveal && (
        <div className={`ph-title-block ${step >= hold ? 'is-settled' : 'is-slam'}`}>
          <div
            className={
              variant === 'seal'
                ? 'ph-seal-chip'
                : variant === 'draft'
                  ? 'ph-draft-chip'
                  : 'ph-lottery-chip'
            }
          >
            {variant === 'seal'
              ? 'BARRIER SEALED // 結界完成'
              : variant === 'draft'
                ? 'DRAFT SEALED // 選定完了'
                : 'JACKPOT SEALED // 当選'}
          </div>
          <div className={`ph-kanji is-${kanjiLen}`}>{kanji}</div>
          <div className="ph-title">{title}</div>
          <div className="ph-rule" />
          <div className="ph-subtitle">
            <span className="ph-sub-dot">◆</span>
            {subtitle}
            <span className="ph-sub-dot">◆</span>
          </div>
        </div>
      )}
    </>
  );
}
