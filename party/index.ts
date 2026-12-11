import type { Party, PartyServer, Connection, Request } from 'partykit/server';
import { characters, statsList, statCategoryMap, bindingVows } from '../src/data/characters';

const VALID_STATS = new Set<string>(statsList);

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
    timeLeft: 30,
    maxPlayers: 2,
    gambleConfig: { totalRolls: 50, luckyRolls: 10, rollsPerStat: 5 },
    gambleStates: {},
    readyToReset: [],
    extraTurns: {}, // Track extra turns per player
    winRecorded: false,
  };

  timerInterval: ReturnType<typeof setInterval> | null = null;
  autoTransitionTimeout: ReturnType<typeof setTimeout> | null = null;
  disconnectTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

  // Server-side legality for draft picks and gamble results — clients send
  // arbitrary stat/entityId pairs, so anything that isn't a real in-category,
  // unbanned entity (or an empowered vow id for the pact slot) is dropped.
  isLegalSelection(pIndex: number, stat: string, entityId: string): boolean {
    const draft = this.state.players[pIndex]?.draft;
    if (!draft || typeof stat !== 'string' || !VALID_STATS.has(stat)) return false;
    if (typeof entityId !== 'string') return false;
    if (stat === 'bindingVow') {
      const empowered =
        draft.specialPower1 === 'binding-vow' || draft.specialPower2 === 'binding-vow';
      return empowered && bindingVows.some((v) => v.id === entityId);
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
      const heldElsewhere = this.state.players.some((p: any) =>
        Object.entries(p.draft).some(
          ([s, id]) => id === entityId && !(pIndex === this.state.players.indexOf(p) && s === stat)
        )
      );
      if (heldElsewhere) return false;
    }

    if ('prerequisite' in entity && entity.prerequisite) {
      if (!Object.values(draft).includes(entity.prerequisite)) return false;
    }

    if (entityId === 'sukunas-fingers') {
      const hasVessel = Object.values(draft).some((id) => {
        if (!id) return false;
        if (['yuji', 'modulo-yuji', 'sukuna', 'megumi'].includes(id as string)) return true;
        const char = characters.find((c) => c.id === id);
        return !!(
          char?.loreDescription &&
          (char.loreDescription.includes('Curse') || char.loreDescription.includes('curses'))
        );
      });
      if (!hasVessel) return false;
    }

    return true;
  }

  onRequest(req: any): any {
    return new Response('JJK Stat Clash Party Server is online.', { status: 200 });
  }

  onConnect(conn: Connection, ctx: any) {
    let playerId: string | null = null;
    try {
      playerId = new URL(ctx.request.url).searchParams.get('playerId');
    } catch {
      // A missing or malformed identity is treated as a new player.
    }
    if (!playerId || playerId.length > 100) {
      conn.send(JSON.stringify({ type: 'error', message: 'Invalid player session' }));
      conn.close();
      return;
    }
    const existingPlayer = this.state.players.find((p: any) => p.sessionId === playerId);
    if (existingPlayer) {
      const timeout = this.disconnectTimeouts.get(playerId);
      if (timeout) clearTimeout(timeout);
      this.disconnectTimeouts.delete(playerId);
      const previousConnectionId = existingPlayer.id;
      existingPlayer.id = conn.id;
      existingPlayer.connected = true;
      if (this.state.gambleStates[previousConnectionId]) {
        this.state.gambleStates[conn.id] = this.state.gambleStates[previousConnectionId];
        delete this.state.gambleStates[previousConnectionId];
      }
      this.broadcastState();
      return;
    }
    if (this.state.players.length >= this.state.maxPlayers) {
      conn.send(JSON.stringify({ type: 'error', message: 'Lobby is full' }));
      conn.close();
      return;
    }

    if (this.state.draftPhase !== 'setup') {
      conn.send(JSON.stringify({ type: 'error', message: 'Game already in progress' }));
      conn.close();
      return;
    }

    const playerNum = this.state.players.length + 1;
    this.state.players.push({
      id: conn.id,
      sessionId: playerId,
      draft: this.getEmptyDraft(),
      name: `Player ${playerNum}`,
      connected: true,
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
    const playerIndex = this.state.players.findIndex((p: any) => p.id === conn.id);
    const player = this.state.players[playerIndex];
    if (!player) return;
    player.connected = false;
    this.broadcastState();

    if (this.state.draftPhase === 'setup') {
      const sessionId = player.sessionId;
      const timeout = setTimeout(() => {
        const index = this.state.players.findIndex(
          (p: any) => p.sessionId === sessionId && !p.connected && this.state.draftPhase === 'setup'
        );
        if (index === -1) return;
        const [removed] = this.state.players.splice(index, 1);
        this.state.bans.splice(index, 1);
        this.state.partialBans.splice(index, 1);
        this.state.lockedBans.splice(index, 1);
        this.state.readyToClash.splice(index, 1);
        this.state.roundWins.splice(index, 1);
        this.state.readyToReset.splice(index, 1);
        delete this.state.gambleStates[removed.id];
        this.disconnectTimeouts.delete(sessionId);
        this.broadcastState();
      }, 60_000);
      this.disconnectTimeouts.set(sessionId, timeout);
    }
  }

  onMessage(message: string, sender: Connection) {
    let data: any;
    try {
      data = JSON.parse(message);
    } catch {
      return;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    const pIndex = this.state.players.findIndex((p: any) => p.id === sender.id);
    const isHost = pIndex === 0;

    if (
      data.type === 'setMaxPlayers' &&
      isHost &&
      this.state.draftPhase === 'setup' &&
      Number.isInteger(data.maxPlayers) &&
      data.maxPlayers >= Math.max(2, this.state.players.length) &&
      data.maxPlayers <= 8
    ) {
      this.state.maxPlayers = data.maxPlayers;
      this.broadcastState();
    }

    if (
      data.type === 'setDraftMode' &&
      isHost &&
      this.state.draftPhase === 'setup' &&
      ['normal', 'gamble'].includes(data.mode)
    ) {
      this.state.draftMode = data.mode;
      this.broadcastState();
    }

    if (data.type === 'updateGambleConfig' && isHost && this.state.draftPhase === 'setup') {
      // Clamp host-supplied limits — unbounded values enable roll-flood abuse.
      const clamp = (v: any, lo: number, hi: number) =>
        Math.min(hi, Math.max(lo, Math.floor(Number(v) || lo)));
      const config = {
        totalRolls: clamp(data.config?.totalRolls, 1, 500),
        luckyRolls: clamp(data.config?.luckyRolls, 0, 200),
        rollsPerStat: clamp(data.config?.rollsPerStat, 1, 50),
      };
      this.state.gambleConfig = config;
      this.state.players.forEach((p: any) => {
        this.state.gambleStates[p.id] = {
          remainingTotal: config.totalRolls,
          remainingLucky: config.luckyRolls,
          statRolls: {},
        };
      });
      this.broadcastState();
    }

    if (data.type === 'startGame' && isHost && this.state.draftPhase === 'setup') {
      if (this.state.players.length >= 2) {
        this.state.draftPhase = 'banning';
        this.broadcastState();
      }
    }

    if (data.type === 'updateName' && pIndex !== -1 && typeof data.name === 'string') {
      this.state.players[pIndex].name = data.name.slice(0, 24);
      this.broadcastState();
    }

    if (
      data.type === 'updateBans' &&
      pIndex !== -1 &&
      this.state.draftPhase === 'banning' &&
      !this.state.lockedBans[pIndex] &&
      Array.isArray(data.bans) &&
      data.bans.length === 2 &&
      data.bans.every(
        (b: unknown) =>
          b === '' || b === null || (typeof b === 'string' && characters.some((c) => c.id === b))
      )
    ) {
      this.state.partialBans[pIndex] = data.bans;
      this.broadcastState();
    }

    if (
      data.type === 'submitBans' &&
      pIndex !== -1 &&
      this.state.draftPhase === 'banning' &&
      !this.state.lockedBans[pIndex]
    ) {
      if (
        !Array.isArray(data.bans) ||
        data.bans.length !== 2 ||
        !data.bans.every(
          (b: unknown) => typeof b === 'string' && characters.some((c) => c.id === b)
        ) ||
        new Set(data.bans).size !== 2
      ) {
        sender.send(JSON.stringify({ type: 'banConflict', conflictingBans: [] }));
        return;
      }
      const otherLockedBans: string[] = [];
      this.state.bans.forEach((b: string[], i: number) => {
        if (i !== pIndex && this.state.lockedBans[i]) {
          otherLockedBans.push(...b);
        }
      });

      const validBans = data.bans.filter((b: string) => b && !otherLockedBans.includes(b));
      if (validBans.length < 2) {
        sender.send(JSON.stringify({ type: 'banConflict', conflictingBans: otherLockedBans }));
        return;
      }

      this.state.bans[pIndex] = data.bans;
      this.state.partialBans[pIndex] = data.bans;
      this.state.lockedBans[pIndex] = true;

      const allBanned = this.state.lockedBans.every((locked: boolean) => locked);
      if (allBanned && this.state.players.length >= 2) {
        this.state.draftPhase = 'drafting';
        this.state.activePlayer = 0;
        this.startTimer();
      }
      this.broadcastState();
    }

    if (
      data.type === 'selectDraft' &&
      pIndex === this.state.activePlayer &&
      this.state.draftPhase === 'drafting' &&
      (this.state.draftMode === 'normal' || data.stat === 'bindingVow')
    ) {
      if (!data.entityId) return;
      if (this.state.players[pIndex].draft[data.stat]) return;
      if (!this.isLegalSelection(pIndex, data.stat, data.entityId)) return;
      this.state.players[pIndex].draft[data.stat] = data.entityId;

      // Sukuna's Fingers must stay wielded by a vessel — if this pick removed
      // the last vessel, the fingers come off server-side too (the client's
      // null-clear message is not a legal selection).
      const draft = this.state.players[pIndex].draft;
      if (draft.tool === 'sukunas-fingers' && data.stat !== 'tool') {
        const hasVessel = Object.values(draft).some((id: any) => {
          if (!id) return false;
          if (['yuji', 'modulo-yuji', 'sukuna', 'megumi'].includes(id as string)) return true;
          const char = characters.find((c) => c.id === id);
          return !!(
            char?.loreDescription &&
            (char.loreDescription.includes('Curse') || char.loreDescription.includes('curses'))
          );
        });
        if (!hasVessel) draft.tool = null;
      }

      // The vow pact is a free action — it never consumes or advances a turn.
      if (data.stat === 'bindingVow') {
        this.broadcastState();
        return;
      }
      this.advanceTurn();
    }

    if (
      data.type === 'finishGambleTurn' &&
      pIndex === this.state.activePlayer &&
      this.state.draftPhase === 'drafting' &&
      this.state.draftMode === 'gamble' &&
      this.state.currentRollingStat !== null
    ) {
      if (this.timerInterval) clearInterval(this.timerInterval);
      if (this.autoTransitionTimeout) clearTimeout(this.autoTransitionTimeout);
      this.state.currentRollingStat = null;
      this.advanceTurn();
    }

    if (
      data.type === 'gambleRoll' &&
      pIndex === this.state.activePlayer &&
      this.state.draftPhase === 'drafting' &&
      this.state.draftMode === 'gamble'
    ) {
      const gState = this.state.gambleStates[sender.id];
      if (!gState) return;

      if (typeof data.isLucky !== 'boolean') return;
      const isLucky = data.isLucky;
      const stat = data.stat;

      // Restrict to rolling one stat per turn
      if (this.state.currentRollingStat && this.state.currentRollingStat !== stat) {
        return;
      }

      if (!this.isLegalSelection(pIndex, stat, data.entityId)) return;

      if (stat !== 'bindingVow' && gState.remainingTotal <= 0) return;
      if (isLucky && gState.remainingLucky <= 0) return;
      if ((gState.statRolls[stat] || 0) >= this.state.gambleConfig.rollsPerStat) return;

      this.state.currentRollingStat = stat;
      this.state.gambleStates[sender.id] = {
        ...gState,
        remainingTotal: stat === 'bindingVow' ? gState.remainingTotal : gState.remainingTotal - 1,
        remainingLucky: isLucky ? gState.remainingLucky - 1 : gState.remainingLucky,
        statRolls: { ...gState.statRolls, [stat]: (gState.statRolls[stat] || 0) + 1 },
      };
      this.state.players[pIndex].draft[stat] = data.entityId;

      // A vow roll is a free action — no roll consumed (already not decremented
      // above) and no turn advance.
      if (stat === 'bindingVow') this.state.currentRollingStat = null;
      this.broadcastState();
    }

    if (
      data.type === 'readyToClash' &&
      pIndex !== -1 &&
      this.state.draftPhase === 'draftComplete'
    ) {
      this.state.readyToClash[pIndex] = true;
      if (this.state.readyToClash.every((r: boolean) => r)) {
        this.state.draftPhase = 'transitioning';
        if (this.timerInterval) clearInterval(this.timerInterval);
        if (this.autoTransitionTimeout) clearTimeout(this.autoTransitionTimeout);
      }
      this.broadcastState();
    }

    if (data.type === 'startComparing' && isHost && this.state.draftPhase === 'transitioning') {
      this.state.draftPhase = 'comparing';
      this.broadcastState();
    }

    if (
      data.type === 'recordWin' &&
      isHost &&
      this.state.draftPhase === 'comparing' &&
      !this.state.winRecorded &&
      Array.isArray(data.winners) &&
      data.winners.length > 0 &&
      data.winners.every(
        (i: unknown) =>
          Number.isInteger(i) && (i as number) >= 0 && (i as number) < this.state.players.length
      )
    ) {
      this.state.winRecorded = true;
      [...new Set<number>(data.winners)].forEach((wIdx: number) => {
        if (this.state.roundWins[wIdx] !== undefined) {
          this.state.roundWins[wIdx]++;
        }
      });
      this.broadcastState();
    }

    if (data.type === 'readyToReset' && pIndex !== -1 && this.state.draftPhase === 'comparing') {
      this.state.readyToReset[pIndex] = true;
      if (this.state.readyToReset.every((r: boolean) => r)) {
        this.state.draftPhase = 'setup';
        this.state.players.forEach((p: any) => {
          p.draft = this.getEmptyDraft();
        });
        this.state.bans = this.state.players.map(() => []);
        this.state.partialBans = this.state.players.map(() => [null, null]);
        this.state.lockedBans = this.state.players.map(() => false);
        this.state.readyToClash = this.state.players.map(() => false);
        this.state.readyToReset = this.state.players.map(() => false);
        this.state.players.forEach((p: any) => {
          this.state.gambleStates[p.id] = {
            remainingTotal: this.state.gambleConfig.totalRolls,
            remainingLucky: this.state.gambleConfig.luckyRolls,
            statRolls: {},
          };
        });
        this.state.extraTurns = {};
        this.state.winRecorded = false;
      }
      this.broadcastState();
    }

    if (data.type === 'resetGame' && isHost) {
      if (this.timerInterval) clearInterval(this.timerInterval);
      if (this.autoTransitionTimeout) clearTimeout(this.autoTransitionTimeout);
      this.state.draftPhase = 'setup';
      this.state.players.forEach((p: any) => {
        p.draft = this.getEmptyDraft();
      });
      this.state.bans = this.state.players.map(() => []);
      this.state.partialBans = this.state.players.map(() => [null, null]);
      this.state.lockedBans = this.state.players.map(() => false);
      this.state.readyToClash = this.state.players.map(() => false);
      this.state.readyToReset = this.state.players.map(() => false);
      this.state.winRecorded = false;
      this.state.players.forEach((p: any) => {
        this.state.gambleStates[p.id] = {
          remainingTotal: this.state.gambleConfig.totalRolls,
          remainingLucky: this.state.gambleConfig.luckyRolls,
          statRolls: {},
        };
      });
      this.state.extraTurns = {};
      this.broadcastState();
    }
  }

  getEmptyDraft() {
    const statsList = [
      'strength',
      'speed',
      'durability',
      'ce',
      'ct',
      'body',
      'tool',
      'specialPower1',
      'specialPower2',
      'shikigami',
      'domainExpansion',
      'iq',
    ];
    const draft: any = {};
    statsList.forEach((s) => (draft[s] = null));
    draft.bindingVow = null;
    return draft;
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.state.timeLeft = 30;
    this.timerInterval = setInterval(() => {
      this.state.timeLeft--;
      if (this.state.timeLeft <= 0) {
        this.autoPickForActivePlayer();
      } else {
        this.party.broadcast(JSON.stringify({ type: 'timer', timeLeft: this.state.timeLeft }));
      }
    }, 1000);
  }

  advanceTurn() {
    // bindingVow is optional — it never gates completion or forces a turn.
    const statsList = [
      'strength',
      'speed',
      'durability',
      'ce',
      'ct',
      'body',
      'tool',
      'specialPower1',
      'specialPower2',
      'shikigami',
      'domainExpansion',
      'iq',
    ];

    // Clear the current timer before doing anything
    if (this.timerInterval) clearInterval(this.timerInterval);

    const allFull = this.state.players.every((p: any) =>
      statsList.every((s) => p.draft[s] !== null)
    );

    if (allFull) {
      this.state.draftPhase = 'draftComplete';
      this.broadcastState();

      this.autoTransitionTimeout = setTimeout(() => {
        if (this.state.draftPhase === 'draftComplete') {
          this.state.draftPhase = 'transitioning';
          this.broadcastState();
        }
      }, 15000);
      return;
    }

    // Check for extra turns
    const currentPlayerId = this.state.players[this.state.activePlayer].id;
    if (this.state.extraTurns[currentPlayerId] > 0) {
      this.state.extraTurns[currentPlayerId]--;
      this.state.currentRollingStat = null;
      this.state.timeLeft = 30;
      this.broadcastState();
      this.startTimer();
      return;
    }

    let nextPlayer = (this.state.activePlayer + 1) % this.state.players.length;
    let attempts = 0;
    while (attempts < this.state.players.length) {
      const hasEmpty = statsList.some((s) => this.state.players[nextPlayer].draft[s] === null);
      if (hasEmpty) break;
      nextPlayer = (nextPlayer + 1) % this.state.players.length;
      attempts++;
    }

    this.state.activePlayer = nextPlayer;
    this.state.currentRollingStat = null;
    this.state.timeLeft = 30;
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
      if (e.id === 'sukunas-fingers') {
        const hasVessel = Object.values(player.draft).some((id: any) => {
          if (!id) return false;
          if (['yuji', 'modulo-yuji', 'sukuna', 'megumi'].includes(id as string)) return true;
          const char = characters.find((c) => c.id === id);
          return !!(
            char?.loreDescription &&
            (char.loreDescription.includes('Curse') || char.loreDescription.includes('curses'))
          );
        });
        if (!hasVessel) return false;
      }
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
    // Stop the timer immediately to prevent double-fires
    if (this.timerInterval) clearInterval(this.timerInterval);

    const pIndex = this.state.activePlayer;
    const player = this.state.players[pIndex];
    if (!player) return this.advanceTurn();

    const statsList = [
      'strength',
      'speed',
      'durability',
      'ce',
      'ct',
      'body',
      'tool',
      'specialPower1',
      'specialPower2',
      'shikigami',
      'domainExpansion',
      'iq',
    ];

    if (this.state.draftMode === 'gamble') {
      const gState = this.state.gambleStates[player.id];
      const rolledStat = this.state.currentRollingStat;

      if (rolledStat && player.draft[rolledStat] !== null) {
        // Player already rolled a stat this turn and has a value — just accept it
        this.state.currentRollingStat = null;
        this.advanceTurn();
      } else {
        // Player hasn't rolled anything this turn — auto-roll a random stat for them
        const emptyStats = statsList.filter((s) => player.draft[s] === null);
        if (emptyStats.length === 0) {
          this.state.currentRollingStat = null;
          return this.advanceTurn();
        }
        // Only roll a stat the player could still legally roll.
        const rollable = emptyStats.filter(
          (s) => (gState.statRolls[s] || 0) < this.state.gambleConfig.rollsPerStat
        );
        if (rollable.length === 0 || gState.remainingTotal <= 0) {
          this.state.currentRollingStat = null;
          return this.advanceTurn();
        }
        const statToResolve = rollable[Math.floor(Math.random() * rollable.length)];

        const randomId = this.pickEntityFor(player, statCategoryMap[statToResolve]);
        if (!randomId) {
          this.state.currentRollingStat = null;
          return this.advanceTurn();
        }

        this.state.gambleStates[player.id] = {
          ...gState,
          remainingTotal: gState.remainingTotal - 1,
          statRolls: {
            ...gState.statRolls,
            [statToResolve]: (gState.statRolls[statToResolve] || 0) + 1,
          },
        };
        player.draft[statToResolve] = randomId;
        this.state.currentRollingStat = null;
        this.advanceTurn();
      }
    } else {
      const emptyStats = statsList.filter((s) => player.draft[s] === null);
      if (emptyStats.length === 0) return this.advanceTurn();
      const randomStat = emptyStats[Math.floor(Math.random() * emptyStats.length)];

      const randomId = this.pickEntityFor(player, statCategoryMap[randomStat]);
      if (!randomId) return this.advanceTurn();

      player.draft[randomStat] = randomId;
      this.advanceTurn();
    }
  }

  broadcastState() {
    this.party.broadcast(JSON.stringify({ type: 'sync', state: this.state }));
  }
}
