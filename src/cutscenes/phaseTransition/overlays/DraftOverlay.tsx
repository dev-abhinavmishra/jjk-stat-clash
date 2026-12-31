import React from 'react';
import { SpeedLines } from '../../core/SpeedLines';
import { beatStep } from '../beats';
import { InvertFrame, OpeningBurst } from './parts';
import type { PhaseOverlayProps } from './types';

const DRAFT_LOCK1 = beatStep('draft', 'lock1');
const DRAFT_LOCK2 = beatStep('draft', 'lock2');
const DRAFT_LOCK3 = beatStep('draft', 'lock3');
const DRAFT_WALK = beatStep('draft', 'walk');
const DRAFT_HOLD = beatStep('draft', 'hold');

const DRAFT_SLOTS = [
  { kanji: '力', en: 'STRENGTH', at: DRAFT_LOCK1 },
  { kanji: '速', en: 'SPEED', at: DRAFT_LOCK2 },
  { kanji: '耐', en: 'DURABILITY', at: DRAFT_LOCK3 },
];

/** Draft: three slot locks, name ticker, then the drafting title. */
export function DraftOverlay({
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
      {beatId === 'shuffle' && <OpeningBurst kanji={preset.kanji} variant="draft" />}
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
          <span className="ph-eyebrow-text">{eyebrow}</span>
        </div>
      )}
      {beatId === 'shuffle' && <div className="ph-charge-label">{preset.chargeLabel}</div>}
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
          <div className="ph-draft-chip">DRAFT SEALED // 選定完了</div>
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
      {step >= DRAFT_LOCK2 && step <= DRAFT_WALK && (
        <div className="ph-draft-ticker">
          <span>{players[0]}</span>
          <span className="ph-draft-ticker-vs">VS</span>
          <span>{players[1]}</span>
        </div>
      )}
    </>
  );
}
