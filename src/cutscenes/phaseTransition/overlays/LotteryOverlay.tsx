import React from 'react';
import { SpeedLines } from '../../core/SpeedLines';
import { beatStep } from '../beats';
import { InvertFrame, OpeningBurst } from './parts';
import type { PhaseOverlayProps } from './types';

const LOT_SPIN = beatStep('lottery', 'spin');
const LOT_DROP = beatStep('lottery', 'drop');
const LOT_IMPACT = beatStep('lottery', 'impact');
const LOT_RESULT = beatStep('lottery', 'result');
const LOT_HOLD = beatStep('lottery', 'hold');

/** Lottery: wheel spin, ball drop, jackpot impact, then the lottery title. */
export function LotteryOverlay({
  step,
  beatId,
  low,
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
      {beatId === 'summon' && <OpeningBurst kanji={preset.kanji} variant="lottery" />}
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
          <span className="ph-eyebrow-text">{eyebrow}</span>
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
          <div className="cs-slashbar" style={{ top: '44%', transform: 'rotate(-11deg)' }} />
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
          <div className={`ph-kanji is-${kanjiLen}`}>{kanji}</div>
          <div className="ph-title">{title}</div>
          <div className="ph-rule" />
          <div className="ph-subtitle">
            <span className="ph-sub-dot">◆</span>
            {subtitle}
            <span className="ph-sub-dot">◆</span>
          </div>
          <div className="ph-lottery-names">
            <span>{players[0]}</span>
            <span className="ph-lottery-vs">✦ VS ✦</span>
            <span>{players[1]}</span>
          </div>
        </div>
      )}
      {beatId === 'summon' && !low && <div className="ph-charge-label">{preset.chargeLabel}</div>}
    </>
  );
}
