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
