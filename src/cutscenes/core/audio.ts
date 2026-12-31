import { prefersReducedMotion } from '../utils';

/** Every sound-ready cue a cutscene can fire. Scenes never touch audio APIs directly. */
export type CutsceneCueId =
  'charge' | 'whoosh' | 'lock' | 'hit' | 'impact' | 'tick' | 'title' | 'resolve';

export interface CutsceneAudioSettings {
  muted: boolean;
  volume: number;
}

/** A clip that can be swapped in later: a decoded buffer or a URL. */
export type CutsceneAudioClip =
  { buffer: AudioBuffer; gain?: number } | { url: string; gain?: number };

const STORAGE_KEY = 'jjk-cutscene-audio';
const DEFAULT_SETTINGS: CutsceneAudioSettings = { muted: false, volume: 0.6 };
/** Global headroom: even at 100% on the slider, output stays quiet and phone-safe. */
const MASTER_GAIN = 0.8;

// Every cue has a built-in synthesized recipe (core/synth.ts). Registering an
// override here swaps that cue for a recorded clip later.
const clips = new Map<CutsceneCueId, CutsceneAudioClip>();
const listeners = new Set<() => void>();
let audioCtx: AudioContext | null = null;

type SynthModule = typeof import('./synth');
let synthPromise: Promise<SynthModule> | null = null;

/** Lazy-load the synth chunk so it never blocks first paint or the main bundle. */
function loadSynth(): Promise<SynthModule> {
  if (!synthPromise) {
    synthPromise = import('./synth').catch((error) => {
      synthPromise = null;
      throw error;
    });
  }
  return synthPromise;
}

function readStoredSettings(): CutsceneAudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<CutsceneAudioSettings>;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.min(1, Math.max(0, parsed.volume))
          : DEFAULT_SETTINGS.volume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

let settings: CutsceneAudioSettings = readStoredSettings();

function notify() {
  for (const listener of listeners) listener();
}

export function getCutsceneAudioSettings(): CutsceneAudioSettings {
  return settings;
}

/** True when the user muted cues or reduced motion is on. */
export function isCutsceneAudioMuted(): boolean {
  return settings.muted || prefersReducedMotion();
}

export function setCutsceneAudioSettings(
  patch: Partial<CutsceneAudioSettings>
): CutsceneAudioSettings {
  settings = {
    muted: patch.muted ?? settings.muted,
    volume: Math.min(1, Math.max(0, patch.volume ?? settings.volume)),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Private mode or blocked storage: keep the in-memory setting.
  }
  notify();
  return settings;
}

export function subscribeCutsceneAudioSettings(listener: () => void): () => void {
  listeners.add(listener);
  const mq =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  const onChange = () => listener();
  mq?.addEventListener?.('change', onChange);
  return () => {
    listeners.delete(listener);
    mq?.removeEventListener?.('change', onChange);
  };
}

/** Swap in a recorded clip for a cue. Without this, the synthesized cue plays. */
export function registerCutsceneAudioClip(cue: CutsceneCueId, clip: CutsceneAudioClip): void {
  clips.set(cue, clip);
}

/** Remove an override so the built-in synthesized cue plays again. */
export function unregisterCutsceneAudioClip(cue: CutsceneCueId): void {
  clips.delete(cue);
}

function ensureContext(): AudioContext | null {
  if (audioCtx) {
    if (audioCtx.state === 'closed') audioCtx = null;
    else return audioCtx;
  }
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
  } catch {
    // Some browsers (or locked-down WebViews) throw when audio is unavailable.
    // Sound is optional, so the cutscene must keep working without it.
    audioCtx = null;
  }
  return audioCtx;
}

function resumeContext(ctx: AudioContext): void {
  if (ctx.state !== 'suspended') return;
  try {
    void ctx.resume().catch(() => {});
  } catch {
    // Ignore browsers that reject resume outside a user gesture.
  }
}

/** Call from a click/tap handler so later cues can play on browsers with autoplay limits. */
export function primeCutsceneAudio(): void {
  if (isCutsceneAudioMuted()) return;
  const ctx = ensureContext();
  if (ctx) resumeContext(ctx);
  // Warm the lazy synth chunk while we have the gesture.
  void loadSynth().catch(() => {});
}

export interface PlayCueOptions {
  /** Extra gain multiplier for this cue (default 1). */
  volume?: number;
}

/**
 * Fire a cue. Returns true when a clip or synthesized cue was triggered and
 * false when the cue is muted, reduced motion is on, or Web Audio is missing.
 */
export function playCutsceneCue(cue: CutsceneCueId, options: PlayCueOptions = {}): boolean {
  if (isCutsceneAudioMuted()) return false;
  const clip = clips.get(cue);
  const gain = Math.min(
    2,
    Math.max(0, (options.volume ?? 1) * (clip?.gain ?? 1) * settings.volume * MASTER_GAIN)
  );
  if (gain <= 0) return false;

  const ctx = ensureContext();
  if (!ctx) return false;
  resumeContext(ctx);

  if (clip) {
    try {
      if ('buffer' in clip) {
        const source = ctx.createBufferSource();
        source.buffer = clip.buffer;
        const node = ctx.createGain();
        node.gain.value = gain;
        source.connect(node);
        node.connect(ctx.destination);
        source.start();
        return true;
      }
      const el = new Audio(clip.url);
      el.volume = Math.min(1, gain);
      void el.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  // Built-in synthesized cue. Schedule once the small synth chunk resolves; if
  // it is already primed this happens in the same microtask turn.
  void loadSynth()
    .then(({ scheduleCue }) => {
      if (isCutsceneAudioMuted() || ctx.state === 'closed') return;
      try {
        scheduleCue(cue, ctx, ctx.destination, gain);
      } catch {
        // A cue must never break the cutscene or the match.
      }
    })
    .catch(() => {});
  return true;
}

// Browsers only unlock audio inside a user gesture. Prime on the first gesture
// after this module loads so cues can play even when a transition starts async.
if (typeof window !== 'undefined') {
  const unlock = () => primeCutsceneAudio();
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
}
