import type { CutsceneCueId } from './audio';

/**
 * Built-in Web Audio cue synthesis. Every cutscene cue is generated in code
 * from oscillators and filtered noise, so no audio files ship or download.
 * Kept in a small lazy chunk: the main bundle only loads it when sound is
 * primed or a cue is fired.
 *
 * Levels are tuned quiet and phone-safe: short envelopes, no clipping layers,
 * body in the 100–1500 Hz range that small speakers reproduce, and peaks that
 * stay far below full scale even at the top of the volume slider.
 */
export interface CueRecipe {
  /** Length of the cue in seconds. */
  duration: number;
  /** Sum of layer peaks at master gain 1.0. */
  peak: number;
}

export const CUE_IDS: readonly CutsceneCueId[] = [
  'charge',
  'whoosh',
  'lock',
  'hit',
  'impact',
  'tick',
  'title',
  'resolve',
];

interface ToneSpec {
  type: OscillatorType;
  f0: number;
  f1?: number;
  at: number;
  dur: number;
  peak: number;
  attack?: number;
}

interface NoiseSpec {
  at: number;
  dur: number;
  peak: number;
  type: BiquadFilterType;
  f0: number;
  f1?: number;
  q?: number;
  attack?: number;
}

type Layer = ({ kind: 'tone' } & ToneSpec) | ({ kind: 'noise' } & NoiseSpec);

// Single source of truth: the graphs and the metadata are both built from
// this layer table, so durations and peaks cannot drift from what plays.
const CUE_LAYERS: Record<CutsceneCueId, readonly Layer[]> = {
  charge: [
    {
      kind: 'tone',
      type: 'triangle',
      f0: 196,
      f1: 392,
      at: 0,
      dur: 0.9,
      peak: 0.085,
      attack: 0.42,
    },
    {
      kind: 'tone',
      type: 'sine',
      f0: 392,
      f1: 784,
      at: 0.12,
      dur: 0.72,
      peak: 0.03,
      attack: 0.3,
    },
    {
      kind: 'noise',
      at: 0,
      dur: 0.88,
      peak: 0.09,
      type: 'bandpass',
      f0: 260,
      f1: 1800,
      q: 0.85,
      attack: 0.45,
    },
  ],
  whoosh: [
    {
      kind: 'noise',
      at: 0,
      dur: 0.22,
      peak: 0.3,
      type: 'bandpass',
      f0: 420,
      f1: 2600,
      q: 0.9,
      attack: 0.06,
    },
    {
      kind: 'noise',
      at: 0.11,
      dur: 0.24,
      peak: 0.24,
      type: 'bandpass',
      f0: 2600,
      f1: 520,
      q: 0.9,
      attack: 0.025,
    },
  ],
  lock: [
    {
      kind: 'tone',
      type: 'triangle',
      f0: 240,
      f1: 180,
      at: 0,
      dur: 0.11,
      peak: 0.085,
      attack: 0.004,
    },
    { kind: 'tone', type: 'sine', f0: 640, f1: 520, at: 0, dur: 0.09, peak: 0.045, attack: 0.003 },
    {
      kind: 'noise',
      at: 0,
      dur: 0.05,
      peak: 0.07,
      type: 'bandpass',
      f0: 2100,
      q: 2,
      attack: 0.002,
    },
  ],
  hit: [
    { kind: 'tone', type: 'sine', f0: 240, f1: 92, at: 0, dur: 0.22, peak: 0.19, attack: 0.003 },
    {
      kind: 'tone',
      type: 'triangle',
      f0: 150,
      f1: 86,
      at: 0,
      dur: 0.2,
      peak: 0.07,
      attack: 0.004,
    },
    {
      kind: 'noise',
      at: 0,
      dur: 0.12,
      peak: 0.1,
      type: 'bandpass',
      f0: 1500,
      f1: 480,
      q: 0.9,
      attack: 0.002,
    },
  ],
  impact: [
    { kind: 'tone', type: 'sine', f0: 150, f1: 54, at: 0, dur: 0.62, peak: 0.19, attack: 0.003 },
    {
      kind: 'tone',
      type: 'triangle',
      f0: 220,
      f1: 104,
      at: 0,
      dur: 0.5,
      peak: 0.07,
      attack: 0.004,
    },
    {
      kind: 'noise',
      at: 0,
      dur: 0.55,
      peak: 0.14,
      type: 'lowpass',
      f0: 3400,
      f1: 180,
      q: 0.6,
      attack: 0.004,
    },
    {
      kind: 'noise',
      at: 0,
      dur: 0.06,
      peak: 0.05,
      type: 'highpass',
      f0: 2400,
      q: 0.7,
      attack: 0.001,
    },
  ],
  tick: [
    {
      kind: 'tone',
      type: 'sine',
      f0: 1720,
      f1: 1500,
      at: 0,
      dur: 0.045,
      peak: 0.032,
      attack: 0.002,
    },
    {
      kind: 'noise',
      at: 0,
      dur: 0.028,
      peak: 0.025,
      type: 'bandpass',
      f0: 3000,
      q: 2,
      attack: 0.001,
    },
  ],
  title: [
    {
      kind: 'tone',
      type: 'triangle',
      f0: 164,
      f1: 110,
      at: 0,
      dur: 0.32,
      peak: 0.08,
      attack: 0.004,
    },
    { kind: 'tone', type: 'sine', f0: 110, f1: 78, at: 0, dur: 0.48, peak: 0.11, attack: 0.006 },
    { kind: 'tone', type: 'sine', f0: 660, f1: 659, at: 0, dur: 0.5, peak: 0.028, attack: 0.03 },
    {
      kind: 'noise',
      at: 0,
      dur: 0.14,
      peak: 0.055,
      type: 'bandpass',
      f0: 1100,
      f1: 520,
      q: 0.8,
      attack: 0.004,
    },
  ],
  resolve: [
    { kind: 'tone', type: 'sine', f0: 392, at: 0, dur: 0.85, peak: 0.045, attack: 0.03 },
    { kind: 'tone', type: 'sine', f0: 587.33, at: 0.05, dur: 0.8, peak: 0.04, attack: 0.03 },
    { kind: 'tone', type: 'triangle', f0: 784, at: 0.1, dur: 0.7, peak: 0.015, attack: 0.04 },
  ],
};

export const CUE_RECIPES: Record<CutsceneCueId, CueRecipe> = Object.fromEntries(
  CUE_IDS.map((id) => {
    const layers = CUE_LAYERS[id];
    const duration = Math.max(...layers.map((layer) => layer.at + layer.dur));
    const peak = layers.reduce((sum, layer) => sum + layer.peak, 0);
    return [
      id,
      { duration: Math.round(duration * 1000) / 1000, peak: Math.round(peak * 1000) / 1000 },
    ];
  })
) as Record<CutsceneCueId, CueRecipe>;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBuffers.get(ctx);
  if (cached) return cached;
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.9));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0x9e3779b9;
  for (let i = 0; i < length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

function envelopeGain(
  ctx: BaseAudioContext,
  destination: AudioNode,
  start: number,
  dur: number,
  peak: number,
  attack: number
): GainNode {
  const gain = ctx.createGain();
  const safePeak = Math.max(0.0002, peak);
  const attackEnd = Math.min(start + dur * 0.92, start + Math.max(0.002, attack));
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(safePeak, Math.max(start + 0.001, attackEnd));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  gain.connect(destination);
  return gain;
}

function scheduleTone(
  ctx: BaseAudioContext,
  destination: AudioNode,
  base: number,
  spec: ToneSpec
): AudioScheduledSourceNode {
  const start = base + spec.at;
  const osc = ctx.createOscillator();
  osc.type = spec.type;
  osc.frequency.setValueAtTime(Math.max(1, spec.f0), start);
  if (spec.f1 !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, spec.f1), start + spec.dur);
  }
  const gain = envelopeGain(ctx, destination, start, spec.dur, spec.peak, spec.attack ?? 0.008);
  osc.connect(gain);
  osc.start(start);
  osc.stop(start + spec.dur + 0.03);
  return osc;
}

function scheduleNoise(
  ctx: BaseAudioContext,
  destination: AudioNode,
  base: number,
  spec: NoiseSpec
): AudioScheduledSourceNode {
  const start = base + spec.at;
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = spec.type;
  filter.Q.value = spec.q ?? 0.8;
  filter.frequency.setValueAtTime(Math.max(20, spec.f0), start);
  if (spec.f1 !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, spec.f1), start + spec.dur);
  }
  const gain = envelopeGain(ctx, destination, start, spec.dur, spec.peak, spec.attack ?? 0.005);
  source.connect(filter);
  filter.connect(gain);
  source.start(start);
  source.stop(start + spec.dur + 0.02);
  return source;
}

/**
 * Schedule one synthesized cue on a Web Audio context.
 * `level` is the final master level (0..1) already combined with settings.
 */
export function scheduleCue(
  cue: CutsceneCueId,
  ctx: BaseAudioContext,
  destination: AudioNode,
  level: number,
  when = ctx.currentTime
): void {
  const l = Math.max(0, level);
  if (l <= 0) return;
  const layers = CUE_LAYERS[cue];
  if (!layers) return;

  const out = ctx.createGain();
  out.gain.value = l;
  out.connect(destination);

  let lastSource: AudioScheduledSourceNode | null = null;
  let lastEnd = -1;
  for (const layer of layers) {
    const source =
      layer.kind === 'tone'
        ? scheduleTone(ctx, out, when, layer)
        : scheduleNoise(ctx, out, when, layer);
    const end = when + layer.at + layer.dur;
    if (end >= lastEnd) {
      lastEnd = end;
      lastSource = source;
    }
  }

  // Release the cue's output node once its final source stops so repeated
  // transitions do not leave idle gains wired to the destination.
  if (lastSource) {
    const source = lastSource;
    source.onended = () => {
      try {
        out.disconnect();
      } catch {
        // Context already closed.
      }
    };
  }
}
