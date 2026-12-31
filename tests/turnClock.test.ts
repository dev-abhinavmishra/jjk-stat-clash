import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DraftServer, { INTRO_GRACE_MS } from '../party/index';

function fakeParty() {
  const timerMessages: number[] = [];
  const broadcasts: any[] = [];
  const party = {
    broadcast: vi.fn((raw: string) => {
      const msg = JSON.parse(raw);
      if (msg.type === 'timer') timerMessages.push(msg.timeLeft);
      if (msg.type === 'sync') broadcasts.push(msg.state);
    }),
  };
  return { party: party as any, timerMessages, broadcasts };
}

function fakeConn(id: string) {
  return { id, send: vi.fn() } as any;
}

function setupRoom(mode: 'normal' | 'gamble' = 'normal') {
  const { party, timerMessages, broadcasts } = fakeParty();
  const server = new DraftServer(party);
  const host = fakeConn('p1');
  const guest = fakeConn('p2');
  server.onConnect(host, {});
  server.onConnect(guest, {});
  server.onMessage(JSON.stringify({ type: 'setDraftMode', mode }), host);
  server.onMessage(JSON.stringify({ type: 'startGame' }), host);
  server.onMessage(JSON.stringify({ type: 'submitBans', bans: ['toge', 'panda'] }), host);
  server.onMessage(JSON.stringify({ type: 'submitBans', bans: ['hakari', 'kirara'] }), guest);
  return { server, host, guest, timerMessages, broadcasts };
}

describe('PartyKit turn clock grace', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('holds the 30s clock until both players finish or skip the intro', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    expect(server.state.draftPhase).toBe('drafting');
    expect(server.state.timeLeft).toBe(30);

    // 5s pass: one player is still watching the intro. No tick at all.
    vi.advanceTimersByTime(5000);
    expect(timerMessages).toEqual([]);
    expect(server.state.timeLeft).toBe(30);

    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    vi.advanceTimersByTime(2500);
    expect(timerMessages).toEqual([]);
    expect(server.state.timeLeft).toBe(30);

    server.onMessage(JSON.stringify({ type: 'introDone' }), guest);
    vi.advanceTimersByTime(999);
    expect(timerMessages).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(timerMessages).toEqual([29]);
    vi.advanceTimersByTime(2000);
    expect(timerMessages).toEqual([29, 28, 27]);
    expect(server.state.timeLeft).toBe(27);
  });

  it('starts the clock right after quick skips, not when banning ends', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    vi.advanceTimersByTime(300);
    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    server.onMessage(JSON.stringify({ type: 'introDone' }), guest);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('applies to the Cursed Lottery mode too', () => {
    const { server, host, guest, timerMessages } = setupRoom('gamble');
    expect(server.state.draftMode).toBe('gamble');
    vi.advanceTimersByTime(4000);
    expect(timerMessages).toEqual([]);
    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    server.onMessage(JSON.stringify({ type: 'introDone' }), guest);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('releases the clock at the hard grace cap if a client never reports', () => {
    const { server, timerMessages } = setupRoom();
    vi.advanceTimersByTime(INTRO_GRACE_MS - 1);
    expect(timerMessages).toEqual([]);
    expect(server.state.timeLeft).toBe(30);
    vi.advanceTimersByTime(1);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('releases the clock when the last pending player disconnects', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    vi.advanceTimersByTime(3000);
    expect(timerMessages).toEqual([]);
    server.onClose(guest);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('ignores draft picks while the intro is still on screen', () => {
    const { server, host } = setupRoom();
    server.onMessage(
      JSON.stringify({ type: 'selectDraft', stat: 'strength', entityId: 'yuji' }),
      host
    );
    expect(server.state.players[0].draft.strength).toBeNull();
    expect(server.state.activePlayer).toBe(0);
  });
});
