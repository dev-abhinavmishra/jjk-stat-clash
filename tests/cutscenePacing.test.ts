import { describe, expect, it } from 'vitest';
import {
  BLACK_FLASH_IMPACT_HOLD,
  buildBlackFlashTimeline,
} from '../src/cutscenes/blackFlash/timeline';
import { FACEOFF_TIMINGS } from '../src/cutscenes/faceoff/FaceoffCutscene';
import { DOMAIN_TIMINGS } from '../src/cutscenes/domain/DomainExpansionCutscene';
import { WINNER_TIMINGS } from '../src/cutscenes/winner/WinnerRevealCutscene';

describe('Black Flash pacing', () => {
  it('lands the first hit at 0.78s (0.46s short) and finishes one hit under 2.5s', () => {
    const tl = buildBlackFlashTimeline(1);
    expect(tl.events[0].impactStart).toBeCloseTo(0.78, 5);
    expect(tl.duration).toBeCloseTo(2.26, 5);
    expect(buildBlackFlashTimeline(1, true).events[0].impactStart).toBeCloseTo(0.46, 5);
  });

  it('adds about 0.3s per extra hit in the full version', () => {
    const one = buildBlackFlashTimeline(1).duration;
    const two = buildBlackFlashTimeline(2).duration;
    const five = buildBlackFlashTimeline(5).duration;
    expect(two - one).toBeCloseTo(0.3, 5);
    expect((five - one) / 4).toBeCloseTo(0.3, 5);
  });

  it('holds 100ms on every impact', () => {
    for (let hits = 1; hits <= 5; hits++) {
      const tl = buildBlackFlashTimeline(hits);
      expect(BLACK_FLASH_IMPACT_HOLD).toBeCloseTo(0.1, 5);
      for (const ev of tl.events) {
        expect(ev.impactEnd - ev.impactStart).toBeCloseTo(0.1, 5);
      }
    }
  });

  it('short variant is faster and keeps the 100ms hold', () => {
    const full = buildBlackFlashTimeline(1);
    const short = buildBlackFlashTimeline(1, true);
    expect(short.duration).toBeLessThan(full.duration);
    expect(short.events[0].impactStart).toBeLessThan(1);
    expect(short.events[0].impactEnd - short.events[0].impactStart).toBeCloseTo(0.1, 5);
  });
});

describe('scene pacing limits', () => {
  it('face-off is 2.5s, domain 3s, winner 3.5s max', () => {
    expect(FACEOFF_TIMINGS.full.duration).toBeLessThanOrEqual(2.5);
    expect(DOMAIN_TIMINGS.full.duration).toBeLessThanOrEqual(3.0);
    expect(WINNER_TIMINGS.full.duration).toBeLessThanOrEqual(3.5);
    expect(FACEOFF_TIMINGS.full.clash).toBeLessThan(FACEOFF_TIMINGS.full.duration);
    expect(DOMAIN_TIMINGS.full.settle).toBeLessThan(DOMAIN_TIMINGS.full.duration);
    expect(WINNER_TIMINGS.full.hold).toBeLessThan(WINNER_TIMINGS.full.duration);
  });

  it('short variants are shorter than full versions', () => {
    expect(FACEOFF_TIMINGS.short.duration).toBeLessThan(FACEOFF_TIMINGS.full.duration);
    expect(DOMAIN_TIMINGS.short.duration).toBeLessThan(DOMAIN_TIMINGS.full.duration);
    expect(WINNER_TIMINGS.short.duration).toBeLessThan(WINNER_TIMINGS.full.duration);
  });
});
