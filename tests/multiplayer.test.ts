import { afterEach, describe, expect, it, vi } from 'vitest';
import DraftServer from '../party/index';
import { characters } from '../src/data/characters';

function room() {
  const server = new DraftServer({ broadcast: vi.fn() } as any);
  const connect = (id: string, playerId = id) => {
    const connection = { id, send: vi.fn(), close: vi.fn() } as any;
    server.onConnect(connection, { request: { url: `https://unit.test/?playerId=${playerId}` } });
    return connection;
  };
  const send = (connection: any, data: unknown) =>
    server.onMessage(JSON.stringify(data), connection);
  return { server, connect, send };
}

afterEach(() => vi.useRealTimers());

describe('multiplayer room', () => {
  it('enforces host-selected capacity and allows a larger room', () => {
    const { server, connect, send } = room();
    const host = connect('host');
    connect('guest');
    const rejected = connect('third');
    expect(rejected.close).toHaveBeenCalled();
    send(host, { type: 'setMaxPlayers', maxPlayers: 3 });
    connect('third');
    expect(server.state.players).toHaveLength(3);
    send(host, { type: 'setMaxPlayers', maxPlayers: 2 });
    expect(server.state.maxPlayers).toBe(3);
  });

  it('ignores malformed messages and rejects invalid or duplicate bans', () => {
    const { server, connect, send } = room();
    const host = connect('host');
    connect('guest-reconnected', 'guest');
    expect(() => server.onMessage('{', host)).not.toThrow();
    send(host, { type: 'startGame' });
    const id = characters[0].id;
    send(host, { type: 'submitBans', bans: [id, id] });
    send(host, { type: 'submitBans', bans: ['invalid', id] });
    expect(server.state.lockedBans[0]).toBe(false);
    send(host, { type: 'submitBans', bans: [id, characters[1].id] });
    expect(server.state.lockedBans[0]).toBe(true);
  });

  it('tracks reconnection and records a result only once', () => {
    const { server, connect, send } = room();
    const host = connect('host');
    const guest = connect('guest');
    server.state.draftPhase = 'comparing';
    server.onClose(guest);
    expect(server.state.players[1].connected).toBe(false);
    connect('guest');
    expect(server.state.players[1].connected).toBe(true);
    expect(server.state.players).toHaveLength(2);
    send(host, { type: 'recordWin', winners: [1, 1] });
    send(host, { type: 'recordWin', winners: [1] });
    expect(server.state.roundWins).toEqual([0, 1]);
  });

  it('stops an active timer on host reset', () => {
    vi.useFakeTimers();
    const { server, connect, send } = room();
    const host = connect('host');
    connect('guest');
    server.state.draftPhase = 'drafting';
    server.startTimer();
    send(host, { type: 'resetGame' });
    vi.advanceTimersByTime(31_000);
    expect(server.state.draftPhase).toBe('setup');
    expect(server.state.players[0].draft.strength).toBeNull();
  });

  it('does not allow a normal pick to bypass gamble rolls or a normal turn to be skipped', () => {
    vi.useFakeTimers();
    const { server, connect, send } = room();
    const host = connect('host');
    connect('guest');
    server.state.draftPhase = 'drafting';
    server.state.draftMode = 'gamble';
    const character = characters.find((c) => c.category === 'character')!;
    send(host, { type: 'selectDraft', stat: 'strength', entityId: character.id });
    expect(server.state.players[0].draft.strength).toBeNull();
    server.state.draftMode = 'normal';
    send(host, { type: 'finishGambleTurn' });
    expect(server.state.activePlayer).toBe(0);
  });
});
