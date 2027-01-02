// Online server host used by PartyKit. VITE_PARTYKIT_HOST is read at build time.
export const DEFAULT_PARTYKIT_HOST = 'jjk-stat-clash.website-deployer.partykit.dev';
export const LOCAL_PARTYKIT_HOST = 'localhost:1999';

export function resolvePartyKitHost(envHost: unknown, hostname: string): string {
  const raw = typeof envHost === 'string' ? envHost.trim() : '';
  // Accept a pasted URL or host; PartyKit expects the host only.
  const configured = raw.replace(/^(?:https?|wss?):\/\//i, '').replace(/\/+$/, '');
  if (configured) return configured;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return LOCAL_PARTYKIT_HOST;
  return DEFAULT_PARTYKIT_HOST;
}

/** Stable per-tab session key so a refresh keeps the same player identity. */
export function getRoomSessionId(roomCode: string): string {
  if (typeof sessionStorage === 'undefined') return '';
  const key = `jjk-room-session-${roomCode}`;
  let value = sessionStorage.getItem(key);
  if (!value) {
    try {
      value = crypto.randomUUID();
    } catch {
      value = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });
    }
    sessionStorage.setItem(key, value);
  }
  return value;
}

export function setRoomIntent(roomCode: string, intent: 'create' | 'join'): void {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(`jjk-room-intent-${roomCode}`, intent);
}

export function getRoomIntent(roomCode: string): 'create' | 'join' {
  if (typeof sessionStorage === 'undefined') return 'join';
  return sessionStorage.getItem(`jjk-room-intent-${roomCode}`) === 'create' ? 'create' : 'join';
}
