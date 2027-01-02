import { describe, it, expect } from 'vitest';
import {
  buildAchievementContext,
  buildMatchRecord,
  getActivePairingIds,
  getOpponentScore,
  hasAllRequiredSlots,
} from '../src/utils/matchSummary';
import { achievements } from '../src/utils/achievements';

const fullDraft = (): Record<string, any> => ({
  strength: 'gojo',
  speed: 'gojo',
  durability: 'gojo',
  ce: 'gojo',
  ct: 'limitless',
  body: 'gojo',
  tool: 'inverted-spear',
  specialPower1: 'six-eyes',
  specialPower2: 'black-flash',
  shikigami: 'mahoraga',
  domainExpansion: 'unlimited-void',
  iq: 'gojo',
  bindingVow: null,
});

// All required slots filled, but no Gojo/Limitless/Six Eyes pairing.
const otherFullDraft = (): Record<string, any> => ({
  strength: 'yuji',
  speed: 'yuji',
  durability: 'yuji',
  ce: 'yuji',
  ct: 'shrine',
  body: 'yuji',
  tool: 'sukunas-fingers',
  specialPower1: 'black-flash',
  specialPower2: 'heavenly-restriction',
  shikigami: 'divine-dog-totality',
  domainExpansion: 'malevolent-shrine',
  iq: 'yuji',
  bindingVow: null,
});

const emptyFlashMatrix = (players = 2): boolean[][] =>
  Array.from({ length: 13 }, () => Array.from({ length: players }, () => false));

describe('achievement scope', () => {
  it('scores pairings per player, not across the whole match', () => {
    const p1 = fullDraft();
    const p2 = otherFullDraft();

    expect(getActivePairingIds(p1)).toContain('honored-one');
    expect(getActivePairingIds(p2)).not.toContain('honored-one');
    expect(getActivePairingIds(p2)).toEqual(['cog']);

    const flashes = emptyFlashMatrix();
    const clashRounds = [{ winners: [0] }];
    const ctxP1 = buildAchievementContext({
      playerIndex: 0,
      players: [p1, p2],
      winners: [0],
      roundWins: [0, 0],
      blackFlashes: flashes,
      clashRounds,
      scores: [1000, 500],
    });
    const ctxP2 = buildAchievementContext({
      playerIndex: 1,
      players: [p1, p2],
      winners: [0],
      roundWins: [0, 0],
      blackFlashes: flashes,
      clashRounds,
      scores: [1000, 500],
    });

    expect(ctxP1.activePairings).toContain('honored-one');
    expect(ctxP2.activePairings).not.toContain('honored-one');
    const honoredOne = achievements.find((a) => a.id === 'honored-one')!;
    expect(honoredOne.check(ctxP1)).toBe(true);
    expect(honoredOne.check(ctxP2)).toBe(false);
  });

  it('counts Black Flashes per player, not as a match-wide total', () => {
    const p1 = fullDraft();
    const p2 = otherFullDraft();
    const flashes = emptyFlashMatrix();
    // Player 1 lands three Black Flashes; player 2 lands none.
    flashes[0][0] = true;
    flashes[1][0] = true;
    flashes[2][0] = true;

    const ctxP1 = buildAchievementContext({
      playerIndex: 0,
      players: [p1, p2],
      winners: [0],
      roundWins: [0, 0],
      blackFlashes: flashes,
      clashRounds: [],
      scores: [1000, 500],
    });
    const ctxP2 = buildAchievementContext({
      playerIndex: 1,
      players: [p1, p2],
      winners: [0],
      roundWins: [0, 0],
      blackFlashes: flashes,
      clashRounds: [],
      scores: [1000, 500],
    });

    expect(ctxP1.blackFlashCount).toBe(3);
    expect(ctxP1.playerBlackFlashes).toBe(3);
    expect(ctxP2.blackFlashCount).toBe(0);
    expect(ctxP2.playerBlackFlashes).toBe(0);

    const master = achievements.find((a) => a.id === 'black-flash-master')!;
    expect(master.check(ctxP1)).toBe(true);
    expect(master.check(ctxP2)).toBe(false);
  });

  it('checks all-slots-filled and wins for the specific player only', () => {
    const p1 = fullDraft();
    const p2 = { ...otherFullDraft(), strength: null, bindingVow: null };
    expect(hasAllRequiredSlots(p1)).toBe(true);
    expect(hasAllRequiredSlots(p2)).toBe(false);

    const makeCtx = (playerIndex: number) =>
      buildAchievementContext({
        playerIndex,
        players: [p1, p2],
        winners: [0],
        roundWins: [0, 0],
        blackFlashes: emptyFlashMatrix(),
        clashRounds: [],
        scores: [1000, 500],
      });
    const perfectionist = achievements.find((a) => a.id === 'perfectionist')!;
    expect(perfectionist.check(makeCtx(0))).toBe(true);
    expect(perfectionist.check(makeCtx(1))).toBe(false);
  });

  it('does not count a tied clash as a win', () => {
    const p1 = fullDraft();
    const p2 = otherFullDraft();
    const tied = buildAchievementContext({
      playerIndex: 0,
      players: [p1, p2],
      winners: [0, 1],
      roundWins: [0, 0],
      blackFlashes: emptyFlashMatrix(),
      clashRounds: [],
      scores: [500, 500],
    });
    expect(tied.hasWon).toBe(false);
    const firstWin = achievements.find((a) => a.id === 'first-win')!;
    expect(firstWin.check(tied)).toBe(false);
  });

  it('awards Comeback King only after the winner lost the opening clash', () => {
    const comeback = achievements.find((a) => a.id === 'comeback-king')!;
    const build = (roundWins: number[]) =>
      buildAchievementContext({
        playerIndex: 0,
        players: [fullDraft(), otherFullDraft()],
        winners: [0],
        roundWins,
        blackFlashes: emptyFlashMatrix(),
        clashRounds: [],
        scores: [500, 400],
      });
    expect(comeback.check(build([0, 1]))).toBe(true);
    expect(comeback.check(build([1, 1]))).toBe(false);
    expect(comeback.check(build([0, 0]))).toBe(false);
  });

  it('uses lifetime totals when provided and never gives Photo Finish on a draw', () => {
    const lifetime = buildAchievementContext({
      playerIndex: 0,
      players: [fullDraft(), otherFullDraft()],
      winners: [0],
      roundWins: [0, 0],
      blackFlashes: emptyFlashMatrix(),
      clashRounds: [],
      scores: [500, 490],
      totalWins: 12,
      totalMatches: 20,
    });
    expect(lifetime.totalWins).toBe(12);
    expect(lifetime.totalMatches).toBe(20);

    const draw = buildAchievementContext({
      playerIndex: 0,
      players: [fullDraft(), otherFullDraft()],
      winners: [0, 1],
      roundWins: [0, 0],
      blackFlashes: emptyFlashMatrix(),
      clashRounds: [],
      scores: [500, 500],
    });
    expect(achievements.find((a) => a.id === 'photo-finish')!.check(draw)).toBe(false);
  });
});

describe('match records scope', () => {
  it('uses the highest opponent score for 3+ player matches', () => {
    const scores = [100, 80, 90];
    expect(getOpponentScore(scores, 0)).toBe(90);
    expect(getOpponentScore(scores, 1)).toBe(100);
    expect(getOpponentScore(scores, 2)).toBe(100);
    expect(getOpponentScore([100, 80], 0)).toBe(80);
    expect(getOpponentScore([100, 80], 1)).toBe(100);
  });

  it('writes each player’s own name, score, opponent score and pairings', () => {
    const p1 = fullDraft();
    const p2 = otherFullDraft();
    const p3 = { ...otherFullDraft(), strength: null };
    const players = [p1, p2, p3];
    const scores = [100, 80, 90];
    const winners = [0];
    const names = ['Alpha', 'Beta', 'Gamma'];

    const record0 = buildMatchRecord({
      date: '2026-01-01T00:00:00.000Z',
      mode: 'local',
      playerIndex: 0,
      players,
      playerNames: names,
      scores,
      winners,
    });
    expect(record0.playerName).toBe('Alpha');
    expect(record0.score).toBe(100);
    expect(record0.opponentScore).toBe(90);
    expect(record0.won).toBe(true);
    expect(record0.pairingsUsed).toContain('honored-one');

    const record1 = buildMatchRecord({
      date: '2026-01-01T00:00:00.000Z',
      mode: 'local',
      playerIndex: 1,
      players,
      playerNames: names,
      scores,
      winners,
    });
    expect(record1.playerName).toBe('Beta');
    expect(record1.score).toBe(80);
    expect(record1.opponentScore).toBe(100);
    expect(record1.won).toBe(false);
    expect(record1.pairingsUsed).not.toContain('honored-one');
    expect(record1.pairingsUsed).toEqual(['cog']);
    expect(record1.playerCount).toBe(3);
  });

  it('falls back to the draft player name or Player N when no name list is given', () => {
    const draft = { ...otherFullDraft(), playerName: 'Local Name' };
    const record = buildMatchRecord({
      date: '2026-01-01T00:00:00.000Z',
      mode: 'bot',
      playerIndex: 0,
      players: [draft, otherFullDraft()],
      scores: [10, 20],
      winners: [1],
    });
    expect(record.playerName).toBe('Local Name');
    expect(record.opponentScore).toBe(20);
  });
});
