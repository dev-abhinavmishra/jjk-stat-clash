import { describe, it, expect } from 'vitest';
import {
  computeClashResult,
  generateBlackFlashes,
  getDomainRefinementBonus,
  getEntityBaseValue,
  getStatValue,
  hasHeavenlyRestriction,
  type ClashDraft,
} from '../src/utils/clashEngine';
import { characters } from '../src/data/characters';

const domainDraft = (): ClashDraft => ({
  strength: null,
  speed: null,
  durability: null,
  ce: 'sukuna',
  ct: null,
  body: null,
  tool: null,
  specialPower1: null,
  specialPower2: null,
  shikigami: null,
  domainExpansion: 'unlimited-void',
  iq: 'gojo',
  bindingVow: null,
});

describe('Domain Refinement', () => {
  it('uses drafted IQ and CE entities, not the Domain Expansion entity stats', () => {
    const draft = domainDraft();
    // Gojo IQ 115, Sukuna CE 120, Unlimited Void statValue 120.
    // floor(115 * 0.10 + 120 * 0.05) = floor(11.5 + 6) = 17
    const iq = (characters.find((c) => c.id === 'gojo') as any).stats.iq;
    const ce = (characters.find((c) => c.id === 'sukuna') as any).stats.ce;
    expect(iq).toBe(115);
    expect(ce).toBe(120);
    expect(getEntityBaseValue(draft, 'domainExpansion')).toBe(120);
    expect(getDomainRefinementBonus(draft)).toBe(17);

    const domain = getStatValue(draft, 'domainExpansion', [draft], [0, 0], false);
    expect(domain.baseValue).toBe(120);
    expect(domain.bonus).toBe(17);
    expect(domain.total).toBe(137);
  });

  it('applies the bonus exactly once to Domain Expansion and not to IQ or CE', () => {
    const draft = domainDraft();
    const domain = getStatValue(draft, 'domainExpansion', [draft], [0, 0], false);
    // base 120 + one refinement bonus 17 (would be 154 if applied twice)
    expect(domain.total).toBe(137);
    expect(domain.total).toBe(domain.baseValue + 17);

    const iq = getStatValue(draft, 'iq', [draft], [0, 0], false);
    expect(iq.total).toBe(115);
    const ce = getStatValue(draft, 'ce', [draft], [0, 0], false);
    expect(ce.total).toBe(120);
  });

  it('does not add refinement when Domain Expansion is nullified or has zero base value', () => {
    const simpleTerritory = { ...domainDraft(), bindingVow: 'simple-territory' };
    const nullified = getStatValue(
      simpleTerritory,
      'domainExpansion',
      [simpleTerritory],
      [0, 0],
      false
    );
    expect(nullified.total).toBe(0);
    expect(nullified.isNullified).toBe(true);

    const heavenlyRestriction = { ...domainDraft(), bindingVow: null, body: 'toji' };
    expect(hasHeavenlyRestriction(heavenlyRestriction)).toBe(true);
    const hrDomain = getStatValue(
      heavenlyRestriction,
      'domainExpansion',
      [heavenlyRestriction],
      [0, 0],
      false
    );
    expect(hrDomain.total).toBe(0);

    const emptyDomain = { ...domainDraft(), domainExpansion: null };
    expect(getDomainRefinementBonus(emptyDomain)).toBe(0);
    expect(getStatValue(emptyDomain, 'domainExpansion', [emptyDomain], [0, 0], false).total).toBe(
      0
    );
  });

  it('uses the drafted IQ and CE values for the bonus', () => {
    const draft = domainDraft();
    const lowerIq = { ...draft, iq: 'maki', ce: null }; // 103 IQ, 0 CE
    // floor(103 * 0.10 + 0) = 10
    expect(getDomainRefinementBonus(lowerIq)).toBe(10);
  });
});

describe('computeClashResult', () => {
  it('sums every stat and returns the highest total as the winner', () => {
    const strong = domainDraft();
    const weak: ClashDraft = {
      ...domainDraft(),
      strength: 'human',
      speed: 'human',
      durability: 'human',
      ce: 'human',
      ct: 'human',
      body: 'human',
      tool: 'human',
      specialPower1: 'human',
      specialPower2: 'human',
      shikigami: 'human',
      domainExpansion: 'human',
      iq: 'human',
    };
    const result = computeClashResult([strong, weak], [0, 0]);
    expect(result.scores[0]).toBeGreaterThan(result.scores[1]);
    expect(result.winners).toEqual([0]);
    expect(result.blackFlashes).toHaveLength(13);
  });

  it('keeps the Black Flash side RNG deterministic for the same drafts and series score', () => {
    const a = domainDraft();
    const b = {
      ...domainDraft(),
      ce: 'yuji',
      iq: 'yuji',
      domainExpansion: 'shrine',
      bindingVow: null,
    };
    const first = computeClashResult([a, b], [1, 0]);
    const second = computeClashResult([a, b], [1, 0]);
    expect(second).toEqual(first);
    // A series win must not change the flash pattern used for this clash.
    const afterWin = computeClashResult([a, b], [0, 0]);
    expect(afterWin.blackFlashes).toEqual(first.blackFlashes);
  });
});

describe('scoring edge cases', () => {
  it('Heavenly Pact gives full +40 to Strength and Body even with Heavenly Restriction', () => {
    const noHr = {
      ...domainDraft(),
      body: 'sukuna',
      bindingVow: 'heavenly-pact',
    };
    const hr = {
      ...domainDraft(),
      body: 'toji',
      bindingVow: 'heavenly-pact',
    };
    for (const stat of ['strength', 'speed', 'durability', 'body']) {
      const baseNoHr = getEntityBaseValue(noHr, stat);
      const baseHr = getEntityBaseValue(hr, stat);
      const bonusNoHr = getStatValue(noHr, stat, [noHr], [0, 0], false).bonus;
      const bonusHr = getStatValue(hr, stat, [hr], [0, 0], false).bonus;
      // No other pairings/vows here, so the Heavenly Pact portion is +40.
      expect(bonusHr).toBeGreaterThanOrEqual(40);
      expect(bonusHr - bonusNoHr).toBeGreaterThanOrEqual(0);
      expect(baseHr + bonusHr).toBeGreaterThan(baseHr);
    }
  });

  it('clamps penalties at zero so stats never score negative', () => {
    const draft = {
      ...domainDraft(),
      ce: 'human',
      ct: 'human',
      bindingVow: 'future-sacrifice',
    };
    for (const stat of ['ce', 'ct']) {
      const value = getStatValue(draft, stat, [draft], [0, 0], false);
      expect(value.total).toBeGreaterThanOrEqual(0);
    }
  });

  it('never marks Binding Vow or nullified zero rows with Black Flash', () => {
    const draft = {
      ...domainDraft(),
      body: 'toji',
      specialPower1: 'black-flash',
      specialPower2: null,
      bindingVow: 'heavenly-pact',
    };
    const flashes = generateBlackFlashes([draft], [0, 0]);
    const vowIdx = characters.length ? 0 : 0;
    void vowIdx;
    // statsList order: bindingVow is last (index 12).
    expect(flashes[12][0]).toBe(false); // bindingVow
    const ceIdx = ['ce', 'ct', 'domainExpansion'].map((s) =>
      ['strength','speed','durability','ce','ct','body','tool','specialPower1','specialPower2','shikigami','domainExpansion','iq','bindingVow'].indexOf(s)
    );
    for (const idx of ceIdx) expect(flashes[idx][0]).toBe(false);
  });
});
