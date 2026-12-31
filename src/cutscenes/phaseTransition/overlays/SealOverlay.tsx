import React from 'react';
import { SpeedLines } from '../../core/SpeedLines';
import { beatStep } from '../beats';
import { InvertFrame, OpeningBurst } from './parts';
import type { PhaseOverlayProps } from './types';

const SEAL_CURTAIN = beatStep('seal', 'curtain');
const SEAL_IMPACT = beatStep('seal', 'impact');
const SEAL_BURN = beatStep('seal', 'burn');
const SEAL_HOLD = beatStep('seal', 'hold');

/** Shrink very long player names so the vertical column stays on screen. */
function sealNameStyle(name: string): React.CSSProperties | undefined {
  if (name.length <= 18) return undefined;
  return { fontSize: 'clamp(10px, 1.3vw, 18px)' };
}

/** Barrier: ofuda curtain slams shut, seal columns, then the barrier title. */
export function SealOverlay({
  step,
  beatId,
  preset,
  players,
  kanji,
  kanjiLen,
  eyebrow,
  title,
  subtitle,
}: PhaseOverlayProps) {
  return (
    <>
      {beatId === 'charge' && <OpeningBurst kanji={preset.kanji} variant="seal" />}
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
          <span className="ph-eyebrow-text">{eyebrow}</span>
        </div>
      )}
      {step >= SEAL_CURTAIN && (
        <div className="ph-name-cols">
          <div className="ph-name-col ph-name-col-left">
            <span className="ph-name-seal">封</span>
            <span className="ph-name-text" style={sealNameStyle(players[0])}>
              {players[0]}
            </span>
            <span className="ph-name-rule" />
          </div>
          <div className="ph-name-col ph-name-col-right">
            <span className="ph-name-seal">封</span>
            <span className="ph-name-text" style={sealNameStyle(players[1])}>
              {players[1]}
            </span>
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
          <div className="cs-slashbar" style={{ top: '46%', transform: 'rotate(-4deg)' }} />
          <div
            className="cs-slashbar cs-slashbar-b"
            style={{ top: '54%', transform: 'rotate(3deg)' }}
          />
        </>
      )}
      {step >= SEAL_BURN && (
        <div className={`ph-title-block ${step >= SEAL_HOLD ? 'is-settled' : 'is-slam'}`}>
          <div className="ph-seal-chip">BARRIER SEALED // 結界完成</div>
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
      {step <= SEAL_CURTAIN && <div className="ph-charge-label">{preset.chargeLabel}</div>}
    </>
  );
}
