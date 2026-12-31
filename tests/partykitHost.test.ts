import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PARTYKIT_HOST,
  LOCAL_PARTYKIT_HOST,
  resolvePartyKitHost,
} from '../src/utils/partykitHost';

const read = (relative: string) => fs.readFileSync(path.resolve(process.cwd(), relative), 'utf8');

describe('PartyKit server host setting', () => {
  it('uses VITE_PARTYKIT_HOST when it is set', () => {
    expect(resolvePartyKitHost('localhost:1998', '127.0.0.1')).toBe('localhost:1998');
    expect(resolvePartyKitHost('localhost:1998', 'app.example.com')).toBe('localhost:1998');
    expect(resolvePartyKitHost('  jjk-stat-clash.example.partykit.dev  ', 'example.com')).toBe(
      'jjk-stat-clash.example.partykit.dev'
    );
  });

  it('accepts a pasted URL by keeping the host only', () => {
    expect(resolvePartyKitHost('https://jjk-stat-clash.example.partykit.dev/', 'example.com')).toBe(
      'jjk-stat-clash.example.partykit.dev'
    );
    expect(resolvePartyKitHost('wss://localhost:1998/', '127.0.0.1')).toBe('localhost:1998');
    expect(resolvePartyKitHost('http://localhost:1998', '127.0.0.1')).toBe('localhost:1998');
  });

  it('keeps the current production host as the default when the env var is not set', () => {
    expect(DEFAULT_PARTYKIT_HOST).toBe('jjk-stat-clash.website-deployer.partykit.dev');
    expect(resolvePartyKitHost(undefined, 'example.com')).toBe(DEFAULT_PARTYKIT_HOST);
    expect(resolvePartyKitHost('', 'example.com')).toBe(DEFAULT_PARTYKIT_HOST);
    expect(resolvePartyKitHost('   ', 'example.com')).toBe(DEFAULT_PARTYKIT_HOST);
  });

  it('keeps the localhost fallback when the env var is not set', () => {
    expect(LOCAL_PARTYKIT_HOST).toBe('localhost:1999');
    expect(resolvePartyKitHost(undefined, 'localhost')).toBe(LOCAL_PARTYKIT_HOST);
    expect(resolvePartyKitHost(undefined, '127.0.0.1')).toBe(LOCAL_PARTYKIT_HOST);
  });

  it('keeps the env example, README, and deploy section aligned', () => {
    expect(read('.env.example')).toContain(`VITE_PARTYKIT_HOST=${DEFAULT_PARTYKIT_HOST}`);
    expect(read('README.md')).toContain(`VITE_PARTYKIT_HOST=${DEFAULT_PARTYKIT_HOST}`);
    const review = read('CLASH-DUEL-REVIEW.md');
    expect(review).toContain('npx partykit deploy');
    expect(review).toContain(`VITE_PARTYKIT_HOST=${DEFAULT_PARTYKIT_HOST}`);
  });
});
