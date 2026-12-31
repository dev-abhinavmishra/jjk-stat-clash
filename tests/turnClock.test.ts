import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DraftServer, { INTRO_GRACE_MS, INTRO_MAX_GRACE_MS } from '../party/index';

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
    const { server, host, guest, timerMessages, broadcasts } = setupRoom();
    expect(server.state.draftPhase).toBe('drafting');
    expect(server.state.timeLeft).toBe(30);
    expect(server.state.clockHeld).toBe(true);
    expect(broadcasts[broadcasts.length - 1].clockHeld).toBe(true);

    // 5s pass: one player is still watching the intro. No tick at all.
    vi.advanceTimersByTime(5000);
    expect(timerMessages).toEqual([]);
    expect(server.state.timeLeft).toBe(30);

    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    vi.advanceTimersByTime(2500);
    expect(timerMessages).toEqual([]);
    expect(server.state.timeLeft).toBe(30);
    expect(server.state.clockHeld).toBe(true);

    server.onMessage(JSON.stringify({ type: 'introDone' }), guest);
    // Release broadcast flips clockHeld false before the first tick.
    expect(server.state.clockHeld).toBe(false);
    expect(broadcasts[broadcasts.length - 1].clockHeld).toBe(false);
    vi.advanceTimersByTime(999);
    expect(timerMessages).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(timerMessages).toEqual([29]);
    vi.advanceTimersByTime(2000);
    expect(timerMessages).toEqual([29, 28, 27]);
    expect(server.state.timeLeft).toBe(27);
    expect(server.state.clockHeld).toBe(false);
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
    expect(server.state.clockHeld).toBe(true);
    vi.advanceTimersByTime(1);
    expect(server.state.clockHeld).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('releases the clock when the last pending player disconnects', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    vi.advanceTimersByTime(3000);
    expect(timerMessages).toEqual([]);
    expect(server.state.clockHeld).toBe(true);
    server.onClose(guest);
    expect(server.state.clockHeld).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('extends the grace window for a slow client that sends introAlive heartbeats', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    // Past the initial silent-client window, both clients are still watching.
    vi.advanceTimersByTime(INTRO_GRACE_MS - 1000);
    server.onMessage(JSON.stringify({ type: 'introAlive' }), host);
    server.onMessage(JSON.stringify({ type: 'introAlive' }), guest);
    vi.advanceTimersByTime(3000);
    expect(timerMessages).toEqual([]);
    expect(server.state.clockHeld).toBe(true);
    expect(server.state.timeLeft).toBe(30);
    // A second round of heartbeats keeps it held past the old 12s mark.
    server.onMessage(JSON.stringify({ type: 'introAlive' }), host);
    server.onMessage(JSON.stringify({ type: 'introAlive' }), guest);
    vi.advanceTimersByTime(4000);
    expect(timerMessages).toEqual([]);
    expect(server.state.clockHeld).toBe(true);
    // Overlay finishes: clock starts at 30 right away.
    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    server.onMessage(JSON.stringify({ type: 'introDone' }), guest);
    expect(server.state.clockHeld).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('starts the clock at the hard cap even if heartbeats never stop', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    for (let elapsed = 0; elapsed < 40000; elapsed += 5000) {
      server.onMessage(JSON.stringify({ type: 'introAlive' }), host);
      server.onMessage(JSON.stringify({ type: 'introAlive' }), guest);
      vi.advanceTimersByTime(5000);
    }
    expect(timerMessages).toEqual([]);
    expect(server.state.clockHeld).toBe(true);
    server.onMessage(JSON.stringify({ type: 'introAlive' }), host);
    server.onMessage(JSON.stringify({ type: 'introAlive' }), guest);
    vi.advanceTimersByTime(INTRO_MAX_GRACE_MS - 40000 - 1);
    expect(server.state.clockHeld).toBe(true);
    vi.advanceTimersByTime(1);
    expect(server.state.clockHeld).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('stays held for one finished player while the other keeps heartbeating', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    server.onMessage(JSON.stringify({ type: 'introDone' }), host);
    for (let elapsed = 0; elapsed < 15000; elapsed += 5000) {
      server.onMessage(JSON.stringify({ type: 'introAlive' }), host); // ignored, already done
      server.onMessage(JSON.stringify({ type: 'introAlive' }), guest);
      vi.advanceTimersByTime(5000);
    }
    expect(timerMessages).toEqual([]);
    expect(server.state.clockHeld).toBe(true);
    expect(server.state.timeLeft).toBe(30);
    server.onMessage(JSON.stringify({ type: 'introDone' }), guest);
    expect(server.state.clockHeld).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(timerMessages).toEqual([29]);
  });

  it('clears the held gate when the host resets the game', () => {
    const { server, host, timerMessages } = setupRoom();
    expect(server.state.clockHeld).toBe(true);
    server.onMessage(JSON.stringify({ type: 'resetGame' }), host);
    expect(server.state.draftPhase).toBe('setup');
    expect(server.state.clockHeld).toBe(false);
    expect(server.introPending).toBeNull();
    vi.advanceTimersByTime(INTRO_GRACE_MS + 2000);
    expect(timerMessages).toEqual([]);
    expect(server.state.timeLeft).toBe(30);
  });

  it('clears the held gate when both players accept a new round', () => {
    const { server, host, guest, timerMessages } = setupRoom();
    expect(server.state.clockHeld).toBe(true);
    server.state.draftPhase = 'comparing';
    server.onMessage(JSON.stringify({ type: 'readyToReset' }), host);
    expect(server.state.clockHeld).toBe(true);
    server.onMessage(JSON.stringify({ type: 'readyToReset' }), guest);
    expect(server.state.draftPhase).toBe('setup');
    expect(server.state.clockHeld).toBe(false);
    expect(server.introPending).toBeNull();
    vi.advanceTimersByTime(INTRO_GRACE_MS + 2000);
    expect(timerMessages).toEqual([]);
    expect(server.state.timeLeft).toBe(30);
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
