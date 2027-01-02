import { pairings, statsList } from '../data/characters';
import type { AchievementContext } from './achievements';
import type { MatchRecord } from './playerStats';
import { getDraftEntityIds } from './draftRules';

export type SummaryDraft = Record<string, any>;

export function getActivePairingIds(draft: SummaryDraft): string[] {
  const entityIds = getDraftEntityIds(draft);
  return pairings
    .filter((pairing) => pairing.entities.every((id) => entityIds.includes(id)))
    .map((pairing) => pairing.id);
}

export function getOpponentScore(scores: number[], playerIndex: number): number {
  const others = scores.filter((_, index) => index !== playerIndex);
  return others.length > 0 ? Math.max(0, ...others) : 0;
}

export function hasAllRequiredSlots(draft: SummaryDraft): boolean {
  return statsList.every(
    (stat) => stat === 'bindingVow' || (typeof draft[stat] === 'string' && draft[stat].length > 0)
  );
}

export function playerDisplayName(
  draft: SummaryDraft,
  index: number,
  playerNames?: string[]
): string {
  return playerNames?.[index] || draft.playerName || `Player ${index + 1}`;
}

export interface BuildMatchRecordInput {
  date: string;
  mode: string;
  playerIndex: number;
  players: SummaryDraft[];
  playerNames?: string[];
  scores: number[];
  winners: number[];
}

export function buildMatchRecord(input: BuildMatchRecordInput): MatchRecord {
  const { date, mode, playerIndex, players, playerNames, scores, winners } = input;
  const draft = players[playerIndex] || {};
  return {
    date,
    mode,
    playerCount: players.length,
    won: winners.length === 1 && winners[0] === playerIndex,
    playerName: playerDisplayName(draft, playerIndex, playerNames),
    score: scores[playerIndex] || 0,
    opponentScore: getOpponentScore(scores, playerIndex),
    pairingsUsed: getActivePairingIds(draft),
  };
}

export interface BuildAchievementContextInput {
  playerIndex: number;
  players: SummaryDraft[];
  winners: number[];
  roundWins: number[];
  blackFlashes: boolean[][];
  clashRounds: { winners: number[] }[];
  scores: number[];
  /** Lifetime totals from player stats; falls back to this match when omitted. */
  totalWins?: number;
  totalMatches?: number;
}

export function buildAchievementContext(input: BuildAchievementContextInput): AchievementContext {
  const {
    playerIndex,
    players,
    winners,
    roundWins,
    blackFlashes,
    clashRounds,
    scores,
    totalWins,
    totalMatches,
  } = input;
  const draft = players[playerIndex] || {};
  const playerBlackFlashes = blackFlashes.reduce(
    (count, row) => count + (row[playerIndex] ? 1 : 0),
    0
  );
  const sortedScores = [...scores].sort((a, b) => b - a);
  const topMargin = sortedScores.length > 1 ? sortedScores[0] - sortedScores[1] : 0;
  const hasWon = winners.length === 1 && winners[0] === playerIndex;

  return {
    hasWon,
    roundWins: [...roundWins],
    totalWins: totalWins ?? (hasWon ? 1 : 0),
    totalMatches: totalMatches ?? 1,
    playerIndex,
    activePairings: getActivePairingIds(draft),
    blackFlashCount: playerBlackFlashes,
    playerBlackFlashes,
    statRoundsWon: clashRounds.filter(
      (round) => round.winners.length === 1 && round.winners[0] === playerIndex
    ).length,
    statRoundsLost: clashRounds.filter(
      (round) => round.winners.length === 1 && round.winners[0] !== playerIndex
    ).length,
    winMargin: hasWon ? topMargin : 0,
    allSlotsFilled: hasAllRequiredSlots(draft),
  };
}
