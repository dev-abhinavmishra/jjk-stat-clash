import { characters, pairings, statsList } from '../data/characters';
import { draftIncludes, getDraftEntityIds } from './draftRules';

export type ClashDraft = Record<string, any>;

export function getEntityBaseValue(draft: ClashDraft, statKey: string): number {
  const entityId = draft[statKey];
  const entity = characters.find((c) => c.id === entityId);
  if (!entity) return 0;
  if ((entity as any).category === 'character') {
    return (entity as any).stats?.[statKey] || 0;
  }
  return (entity as any).statValue || 0;
}

export function getDomainRefinementBonus(draft: ClashDraft): number {
  const domainBase = getEntityBaseValue(draft, 'domainExpansion');
  if (domainBase <= 0) return 0;
  const iqValue = getEntityBaseValue(draft, 'iq');
  const ceValue = getEntityBaseValue(draft, 'ce');
  return Math.floor(iqValue * 0.1 + ceValue * 0.05);
}

export function hasHeavenlyRestriction(draft: ClashDraft): boolean {
  return (
    ['toji', 'maki'].includes(draft.body as string) ||
    draftIncludes(draft, 'heavenly-restriction')
  );
}

export function isStatNullified(draft: ClashDraft, statKey: string): boolean {
  const isHR = hasHeavenlyRestriction(draft);
  if (isHR && ['ct', 'ce', 'domainExpansion'].includes(statKey)) return true;
  const vow = draft.bindingVow;
  if (vow === 'simple-territory' && statKey === 'domainExpansion') return true;
  if (vow === 'heavenly-pact' && ['ce', 'ct', 'domainExpansion'].includes(statKey)) return true;
  return false;
}

export function generateBlackFlashes(players: ClashDraft[], roundWins: number[]): boolean[][] {
  // Deterministic seed from the drafts only, so the server result and every
  // client report use the same flash pattern even after a series win is added.
  let seedStr = players
    .map((p) => statsList.map((stat) => p[stat] || '').join(','))
    .join('|');
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed << 5) - seed + seedStr.charCodeAt(i);
    seed |= 0;
  }
  const seededRandom = () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const flashes = statsList.map(() => players.map(() => false));

  players.forEach((player, playerIndex) => {
    const hasBlackFlashAbility = draftIncludes(player, 'black-flash');

    // Scale base chance by body stat of the drafted Body character
    const char = characters.find((c) => c.id === player.body);
    const bodyStat = (char as any)?.stats?.body || 50;

    // Only rows that actually score can crit; Binding Vow and nullified rows are excluded.
    const eligible = statsList.filter(
      (stat) =>
        stat !== 'bindingVow' &&
        !isStatNullified(player, stat) &&
        getStatValue(player, stat, players, roundWins, false).total > 0
    );

    eligible.forEach((stat) => {
      const statIndex = statsList.indexOf(stat);
      const isPhysical = ['strength', 'body', 'speed'].includes(stat);

      let chance = hasBlackFlashAbility ? 0.08 : 0.015;
      if (isPhysical) {
        // Boost chance for physical slots based on body mastery
        chance += bodyStat / 1000;
      } else {
        // Significantly lower chance for non-physical categories
        chance *= 0.2;
      }

      if (seededRandom() < chance) {
        flashes[statIndex][playerIndex] = true;
      }
    });

    // Pity system for Black Flash ability holders — scoped to this player
    if (hasBlackFlashAbility && !flashes.some((row) => row[playerIndex])) {
      const physicalStats = eligible.filter((s) => ['strength', 'body', 'speed'].includes(s));
      const pool = physicalStats.length > 0 ? physicalStats : eligible;
      if (pool.length > 0) {
        const randomStat = pool[Math.floor(seededRandom() * pool.length)];
        const targetIndex = statsList.indexOf(randomStat);
        if (targetIndex !== -1) flashes[targetIndex][playerIndex] = true;
      }
    }
  });

  return flashes;
}

export function getStatValue(
  draft: ClashDraft,
  statKey: string,
  allPlayers: ClashDraft[],
  roundWins: number[] = [],
  isBlackFlash: boolean = false
) {
  // Function is declared below generateBlackFlashes; hoisted function declaration keeps that safe.
  const entityId = draft[statKey];
  const entity = characters.find((c) => c.id === entityId);
  let baseValue = 0;
  if (entity) {
    if (entity.category === 'character') {
      baseValue = (entity as any).stats[statKey] || 0;
    } else {
      baseValue = (entity as any).statValue || 0;
    }
  }

  const isHR = hasHeavenlyRestriction(draft);
  const vow = draft.bindingVow;

  if (isStatNullified(draft, statKey)) {
    return { baseValue, bonus: -baseValue, total: 0, isBlackFlash: false, isNullified: true };
  }

  const draftedEntityIds = getDraftEntityIds(draft);
  let bonus = 0;
  pairings.forEach((pairing) => {
    if (pairing.entities.every((id) => draftedEntityIds.includes(id))) {
      if (pairing.bonusStats[statKey as keyof typeof pairing.bonusStats]) {
        bonus += pairing.bonusStats[statKey as keyof typeof pairing.bonusStats]!;
      }
    }
  });

  if (isHR && ['speed', 'durability', 'iq'].includes(statKey)) {
    bonus += 25;

    // HR Niche: immunity to domain barriers translates to extra durability vs DE users
    if (statKey === 'durability') {
      const anyOpponentDE = allPlayers.some((p) => p !== draft && p.domainExpansion);
      if (anyOpponentDE) {
        bonus += 35;
      }
    }
  }

  if (entityId === 'gojo' && ['speed', 'durability'].includes(statKey)) {
    const hasLimitless = draftedEntityIds.includes('limitless');
    const hasSixEyes = draftedEntityIds.includes('six-eyes');
    if (!hasLimitless || !hasSixEyes) {
      bonus -= 15;
    }
  }

  // Gojo + Six Eyes Efficiency
  if (entityId === 'gojo' && draftedEntityIds.includes('six-eyes')) {
    if (['ce', 'ct', 'domainExpansion'].includes(statKey)) {
      bonus += Math.floor(baseValue * 0.2);
    }
  }

  // Domain Refinement Mechanic — applied once, from the drafted IQ and CE entities.
  if (statKey === 'domainExpansion' && baseValue > 0) {
    bonus += getDomainRefinementBonus(draft);
  }

  // Sukuna World Slash Niche
  if (
    entityId === 'sukuna' &&
    draftedEntityIds.includes('shrine') &&
    draftedEntityIds.includes('ten-shadows')
  ) {
    if (statKey === 'ct') {
      bonus += 40;
    }
  }

  if (vow === 'revealing-hand') {
    if (statKey === 'iq') {
      bonus -= 10;
    } else if (['ct', 'specialPower1', 'specialPower2', 'ce'].includes(statKey)) {
      bonus += Math.floor(baseValue * 0.2); // Buffed to 20%
    }
  } else if (vow === 'life-gamble') {
    if (statKey === 'durability') {
      return { baseValue, bonus: 1 - baseValue, total: 1, isBlackFlash: false };
    } else if (['strength', 'speed', 'body'].includes(statKey)) {
      bonus += baseValue;
    }
  } else if (vow === 'simple-territory') {
    if (statKey === 'durability') {
      const anyOpponentDE = allPlayers.some(
        (p) => p !== draft && p.domainExpansion && p.domainExpansion !== ''
      );
      if (anyOpponentDE) {
        bonus += 20;
      }
    }
  } else if (vow === 'overtime') {
    const isNanami = draftedEntityIds.includes('nanami');
    const totalRounds = roundWins.reduce((a, b) => a + b, 0);
    const isLateGame = totalRounds >= 3;

    if (statKey === 'ce') {
      if (isNanami && isLateGame) {
        bonus += Math.floor(baseValue * 0.3); // 30% boost to CE
      } else {
        bonus -= 10;
      }
    } else if (['strength', 'speed', 'durability', 'body'].includes(statKey)) {
      // Base Overtime bonus
      bonus += 20;
      // Nanami specific late-game scaling
      if (isNanami && isLateGame) {
        bonus += 30; // Massive spike in Output
      }
    }
  } else if (vow === 'heavenly-pact') {
    if (['strength', 'speed', 'durability', 'body'].includes(statKey)) {
      // HR already grants +25 Speed and Durability; Strength and Body must
      // still receive the full +40 from Heavenly Pact.
      const hrAlready = isHR && ['speed', 'durability'].includes(statKey) ? 25 : 0;
      bonus += 40 - hrAlready;
    }
  } else if (vow === 'future-sacrifice') {
    if (['strength', 'speed'].includes(statKey)) {
      bonus += 50;
    } else if (['ce', 'ct'].includes(statKey)) {
      bonus -= 50;
    }
  } else if (vow === 'open-barrier') {
    if (statKey === 'domainExpansion') {
      bonus += 20;
    } else if (statKey === 'durability') {
      bonus -= 10;
    }
  } else if (vow === 'sacrificial-limb') {
    if (statKey === 'ce') {
      bonus += 20;
    } else if (statKey === 'body') {
      bonus -= 20;
    }
  }

  let finalTotal = baseValue + bonus;
  if (isBlackFlash && finalTotal > 0) {
    finalTotal = Math.floor(finalTotal * 2.5);
  }
  if (finalTotal < 0) finalTotal = 0;

  return { baseValue, bonus, total: finalTotal, isBlackFlash, isNullified: false };
}

export interface ClashResult {
  scores: number[];
  winners: number[];
  blackFlashes: boolean[][];
}

export function computeClashResult(players: ClashDraft[], roundWins: number[]): ClashResult {
  const blackFlashes = generateBlackFlashes(players, roundWins);
  const scores = players.map(() => 0);

  statsList.forEach((stat, statIndex) => {
    players.forEach((draft, i) => {
      scores[i] += getStatValue(
        draft,
        stat,
        players,
        roundWins,
        blackFlashes[statIndex]?.[i] || false
      ).total;
    });
  });

  const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
  const winners =
    scores.length > 0 && maxScore > 0
      ? players.map((_, i) => i).filter((i) => scores[i] === maxScore)
      : [];

  return { scores, winners, blackFlashes };
}
