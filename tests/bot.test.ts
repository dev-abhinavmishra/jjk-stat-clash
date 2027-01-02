import { describe, it, expect } from 'vitest';
import {
  applyGambleRollCost,
  getGambleEntityPower,
  getGambleRollCost,
  getLuckyPool,
  planBotGambleAction,
  type GambleStateLike,
} from '../src/utils/gamble';
import {
  DEFAULT_TURN_SECONDS,
  canTickTurnClock,
  formatTurnClock,
  shouldExpireTurn,
  tickTurnClock,
} from '../src/utils/turnTimer';
import { defaultSettings } from '../src/utils/gameSettings';
import { hasSukunaVessel } from '../src/utils/draftRules';
import { getBotPick } from '../src/utils/botLogic';
import { statsList } from '../src/data/characters';

const state = (): GambleStateLike => ({
  remainingTotal: 50,
  remainingLucky: 10,
  statRolls: {},
});

describe('Bot Gambling rules', () => {
  it('one stat roll costs exactly 1 global roll and 1 stat roll', () => {
    const next = applyGambleRollCost(state(), 'strength', false, 5)!;
    expect(next).not.toBeNull();
    expect(next.remainingTotal).toBe(49);
    expect(next.remainingLucky).toBe(10);
    expect(next.statRolls.strength).toBe(1);
    expect(getGambleRollCost('strength', false)).toEqual({ total: 1, lucky: 0, statRoll: 1 });

    const lucky = applyGambleRollCost(state(), 'speed', true, 5)!;
    expect(lucky.remainingTotal).toBe(49);
    expect(lucky.remainingLucky).toBe(9);
    expect(lucky.statRolls.speed).toBe(1);
  });

  it('rejects rolls with no global roll, no lucky roll, or at the category cap', () => {
    expect(applyGambleRollCost({ ...state(), remainingTotal: 0 }, 'strength', false, 5)).toBeNull();
    expect(applyGambleRollCost({ ...state(), remainingLucky: 0 }, 'strength', true, 5)).toBeNull();
    expect(
      applyGambleRollCost({ ...state(), statRolls: { strength: 5 } }, 'strength', false, 5)
    ).toBeNull();
  });

  it('Vow soul rolls are free (no global or lucky cost) but count toward the Vow cap', () => {
    const next = applyGambleRollCost(
      { remainingTotal: 0, remainingLucky: 0, statRolls: {} },
      'bindingVow',
      false,
      1
    )!;
    expect(next).not.toBeNull();
    expect(next.remainingTotal).toBe(0);
    expect(next.remainingLucky).toBe(0);
    expect(next.statRolls.bindingVow).toBe(1);
    expect(next.remainingTotal).toBe(0);
  });

  it('hard and medium bots roll once instead of taking free normal picks or sampling 3 rolls', () => {
    const hard = planBotGambleAction({
      difficulty: 'hard',
      state: state(),
      rollsPerStat: 5,
      rollableStats: ['strength', 'speed'],
      activeRollingStat: null,
      vowAvailable: false,
      preferredStat: 'speed',
    });
    expect(hard).toEqual({ type: 'roll', stat: 'speed', isLucky: true });

    const hardWithoutLucky = planBotGambleAction({
      difficulty: 'hard',
      state: { ...state(), remainingLucky: 0 },
      rollsPerStat: 5,
      rollableStats: ['strength', 'speed'],
      activeRollingStat: null,
      vowAvailable: false,
      preferredStat: 'speed',
    });
    expect(hardWithoutLucky).toEqual({ type: 'roll', stat: 'speed', isLucky: false });

    const medium = planBotGambleAction({
      difficulty: 'medium',
      state: state(),
      rollsPerStat: 5,
      rollableStats: ['strength'],
      activeRollingStat: null,
      vowAvailable: false,
      random: () => 0,
    });
    expect(medium).toEqual({ type: 'roll', stat: 'strength', isLucky: false });
  });

  it('hard bot does not get a free pick when no rolls remain', () => {
    const action = planBotGambleAction({
      difficulty: 'hard',
      state: { ...state(), remainingTotal: 0 },
      rollsPerStat: 5,
      rollableStats: [],
      activeRollingStat: null,
      vowAvailable: false,
      preferredStat: 'strength',
    });
    expect(action).toEqual({ type: 'pass' });
    expect(action.type).not.toBe('select');
  });

  it('plans the free Vow soul roll before stat rolls and finishes an open roll turn', () => {
    const vow = planBotGambleAction({
      difficulty: 'easy',
      state: state(),
      rollsPerStat: 5,
      rollableStats: ['strength'],
      activeRollingStat: null,
      vowAvailable: true,
    });
    expect(vow).toEqual({ type: 'roll', stat: 'bindingVow', isLucky: false });

    const finish = planBotGambleAction({
      difficulty: 'hard',
      state: state(),
      rollsPerStat: 5,
      rollableStats: ['strength'],
      activeRollingStat: 'strength',
      vowAvailable: false,
    });
    expect(finish).toEqual({ type: 'finish' });
  });

  it('lucky rolls use the top 30% of the pool ranked by power', () => {
    const pool = Array.from({ length: 10 }, (_, i) => ({
      id: `e${i + 1}`,
      statValue: i + 1,
    }));
    const lucky = getLuckyPool(pool, 'strength');
    expect(lucky).toHaveLength(3);
    expect(lucky.map((e) => e.id)).toEqual(['e10', 'e9', 'e8']);
    expect(getGambleEntityPower({ statValue: 80, grade: 'Legendary' }, 'strength')).toBe(130);
    expect(getGambleEntityPower({ statValue: 80, grade: 'Epic' }, 'strength')).toBe(110);
    expect(getGambleEntityPower({ statValue: 80, grade: 'Rare' }, 'strength')).toBe(95);
  });
});

describe('Bot timer rules', () => {
  it('uses the same default timer settings as the game: off by default, 120 seconds', () => {
    expect(defaultSettings.timerEnabled).toBe(false);
    expect(defaultSettings.timerDuration).toBe(120);
    expect(DEFAULT_TURN_SECONDS).toBe(defaultSettings.timerDuration);
  });

  it('does not tick or expire when Timer is OFF', () => {
    expect(canTickTurnClock(false, 'drafting', false)).toBe(false);
    expect(shouldExpireTurn(false, 'drafting', false, 0)).toBe(false);
    expect(shouldExpireTurn(false, 'drafting', false, 120)).toBe(false);
  });

  it('ticks and expires only on an active drafting turn with Timer ON', () => {
    expect(canTickTurnClock(true, 'drafting', false)).toBe(true);
    expect(canTickTurnClock(true, 'banning', false)).toBe(false);
    expect(canTickTurnClock(true, 'drafting', true)).toBe(false);
    expect(shouldExpireTurn(true, 'drafting', false, 1)).toBe(false);
    expect(shouldExpireTurn(true, 'drafting', false, 0)).toBe(true);
    expect(tickTurnClock(120)).toBe(119);
    expect(tickTurnClock(0)).toBe(0);
    expect(formatTurnClock(120)).toBe('02:00');
    expect(formatTurnClock(65)).toBe('01:05');
  });
});

describe('Bot availability rules', () => {
  it('checks Sukuna’s Fingers vessel rule without false positives', () => {
    expect(hasSukunaVessel({ strength: 'yuji' })).toBe(true);
    expect(hasSukunaVessel({ strength: 'megumi' })).toBe(true);
    expect(hasSukunaVessel({ strength: 'gojo' })).toBe(false);
    // A player name or the Fingers themselves are not a vessel.
    expect(hasSukunaVessel({ strength: 'yuji', playerName: 'gojo' })).toBe(true);
    expect(hasSukunaVessel({ playerName: 'yuji' })).toBe(false);
    expect(hasSukunaVessel({ tool: 'sukunas-fingers' })).toBe(false);
    expect(hasSukunaVessel({ strength: 'jogo' })).toBe(false);
  });

  it('easy bot never picks an empty-option stat like an unempowered Binding Vow', () => {
    const draft: Record<string, any> = {};
    statsList.forEach((s) => (draft[s] = null));
    const pick = getBotPick('easy', draft, [], [], new Set());
    expect(pick).not.toBeNull();
    expect(pick?.stat).not.toBe('bindingVow');
    // With only the optional Binding Vow left, easy returns null instead of failing silently.
    statsList.forEach((s) => {
      if (s !== 'bindingVow') draft[s] = 'human';
    });
    expect(getBotPick('easy', draft, [], [], new Set())).toBeNull();
  });
});
