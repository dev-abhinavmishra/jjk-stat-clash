import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import DraftServer from '../party/index';
import { bindingVows, characters } from '../src/data/characters';
import { computeClashResult, type ClashDraft } from '../src/utils/clashEngine';
import { getLuckyPool } from '../src/utils/gamble';

class FakeParty {
  broadcasts: any[] = [];
  broadcast(message: string) {
    this.broadcasts.push(JSON.parse(message));
  }
}

class FakeConnection {
  sent: any[] = [];
  constructor(public id: string) {}
  send(message: string) {
    this.sent.push(JSON.parse(message));
  }
}

let servers: DraftServer[] = [];

function makeServer() {
  const party = new FakeParty();
  const server = new DraftServer(party as any);
  servers.push(server);
  return { server, party };
}

function conn(id: string) {
  return new FakeConnection(id);
}

function send(server: DraftServer, c: FakeConnection, message: any) {
  server.onMessage(typeof message === 'string' ? message : JSON.stringify(message), c as any);
}

function startDrafting(
  server: DraftServer,
  c1: FakeConnection,
  c2: FakeConnection,
  mode: 'normal' | 'gamble' = 'normal'
) {
  server.onConnect(c1 as any);
  server.onConnect(c2 as any);
  send(server, c1, { type: 'setDraftMode', mode });
  send(server, c1, { type: 'startGame' });
  send(server, c1, { type: 'submitBans', bans: ['sukuna', 'shrine'] });
  send(server, c2, { type: 'submitBans', bans: ['limitless', 'six-eyes'] });
  send(server, c1, { type: 'introDone' });
  send(server, c2, { type: 'introDone' });
}

const makeDraft = (overrides: Partial<ClashDraft>): ClashDraft => ({
  strength: null,
  speed: null,
  durability: null,
  ce: null,
  ct: null,
  body: null,
  tool: null,
  specialPower1: null,
  specialPower2: null,
  shikigami: null,
  domainExpansion: null,
  iq: null,
  bindingVow: null,
  ...overrides,
});

beforeEach(() => {
  vi.useFakeTimers();
  servers = [];
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  servers.forEach((server) => server.clearTimers());
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PartyKit server trust and validation', () => {
  it('ignores malformed JSON, non-object messages and invalid names', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    server.onConnect(c1 as any);

    expect(() => server.onMessage('{not json', c1 as any)).not.toThrow();
    expect(() => server.onMessage('null', c1 as any)).not.toThrow();
    expect(() => server.onMessage(JSON.stringify({ type: 5 }), c1 as any)).not.toThrow();
    expect(server.state.players).toHaveLength(1);
    expect(server.state.players[0].name).toBe('Player 1');

    send(server, c1, { type: 'updateName', name: 123 });
    expect(server.state.players[0].name).toBe('Player 1');

    send(server, c1, { type: 'updateName', name: `  ${'A'.repeat(80)}\u0000 ` });
    expect(server.state.players[0].name).toBe('Player 1');
    send(server, c1, { type: 'updateName', name: 'A'.repeat(21) });
    expect(server.state.players[0].name).toBe('Player 1');

    send(server, c1, { type: 'updateName', name: '   ' });
    expect(server.state.players[0].name).toBe('Player 1');

    send(server, c1, { type: 'updateName', name: '  Alice  ' });
    expect(server.state.players[0].name).toBe('Alice');
    const logs = (console.log as any).mock.calls.map((call: any[]) => call[0]).join('\n');
    expect(logs).toContain('[party][reject] type=updateName');
  });

  it('logs and refuses all four old client attacks', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    startDrafting(server, c1, c2, 'gamble');

    // 1. Bad name
    send(server, c1, { type: 'updateName', name: '<script>'.repeat(5) });
    expect(server.state.players[0].name).toBe('Player 1');

    // 2. Mode change mid-game
    send(server, c1, { type: 'setDraftMode', mode: 'normal' });
    expect(server.state.draftMode).toBe('gamble');

    // 3. recordWin with the wrong winner
    send(server, c1, { type: 'recordWin', winners: [1] });
    expect(server.state.roundWins).toEqual([0, 0]);

    // 4. gambleRoll with another player's id
    send(server, c1, {
      type: 'gambleRoll',
      stat: 'strength',
      isLucky: false,
      playerId: 'c2',
    });
    expect(server.state.players[0].draft.strength).toBeNull();
    expect(server.state.gambleStates.c1.remainingTotal).toBe(50);

    const logs = (console.log as any).mock.calls.map((call: any[]) => call[0]).join('\n');
    expect(logs).toContain('[party][reject] type=updateName');
    expect(logs).toContain('[party][reject] type=setDraftMode');
    expect(logs).toContain('phase=drafting game already started');
    expect(logs).toContain('[party][reject] type=recordWin');
    expect(logs).toContain('claimed=[1]');
    expect(logs).toContain('[party][reject] type=gambleRoll');
    expect(logs).toContain('spoofed playerId=c2');
  });

  it('enforces maxPlayers on join and validates host settings and phases', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    const c3 = conn('c3');
    server.onConnect(c1 as any);
    server.onConnect(c2 as any);
    server.onConnect(c3 as any);
    expect(server.state.players).toHaveLength(2);
    expect(c3.sent.some((m) => m.type === 'error' && m.message === 'Lobby is full')).toBe(true);

    send(server, c1, { type: 'setMaxPlayers', maxPlayers: 9 });
    expect(server.state.maxPlayers).toBe(2);
    send(server, c1, { type: 'setMaxPlayers', maxPlayers: '8' });
    expect(server.state.maxPlayers).toBe(2);
    send(server, c2, { type: 'setMaxPlayers', maxPlayers: 4 });
    expect(server.state.maxPlayers).toBe(2);

    send(server, c1, { type: 'setMaxPlayers', maxPlayers: 3 });
    expect(server.state.maxPlayers).toBe(3);
    server.onConnect(c3 as any);
    expect(server.state.players).toHaveLength(3);

    send(server, c1, { type: 'setMaxPlayers', maxPlayers: 2 });
    expect(server.state.maxPlayers).toBe(3);

    send(server, c1, { type: 'setDraftMode', mode: 'chaos' });
    expect(server.state.draftMode).toBe('normal');
    send(server, c1, { type: 'setDraftMode', mode: 'gamble' });
    expect(server.state.draftMode).toBe('gamble');

    send(server, c1, {
      type: 'updateGambleConfig',
      config: { totalRolls: 99999, luckyRolls: 999, rollsPerStat: 999 },
    });
    expect(server.state.gambleConfig).toEqual({
      totalRolls: 300,
      luckyRolls: 50,
      rollsPerStat: 30,
    });

    send(server, c1, { type: 'updateGambleConfig', config: { totalRolls: 'lots' } });
    expect(server.state.gambleConfig).toEqual({
      totalRolls: 300,
      luckyRolls: 50,
      rollsPerStat: 30,
    });

    send(server, c1, {
      type: 'updateGambleConfig',
      config: { totalRolls: 3, luckyRolls: 99, rollsPerStat: 5 },
    });
    expect(server.state.gambleConfig).toEqual({
      totalRolls: 12,
      luckyRolls: 12,
      rollsPerStat: 5,
    });

    send(server, c1, {
      type: 'updateGambleConfig',
      config: { totalRolls: 50, luckyRolls: 10, rollsPerStat: 5 },
    });
    expect(server.state.gambleConfig).toEqual({
      totalRolls: 50,
      luckyRolls: 10,
      rollsPerStat: 5,
    });

    send(server, c1, { type: 'startGame' });
    expect(server.state.draftPhase).toBe('banning');
    send(server, c1, {
      type: 'updateGambleConfig',
      config: { totalRolls: 300, luckyRolls: 50, rollsPerStat: 30 },
    });
    expect(server.state.gambleConfig.totalRolls).toBe(50);
  });

  it('rejects invalid bans and keeps ban state server-owned', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    server.onConnect(c1 as any);
    server.onConnect(c2 as any);
    send(server, c1, { type: 'startGame' });

    send(server, c1, { type: 'updateBans', bans: 'gojo' });
    expect(server.state.partialBans[0]).toEqual([null, null]);
    send(server, c1, { type: 'updateBans', bans: ['gojo', 'gojo'] });
    expect(server.state.partialBans[0]).toEqual([null, null]);
    send(server, c1, { type: 'updateBans', bans: ['gojo', 'made-up'] });
    expect(server.state.partialBans[0]).toEqual([null, null]);
    send(server, c1, { type: 'updateBans', bans: ['gojo', 'sukuna'] });
    expect(server.state.partialBans[0]).toEqual(['gojo', 'sukuna']);

    send(server, c1, { type: 'submitBans', bans: ['gojo', 'gojo'] });
    expect(server.state.lockedBans[0]).toBe(false);
    send(server, c1, { type: 'submitBans', bans: ['gojo', 'made-up'] });
    expect(server.state.lockedBans[0]).toBe(false);
    send(server, c1, { type: 'submitBans', bans: ['gojo', 'sukuna', 'yuji'] });
    expect(server.state.lockedBans[0]).toBe(false);
    send(server, c1, { type: 'submitBans', bans: ['gojo', 'sukuna'] });
    expect(server.state.lockedBans[0]).toBe(true);
    expect(server.state.bans[0]).toEqual(['gojo', 'sukuna']);

    send(server, c1, { type: 'updateBans', bans: ['yuji', 'megumi'] });
    expect(server.state.partialBans[0]).toEqual(['gojo', 'sukuna']);
    send(server, c1, { type: 'submitBans', bans: ['yuji', 'megumi'] });
    expect(server.state.bans[0]).toEqual(['gojo', 'sukuna']);

    send(server, c2, { type: 'updateBans', bans: ['shrine', 'gojo'] });
    expect(server.state.partialBans[1]).toEqual(['shrine', 'gojo']);
    send(server, c2, { type: 'submitBans', bans: ['shrine', 'gojo'] });
    expect(server.state.lockedBans[1]).toBe(false);
    expect(server.state.draftPhase).toBe('banning');
    expect(c2.sent.some((m) => m.type === 'banConflict')).toBe(true);

    send(server, c2, { type: 'submitBans', bans: ['shrine', 'yuji'] });
    expect(server.state.lockedBans[1]).toBe(true);
    expect(server.state.draftPhase).toBe('drafting');
  });

  it('allows an existing player to reconnect even when the room is at capacity', () => {
    const { server, party } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    const c3 = conn('c3');
    startDrafting(server, c1, c2, 'normal');
    expect(server.state.players).toHaveLength(2);

    // Existing player reconnects with the same id after the game started.
    const broadcastsBefore = party.broadcasts.length;
    const reconnect = conn('c2');
    server.onConnect(reconnect as any);
    expect(reconnect.sent.some((m) => m.type === 'error')).toBe(false);
    expect(server.state.players).toHaveLength(2);
    expect(party.broadcasts.length).toBeGreaterThan(broadcastsBefore);
    expect(party.broadcasts[party.broadcasts.length - 1].type).toBe('sync');

    // A new player still cannot join a full room in progress.
    server.onConnect(c3 as any);
    expect(c3.sent.some((m) => m.type === 'error' && m.message === 'Lobby is full')).toBe(true);
    expect(server.state.players).toHaveLength(2);
  });

  it('validates normal draft picks and rejects normal picks during Gambling mode', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    startDrafting(server, c1, c2, 'normal');
    expect(server.state.draftPhase).toBe('drafting');

    // Not the active player
    send(server, c2, { type: 'selectDraft', stat: 'strength', entityId: 'yuji' });
    expect(server.state.players[1].draft.strength).toBeNull();

    // Wrong category / unknown entity
    send(server, c1, { type: 'selectDraft', stat: 'strength', entityId: 'shrine' });
    expect(server.state.players[0].draft.strength).toBeNull();
    send(server, c1, { type: 'selectDraft', stat: 'strength', entityId: 'nope' });
    expect(server.state.players[0].draft.strength).toBeNull();

    send(server, c1, { type: 'selectDraft', stat: 'strength', entityId: 'yuji' });
    expect(server.state.players[0].draft.strength).toBe('yuji');
    expect(server.state.activePlayer).toBe(1);

    // Gambling mode: normal select messages are ignored
    const { server: gambleServer } = makeServer();
    const g1 = conn('g1');
    const g2 = conn('g2');
    startDrafting(gambleServer, g1, g2, 'gamble');
    expect(gambleServer.state.draftPhase).toBe('drafting');
    send(gambleServer, g1, { type: 'selectDraft', stat: 'ct', entityId: 'copy' });
    expect(gambleServer.state.players[0].draft.ct).toBeNull();
    expect(gambleServer.state.activePlayer).toBe(0);
  });
});

describe('PartyKit server-owned Gambling rolls', () => {
  it('ignores the client entityId and rolls from the server legal pool for 1 roll', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    startDrafting(server, c1, c2, 'gamble');
    expect(server.state.draftPhase).toBe('drafting');

    const legalPool = characters.filter((entity) =>
      server.isLegalSelection(0, 'strength', entity.id)
    );
    expect(legalPool.length).toBeGreaterThan(2);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const expected = legalPool[Math.floor(0.5 * legalPool.length)].id;
    const requested = legalPool.find((e) => e.id !== expected)!.id;
    expect(expected).not.toBe(requested);

    send(server, c1, {
      type: 'gambleRoll',
      stat: 'strength',
      entityId: requested,
      isLucky: false,
    });
    expect(server.state.players[0].draft.strength).toBe(expected);
    expect(server.state.players[0].draft.strength).not.toBe(requested);
    expect(server.state.gambleStates.c1.remainingTotal).toBe(49);
    expect(server.state.gambleStates.c1.remainingLucky).toBe(10);
    expect(server.state.gambleStates.c1.statRolls.strength).toBe(1);
    expect(server.state.currentRollingStat).toBe('strength');

    // Client-supplied invalid lucky flag is rejected.
    send(server, c1, { type: 'gambleRoll', stat: 'strength', entityId: null, isLucky: 'yes' });
    expect(server.state.gambleStates.c1.statRolls.strength).toBe(1);

    // Cannot switch stats in the same turn.
    send(server, c1, { type: 'gambleRoll', stat: 'speed', isLucky: false });
    expect(server.state.players[0].draft.speed).toBeNull();
  });

  it('lucky rolls use the top 30% pool and charge 1 lucky roll + 1 global roll', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    server.onConnect(c1 as any);
    server.onConnect(c2 as any);
    send(server, c1, { type: 'setDraftMode', mode: 'gamble' });
    send(server, c1, { type: 'startGame' });
    send(server, c1, { type: 'submitBans', bans: ['shrine', 'sukuna'] });
    send(server, c2, { type: 'submitBans', bans: ['limitless', 'six-eyes'] });
  send(server, c1, { type: 'introDone' });
  send(server, c2, { type: 'introDone' });
    expect(server.state.draftPhase).toBe('drafting');

    const legalPool = characters.filter((entity) =>
      server.isLegalSelection(0, 'strength', entity.id)
    );
    const luckyPool = getLuckyPool(legalPool, 'strength');
    vi.spyOn(Math, 'random').mockReturnValue(0);
    send(server, c1, { type: 'gambleRoll', stat: 'strength', isLucky: true });
    expect(server.state.players[0].draft.strength).toBe(luckyPool[0].id);
    expect(server.state.gambleStates.c1.remainingTotal).toBe(49);
    expect(server.state.gambleStates.c1.remainingLucky).toBe(9);
  });

  it('treats Vow soul rolls as free actions and blocks them without Binding Vow', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    server.onConnect(c1 as any);
    server.onConnect(c2 as any);
    send(server, c1, { type: 'setDraftMode', mode: 'gamble' });
    send(server, c1, { type: 'startGame' });
    send(server, c1, { type: 'submitBans', bans: ['shrine', 'sukuna'] });
    send(server, c2, { type: 'submitBans', bans: ['limitless', 'six-eyes'] });
  send(server, c1, { type: 'introDone' });
  send(server, c2, { type: 'introDone' });

    send(server, c1, {
      type: 'gambleRoll',
      stat: 'bindingVow',
      entityId: 'open-barrier',
      isLucky: false,
    });
    expect(server.state.players[0].draft.bindingVow).toBeNull();
    expect(server.state.gambleStates.c1.statRolls.bindingVow).toBeUndefined();

    server.state.players[0].draft.specialPower1 = 'binding-vow';
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const expectedVow = bindingVows[Math.floor(0.5 * bindingVows.length)].id;
    send(server, c1, {
      type: 'gambleRoll',
      stat: 'bindingVow',
      entityId: 'open-barrier',
      isLucky: false,
    });
    expect(server.state.players[0].draft.bindingVow).toBe(expectedVow);
    expect(server.state.gambleStates.c1.remainingTotal).toBe(50);
    expect(server.state.gambleStates.c1.remainingLucky).toBe(10);
    expect(server.state.gambleStates.c1.statRolls.bindingVow).toBe(1);
    expect(server.state.currentRollingStat).toBeNull();
  });

  it('locks filled slots on the server once the remaining pool equals the empty slot count', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    startDrafting(server, c1, c2, 'gamble');

    // 11 required slots are still empty. With 11 global rolls left, a filled
    // slot must be locked against re-rolls so the draft cannot be stranded.
    server.state.players[0].draft.strength = 'gojo';
    server.state.gambleStates.c1.remainingTotal = 12;
    send(server, c1, { type: 'gambleRoll', stat: 'strength', isLucky: false });
    // 12 > 11: re-rolling the filled slot is still allowed.
    expect(server.state.gambleStates.c1.remainingTotal).toBe(11);
    expect(server.state.gambleStates.c1.statRolls.strength).toBe(1);
    expect(server.state.currentRollingStat).toBe('strength');
    send(server, c1, { type: 'finishGambleTurn' });

    server.state.activePlayer = 0;
    server.state.currentRollingStat = null;
    // Now remainingTotal (11) equals emptyRequiredCount (11): filled slots lock.
    const strengthBefore = server.state.players[0].draft.strength;
    send(server, c1, { type: 'gambleRoll', stat: 'strength', isLucky: false });
    expect(server.state.players[0].draft.strength).toBe(strengthBefore);
    expect(server.state.gambleStates.c1.remainingTotal).toBe(11);
    expect(server.state.gambleStates.c1.statRolls.strength).toBe(1);
    expect(server.state.currentRollingStat).toBeNull();

    // Empty slots can still be rolled at the boundary.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    send(server, c1, { type: 'gambleRoll', stat: 'speed', isLucky: false });
    expect(server.state.players[0].draft.speed).not.toBeNull();
    expect(server.state.gambleStates.c1.remainingTotal).toBe(10);
    expect(server.state.gambleStates.c1.statRolls.speed).toBe(1);
  });
});

describe('PartyKit server-owned clash results', () => {
  const setupComparing = (server: DraftServer) => {
    const draftA = makeDraft({
      strength: 'gojo',
      speed: 'gojo',
      durability: 'gojo',
      ce: 'sukuna',
      ct: 'shrine',
      body: 'sukuna',
      tool: 'sukunas-fingers',
      specialPower1: 'black-flash',
      specialPower2: 'heavenly-restriction',
      shikigami: 'mahoraga',
      domainExpansion: 'malevolent-shrine',
      iq: 'gojo',
    });
    const draftB = makeDraft({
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
    });
    server.state.players = [
      { id: 'c1', name: 'Alice', draft: draftA },
      { id: 'c2', name: 'Bob', draft: draftB },
    ];
    server.state.bans = [[], []];
    server.state.partialBans = [
      [null, null],
      [null, null],
    ];
    server.state.lockedBans = [true, true];
    server.state.readyToClash = [true, true];
    server.state.readyToReset = [false, false];
    server.state.roundWins = [0, 0];
    server.state.draftPhase = 'comparing';
    server.state.draftMode = 'normal';
    server.state.gambleStates = {
      c1: { remainingTotal: 50, remainingLucky: 10, statRolls: {} },
      c2: { remainingTotal: 50, remainingLucky: 10, statRolls: {} },
    };
    const result = computeClashResult([draftA, draftB], [0, 0]);
    return { draftA, draftB, result };
  };

  it('ignores client-supplied recordWin winners and computes the result on reset', () => {
    const { server } = makeServer();
    const c1 = conn('c1');
    const c2 = conn('c2');
    const { result } = setupComparing(server);
    expect(result.winners).toHaveLength(1);
    const trueWinner = result.winners[0];
    const fakeWinner = trueWinner === 0 ? 1 : 0;

    // Malicious host claims the other player won.
    send(server, c1, { type: 'recordWin', winners: [fakeWinner] });
    expect(server.state.roundWins).toEqual([0, 0]);

    send(server, c1, { type: 'readyToReset' });
    expect(server.state.roundWins).toEqual([0, 0]);
    expect(server.state.draftPhase).toBe('comparing');

    send(server, c2, { type: 'readyToReset' });
    expect(server.state.roundWins[trueWinner]).toBe(1);
    expect(server.state.roundWins[fakeWinner]).toBe(0);
    expect(server.state.draftPhase).toBe('setup');
    expect(server.state.players[0].draft.strength).toBeNull();
    expect(server.state.readyToReset).toEqual([false, false]);

    // A duplicate ready/reset message cannot double-count the clash.
    send(server, c1, { type: 'readyToReset' });
    expect(server.state.roundWins[trueWinner]).toBe(1);
  });
});
