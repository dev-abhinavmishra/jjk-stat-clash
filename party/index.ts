import type { Party, PartyServer, Connection } from 'partykit/server';
import { characters, statsList, statCategoryMap, bindingVows } from '../src/data/characters';
import { computeClashResult } from '../src/utils/clashEngine';
import { applyGambleRollCost, getLuckyPool } from '../src/utils/gamble';
import { hasSukunaVessel, isVowEmpowered } from '../src/utils/draftRules';

const VALID_STATS = new Set<string>(statsList);
const REQUIRED_STATS = statsList.filter((stat) => stat !== 'bindingVow');
const MAX_NAME_LENGTH = 20;
const BAN_COUNT = 2;
const DEFAULT_MAX_PLAYERS = 2;
const TURN_SECONDS = 30;

/**
 * Intro grace window. While a phase intro overlay is mounted, the client sends
 * an `introAlive` heartbeat every couple of seconds; each heartbeat extends the
 * fallback window. Clients report `introDone` when the overlay ends or is
 * skipped. If no pending client sends a heartbeat (old bundle, dead tabs), the
 * clock starts after INTRO_GRACE_MS of silence so a match cannot stall.
 */
export const INTRO_GRACE_MS = 12000;
/** Hard cap on total held time while heartbeats keep arriving. */
export const INTRO_MAX_GRACE_MS = 45000;

export default class DraftServer implements PartyServer {
  constructor(readonly party: Party) {}

  state: any = {
    players: [],
    bans: [],
    partialBans: [],
    lockedBans: [],
    readyToClash: [],
    roundWins: [],
    draftPhase: 'setup',
    draftMode: 'normal',
    activePlayer: 0,
    currentRollingStat: null,
    timeLeft: TURN_SECONDS,
    /** True while the turn clock is held for phase intro overlays. */
    clockHeld: false,
    maxPlayers: DEFAULT_MAX_PLAYERS,
    gambleConfig: { totalRolls: 50, luckyRolls: 10, rollsPerStat: 5 },
    gambleStates: {},
    readyToReset: [],
    extraTurns: {},
  };

  timerInterval: ReturnType<typeof setInterval> | null = null;
  autoTransitionTimeout: ReturnType<typeof setTimeout> | null = null;
  /** Player ids whose phase intro overlay has not finished or been skipped yet. */
  introPending: Set<string> | null = null;
  introTimeout: ReturnType<typeof setTimeout> | null = null;
  introGateStartedAt = 0;

  getPlayerCap(): number {
    const configured = Number(this.state.maxPlayers);
    const cap = Number.isFinite(configured) ? Math.floor(configured) : DEFAULT_MAX_PLAYERS;
    return Math.min(8, Math.max(2, cap));
  }

  clearTimers() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.autoTransitionTimeout) {
      clearTimeout(this.autoTransitionTimeout);
      this.autoTransitionTimeout = null;
    }
  }

  // Server-side legality for draft picks and gamble results. A stat must be a
  // real slot, and the entity must exist in the matching category, be unbanned,
  // not be held by another player, and meet prerequisites/vessel rules.
  isLegalSelection(pIndex: number, stat: string, entityId: string): boolean {
    const draft = this.state.players[pIndex]?.draft;
    if (!draft || typeof stat !== 'string' || !VALID_STATS.has(stat)) return false;
    if (typeof entityId !== 'string' || !entityId) return false;

    if (stat === 'bindingVow') {
      return isVowEmpowered(draft) && bindingVows.some((v) => v.id === entityId);
    }

    const entity = characters.find((c) => c.id === entityId);
    if (!entity) return false;

    const banned: string[] = this.state.bans.flat().filter(Boolean);
    if (banned.includes(entityId)) return false;

    const category = (statCategoryMap as Record<string, string>)[stat] || 'character';
    if (entity.category !== category) return false;

    // Entities are unique across every draft except 'binding-vow'. Re-rolling
    // the same slot is still allowed (draft[stat] may already hold the id).
    if (entityId !== 'binding-vow') {
      const heldElsewhere = this.state.players.some((p: any, index: number) =>
        Object.entries(p.draft).some(
          ([slot, id]) => id === entityId && !(index === pIndex && slot === stat)
        )
      );
      if (heldElsewhere) return false;
    }

    if ('prerequisite' in entity && entity.prerequisite) {
      if (!Object.values(draft).includes(entity.prerequisite)) return false;
    }

    if (entityId === 'sukunas-fingers' && !hasSukunaVessel(draft)) {
      return false;
    }

    return true;
  }

  getLegalPool(pIndex: number, stat: string): any[] {
    const draft = this.state.players[pIndex]?.draft;
    if (!draft) return [];
    if (stat === 'bindingVow') {
      return isVowEmpowered(draft)
        ? bindingVows.filter((vow) => this.isLegalSelection(pIndex, stat, vow.id))
        : [];
    }
    return characters.filter((entity) => this.isLegalSelection(pIndex, stat, entity.id));
  }

  rollGambleEntity(
    pIndex: number,
    stat: string,
    isLucky: boolean,
    rnd: () => number = Math.random
  ): string | null {
    const pool = this.getLegalPool(pIndex, stat);
    if (pool.length === 0) return null;
    if (stat === 'bindingVow') {
      return pool[Math.floor(rnd() * pool.length)]?.id || null;
    }

    const candidates = isLucky ? getLuckyPool(pool, stat) : pool;
    const category = statCategoryMap[stat] || 'character';
    let picked = candidates[Math.floor(rnd() * candidates.length)];
    if (category === 'character' && !isLucky && rnd() < 0.3) {
      const human = candidates.find((entity: any) => entity.id === 'human');
      if (human) picked = human;
    }
    return picked?.id || null;
  }

  // Keep dependent picks legal after a gamble roll replaces an entity: remove
  // orphans whose prerequisite/vessel/Binding Vow power is gone.
  pruneDraft(pIndex: number) {
    const draft = this.state.players[pIndex]?.draft;
    if (!draft) return;
    let changed = true;
    let passes = 0;
    while (changed && passes < 5) {
      changed = false;
      passes++;
      for (const stat of statsList) {
        const id = draft[stat];
        if (!id) continue;
        if (stat === 'bindingVow') {
          if (!bindingVows.some((vow) => vow.id === id) || !isVowEmpowered(draft)) {
            draft[stat] = null;
            changed = true;
          }
          continue;
        }
        const entity = characters.find((c) => c.id === id);
        if (!entity) {
          draft[stat] = null;
          changed = true;
          continue;
        }
        if (
          'prerequisite' in entity &&
          entity.prerequisite &&
          !Object.values(draft).includes(entity.prerequisite)
        ) {
          draft[stat] = null;
          changed = true;
          continue;
        }
        if (id === 'sukunas-fingers' && !hasSukunaVessel(draft)) {
          draft[stat] = null;
          changed = true;
        }
      }
    }
  }

  sanitizePartialBans(raw: any): (string | null)[] | null {
    if (!Array.isArray(raw) || raw.length > BAN_COUNT) return null;
    const result: (string | null)[] = [null, null];
    for (let i = 0; i < raw.length; i++) {
      const value = raw[i];
      if (value === null || value === undefined || value === '') continue;
      if (typeof value !== 'string' || !characters.some((c) => c.id === value)) return null;
      if (result.includes(value)) return null;
      result[i] = value;
    }
    return result;
  }

  resetRoundState() {
    this.clearIntroGate();
    this.clearTimers();
    this.state.draftPhase = 'setup';
    this.state.players.forEach((p: any) => {
      p.draft = this.getEmptyDraft();
    });
    this.state.bans = this.state.players.map(() => []);
    this.state.partialBans = this.state.players.map(() => [null, null]);
    this.state.lockedBans = this.state.players.map(() => false);
    this.state.readyToClash = this.state.players.map(() => false);
    this.state.readyToReset = this.state.players.map(() => false);
    this.state.gambleStates = {};
    this.state.players.forEach((p: any) => {
      this.state.gambleStates[p.id] = {
        remainingTotal: this.state.gambleConfig.totalRolls,
        remainingLucky: this.state.gambleConfig.luckyRolls,
        statRolls: {},
      };
    });
    this.state.activePlayer = 0;
    this.state.currentRollingStat = null;
    this.state.timeLeft = TURN_SECONDS;
    this.state.extraTurns = {};
  }

  onRequest(_req: any): any {
    return new Response('JJK Stat Clash Party Server is online.', { status: 200 });
  }

  onConnect(conn: Connection, _ctx: any) {
    // Reconnection must work even when the room is at capacity.
    const existingPlayer = this.state.players.find((p: any) => p.id === conn.id);
    if (existingPlayer) {
      console.log(
        `[party][connect] existing player reconnect id=${conn.id} phase=${this.state.draftPhase} players=${this.state.players.length}/${this.getPlayerCap()}`
      );
      this.broadcastState();
      return;
    }

    const cap = this.getPlayerCap();
    if (this.state.players.length >= cap) {
      conn.send(JSON.stringify({ type: 'error', message: 'Lobby is full' }));
      return;
    }

    if (this.state.draftPhase !== 'setup') {
      conn.send(JSON.stringify({ type: 'error', message: 'Game already in progress' }));
      return;
    }

    const playerNum = this.state.players.length + 1;
    this.state.players.push({
      id: conn.id,
      draft: this.getEmptyDraft(),
      name: `Player ${playerNum}`,
    });
    this.state.bans.push([]);
    this.state.partialBans.push([null, null]);
    this.state.lockedBans.push(false);
    this.state.readyToClash.push(false);
    this.state.roundWins.push(0);
    this.state.gambleStates[conn.id] = {
      remainingTotal: this.state.gambleConfig.totalRolls,
      remainingLucky: this.state.gambleConfig.luckyRolls,
      statRolls: {},
    };
    this.state.readyToReset.push(false);

    this.broadcastState();
  }

  onClose(conn: Connection) {
    if (this.introPending?.has(conn.id)) {
      this.markIntroDone(conn.id);
    }
    if (this.state.draftPhase === 'setup') {
      const index = this.state.players.findIndex((p: any) => p.id === conn.id);
      if (index !== -1) {
        this.state.players.splice(index, 1);
        this.state.bans.splice(index, 1);
        this.state.partialBans.splice(index, 1);
        this.state.lockedBans.splice(index, 1);
        this.state.readyToClash.splice(index, 1);
        this.state.roundWins.splice(index, 1);
        this.state.readyToReset.splice(index, 1);
        delete this.state.gambleStates[conn.id];
        this.broadcastState();
      }
    }
    console.log(
      `[party][close] id=${conn.id} phase=${this.state.draftPhase} players=${this.state.players.length}/${this.getPlayerCap()}`
    );
  }

  onMessage(message: string, sender: Connection) {
    let data: any;
    try {
      data = JSON.parse(message);
    } catch {
      return;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.type !== 'string') {
      return;
    }

    const pIndex = this.state.players.findIndex((p: any) => p.id === sender.id);
    const isHost = pIndex === 0 && pIndex !== -1;
    const phase = this.state.draftPhase;

    if (data.type === 'setMaxPlayers' && isHost && phase === 'setup') {
      const next = data.maxPlayers;
      if (
        typeof next === 'number' &&
        Number.isInteger(next) &&
        next >= 2 &&
        next <= 8 &&
        next >= this.state.players.length
      ) {
        this.state.maxPlayers = next;
        this.broadcastState();
      }
      return;
    }

    if (data.type === 'setDraftMode') {
      if (!isHost) {
        this.logReject('setDraftMode', sender.id, 'sender is not host');
        return;
      }
      if (phase !== 'setup') {
        this.logReject('setDraftMode', sender.id, `phase=${phase} game already started`);
        return;
      }
      if (data.mode !== 'normal' && data.mode !== 'gamble') {
        this.logReject('setDraftMode', sender.id, `invalid mode=${String(data.mode)}`);
        return;
      }
      this.state.draftMode = data.mode;
      this.broadcastState();
      return;
    }

    if (data.type === 'updateGambleConfig' && isHost && phase === 'setup') {
      if (!data.config || typeof data.config !== 'object' || Array.isArray(data.config)) return;
      const current = this.state.gambleConfig;
      const readInt = (value: any, fallback: number) =>
        typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : fallback;
      const totalRolls = Math.min(
        300,
        Math.max(12, readInt(data.config.totalRolls, current.totalRolls))
      );
      const rollsPerStat = Math.min(
        30,
        Math.max(1, readInt(data.config.rollsPerStat, current.rollsPerStat))
      );
      const luckyRolls = Math.min(
        Math.min(50, totalRolls),
        Math.max(0, readInt(data.config.luckyRolls, current.luckyRolls))
      );
      if (typeof data.config.totalRolls === 'number' && data.config.totalRolls < 12) {
        console.log(
          `[party][config] totalRolls below minimum: requested=${data.config.totalRolls} actual=${totalRolls} min=12`
        );
      }
      this.state.gambleConfig = { totalRolls, luckyRolls, rollsPerStat };
      this.state.players.forEach((p: any) => {
        this.state.gambleStates[p.id] = {
          remainingTotal: totalRolls,
          remainingLucky: luckyRolls,
          statRolls: {},
        };
      });
      this.broadcastState();
      return;
    }

    if (data.type === 'startGame' && isHost && phase === 'setup') {
      if (this.state.players.length < 2 || this.state.players.length > this.getPlayerCap()) return;
      this.state.bans = this.state.players.map(() => []);
      this.state.partialBans = this.state.players.map(() => [null, null]);
      this.state.lockedBans = this.state.players.map(() => false);
      this.state.readyToClash = this.state.players.map(() => false);
      this.state.readyToReset = this.state.players.map(() => false);
      this.state.gambleStates = {};
      this.state.players.forEach((p: any) => {
        this.state.gambleStates[p.id] = {
          remainingTotal: this.state.gambleConfig.totalRolls,
          remainingLucky: this.state.gambleConfig.luckyRolls,
          statRolls: {},
        };
      });
      this.state.activePlayer = 0;
      this.state.currentRollingStat = null;
      this.state.timeLeft = TURN_SECONDS;
      this.state.draftPhase = 'banning';
      this.broadcastState();
      return;
    }

    if (data.type === 'updateName') {
      if (pIndex === -1) {
        this.logReject('updateName', sender.id, 'player is not in room');
        return;
      }
      if (!['setup', 'banning', 'drafting', 'draftComplete'].includes(phase)) {
        this.logReject('updateName', sender.id, `phase=${phase}`);
        return;
      }
      if (typeof data.name !== 'string') {
        this.logReject('updateName', sender.id, 'name is not a string');
        return;
      }
      if (/[\u0000-\u001f\u007f]/.test(data.name)) {
        this.logReject('updateName', sender.id, 'name has control characters');
        return;
      }
      const cleaned = data.name.trim();
      if (!cleaned) {
        this.logReject('updateName', sender.id, 'name is empty');
        return;
      }
      if (cleaned.length > MAX_NAME_LENGTH) {
        this.logReject(
          'updateName',
          sender.id,
          `name too long (${cleaned.length} > ${MAX_NAME_LENGTH})`
        );
        return;
      }
      this.state.players[pIndex].name = cleaned;
      this.broadcastState();
      return;
    }

    if (data.type === 'introAlive') {
      if (pIndex !== -1) this.markIntroAlive(sender.id);
      return;
    }

    if (data.type === 'introDone') {
      if (pIndex !== -1) this.markIntroDone(sender.id);
      return;
    }

    if (
      data.type === 'updateBans' &&
      pIndex !== -1 &&
      phase === 'banning' &&
      !this.state.lockedBans[pIndex]
    ) {
      const partial = this.sanitizePartialBans(data.bans);
      if (!partial) return;
      this.state.partialBans[pIndex] = partial;
      this.broadcastState();
      return;
    }

    if (
      data.type === 'submitBans' &&
      pIndex !== -1 &&
      phase === 'banning' &&
      !this.state.lockedBans[pIndex]
    ) {
      const raw = data.bans;
      if (
        !Array.isArray(raw) ||
        raw.length !== BAN_COUNT ||
        raw.some((b: any) => typeof b !== 'string' || !characters.some((c) => c.id === b))
      ) {
        return;
      }
      if (raw[0] === raw[1]) return;

      const otherLockedBans: string[] = [];
      this.state.bans.forEach((b: string[], i: number) => {
        if (i !== pIndex && this.state.lockedBans[i]) {
          otherLockedBans.push(...b);
        }
      });

      const conflicting = raw.filter((id: string) => otherLockedBans.includes(id));
      if (conflicting.length > 0) {
        sender.send(JSON.stringify({ type: 'banConflict', conflictingBans: conflicting }));
        return;
      }

      this.state.bans[pIndex] = [...raw];
      this.state.partialBans[pIndex] = [raw[0], raw[1]];
      this.state.lockedBans[pIndex] = true;

      const allBanned = this.state.lockedBans.every((locked: boolean) => locked);
      if (allBanned && this.state.players.length >= 2) {
        this.state.draftPhase = 'drafting';
        this.state.activePlayer = 0;
        this.state.currentRollingStat = null;
        this.state.timeLeft = TURN_SECONDS;
        // Hold the 30s turn clock until every player's intro overlay has ended
        // or been skipped (or the hard grace cap is reached).
        this.holdTurnClockForIntro();
      }
      this.broadcastState();
      return;
    }

    if (data.type === 'selectDraft') {
      if (
        pIndex === -1 ||
        pIndex !== this.state.activePlayer ||
        phase !== 'drafting' ||
        this.state.draftMode !== 'normal' ||
        this.introPending
      ) {
        return;
      }
      if (
        typeof data.stat !== 'string' ||
        !VALID_STATS.has(data.stat) ||
        typeof data.entityId !== 'string' ||
        !data.entityId
      ) {
        return;
      }
      const draft = this.state.players[pIndex].draft;
      if (draft[data.stat]) return;
      if (!this.isLegalSelection(pIndex, data.stat, data.entityId)) return;
      draft[data.stat] = data.entityId;
      this.pruneDraft(pIndex);

      // The vow pact is a free action — it never consumes or advances a turn.
      if (data.stat === 'bindingVow') {
        this.broadcastState();
        return;
      }
      this.advanceTurn();
      return;
    }

    if (
      data.type === 'finishGambleTurn' &&
      pIndex !== -1 &&
      pIndex === this.state.activePlayer &&
      phase === 'drafting' &&
      this.state.draftMode === 'gamble' &&
      !this.introPending
    ) {
      this.clearTimers();
      this.state.currentRollingStat = null;
      this.advanceTurn();
      return;
    }

    if (data.type === 'gambleRoll') {
      // Clients may only roll for themselves. Reject any spoofed player identity.
      const idFields = [
        'playerId',
        'targetId',
        'targetPlayerId',
        'forPlayerId',
        'userId',
        'socketId',
      ];
      for (const field of idFields) {
        if (data[field] !== undefined && data[field] !== null && data[field] !== sender.id) {
          this.logReject(
            'gambleRoll',
            sender.id,
            `spoofed ${field}=${String(data[field])} actual=${sender.id}`
          );
          return;
        }
      }
      if (
        data.playerIndex !== undefined &&
        data.playerIndex !== null &&
        data.playerIndex !== pIndex
      ) {
        this.logReject(
          'gambleRoll',
          sender.id,
          `spoofed playerIndex=${String(data.playerIndex)} actual=${pIndex}`
        );
        return;
      }
      if (pIndex === -1) {
        this.logReject('gambleRoll', sender.id, 'player is not in room');
        return;
      }
      if (this.introPending) {
        this.logReject('gambleRoll', sender.id, 'intro overlay is pending');
        return;
      }
      if (
        pIndex !== this.state.activePlayer ||
        phase !== 'drafting' ||
        this.state.draftMode !== 'gamble'
      ) {
        this.logReject(
          'gambleRoll',
          sender.id,
          `not allowed: activePlayer=${this.state.activePlayer} phase=${phase} mode=${this.state.draftMode}`
        );
        return;
      }
      if (typeof data.stat !== 'string' || !VALID_STATS.has(data.stat)) {
        this.logReject('gambleRoll', sender.id, `invalid stat=${String(data.stat)}`);
        return;
      }
      if (typeof data.isLucky !== 'boolean') {
        this.logReject('gambleRoll', sender.id, 'isLucky is not a boolean');
        return;
      }

      const stat = data.stat;
      const isLucky = stat !== 'bindingVow' && data.isLucky;
      const gState = this.state.gambleStates[sender.id];
      if (!gState) return;
      const player = this.state.players[pIndex];

      // Restrict to rolling one stat per turn
      if (this.state.currentRollingStat && this.state.currentRollingStat !== stat) return;
      if (this.getLegalPool(pIndex, stat).length === 0) return;

      // Match the client safeguard on the server: once the remaining global pool
      // is no larger than the unfilled required slots, filled slots lock and
      // cannot be re-rolled.
      const emptyRequiredCount = REQUIRED_STATS.filter((s) => player.draft[s] === null).length;
      if (gState.remainingTotal <= emptyRequiredCount && player.draft[stat] !== null) {
        this.logReject(
          'gambleRoll',
          sender.id,
          `filled slot ${stat} locked: remainingTotal=${gState.remainingTotal} emptyRequired=${emptyRequiredCount}`
        );
        return;
      }

      const nextGambleState = applyGambleRollCost(
        gState,
        stat,
        isLucky,
        this.state.gambleConfig.rollsPerStat
      );
      if (!nextGambleState) return;

      // The server chooses the rolled entity; any client-supplied entityId is ignored.
      const rolledId = this.rollGambleEntity(pIndex, stat, isLucky);
      if (!rolledId) return;

      this.state.gambleStates[sender.id] = nextGambleState;
      player.draft[stat] = rolledId;
      this.pruneDraft(pIndex);
      this.state.currentRollingStat = stat === 'bindingVow' ? null : stat;
      this.broadcastState();
      return;
    }

    if (data.type === 'readyToClash' && pIndex !== -1 && phase === 'draftComplete') {
      this.state.readyToClash[pIndex] = true;
      if (this.state.readyToClash.every((r: boolean) => r)) {
        this.state.draftPhase = 'transitioning';
        this.clearTimers();
      }
      this.broadcastState();
      return;
    }

    if (data.type === 'startComparing' && isHost && phase === 'transitioning') {
      this.state.draftPhase = 'comparing';
      this.state.readyToReset = this.state.players.map(() => false);
      this.broadcastState();
      return;
    }

    // recordWin from clients is intentionally ignored: the server calculates the
    // clash winner itself when all players confirm the reset.
    if (data.type === 'recordWin') {
      this.logReject(
        'recordWin',
        sender.id,
        `client winners ignored: claimed=${JSON.stringify(data.winners)}`
      );
      return;
    }

    if (data.type === 'readyToReset' && pIndex !== -1 && phase === 'comparing') {
      if (this.state.readyToReset[pIndex]) return;
      this.state.readyToReset[pIndex] = true;
      if (
        this.state.readyToReset.every((ready: boolean) => ready) &&
        this.state.players.length >= 2
      ) {
        const result = computeClashResult(
          this.state.players.map((p: any) => p.draft),
          [...this.state.roundWins]
        );
        result.winners.forEach((winnerIndex: number) => {
          if (typeof this.state.roundWins[winnerIndex] === 'number') {
            this.state.roundWins[winnerIndex]++;
          }
        });
        this.resetRoundState();
      }
      this.broadcastState();
      return;
    }

    if (data.type === 'resetGame' && isHost) {
      this.resetRoundState();
      this.broadcastState();
    }
  }

  getEmptyDraft() {
    const draft: any = {};
    statsList.forEach((stat) => (draft[stat] = null));
    return draft;
  }

  /** Pause the turn clock at 30s until the intro overlays report done. */
  holdTurnClockForIntro() {
    this.clearTimers();
    this.clearIntroGate();
    this.state.timeLeft = TURN_SECONDS;
    this.state.clockHeld = true;
    this.introGateStartedAt = Date.now();
    this.introPending = new Set(this.state.players.map((p: any) => p.id));
    this.armIntroFallback(INTRO_GRACE_MS);
  }

  armIntroFallback(delay: number) {
    if (this.introTimeout) {
      clearTimeout(this.introTimeout);
      this.introTimeout = null;
    }
    this.introTimeout = setTimeout(() => {
      this.introTimeout = null;
      this.releaseTurnClock();
    }, delay);
  }

  /** A mounted intro overlay heartbeat: extend the silent-client fallback, up to the cap. */
  markIntroAlive(playerId: string) {
    if (!this.introPending?.has(playerId)) return;
    const elapsed = Date.now() - this.introGateStartedAt;
    const remaining = Math.max(0, INTRO_MAX_GRACE_MS - elapsed);
    if (remaining === 0) {
      this.releaseTurnClock();
      return;
    }
    this.armIntroFallback(Math.min(INTRO_GRACE_MS, remaining));
  }

  markIntroDone(playerId: string) {
    if (!this.introPending) return;
    this.introPending.delete(playerId);
    if (this.introPending.size === 0) this.releaseTurnClock();
  }

  releaseTurnClock() {
    this.clearIntroGate();
    if (this.state.draftPhase !== 'drafting') return;
    this.startTimer();
    this.broadcastState();
  }

  clearIntroGate() {
    if (this.introTimeout) {
      clearTimeout(this.introTimeout);
      this.introTimeout = null;
    }
    this.introPending = null;
    this.state.clockHeld = false;
  }

  startTimer() {
    this.clearIntroGate();
    this.clearTimers();
    this.state.timeLeft = TURN_SECONDS;
    this.timerInterval = setInterval(() => {
      if (this.state.draftPhase !== 'drafting') {
        this.clearTimers();
        return;
      }
      this.state.timeLeft--;
      if (this.state.timeLeft <= 0) {
        this.autoPickForActivePlayer();
      } else {
        this.party.broadcast(JSON.stringify({ type: 'timer', timeLeft: this.state.timeLeft }));
      }
    }, 1000);
  }

  advanceTurn() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    const allFull = this.state.players.every((p: any) =>
      REQUIRED_STATS.every((s) => p.draft[s] !== null)
    );

    if (allFull) {
      this.state.draftPhase = 'draftComplete';
      this.state.currentRollingStat = null;
      this.broadcastState();

      this.autoTransitionTimeout = setTimeout(() => {
        if (this.state.draftPhase === 'draftComplete') {
          this.state.draftPhase = 'transitioning';
          this.broadcastState();
        }
      }, 15000);
      return;
    }

    const currentPlayerId = this.state.players[this.state.activePlayer].id;
    if (this.state.extraTurns[currentPlayerId] > 0) {
      this.state.extraTurns[currentPlayerId]--;
      this.state.currentRollingStat = null;
      this.state.timeLeft = TURN_SECONDS;
      this.broadcastState();
      this.startTimer();
      return;
    }

    let nextPlayer = (this.state.activePlayer + 1) % this.state.players.length;
    let attempts = 0;
    while (attempts < this.state.players.length) {
      const hasEmpty = REQUIRED_STATS.some((s) => this.state.players[nextPlayer].draft[s] === null);
      if (hasEmpty) break;
      nextPlayer = (nextPlayer + 1) % this.state.players.length;
      attempts++;
    }

    this.state.activePlayer = nextPlayer;
    this.state.currentRollingStat = null;
    this.state.timeLeft = TURN_SECONDS;
    this.broadcastState();
    this.startTimer();
  }

  private pickEntityFor(player: any, category: string): string | null {
    const allBans = this.state.bans.flat().filter(Boolean);
    const takenIds = new Set<string>();
    this.state.players.forEach((p: any) => {
      Object.values(p.draft).forEach((v: any) => {
        if (typeof v === 'string') takenIds.add(v);
      });
    });

    const pool = characters.filter((e: any) => {
      if (e.category !== category) return false;
      if (allBans.includes(e.id)) return false;
      if (e.id !== 'binding-vow' && takenIds.has(e.id)) return false;
      if ('prerequisite' in e && e.prerequisite) {
        if (!Object.values(player.draft).includes(e.prerequisite)) return false;
      }
      if (e.id === 'sukunas-fingers' && !hasSukunaVessel(player.draft)) return false;
      return true;
    });

    // Last resort: relax uniqueness/prereq rules but never bans or category.
    const fallback =
      pool.length > 0
        ? pool
        : characters.filter((e: any) => e.category === category && !allBans.includes(e.id));
    if (fallback.length === 0) return null;

    let pick = fallback[Math.floor(Math.random() * fallback.length)];
    if (category === 'character' && Math.random() < 0.3) {
      const human = fallback.find((e: any) => e.id === 'human');
      if (human) pick = human;
    }
    return pick.id;
  }

  autoPickForActivePlayer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    const pIndex = this.state.activePlayer;
    const player = this.state.players[pIndex];
    if (!player) return this.advanceTurn();

    if (this.state.draftMode === 'gamble') {
      const gState = this.state.gambleStates[player.id];
      const rolledStat = this.state.currentRollingStat;

      if (rolledStat && player.draft[rolledStat] !== null) {
        this.state.currentRollingStat = null;
        this.advanceTurn();
        return;
      }

      const emptyStats = REQUIRED_STATS.filter((s) => player.draft[s] === null);
      if (emptyStats.length === 0) {
        this.state.currentRollingStat = null;
        this.advanceTurn();
        return;
      }
      const rollable = emptyStats.filter(
        (s) =>
          gState &&
          (gState.statRolls[s] || 0) < this.state.gambleConfig.rollsPerStat &&
          this.getLegalPool(pIndex, s).length > 0
      );
      if (rollable.length === 0 || !gState || gState.remainingTotal <= 0) {
        this.state.currentRollingStat = null;
        this.advanceTurn();
        return;
      }
      const statToResolve = rollable[Math.floor(Math.random() * rollable.length)];
      const nextGambleState = applyGambleRollCost(
        gState,
        statToResolve,
        false,
        this.state.gambleConfig.rollsPerStat
      );
      const rolledId = nextGambleState ? this.rollGambleEntity(pIndex, statToResolve, false) : null;
      if (!nextGambleState || !rolledId) {
        this.state.currentRollingStat = null;
        this.advanceTurn();
        return;
      }
      this.state.gambleStates[player.id] = nextGambleState;
      player.draft[statToResolve] = rolledId;
      this.pruneDraft(pIndex);
      this.state.currentRollingStat = null;
      this.advanceTurn();
      return;
    }

    const emptyStats = REQUIRED_STATS.filter((s) => player.draft[s] === null);
    if (emptyStats.length === 0) return this.advanceTurn();
    const randomStat = emptyStats[Math.floor(Math.random() * emptyStats.length)];
    const randomId = this.pickEntityFor(player, statCategoryMap[randomStat]);
    if (!randomId) return this.advanceTurn();
    player.draft[randomStat] = randomId;
    this.advanceTurn();
  }

  logReject(type: string, senderId: string, reason: string) {
    console.log(`[party][reject] type=${type} sender=${senderId} reason=${reason}`);
  }

  broadcastState() {
    this.party.broadcast(JSON.stringify({ type: 'sync', state: this.state }));
  }
}
