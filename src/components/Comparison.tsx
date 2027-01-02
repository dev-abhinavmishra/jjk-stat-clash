import React, { Suspense, useState, useEffect, useMemo, useRef, lazy } from 'react';
import { characters, statLabels, statsList, pairings } from '../data/characters';
import { DraftSelection } from './PlayerCard';
import { generateBlackFlashes, getStatValue, hasHeavenlyRestriction } from '../utils/clashEngine';
import {
  buildAchievementContext,
  buildMatchRecord,
  getActivePairingIds,
  playerDisplayName,
} from '../utils/matchSummary';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Swords, Zap, Share2, Check, Sparkles } from 'lucide-react';
import { ClashRow } from './ClashRow';
import { ClashReport, ClashRound } from './ClashReport';
import { initializePlayer, recordMatchResult } from '../utils/leaderboard';
import {
  achievements,
  unlockAchievement,
  getUnlockedAchievements,
  type AchievementContext,
} from '../utils/achievements';
import { addMatchRecord, getPlayerStats } from '../utils/playerStats';
import { canAutoPlayCutscenes } from '../cutscenes/utils';
import { CutsceneLoaderGate } from '../cutscenes/CutsceneLoaderGate';
import { markCutsceneSeen, peekCutsceneVariant } from '../cutscenes/settings';
import { statRowHoldMs } from '../utils/statRowTiming';
import { getDraftEntityIds } from '../utils/draftRules';

// Three.js is only downloaded when a cutscene actually mounts.
const BlackFlashCutscene = lazy(() => import('../cutscenes/blackFlash/BlackFlashCutscene'));
const FaceoffCutscene = lazy(() => import('../cutscenes/faceoff/FaceoffCutscene'));
const DomainExpansionCutscene = lazy(() => import('../cutscenes/domain/DomainExpansionCutscene'));
const WinnerRevealCutscene = lazy(() => import('../cutscenes/winner/WinnerRevealCutscene'));
const VictoryAmbient = lazy<React.ComponentType>(async () => {
  try {
    const m = await import('./VictoryAmbient');
    return { default: m.default };
  } catch {
    return {
      default: function EmptyVictoryAmbient() {
        return null;
      },
    };
  }
});

type ActiveCutscene =
  | { kind: 'black-flash'; hits: number; short: boolean }
  | { kind: 'faceoff'; variant: string; names: string[]; short: boolean }
  | {
      kind: 'domain';
      variant: string;
      kanji: string;
      title: string;
      subtitle?: string;
      short: boolean;
    }
  | { kind: 'winner'; variant: string; winnerName: string; scoreline: string; short: boolean };

interface DomainPlan {
  statIndex: number;
  variant: string;
  kanji: string;
  title: string;
  subtitle?: string;
}

/** Maps drafted domain entities onto the four 3D domain stages. */
const DOMAIN_VARIANTS: Record<string, string> = {
  'unlimited-void': 'void',
  'malevolent-shrine': 'shrine',
  'coffin-of-the-iron-mountain': 'shrine',
  'graveyard-domain': 'shrine',
  'threefold-affliction': 'shrine',
  'chimera-shadow-garden': 'shadow',
  'shadow-realm': 'shadow',
  'horizon-of-the-captivating-skandha': 'shadow',
  'deadly-sentencing': 'shadow',
  'idle-death-gamble': 'gamble',
  'authentic-mutual-love': 'gamble',
  'ceremonial-sea-of-light': 'gamble',
};

/** Only domains with a hand-written 3D title card override the preset kanji. */
const DOMAIN_KANJI: Record<string, string> = {
  'unlimited-void': '無量空処',
  'malevolent-shrine': '伏魔御廚子',
  'chimera-shadow-garden': '嵌合暗翳庭',
  'idle-death-gamble': '坐殺博徒',
};

/** Drafted entity ids only (player names must never change the palette). */
function entityIds(player?: DraftSelection): string[] {
  if (!player) return [];
  return Object.entries(player)
    .filter(([key]) => key !== 'playerName')
    .map(([, value]) => value)
    .filter((value): value is string => typeof value === 'string');
}

function faceoffVariantFor(players: DraftSelection[]): string {
  const ids = players.flatMap((p) => entityIds(p));
  if (ids.includes('gojo') && ids.includes('sukuna')) return 'gojo-sukuna';
  if (ids.includes('megumi') && ids.includes('yuji')) return 'megumi-yuji';
  return 'yuji-todo';
}

function winnerVariantFor(players: DraftSelection[], winnerIdx: number): string {
  const ids = entityIds(players[winnerIdx]);
  if (ids.includes('gojo')) return 'azure';
  if (ids.includes('sukuna')) return 'shrine';
  if (ids.includes('todo')) return 'gold';
  if (ids.includes('yuji')) return 'crimson';
  if (ids.includes('megumi')) return 'shadow';
  if (ids.includes('hakari') || ids.includes('yuta')) return 'gamble';
  // Any character without an authored model uses the silhouette variant.
  return 'shadow';
}

interface ComparisonProps {
  players: DraftSelection[];
  roundWins: number[];
  /** Series wins before the current clash, used for scoring/seed consistency. */
  scoringRoundWins?: number[];
  readyToReset?: boolean[];
  onReset: (winners: number[], finalScores: number[]) => void;
  /** Called once when the clash finishes; used by local/bot games to record wins. */
  onClashFinished?: (winners: number[], finalScores: number[]) => void;
  isMultiplayer?: boolean;
  onPlayAgain?: () => void;
  localPlayerIndex?: number;
  playerNames?: string[];
}

export function Comparison({
  players,
  roundWins,
  scoringRoundWins,
  readyToReset,
  onReset,
  onClashFinished,
  isMultiplayer = false,
  onPlayAgain,
  localPlayerIndex,
  playerNames,
}: ComparisonProps) {
  const scoreRoundWins = scoringRoundWins ?? roundWins;
  const namedPlayers = useMemo(
    () =>
      players.map((player, index) =>
        playerNames?.[index] ? { ...player, playerName: playerNames[index] } : player
      ),
    [players, playerNames]
  );
  const matchEffectsRan = useRef(false);
  const leaderboardReported = useRef(false);
  const [currentStatIndex, setCurrentStatIndex] = useState(-1);
  const [scores, setScores] = useState<number[]>(new Array(players.length).fill(0));
  const [isFinished, setIsFinished] = useState(false);
  const [blackFlashes, setBlackFlashes] = useState<boolean[][]>([]);
  const [newAchievements, setNewAchievements] = useState<{ key: string; name: string }[]>([]);
  const [showExpansionConfirm, setShowExpansionConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showPlayAgainConfirm, setShowPlayAgainConfirm] = useState(false);
  const [hasClickedReset, setHasClickedReset] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [cutscene, setCutscene] = useState<ActiveCutscene | null>(null);
  const [cutsceneResume, setCutsceneResume] = useState(0);
  const rowTimerRef = useRef<number | null>(null);
  const triggeredFlashRows = useRef<Set<number>>(new Set());
  const triggeredDomainRef = useRef<number | null>(null);
  const triggeredWinnerRef = useRef(false);

  // Warm cutscene chunks and 3D models as soon as the clash screen opens so
  // the first cutscene never waits on a spinner.
  useEffect(() => {
    let cancelled = false;
    import('../cutscenes/preload')
      .then((m) => {
        if (!cancelled) void m.preloadClashCutscenes();
      })
      .catch(() => {
        /* preload is best-effort */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const getWinners = () => {
    if (scores.length === 0) return [];
    const maxScore = Math.max(...scores);
    if (!(maxScore > 0)) return [];
    return players.map((_, i) => i).filter((i) => scores[i] === maxScore);
  };

  const handleShare = () => {
    const winners = getWinners();
    const winnerNames = winners
      .map((i) => playerDisplayName(players[i], i, playerNames))
      .join(' & ');

    // Find best synergy for winner
    const winnerIndex = winners[0] ?? 0;
    const activePairingIds = getActivePairingIds(players[winnerIndex]);
    const bestSynergy =
      activePairingIds.length > 0
        ? pairings.find((p) => p.id === activePairingIds[0])?.name || 'No special synergy'
        : 'No special synergy';
    const isDraw = winners.length !== 1;
    const headline = isDraw
      ? 'I just drew a JJK Stat Clash match! 🤝'
      : 'I just won a JJK Stat Clash match! 🏆';

    const shareText = `${headline}
    
${isDraw ? 'Winners' : 'Winner'}: ${winnerNames || 'Draw'}
Best Synergy: ${bestSynergy}

Try it yourself: https://jjk-stat-clash.vercel.app
#JJKStatClash #JujutsuKaisen`;

    navigator.clipboard
      .writeText(shareText)
      .then(() => {
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2000);
      })
      .catch(() => {});
  };

  // roundWins already includes the finished clash: local/bot parents update it
  // via onClashFinished, and the online server records it when comparing starts.
  const displayWins = [...roundWins];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Resolve achievements and local match records once per finished clash.
  // Online and bot modes only resolve the local player; Local hot-seat resolves
  // every local player with that player's own draft and stats.
  useEffect(() => {
    if (!isFinished) {
      matchEffectsRan.current = false;
      return;
    }
    if (matchEffectsRan.current) return;
    matchEffectsRan.current = true;

    const scopedIndices =
      localPlayerIndex != null
        ? localPlayerIndex >= 0 && localPlayerIndex < players.length
          ? [localPlayerIndex]
          : []
        : players.map((_, index) => index);

    const unlocked = getUnlockedAchievements();
    const winners = getWinners();
    const date = new Date().toISOString();
    onClashFinished?.(winners, scores);

    // Save match record for the scoped player(s), with each record's own score,
    // opponent score, names and pairings.
    for (const playerIdx of scopedIndices) {
      addMatchRecord(
        buildMatchRecord({
          date,
          mode: isMultiplayer ? 'multiplayer' : 'local',
          playerIndex: playerIdx,
          players,
          playerNames,
          scores,
          winners,
        })
      );
    }

    const lifetime = getPlayerStats();
    for (const playerIdx of scopedIndices) {
      const ctx: AchievementContext = buildAchievementContext({
        playerIndex: playerIdx,
        players,
        winners,
        roundWins: scoreRoundWins,
        blackFlashes,
        clashRounds,
        scores,
        totalWins: lifetime.totalWins,
        totalMatches: lifetime.totalMatches,
      });
      for (const a of achievements) {
        if (!unlocked.includes(a.id) && a.check(ctx)) {
          if (unlockAchievement(a.id)) {
            const key = `${a.id}-${Date.now()}-${Math.random()}`;
            setNewAchievements((prev) => [...prev, { key, name: a.name }]);
            setTimeout(() => {
              setNewAchievements((prev) => prev.filter((item) => item.key !== key));
            }, 4000);
          }
        }
      }
    }
  }, [isFinished]);

  // Record the local player's result to the leaderboard once per multiplayer
  // match. Opponent results are written by the opponent's own browser.
  useEffect(() => {
    if (!isFinished || !isMultiplayer || localPlayerIndex == null) return;
    if (localPlayerIndex < 0 || localPlayerIndex >= players.length) return;
    if (leaderboardReported.current) return;
    leaderboardReported.current = true;

    const winners = getWinners();
    const playerName = playerDisplayName(players[localPlayerIndex], localPlayerIndex, playerNames);
    const PLAYER_UUID_KEY = 'jjk-player-uuid';
    let playerUuid = localStorage.getItem(PLAYER_UUID_KEY);
    if (!playerUuid) {
      try {
        playerUuid = crypto.randomUUID();
      } catch {
        playerUuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
        });
      }
      localStorage.setItem(PLAYER_UUID_KEY, playerUuid);
    }
    // Firestore document ids cannot contain '/'; keep the name part safe.
    const safeName = playerName.replace(/[\\/]/g, '_').replace(/^\.+$/, '_').slice(0, 80) || 'Player';
    const playerId = `${safeName}-${playerUuid}`;
    const won = winners.length === 1 && winners[0] === localPlayerIndex;
    const activePairingIds = getActivePairingIds(players[localPlayerIndex]);
    const bestSynergy =
      activePairingIds.length > 0
        ? pairings.find((p) => p.id === activePairingIds[0])?.name || ''
        : '';

    initializePlayer(playerId, playerName)
      .then(() => {
        recordMatchResult(playerId, playerName, won, bestSynergy);
      })
      .catch((err) => {
        console.error('Failed to record match result:', err);
      });
  }, [isFinished, isMultiplayer, localPlayerIndex, players, playerNames]);

  useEffect(() => {
    setBlackFlashes(generateBlackFlashes(players, scoreRoundWins));
  }, [players, scoreRoundWins]);

  const getActivePairings = (draft: DraftSelection) => {
    const draftedEntityIds = getDraftEntityIds(draft);
    const active = pairings.filter((pairing) =>
      pairing.entities.every((id) => draftedEntityIds.includes(id))
    );
    if (hasHeavenlyRestriction(draft)) {
      active.push({
        id: 'heavenly-restriction-active',
        name: 'Heavenly Restriction',
        entities: [],
        bonusStats: { speed: 25, durability: 25, iq: 25 },
        description: '0 CE/CT/DE, +25 Speed/Durability/IQ, +35 Durability vs DE.',
      });
    }

    const vow = draft.bindingVow;
    if (vow === 'revealing-hand') {
      active.push({
        id: 'vow-revealing-hand',
        name: "Revealing One's Hand",
        entities: [],
        bonusStats: {},
        description: '-10 IQ, +20% CE/CT/Special',
      });
    } else if (vow === 'life-gamble') {
      active.push({
        id: 'vow-life-gamble',
        name: 'Life Gamble',
        entities: [],
        bonusStats: {},
        description: '1 Durability, 2x Str/Spd/Body',
      });
    } else if (vow === 'simple-territory') {
      active.push({
        id: 'vow-simple-territory',
        name: 'Simple Territory',
        entities: [],
        bonusStats: {},
        description: 'No DE, +20 Durability vs DE',
      });
    } else if (vow === 'overtime') {
      active.push({
        id: 'vow-overtime',
        name: 'Overtime',
        entities: [],
        bonusStats: {},
        description: '-10 CE, +20 Physicals (Nanami late game: +30% CE, +30 more Physicals)',
      });
    } else if (vow === 'heavenly-pact') {
      active.push({
        id: 'vow-heavenly-pact',
        name: 'Heavenly Pact',
        entities: [],
        bonusStats: {},
        description: '0 Cursed Stats, +40 Physicals',
      });
    } else if (vow === 'future-sacrifice') {
      active.push({
        id: 'vow-future-sacrifice',
        name: 'Future Sacrifice',
        entities: [],
        bonusStats: {},
        description: '+50 Str/Spd, -50 CE/CT',
      });
    } else if (vow === 'open-barrier') {
      active.push({
        id: 'vow-open-barrier',
        name: 'Open Barrier',
        entities: [],
        bonusStats: {},
        description: '+20 DE, -10 Durability',
      });
    } else if (vow === 'sacrificial-limb') {
      active.push({
        id: 'vow-sacrificial-limb',
        name: 'Sacrificial Limb',
        entities: [],
        bonusStats: {},
        description: '+20 CE, -20 Body',
      });
    }

    return active;
  };

  // Per-stat round outcomes for the post-clash analysis report and achievements
  const clashRounds: ClashRound[] = useMemo(() => {
    return statsList.map((stat, statIndex) => {
      const values = players.map(
        (draft, i) =>
          getStatValue(draft, stat, players, scoreRoundWins, blackFlashes[statIndex]?.[i] || false)
            .total
      );
      const maxVal = Math.max(...values);
      const winners =
        maxVal > 0 ? values.map((v, i) => (v === maxVal ? i : -1)).filter((i) => i >= 0) : [];
      let margin = 0;
      if (winners.length === 1) {
        const runnerUp = Math.max(...values.filter((_, i) => i !== winners[0]));
        margin = maxVal - runnerUp;
      }
      return { stat, statName: statLabels[stat], values, winners, margin };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players, scoreRoundWins, blackFlashes]);

  // Pick the domain expansion trigger: the biggest solo stat win by a player
  // with a drafted domain, or the domainExpansion row as a signature-stat fallback.
  const domainPlan = useMemo<DomainPlan | null>(() => {
    if (!players.length || clashRounds.length === 0) return null;
    // Only the winner of a stat row may cast their own domain: the biggest
    // solo win by a domain owner, else the domainExpansion row when its
    // winner actually drafted a domain. Never borrow another player's domain.
    const soloWithDomain = clashRounds
      .map((round, statIndex) => ({ round, statIndex }))
      .filter(
        (c) => c.round.winners.length === 1 && !!players[c.round.winners[0]]?.domainExpansion
      );
    let chosen = soloWithDomain.sort((a, b) => b.round.margin - a.round.margin)[0];
    if (!chosen) {
      const di = statsList.indexOf('domainExpansion');
      const row = di >= 0 ? clashRounds[di] : undefined;
      const winnerIdx = row && row.winners.length === 1 ? row.winners[0] : -1;
      if (row && winnerIdx >= 0 && players[winnerIdx]?.domainExpansion) {
        chosen = { round: row, statIndex: di };
      }
    }
    if (!chosen) return null;

    const playerIdx = chosen.round.winners[0];
    const domainId = players[playerIdx]?.domainExpansion as string | undefined;
    if (!domainId) return null;
    const entity = characters.find((c) => c.id === domainId);
    return {
      statIndex: chosen.statIndex,
      variant: DOMAIN_VARIANTS[domainId] || 'void',
      kanji: DOMAIN_KANJI[domainId] || '領域展開',
      title: entity ? entity.name.toUpperCase() : 'DOMAIN EXPANSION',
      subtitle: players[playerIdx]?.playerName || undefined,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clashRounds, players]);
  const domainPlanRef = useRef<DomainPlan | null>(null);
  domainPlanRef.current = domainPlan;

  useEffect(() => {
    if (currentStatIndex >= 0 && currentStatIndex < statsList.length) {
      const statKey = statsList[currentStatIndex];

      // First Black Flash on this stat row plays the 3D cutscene once, then the
      // clash resumes on the same row. Math and timeout stay untouched.
      const rowFlashes = blackFlashes[currentStatIndex] || [];
      const flashPlayerIndex = rowFlashes.findIndex(Boolean);
      if (
        flashPlayerIndex !== -1 &&
        !triggeredFlashRows.current.has(currentStatIndex) &&
        canAutoPlayCutscenes()
      ) {
        triggeredFlashRows.current.add(currentStatIndex);
        const flashVariant = peekCutsceneVariant('black-flash');
        if (flashVariant !== 'off') {
          markCutsceneSeen('black-flash');
          const playerHits = blackFlashes.reduce(
            (count, row) => count + (row[flashPlayerIndex] ? 1 : 0),
            0
          );
          setCutscene({
            kind: 'black-flash',
            hits: Math.max(1, playerHits),
            short: flashVariant === 'short',
          });
          return;
        }
      }

      // Domain Expansion cutscene: once, on the biggest stat win (chained after
      // a Black Flash on the same row) or on the player's signature stat.
      const plan = domainPlanRef.current;
      if (
        plan &&
        plan.statIndex === currentStatIndex &&
        triggeredDomainRef.current !== currentStatIndex &&
        canAutoPlayCutscenes()
      ) {
        triggeredDomainRef.current = currentStatIndex;
        const domainVariant = peekCutsceneVariant('domain');
        if (domainVariant !== 'off') {
          markCutsceneSeen('domain');
          setCutscene({
            kind: 'domain',
            variant: plan.variant,
            kanji: plan.kanji,
            title: plan.title,
            subtitle: plan.subtitle,
            short: domainVariant === 'short',
          });
          return;
        }
      }

      const values = players.map(
        (draft, i) =>
          getStatValue(
            draft,
            statKey,
            players,
            scoreRoundWins,
            blackFlashes[currentStatIndex]?.[i] || false
          ).total
      );

      setScores((prev) => {
        const newScores = [...prev];
        values.forEach((val, i) => {
          newScores[i] = (newScores[i] || 0) + val;
        });
        return newScores;
      });

      const round = clashRounds[currentStatIndex];
      const holdMs = round
        ? statRowHoldMs(round.margin, Math.max(...values), round.winners.length !== 1)
        : statRowHoldMs(Infinity, Math.max(1, ...values));
      const timer = window.setTimeout(() => {
        if (rowTimerRef.current === timer) rowTimerRef.current = null;
        setCurrentStatIndex((prev) => prev + 1);
      }, holdMs);
      rowTimerRef.current = timer;
      return () => {
        window.clearTimeout(timer);
        if (rowTimerRef.current === timer) rowTimerRef.current = null;
      };
    } else if (currentStatIndex === statsList.length) {
      // Winner reveal cutscene before the report drops in.
      if (!triggeredWinnerRef.current && canAutoPlayCutscenes()) {
        triggeredWinnerRef.current = true;
        const maxScore = scores.length ? Math.max(...scores) : 0;
        const winnerIdxs = scores.map((s, i) => (s === maxScore ? i : -1)).filter((i) => i >= 0);
        const topIdxs = winnerIdxs.length ? winnerIdxs : [0];
        const names = topIdxs
          .map((i) => (players[i]?.playerName || `Player ${i + 1}`).trim())
          .filter(Boolean);
        const runnerUp = scores
          .filter((_, i) => !topIdxs.includes(i))
          .reduce((m, s) => Math.max(m, s), 0);
        const winnerVariant = peekCutsceneVariant('winner');
        if (winnerVariant !== 'off') {
          markCutsceneSeen('winner');
          setCutscene({
            kind: 'winner',
            variant: winnerVariantFor(players, topIdxs[0]),
            winnerName: (names.join(' & ') || 'PLAYER ONE').toUpperCase(),
            scoreline: `${maxScore} — ${runnerUp} // ${topIdxs.length > 1 ? 'DRAW' : 'VICTORY'}`,
            short: winnerVariant === 'short',
          });
          return;
        }
        triggeredWinnerRef.current = true;
      }
      setIsFinished(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStatIndex, cutsceneResume]);

  const handleCutsceneClose = () => {
    setCutscene(null);
    setCutsceneResume((n) => n + 1);
  };

  // Tap anywhere on the clash (not on controls or dialogs) to advance the
  // current stat row before its hold timer runs out.
  const handleComparisonClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (cutscene || currentStatIndex < 0 || currentStatIndex >= statsList.length) return;
    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        'button, a, input, select, textarea, label, [role="dialog"], [role="button"], [data-no-row-advance]'
      )
    ) {
      return;
    }
    if (rowTimerRef.current === null) return;
    window.clearTimeout(rowTimerRef.current);
    rowTimerRef.current = null;
    setCurrentStatIndex((prev) => prev + 1);
  };

  const startComparison = () => {
    triggeredFlashRows.current.clear();
    triggeredDomainRef.current = null;
    triggeredWinnerRef.current = false;
    setCutscene(null);
    setCurrentStatIndex(0);
    setScores(new Array(players.length).fill(0));
    setIsFinished(false);
  };

  const handleFaceoffClose = () => {
    setCutscene(null);
    startComparison();
  };

  const handleCutsceneError = () => {
    if (cutscene?.kind === 'faceoff') handleFaceoffClose();
    else handleCutsceneClose();
  };

  return (
    <div
      className="w-full max-w-7xl mx-auto flex flex-col items-center gap-8 p-4 relative"
      onClick={handleComparisonClick}
    >
      {/* Achievement Toasts (stacked so several unlocks stay visible) */}
      <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[9999] flex flex-col items-center gap-2 pointer-events-none">
        <AnimatePresence>
          {newAchievements.map((achievement) => (
            <motion.div
              key={achievement.key}
              initial={{ opacity: 0, y: -50, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -50, scale: 0.8 }}
              className="bg-yellow-950 border border-yellow-500/50 px-8 py-4 rounded-xl flex items-center gap-4"
            >
              <Sparkles className="text-yellow-400" size={24} />
              <div>
                <p className="text-yellow-400 font-black font-display text-lg uppercase tracking-wider">
                  Achievement Unlocked!
                </p>
                <p className="text-zinc-300 font-mono text-sm">{achievement.name}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="relative flex flex-wrap justify-center gap-4 items-center bg-[#0a0a0a]/80 border border-red-900/40 px-6 py-3 rounded-xl mb-4">
        <div className="absolute inset-0 bg-red-950/5 rounded-xl pointer-events-none"></div>
        {namedPlayers.map((p, i) => (
          <div key={i} className="flex gap-3 items-center relative z-10">
            <div className="flex flex-col items-end">
              <span className="font-mono text-[10px] font-black text-zinc-500 uppercase tracking-tighter leading-none">
                {p.playerName || `Player ${i + 1}`}
              </span>
              <span className="font-mono text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-0.5">
                Series Record
              </span>
            </div>
            <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-lg border border-red-900/20">
              <Trophy
                size={16}
                className={displayWins[i] > 0 ? 'text-yellow-500 animate-pulse' : 'text-zinc-700'}
              />
              <span className="font-display font-black text-red-500 text-2xl">
                {displayWins[i] || 0}
                <span className="text-xs ml-1 text-red-900/60 uppercase">Wins</span>
              </span>
            </div>
            {i < players.length - 1 && (
              <div className="h-8 w-px bg-zinc-800/50 mx-2 hidden md:block"></div>
            )}
          </div>
        ))}
      </div>

      <div className="w-full max-w-[100vw] pb-6 px-1 lg:px-4">
        <div className="flex flex-col items-center w-full mx-auto max-w-7xl">
          {/* HEADERS */}
          <div className="w-full mb-8 relative flex justify-center overflow-x-auto custom-scrollbar">
            <div
              className="grid w-full relative z-10 px-1 lg:px-4 gap-1 lg:gap-4 max-w-5xl min-w-max"
              style={{ gridTemplateColumns: `repeat(${players.length}, minmax(0, 1fr))` }}
            >
              {/* VS Divider */}
              {players.length === 2 && (
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-0 opacity-20 pointer-events-none flex flex-col items-center mt-8">
                  <div className="w-px h-16 bg-gradient-to-b from-transparent via-red-500 to-transparent"></div>
                  <span className="font-display font-black text-4xl text-red-500 italic my-2">
                    VS
                  </span>
                  <div className="w-px h-16 bg-gradient-to-b from-red-500 via-red-500 to-transparent"></div>
                </div>
              )}

              {namedPlayers.map((_, i) => (
                <div
                  key={i}
                  className="flex w-full flex-col items-center gap-2 md:gap-4 relative z-10 px-1 md:px-2"
                >
                  <div
                    className={`relative bg-[#0a0a0a] border-2 ${players.length > 4 ? 'w-10 h-10 md:w-16 md:h-16 lg:w-20 lg:h-20' : 'w-16 h-16 md:w-24 md:h-24 lg:w-32 lg:h-32'} rounded-full flex items-center justify-center transition-all duration-700 ${
                      isFinished && getWinners().includes(i)
                        ? 'border-yellow-500  scale-110'
                        : 'border-zinc-800 shadow-inner'
                    }`}
                  >
                    <div className="absolute inset-1 rounded-full border border-zinc-800/50"></div>
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.02)_50%,transparent_75%,transparent_100%)] bg-[length:10px_10px] rounded-full pointer-events-none"></div>

                    <span
                      className={`${players.length > 4 ? 'text-xs md:text-xl lg:text-3xl' : 'text-xl md:text-3xl lg:text-5xl'} font-black font-display transition-colors duration-700 mt-1 ${isFinished && getWinners().includes(i) ? 'text-yellow-400' : 'text-zinc-600'}`}
                    >
                      {namedPlayers[i].playerName
                        ? namedPlayers[i].playerName.substring(0, 2).toUpperCase()
                        : `P${i + 1}`}
                    </span>

                    <div
                      className={`absolute ${players.length > 4 ? '-bottom-2 md:-bottom-3' : '-bottom-3 md:-bottom-5'} left-1/2 -translate-x-1/2 bg-[#050505] border-2 px-2 md:px-4 py-0.5 md:py-1 rounded-full font-mono font-bold ${players.length > 4 ? 'text-[10px] md:text-sm lg:text-base' : 'text-sm md:text-xl lg:text-2xl'} shadow-lg transition-colors duration-700 ${isFinished && getWinners().includes(i) ? 'border-yellow-500 text-yellow-400' : 'border-red-900 text-white'}`}
                    >
                      {scores[i]}
                    </div>
                  </div>
                  <h3
                    className={`${players.length > 4 ? 'text-[10px] md:text-sm lg:text-base' : 'text-sm md:text-lg lg:text-2xl'} font-black font-display text-white text-center mt-2 md:mt-4 truncate max-w-full uppercase tracking-wider`}
                  >
                    {namedPlayers[i].playerName || `Player ${i + 1}`}
                  </h3>

                  {/* Display Active Pairings */}
                  <div className="flex flex-col gap-1 mt-1 md:mt-2 w-full items-center">
                    {getActivePairings(namedPlayers[i]).map((pairing) => (
                      <div
                        key={pairing.id}
                        className="bg-yellow-950/30 border border-yellow-600/30 rounded px-1.5 py-0.5 flex items-center justify-center gap-1 w-full max-w-[140px]"
                        title={pairing.description}
                      >
                        <Zap size={10} className="text-yellow-500 shrink-0 hidden md:block" />
                        <span className="text-[7px] md:text-[9px] text-yellow-400 font-mono font-bold truncate uppercase tracking-widest">
                          {pairing.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* INITIATE EXPANSION BLOCK */}
          {currentStatIndex === -1 && !isFinished && (
            <div className="w-full max-w-[100vw] xl:max-w-4xl space-y-8 mt-4 px-4 mb-8 mx-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#050505] border border-red-900/30 rounded-xl p-8 relative overflow-hidden"
              >
                {/* Background scanner line animation */}
                <motion.div
                  animate={{ y: ['0%', '1000%', '0%'] }}
                  transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                  className="absolute top-0 left-0 right-0 h-px bg-red-500/20 z-0"
                />

                <div className="relative z-10 w-full max-w-full">
                  <div className="flex overflow-x-auto gap-4 mb-8 pb-4 custom-scrollbar">
                    {namedPlayers.map((p, i) => (
                      <div
                        key={i}
                        className="min-w-[250px] shrink-0 bg-white/[0.02] border border-white/5 p-4 rounded-xl space-y-4"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-1.5 h-4 ${i === 0 ? 'bg-red-500' : 'bg-blue-500'}`}
                          ></div>
                          <span className="font-mono font-black text-[10px] text-white uppercase">
                            {p.playerName || `P${i + 1}`} METRIC
                          </span>
                        </div>
                        <div className="space-y-2">
                          {getActivePairings(p).length > 0 ? (
                            getActivePairings(p).map((pairing) => (
                              <motion.div
                                key={pairing.id}
                                initial={{ x: -10, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                className="bg-zinc-900/50 border-l-2 border-yellow-500 p-2 font-mono"
                              >
                                <div className="text-yellow-500 text-[10px] font-black uppercase tracking-tighter">
                                  {pairing.name}
                                </div>
                                <div className="text-zinc-400 text-[9px] uppercase leading-tight mt-1">
                                  SYNERGY DETECTED
                                </div>
                              </motion.div>
                            ))
                          ) : (
                            <div className="text-zinc-800 font-mono text-[9px] uppercase">
                              No abnormal power spikes detected.
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Added Public Synergies List */}
                  <div className="border-t border-white/5 pt-8">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-1.5 h-4 bg-yellow-500"></div>
                        <h3 className="text-sm font-black font-display text-white uppercase tracking-widest">
                          Confirmed Lore Bonds
                        </h3>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-600 uppercase">
                        System Archives v2.4.1
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 max-h-40 overflow-y-auto pr-4 custom-scrollbar">
                      {pairings
                        .filter((p) => !p.isSecret)
                        .map((pairing) => (
                          <div
                            key={pairing.id}
                            className="bg-zinc-950/40 border border-zinc-900 p-2 rounded hover:border-yellow-500/30 transition-colors"
                          >
                            <div className="text-yellow-600 text-[9px] font-black uppercase mb-1">
                              {pairing.name}
                            </div>
                            <div className="text-zinc-600 text-[8px] uppercase leading-tight">
                              {pairing.description}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div className="mt-10 flex justify-center">
                    {!showExpansionConfirm ? (
                      <button
                        onClick={() => setShowExpansionConfirm(true)}
                        className="bg-red-600 hover:bg-red-700 text-white font-black font-display py-5 px-20 rounded-full text-2xl uppercase tracking-[0.3em] transition-all hover:scale-110 flex items-center gap-4 group relative overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                        <Swords
                          size={32}
                          className="group-hover:rotate-12 transition-transform relative z-10"
                        />
                        <span className="relative z-10 font-black italic">Initiate Expansion</span>
                      </button>
                    ) : (
                      <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center">
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9, y: 20 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          className="flex flex-col items-center gap-6 bg-zinc-950 border border-red-500/50 p-10 rounded-xl relative"
                        >
                          <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent"></div>
                          <Swords size={48} className="text-red-500 mb-2 animate-pulse" />
                          <p className="text-red-500 font-black font-display text-2xl uppercase tracking-widest text-center">
                            Confirm Domain Expansion
                          </p>
                          <p className="text-zinc-400 font-mono text-xs uppercase tracking-widest text-center max-w-sm mb-4">
                            Once initiated, the clash cannot be stopped. Both sorcerers' stats will
                            be measured.
                          </p>
                          <div className="flex gap-4 w-full">
                            <button
                              onClick={() => {
                                setShowExpansionConfirm(false);
                                const faceoffVariant = canAutoPlayCutscenes()
                                  ? peekCutsceneVariant('faceoff')
                                  : 'off';
                                if (faceoffVariant !== 'off') {
                                  markCutsceneSeen('faceoff');
                                  setCutscene({
                                    kind: 'faceoff',
                                    variant: faceoffVariantFor(players),
                                    names: (() => {
                                      const all = players
                                        .map((p, i) => (p.playerName || `Player ${i + 1}`).trim())
                                        .filter(Boolean);
                                      if (all.length <= 2) return all;
                                      return [all[0], `${all.length - 1} RIVALS`];
                                    })(),
                                    short: faceoffVariant === 'short',
                                  });
                                } else {
                                  startComparison();
                                }
                              }}
                              className="flex-1 py-4 bg-red-600 text-white font-black uppercase tracking-[0.2em] rounded-xl hover:bg-red-500 transition-colors"
                            >
                              Yes, Expand!
                            </button>
                            <button
                              onClick={() => setShowExpansionConfirm(false)}
                              className="flex-1 py-4 bg-zinc-900 text-zinc-400 font-bold uppercase tracking-[0.2em] rounded-xl border border-zinc-800 hover:bg-zinc-800 hover:text-white transition-colors"
                            >
                              Wait
                            </button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Tactical Tips / Combat Directives */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-2">
                {[
                  {
                    label: 'TOTAL SCORE',
                    desc: 'Highest total score across all stats wins the clash; a tie is a draw.',
                  },
                  {
                    label: 'BLACK FLASH',
                    desc: 'A critical roll multiplies one stat total by 2.5x; physical stats have higher odds.',
                  },
                  {
                    label: 'REFINEMENT',
                    desc: 'Domain Expansion gains floor(10% of IQ + 5% of CE), added once.',
                  },
                  {
                    label: 'VOW PACT',
                    desc: 'Optional. Draft the Binding Vow special power to unlock the pact slot.',
                  },
                  {
                    label: 'LIFE GAMBLE',
                    desc: 'Durability becomes 1; Strength, Speed and Body are doubled.',
                  },
                  {
                    label: 'RESTRICTION',
                    desc: 'CE/CT/DE become 0; +25 Speed/Durability/IQ and +35 Durability vs DE.',
                  },
                  {
                    label: 'SYNERGIES',
                    desc: 'Active pairings add their listed bonuses when every required entity is drafted.',
                  },
                  {
                    label: 'PREREQUISITES',
                    desc: "Limitless needs Six Eyes; Sukuna's Fingers need a vessel.",
                  },
                ].map((tip) => (
                  <div
                    key={tip.label}
                    className="bg-black/40 border border-white/5 p-2 rounded-lg hover:border-red-500/40 transition-colors group"
                  >
                    <div className="text-red-500 font-mono font-black text-[8px] mb-1 tracking-widest group-hover:text-red-400">
                      {tip.label}
                    </div>
                    <div className="text-zinc-600 text-[8px] font-mono uppercase leading-tight group-hover:text-zinc-400">
                      {tip.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CLASH ROWS */}
          <div className="w-full max-w-5xl relative flex flex-col gap-3">
            <AnimatePresence>
              {statsList.map((stat, index) => {
                const statData = players.map((draft, i) =>
                  getStatValue(
                    draft,
                    stat,
                    players,
                    scoreRoundWins,
                    blackFlashes[index]?.[i] || false
                  )
                );
                const values = statData.map((d) => d.total);
                const maxVal = Math.max(...values);
                return (
                  <ClashRow
                    key={stat}
                    statKey={stat}
                    statName={statLabels[stat]}
                    players={namedPlayers}
                    statData={statData}
                    isActive={index === currentStatIndex}
                    isPast={index < currentStatIndex}
                    maxVal={maxVal}
                  />
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {isFinished && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.5 }}
          className="mt-8 flex flex-col items-center gap-6 bg-[#0a0a0a] border-2 border-yellow-500/50 p-12 rounded-xl relative overflow-hidden group"
        >
          {/* Animated Background Elements */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(234,179,8,0.15)_0%,transparent_70%)] pointer-events-none"></div>
          <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.02)_50%,transparent_75%,transparent_100%)] bg-[length:10px_10px] pointer-events-none animate-[pulse_3s_linear_infinite]"></div>

          {/* Rotating halo rays + victory seal watermark + embers */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <motion.span
              aria-hidden
              initial={{ opacity: 0, scale: 1.4, rotate: -10 }}
              animate={{ opacity: 0.07, scale: 1, rotate: 0 }}
              transition={{ delay: 0.7, duration: 0.8, ease: 'easeOut' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-black font-display text-yellow-500 select-none leading-none"
              style={{ fontSize: 'min(60vh, 420px)' }}
            >
              勝
            </motion.span>
            <Suspense fallback={null}>
              <VictoryAmbient />
            </Suspense>
          </div>

          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 10, ease: 'linear' }}
            className="absolute -top-32 -left-32 w-64 h-64 bg-yellow-500/10 rounded-full pointer-events-none"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 15, ease: 'linear' }}
            className="absolute -bottom-32 -right-32 w-80 h-80 bg-red-500/10 rounded-full pointer-events-none"
          />

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [1, 1.2, 1] }}
            transition={{
              delay: 0.8,
              duration: 0.5,
              type: 'tween',
              times: [0, 0.5, 1],
              ease: 'easeInOut',
            }}
          >
            <Trophy size={80} className="text-yellow-500 relative z-10" />
          </motion.div>

          <div className="text-center relative z-10">
            <h2 className="text-6xl md:text-7xl font-black font-display text-white mb-4 tracking-wider uppercase">
              {(getWinners().length !== 1 ? 'DRAW!' : 'WINNER!').split('').map((ch, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 40, rotateX: -90 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{
                    delay: 0.7 + i * 0.05,
                    type: 'spring',
                    stiffness: 220,
                    damping: 14,
                  }}
                  className="inline-block"
                >
                  {ch}
                </motion.span>
              ))}
            </h2>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.5 }}
              className="text-4xl md:text-5xl font-black font-display uppercase tracking-widest text-yellow-500"
            >
              {getWinners()
                .map((i) => playerDisplayName(players[i], i, playerNames))
                .join(' & ')}
            </motion.p>
          </div>

          {!showResetConfirm ? (
            <div className="flex flex-col items-center gap-2 relative z-10 mt-8">
              <div className="flex gap-4 flex-wrap justify-center">
                <motion.button
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 }}
                  onClick={handleShare}
                  className="px-8 py-4 bg-zinc-950 border border-blue-500/30 text-blue-400 hover:text-blue-300 hover:border-blue-500/50 rounded-xl font-mono text-sm tracking-[0.2em] uppercase transition-all shadow-xl flex items-center gap-2"
                >
                  {shareCopied ? <Check size={16} /> : <Share2 size={16} />}
                  {shareCopied ? '[ Copied! ]' : '[ Share ]'}
                </motion.button>
                {onPlayAgain && (
                  <motion.button
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 }}
                    onClick={() => setShowPlayAgainConfirm(true)}
                    className="px-8 py-4 bg-zinc-950 border border-green-500/30 text-green-400 hover:text-green-300 hover:border-green-500/50 rounded-xl font-mono text-sm tracking-[0.2em] uppercase transition-all shadow-xl"
                  >
                    [ Play Again ]
                  </motion.button>
                )}
                <motion.button
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 }}
                  disabled={hasClickedReset || !!(readyToReset && localPlayerIndex != null && readyToReset[localPlayerIndex])}
                  onClick={() => {
                    if (!readyToReset) {
                      onReset(getWinners(), scores);
                    } else {
                      setShowResetConfirm(true);
                    }
                  }}
                  className={`px-8 py-4 ${hasClickedReset || (readyToReset && localPlayerIndex != null && readyToReset[localPlayerIndex]) ? 'bg-zinc-900 border-yellow-500/30 text-yellow-500/50 cursor-not-allowed' : 'bg-zinc-950 border-white/10 text-zinc-400 hover:text-white hover:border-white/30'} border rounded-xl font-mono text-sm tracking-[0.2em] uppercase transition-all shadow-xl`}
                >
                  {(() => {
                    const myReady = !!(readyToReset && localPlayerIndex != null && readyToReset[localPlayerIndex]);
                    if (hasClickedReset || myReady) {
                      return `[ Waiting for Players: ${readyToReset ? readyToReset.filter(Boolean).length : 0} / ${readyToReset ? readyToReset.length : 0} ]`;
                    }
                    return readyToReset ? '[ Ready for New Round ]' : '[ New Matchup ]';
                  })()}
                </motion.button>
              </div>
              {(hasClickedReset || (readyToReset && localPlayerIndex != null && readyToReset[localPlayerIndex])) && (
                <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest animate-pulse">
                  Waiting for all players to accept...
                </p>
              )}
            </div>
          ) : (
            <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="flex flex-col items-center gap-6 bg-zinc-950 border border-yellow-500/50 p-10 rounded-xl relative"
              >
                <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent"></div>
                <Trophy size={48} className="text-yellow-500 mb-2 animate-pulse" />
                <p className="text-yellow-500 font-black font-display text-2xl uppercase tracking-widest text-center">
                  Start Another Match?
                </p>
                <p className="text-zinc-400 font-mono text-xs uppercase tracking-widest text-center max-w-sm mb-4">
                  Are you ready to initiate a new drafting phase?
                </p>
                <div className="flex gap-4 w-full">
                  <button
                    onClick={() => {
                      setShowResetConfirm(false);
                      setHasClickedReset(true);
                      onReset(getWinners(), scores);
                    }}
                    className="flex-1 py-4 bg-yellow-500 text-black font-black uppercase tracking-[0.2em] rounded-xl hover:bg-yellow-400 transition-colors"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 py-4 bg-zinc-900 text-zinc-400 font-bold uppercase tracking-[0.2em] border border-zinc-800 rounded-xl hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {showPlayAgainConfirm && (
            <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="flex flex-col items-center gap-6 bg-zinc-950 border border-green-500/50 p-10 rounded-xl relative"
              >
                <div className="absolute top-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent"></div>
                <Swords size={48} className="text-green-500 mb-2" />
                <p className="text-green-500 font-black font-display text-2xl uppercase tracking-widest text-center">
                  New Game?
                </p>
                <p className="text-zinc-400 font-mono text-xs uppercase tracking-widest text-center max-w-sm mb-4">
                  This will reset all drafts and scores. Are you sure?
                </p>
                <div className="flex gap-4 w-full">
                  <button
                    onClick={() => {
                      setShowPlayAgainConfirm(false);
                      onPlayAgain?.();
                    }}
                    className="flex-1 py-4 bg-green-500 text-black font-black uppercase tracking-[0.2em] rounded-xl hover:bg-green-400 transition-colors"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => setShowPlayAgainConfirm(false)}
                    className="flex-1 py-4 bg-zinc-900 text-zinc-400 font-bold uppercase tracking-[0.2em] border border-zinc-800 rounded-xl hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          <button
            onClick={() => (window.location.href = '/play')}
            className="mt-4 text-[10px] font-mono text-zinc-600 hover:text-white uppercase tracking-widest transition-colors relative z-10"
          >
            [ Return to Hub ]
          </button>
        </motion.div>
      )}

      {isFinished && (
        <ClashReport
          players={namedPlayers}
          scores={scores}
          rounds={clashRounds}
          blackFlashes={blackFlashes}
        />
      )}

      {cutscene && (
        <CutsceneLoaderGate
          key={`${cutscene.kind}-${cutsceneResume}`}
          onFallback={handleCutsceneError}
          label="Loading cutscene"
        >
          {cutscene.kind === 'black-flash' && (
            <BlackFlashCutscene
              hits={cutscene.hits}
              short={cutscene.short}
              onClose={handleCutsceneClose}
            />
          )}
          {cutscene.kind === 'faceoff' && (
            <FaceoffCutscene
              variant={cutscene.variant}
              names={cutscene.names}
              short={cutscene.short}
              onClose={handleFaceoffClose}
            />
          )}
          {cutscene.kind === 'domain' && (
            <DomainExpansionCutscene
              variant={cutscene.variant}
              kanji={cutscene.kanji}
              title={cutscene.title}
              subtitle={cutscene.subtitle}
              short={cutscene.short}
              onClose={handleCutsceneClose}
            />
          )}
          {cutscene.kind === 'winner' && (
            <WinnerRevealCutscene
              variant={cutscene.variant}
              names={[cutscene.winnerName]}
              subtitle={cutscene.scoreline}
              short={cutscene.short}
              onClose={handleCutsceneClose}
            />
          )}
        </CutsceneLoaderGate>
      )}
    </div>
  );
}
