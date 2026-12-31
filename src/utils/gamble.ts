export interface GambleStateLike {
  remainingTotal: number;
  remainingLucky: number;
  statRolls: Record<string, number>;
}

export function getGambleRollCost(stat: string, isLucky: boolean) {
  const isVow = stat === 'bindingVow';
  return {
    total: isVow ? 0 : 1,
    lucky: !isVow && isLucky ? 1 : 0,
    statRoll: 1,
  };
}

export function applyGambleRollCost(
  state: GambleStateLike,
  stat: string,
  isLucky: boolean,
  rollsPerStat: number
): GambleStateLike | null {
  if (!stat) return null;
  if ((state.statRolls[stat] || 0) >= rollsPerStat) return null;
  const cost = getGambleRollCost(stat, isLucky);
  if (cost.total > state.remainingTotal) return null;
  if (cost.lucky > state.remainingLucky) return null;
  return {
    remainingTotal: state.remainingTotal - cost.total,
    remainingLucky: state.remainingLucky - cost.lucky,
    statRolls: {
      ...state.statRolls,
      [stat]: (state.statRolls[stat] || 0) + 1,
    },
  };
}

export function getGambleEntityPower(entity: any, stat: string): number {
  let pwr = 50;
  if (entity.statValue) pwr = entity.statValue;
  else if (entity.stats && entity.stats[stat]) pwr = entity.stats[stat];
  const grade = entity.grade || '';
  if (grade === 'Calamity') pwr += 200;
  else if (grade === 'Mythic') pwr += 100;
  else if (grade === 'Legendary') pwr += 50;
  else if (grade === 'Epic') pwr += 30;
  else if (grade === 'Rare') pwr += 15;
  return pwr;
}

export function getLuckyPool<T extends { id: string }>(entities: T[], stat: string): T[] {
  const sorted = [...entities].sort(
    (a, b) => getGambleEntityPower(b, stat) - getGambleEntityPower(a, stat)
  );
  return sorted.slice(0, Math.max(1, Math.ceil(sorted.length * 0.3)));
}

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export interface BotGamblePlanInput {
  difficulty: BotDifficulty;
  state: GambleStateLike;
  rollsPerStat: number;
  rollableStats: string[];
  activeRollingStat: string | null;
  vowAvailable: boolean;
  preferredStat?: string | null;
  random?: () => number;
}

export type BotGambleAction =
  { type: 'finish' } | { type: 'pass' } | { type: 'roll'; stat: string; isLucky: boolean };

export function planBotGambleAction(input: BotGamblePlanInput): BotGambleAction {
  if (input.activeRollingStat) return { type: 'finish' };
  if (input.vowAvailable) return { type: 'roll', stat: 'bindingVow', isLucky: false };
  if (input.rollableStats.length === 0) return { type: 'pass' };

  const rnd = input.random ?? Math.random;
  let stat: string;
  if (
    input.difficulty === 'hard' &&
    input.preferredStat &&
    input.rollableStats.includes(input.preferredStat)
  ) {
    stat = input.preferredStat;
  } else {
    stat =
      input.rollableStats[Math.floor(rnd() * input.rollableStats.length)] ?? input.rollableStats[0];
  }
  const isLucky = input.difficulty === 'hard' && input.state.remainingLucky > 0;
  return { type: 'roll', stat, isLucky };
}
