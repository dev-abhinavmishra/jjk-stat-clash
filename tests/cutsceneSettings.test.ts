import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => void store.set(key, String(value)),
    removeItem: (key: string) => void store.delete(key),
  },
  dispatchEvent: () => true,
});

const settings = await import('../src/cutscenes/settings');
const clips = await import('../src/cutscenes/clips/shotList');

describe('cutscene frequency setting', () => {
  beforeEach(() => {
    store.clear();
  });

  it('defaults to auto: full the first time, short after', () => {
    expect(settings.getCutsceneMode()).toBe('auto');
    expect(settings.peekCutsceneVariant('black-flash')).toBe('full');
    settings.markCutsceneSeen('black-flash');
    expect(settings.peekCutsceneVariant('black-flash')).toBe('short');
    // Seen history is per cutscene.
    expect(settings.peekCutsceneVariant('domain')).toBe('full');
  });

  it('supports explicit full, short and off overrides', () => {
    settings.markCutsceneSeen('domain');
    expect(settings.peekCutsceneVariant('domain')).toBe('short');
    settings.setCutsceneMode('full');
    expect(settings.getCutsceneMode()).toBe('full');
    expect(settings.peekCutsceneVariant('domain')).toBe('full');
    settings.setCutsceneMode('short');
    expect(settings.peekCutsceneVariant('domain')).toBe('short');
    settings.setCutsceneMode('off');
    expect(settings.getCutsceneMode()).toBe('off');
    expect(settings.peekCutsceneVariant('domain')).toBe('off');
    settings.setCutsceneMode('auto');
    expect(settings.getCutsceneMode()).toBe('auto');
  });
});

describe('short clip cutscene timeline', () => {
  it('uses a shorter subset of real shots', () => {
    expect(clips.CLASH_CLIP_SHORT_SHOTS.length).toBeGreaterThan(0);
    expect(clips.CLASH_CLIP_SHORT_SHOTS.length).toBeLessThan(clips.CLASH_CLIP_SHOTS.length);
    expect(clips.CLASH_CLIP_SHORT_DURATION).toBeLessThan(clips.CLASH_CLIP_DURATION);
    const ids = new Set(clips.CLASH_CLIP_SHORT_SHOTS.map((s) => s.id));
    expect(ids.has('impact-flash')).toBe(true);
    expect(ids.has('domain-clash-end')).toBe(true);
  });
});
