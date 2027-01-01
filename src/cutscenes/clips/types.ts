import type { CutsceneCueId } from '../core/audio';

/** Clip files shipped in public/cutscene-clips/ (see docs/CUTSCENE-CLIPS.md). */
export type ClashClipFile =
  | '01_duel_clash_start.mp4'
  | '02_duel_red_slash.mp4'
  | '03_duel_street.mp4'
  | '04_duel_impact_flash.mp4'
  | '05_duel_purple.mp4'
  | '06_domain_clash_mono.mp4';

/** How the player cuts into a shot. The first shot ignores this. */
export type CutStyle = 'hard' | 'white-flash' | 'black';

export type TitleStyle = 'slam' | 'ink' | 'brush' | 'vertical' | 'tag' | 'band' | 'name';
export type TitlePos = 'center' | 'left' | 'right' | 'top' | 'bottom' | 'mid-left' | 'mid-right';
export type TitleColor = 'white' | 'red' | 'blue' | 'purple' | 'crimson' | 'gold';
export type TitleSize = 'sm' | 'md' | 'lg' | 'xl' | 'giant';

/** Camera plan for one shot. Values are applied with CSS transforms on the video stage. */
export interface CameraPlan {
  /** Slow push-in: extra scale added across the shot (0.08 = 1.00 to 1.08). */
  push?: number;
  /** Pan travel in viewport %, start -> end. `scale` keeps the frame edges covered. */
  pan?: { from: [number, number]; to: [number, number]; scale?: number };
  /** Shake bursts on hits. `at` is timeline seconds from the start of this shot. */
  shake?: { at: number; strength: number; duration?: number }[];
}

export type EffectKind = 'impact-flash' | 'speed-lines' | 'red-streaks' | 'black-streaks';

export interface ShotEffect {
  kind: EffectKind;
  /** Timeline seconds from the start of this shot. */
  at: number;
  /** Defaults depend on the kind (0.3 s flash, 0.9 s streaks, 1.0 s speed lines). */
  duration?: number;
  /** 0..1 peak strength. */
  strength?: number;
  /** CSS colour for impact flashes, RGB triplet ("255,255,255") for speed lines. */
  color?: string;
  /** Speed lines only: radial burst or horizontal rush. */
  style?: 'radial' | 'horiz';
}

export interface TitleCard {
  /** Timeline seconds from the start of this shot. May run past the shot end. */
  at: number;
  duration: number;
  text: string;
  sub?: string;
  style: TitleStyle;
  pos: TitlePos;
  size: TitleSize;
  color: TitleColor;
  rot?: number;
}

export interface ShotCue {
  /** Timeline seconds from the start of this shot. */
  at: number;
  cue: CutsceneCueId;
}

/**
 * Soft blurred + darkened ellipse (masked inside a rectangle of the 16:9 frame)
 * used to hide real-world branding without a hard censored box.
 */
export interface BlurPatch {
  /** Rectangle in frame fractions: left, top, width, height. May overhang the frame edge. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Source clip seconds; omit to keep the patch for the whole shot. */
  from?: number;
  to?: number;
  /** 0..1 strength scale (default 1). */
  strength?: number;
}

export type ClipGrade = 'warm';

export interface ClipShot {
  /** Stable id, also exposed as data-clash-clip-shot while the shot plays. */
  id: string;
  /** Duel beat name ("clash start", "red slash counter", ...). */
  beat: string;
  /** Clip file name inside /cutscene-clips/. */
  clip: ClashClipFile;
  /** Source in point in seconds. */
  in: number;
  /** Source out point in seconds. */
  out: number;
  /** Playback rate (1 = normal, < 1 = slow motion). Default 1. */
  speed?: number;
  /** Cut style into this shot. Ignored for the first shot. */
  cut?: CutStyle;
  /** Extra hold (seconds) on a black cut before the black lifts. */
  cutHold?: number;
  /** Centre-zoom applied to the video layer (1 = none; used to crop residual baked bars). */
  zoom?: number;
  /** Player-side colour grade (warm = amber tint, higher saturation, deeper contrast). */
  grade?: ClipGrade;
  /** Branding-masking ellipses, placed in source-clip coordinates. */
  blurPatch?: BlurPatch[];
  camera?: CameraPlan;
  /** Base full-shot overlays. Default: both grain and vignette. */
  overlays?: ('grain' | 'vignette')[];
  effects?: ShotEffect[];
  titles?: TitleCard[];
  /** Audio cue fired when the shot starts (same as cues: [{ at: 0, cue }]). */
  cue?: CutsceneCueId;
  cues?: ShotCue[];
}
