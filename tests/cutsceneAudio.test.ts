import { describe, expect, it } from 'vitest';
import { CUE_IDS, CUE_RECIPES, scheduleCue } from '../src/cutscenes/core/synth';
import {
  getCutsceneAudioSettings,
  isCutsceneAudioMuted,
  playCutsceneCue,
  primeCutsceneAudio,
  registerCutsceneAudioClip,
  setCutsceneAudioSettings,
  unregisterCutsceneAudioClip,
} from '../src/cutscenes/core/audio';

interface FakeStats {
  oscStarts: number;
  bufferStarts: number;
  destinationConnections: number;
  disconnects: number;
  sources: Array<{ onended: (() => void) | null }>;
}

function makeFakeContext() {
  const stats: FakeStats = {
    oscStarts: 0,
    bufferStarts: 0,
    destinationConnections: 0,
    disconnects: 0,
    sources: [],
  };
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const destination = { kind: 'destination' };
  const connectTo = (node: { kind?: string }) => (target: { kind?: string }) => {
    if (target === destination) stats.destinationConnections++;
    return target as never;
  };
  const ctx = {
    sampleRate: 48000,
    currentTime: 0,
    destination,
    createGain() {
      return {
        gain: param(),
        kind: 'gain',
        connect: connectTo({}),
        disconnect() {
          stats.disconnects++;
        },
      };
    },
    createOscillator() {
      const source = {
        kind: 'osc',
        type: 'sine',
        frequency: param(),
        connect: connectTo({}),
        start() {
          stats.oscStarts++;
        },
        stop() {},
        onended: null as (() => void) | null,
      };
      stats.sources.push(source);
      return source;
    },
    createBufferSource() {
      const source = {
        kind: 'buffer',
        buffer: null as unknown,
        loop: false,
        connect: connectTo({}),
        start() {
          stats.bufferStarts++;
        },
        stop() {},
        onended: null as (() => void) | null,
      };
      stats.sources.push(source);
      return source;
    },
    createBiquadFilter() {
      return {
        kind: 'filter',
        type: 'bandpass',
        frequency: param(),
        Q: param(),
        connect: connectTo({}),
      };
    },
    createBuffer(_channels: number, length: number) {
      return { getChannelData: () => new Float32Array(length) };
    },
  };
  return { ctx, stats };
}

describe('synthesized cutscene cues', () => {
  it('covers all eight cues with short, quiet recipes', () => {
    expect([...CUE_IDS].sort()).toEqual(
      ['charge', 'hit', 'impact', 'lock', 'resolve', 'tick', 'title', 'whoosh'].sort()
    );
    for (const id of CUE_IDS) {
      const recipe = CUE_RECIPES[id];
      expect(recipe.duration).toBeGreaterThan(0);
      expect(recipe.duration).toBeLessThanOrEqual(1);
      expect(recipe.peak).toBeGreaterThan(0);
      // Master gain is at most 0.8, so even the loudest cue keeps headroom.
      expect(recipe.peak * 0.8).toBeLessThan(0.5);
    }
    // Whoosh carries enough level to be heard on phone speakers.
    expect(CUE_RECIPES.whoosh.peak).toBeGreaterThanOrEqual(0.5);
  });

  it('builds and starts a Web Audio graph for every cue', () => {
    for (const id of CUE_IDS) {
      const { ctx, stats } = makeFakeContext();
      expect(() =>
        scheduleCue(id, ctx as unknown as BaseAudioContext, ctx.destination as never, 0.5)
      ).not.toThrow();
      expect(stats.oscStarts + stats.bufferStarts).toBeGreaterThan(0);
      expect(stats.destinationConnections).toBeGreaterThan(0);
    }
  });

  it('releases the output node when the final source ends', () => {
    const { ctx, stats } = makeFakeContext();
    scheduleCue('impact', ctx as unknown as BaseAudioContext, ctx.destination as never, 0.5);
    expect(stats.disconnects).toBe(0);
    for (const source of stats.sources) source.onended?.();
    expect(stats.disconnects).toBeGreaterThan(0);
  });

  it('silences everything at zero level', () => {
    const { ctx, stats } = makeFakeContext();
    scheduleCue('hit', ctx as unknown as BaseAudioContext, ctx.destination as never, 0);
    expect(stats.oscStarts + stats.bufferStarts).toBe(0);
  });

  it('keeps settings clamped, mute-aware and safe without Web Audio', () => {
    expect(setCutsceneAudioSettings({ volume: 2 }).volume).toBe(1);
    expect(setCutsceneAudioSettings({ volume: -1 }).volume).toBe(0);
    setCutsceneAudioSettings({ volume: 0.6, muted: false });
    expect(getCutsceneAudioSettings().volume).toBe(0.6);
    setCutsceneAudioSettings({ muted: true });
    expect(isCutsceneAudioMuted()).toBe(true);
    expect(playCutsceneCue('impact')).toBe(false);
    setCutsceneAudioSettings({ muted: false });
  });

  it('accepts recorded clip overrides and fails safe without Web Audio', () => {
    expect(() => registerCutsceneAudioClip('hit', { url: '/fake.mp3' })).not.toThrow();
    expect(playCutsceneCue('hit')).toBe(false);
    expect(() => unregisterCutsceneAudioClip('hit')).not.toThrow();
    expect(playCutsceneCue('hit')).toBe(false);
  });

  it('stays silent when AudioContext construction or resume throws', () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    try {
      setCutsceneAudioSettings({ muted: false, volume: 0.6 });
      (globalThis as { window?: unknown }).window = {
        AudioContext: class {
          constructor() {
            throw new Error('AudioContext unavailable');
          }
        },
      };
      expect(() => primeCutsceneAudio()).not.toThrow();
      expect(playCutsceneCue('hit')).toBe(false);

      (globalThis as { window?: unknown }).window = {
        AudioContext: class {
          state = 'suspended';
          resume() {
            throw new Error('resume unavailable');
          }
        },
      };
      expect(() => primeCutsceneAudio()).not.toThrow();
      expect(() => playCutsceneCue('hit')).not.toThrow();
    } finally {
      (globalThis as { window?: unknown }).window = originalWindow;
      setCutsceneAudioSettings({ muted: false, volume: 0.6 });
    }
  });
});
