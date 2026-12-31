// Choreography timeline for the Gojo vs Sukuna clash duel (round 3, 37.2 s).
// Everything is evaluated as a pure function of time T so the duel can be
// seeked, paused and replayed deterministically.

export const DURATION = 37.2;

export type Ease = 'lin' | 'in' | 'out' | 'inout';

export interface Beat {
  id: string;
  t: number;
  label: string;
}

export const BEATS: Beat[] = [
  { id: 'faceoff', t: 0.0, label: 'Face-off' },
  { id: 'blue', t: 2.4, label: 'Limitless Blue' },
  { id: 'slash', t: 4.7, label: 'Dismantle slash' },
  { id: 'brawl', t: 7.3, label: 'Hand-to-hand' },
  { id: 'lock', t: 10.7, label: 'Clash lock' },
  { id: 'taunt', t: 12.5, label: 'Sukuna taunt' },
  { id: 'barrage', t: 14.0, label: 'Dismantle barrage' },
  { id: 'red', t: 16.35, label: 'Reversal Red' },
  { id: 'domain', t: 19.8, label: 'Domain Expansion' },
  { id: 'exchange', t: 26.6, label: 'Final exchange' },
  { id: 'purple', t: 29.3, label: 'Hollow Purple' },
  { id: 'finish', t: 31.4, label: 'Final blow' },
];

// Single source for event times shared by arena.ts, camera.ts, fxEvents.ts, overlay.ts
// and duel.ts: barrier hits, Domain rise/sink, blast mood windows and impact beats.
export const EVENTS = {
  // Domain: cast, cut, interior showcase and hand-back to the street
  domainCast: 19.8,
  domainGrade: [19.8, 20.7] as [number, number],
  domainGradeOut: [26.25, 26.75] as [number, number],
  domainCut: 20.62,
  domainTunnelEnd: 22.16, // shot 30 starts at 22.15 looking at the shrine; rib tunnel is behind the camera
  domainStreetHide: [20.61, 23.2] as [number, number],
  domainHeroEnd: 23.2,
  domainStreetBack: 26.3,
  shrineRise: [19.86, 20.65] as [number, number],
  shrineShatter: [26.25, 26.75] as [number, number],
  shrineEnd: 26.9,
  shrinePos: [-9.6, -14, -3.4] as [number, number, number],
  interiorRise: [20.45, 21.5] as [number, number],
  interiorIn: [20.55, 21.45] as [number, number],
  interiorSink: [26.25, 26.65] as [number, number],
  interiorEnd: 26.3,
  // Round 7: first frame where the skulls show during Gojo's rise (after the barrier); before
  // this the camera only sees water/ripples, the sun halo and the red backdrop.
  skullRiseStart: 24.9,
  barrierOn: [23.04, 23.2] as [number, number],
  barrierOff: [24.4, 24.52] as [number, number],
  barrierHits: [23.26, 23.42, 23.58, 23.72, 23.86, 24.0, 24.14, 24.26],
  barrierBreak: 24.42,
  barrierBreak2: 24.46,
  barrierBlack: 24.58,
  // Domain camera shot boundaries (hero close-up, barrier, Gojo rises, shatter)
  shots: {
    heroEnd: 23.2,
    barrierEnd: 24.46,
    escapeEnd: 25.3,
    riseEnd: 26.3,
    shatterEnd: 26.75,
  },
  // Street moods and street-level beats
  cutCar: 5.06,
  redGlow: [17.6, 17.8, 18.1, 19.0] as [number, number, number, number],
  redMood: [17.6, 17.8, 18.0, 18.8] as [number, number, number, number],
  purpleGlow: [30.36, 30.7, 31.0, 32.1] as [number, number, number, number],
  purpleMood: [30.38, 30.72, 31.2, 32.3] as [number, number, number, number],
  blueFinal: [33.7, 33.9, 34.0, 34.7] as [number, number, number, number],
  purpleLaunch: 30.36,
  purpleHit: 30.74,
  // Brawl: Sukuna catches Gojo's kick with the two extra arms and hurls him
  kickStart: 9.06,
  catchReachIn: 9.14,
  catchReachHit: 9.4,
  throwCatch: 9.46, // kick stops here: extra arms clamp, hold begins
  catchClampIn: 9.42,
  catchClampHit: 9.52,
  catchHoldEnd: 9.78, // held kick until here
  catchClampOut: 9.94,
  catchRetractEnd: 10.02,
  throwRelease: 9.86,
  throwLand: 10.12,
  lockContact: 11.0,
  lockBreak: 11.98,
  lockEnd: 12.2,
  finalHot: [33.4, 34.5] as [number, number],
} as const;

export function beatT(id: string): number {
  return BEATS.find((b) => b.id === id)?.t ?? 0;
}

export interface RootKey {
  t: number;
  x: number;
  y?: number;
  z: number;
  yaw?: number;
  ease?: Ease;
}

export interface ClipSeg {
  t: number;
  clip: string;
  speed?: number;
  loop?: boolean;
  from?: number;
}

export interface PoseSeg {
  t0: number;
  t1: number;
  bone: string;
  e: [number, number, number];
  in?: number;
  out?: number;
}

// IK arm targets in world space (used for the clash lock). While a window is
// active the wrist is pinned to `target` (plus a deterministic strain/tremble),
// with the elbow pulled toward `pole`, so contact holds whatever the roots do.
export interface IkArm {
  arm: 'left' | 'right';
  target: [number, number, number];
  pole: [number, number, number];
}
export interface IkSeg {
  t0: number;
  t1: number;
  in?: number;
  out?: number;
  tremble?: number;
  push?: number; // slow sideways strain, metres
  arms: IkArm[];
}

// Sukuna's extra prop arms (parented to the spine by actors.ts). Windows are
// disjoint; weight ramps in/out with `in`/`out`, then the pose blends between
// a low brace (raise 0) and wide, raised arms (raise 1). `swing` adds a rapid
// flurry motion for the barrage / final lunge.
export interface ArmsKey {
  t0: number;
  t1: number;
  raise: number;
  spread: number;
  swing?: number;
  in?: number;
  out?: number;
  reach?: boolean; // top pair reaches forward and clamps the caught kick (round 15b)
}

const HALF_PI = Math.PI / 2;

export const GOJO_YAW = -HALF_PI; // faces -X
export const SUKUNA_YAW = HALF_PI; // faces +X

// ---------------------------------------------------------------- root motion
export const GOJO_ROOT: RootKey[] = [
  { t: 0.0, x: 2.7, z: 0.2, yaw: GOJO_YAW },
  { t: 2.4, x: 2.7, z: 0.2 },
  // Limitless Blue charge -> rush -> palm whiff
  { t: 3.25, x: 2.7, z: 0.2 },
  { t: 3.44, x: 1.95, y: 0.14, z: 0.2, ease: 'in' },
  { t: 3.72, x: -0.25, y: 0.06, z: 0.2, ease: 'out' },
  { t: 3.84, x: -0.5, y: 0, z: 0.2, ease: 'out' },
  { t: 4.2, x: -0.5, z: 0.2 },
  { t: 4.48, x: -0.28, z: 0.26, ease: 'inout' },
  // Dismantle slashes: dodge, jump, land, roll, run back in
  { t: 4.82, x: -0.28, z: 0.26 },
  { t: 5.12, x: 0.9, z: 0.32, ease: 'out' },
  { t: 5.43, x: 0.9, z: 0.32 },
  { t: 5.6, x: 1.08, y: 0.82, z: 0.34, ease: 'out' },
  { t: 5.76, x: 1.3, y: 0.74, z: 0.34, ease: 'lin' },
  { t: 5.92, x: 1.46, y: 0, z: 0.34, ease: 'in' },
  { t: 6.05, x: 1.46, z: 0.34 },
  { t: 6.44, x: 2.2, z: 1.0, ease: 'inout' },
  { t: 6.53, x: 2.2, z: 1.0 },
  { t: 7.25, x: 1.05, z: 0.22, ease: 'inout' },
  // Hand-to-hand brawl (tightened spacing so every strike lands in range)
  { t: 7.3, x: 1.05, z: 0.22 },
  { t: 7.52, x: 0.1, z: 0.14, ease: 'out' },
  { t: 7.6, x: 0.1, z: 0.14 },
  { t: 7.82, x: -0.22, z: 0.12, ease: 'out' },
  { t: 7.92, x: -0.22, z: 0.12 },
  { t: 8.14, x: 0.68, z: 0.2, ease: 'out' },
  { t: 8.36, x: 0.68, z: 0.2 },
  { t: 8.56, x: 0.2, z: 0.12, ease: 'in' },
  { t: 8.92, x: 0.2, z: 0.12 },
  { t: 9.0, x: 0.2, z: 0.12 },
  // Kick run-in: steps in and fires the kick; its apex lands on the catch
  { t: 9.06, x: 0.14, z: 0.11 },
  { t: 9.24, x: -0.1, z: 0.1, ease: 'out' },
  { t: 9.4, x: -0.29, z: 0.12, ease: 'out' },
  // Sukuna catches the kick; Gojo hangs in the clamp for the hold, then is yanked and hurled.
  // Roots stay 1.34 m apart so the fully extended kick (foot ≈ root − 0.81) hangs in the open
  // space between them instead of passing through Sukuna, and the extra arms reach the shin.
  { t: EVENTS.throwCatch, x: -0.32, z: 0.12 },
  { t: 9.54, x: -0.33, z: 0.12, ease: 'out' },
  { t: 9.66, x: -0.31, z: 0.12, ease: 'inout' },
  { t: EVENTS.catchHoldEnd, x: -0.32, z: 0.12 },
  // raised arc: clears Sukuna's head and the prop arms instead of passing through them
  { t: EVENTS.throwRelease, x: -0.22, y: 0.55, z: 0.14, ease: 'out' },
  { t: 9.97, x: 0.36, y: 0.66, z: 0.24, ease: 'lin' },
  { t: EVENTS.throwLand, x: 1.4, y: 0, z: 0.2, ease: 'in' },
  { t: 10.7, x: 1.38, z: 0.2 },
  // Clash lock: both rush to the middle and stop a full arm's length apart (roots at ±0.40 m,
  // hips dropped 5 cm); forearms meet and grip in the middle with clear space between them,
  // hold, then break apart
  { t: 10.84, x: 0.92, z: 0.24, ease: 'out' },
  { t: EVENTS.lockContact, x: 0.42, y: -0.05, z: 0.235, ease: 'out' },
  { t: 11.04, x: 0.4, y: -0.05, z: 0.23 },
  { t: 11.3, x: 0.41, y: -0.05, z: 0.225, ease: 'inout' },
  { t: 11.6, x: 0.392, y: -0.05, z: 0.23, ease: 'inout' },
  { t: 11.88, x: 0.4, y: -0.05, z: 0.225 },
  { t: EVENTS.lockBreak, x: 0.52, z: 0.225, ease: 'out' },
  { t: EVENTS.lockEnd, x: 1.6, z: 0.2, ease: 'out' },
  // Taunt: Gojo holds his ground, tenses
  { t: 12.5, x: 1.62, z: 0.2 },
  { t: 13.2, x: 1.55, z: 0.2, ease: 'inout' },
  { t: 14.0, x: 1.55, z: 0.2 },
  // Dismantle barrage: chased across the street, jumps and blocks
  { t: 14.1, x: 1.45, z: 0.2, ease: 'inout' },
  { t: 14.65, x: 1.45, z: 0.2 },
  { t: 15.02, x: 2.3, z: 0.3, ease: 'out' },
  { t: 15.06, x: 2.3, z: 0.3 },
  { t: 15.46, x: 2.52, z: 0.95, ease: 'inout' },
  { t: 15.52, x: 2.52, z: 0.95 },
  { t: 15.68, x: 2.52, y: 0.78, z: 0.9, ease: 'out' },
  { t: 15.82, x: 2.46, y: 0.42, z: 0.88, ease: 'lin' },
  { t: 15.94, x: 2.34, y: 0, z: 0.84, ease: 'in' },
  { t: 16.2, x: 2.34, z: 0.84 },
  { t: 16.28, x: 2.05, z: 0.8, ease: 'out' },
  // Red charge & blast
  { t: 17.0, x: 2.0, z: 0.8 },
  { t: 17.54, x: 2.0, z: 0.8 },
  { t: 17.76, x: 1.58, z: 0.7, ease: 'out' },
  { t: 18.3, x: 1.58, z: 0.7 },
  { t: 18.9, x: 1.5, z: 0.62, ease: 'inout' },
  { t: 19.8, x: 1.42, z: 0.55 },
  // Domain: holds his ground, barrier, cut, knocked back, rises
  { t: 22.95, x: 1.42, z: 0.55 },
  { t: 23.25, x: 1.4, z: 0.57, ease: 'inout' },
  { t: 24.4, x: 1.4, z: 0.57 },
  { t: 24.62, x: 1.72, z: 0.6, ease: 'out' },
  { t: 25.1, x: 1.72, z: 0.6 },
  { t: 25.55, x: 1.55, z: 0.5, ease: 'inout' },
  { t: 26.3, x: 1.5, z: 0.48 },
  // Final exchange: steps in, weaves the four-arm flurry, dashes in with a palm
  { t: 26.95, x: 0.86, z: 0.26, ease: 'inout' },
  { t: 27.7, x: 0.86, z: 0.26 },
  { t: 27.9, x: 1.28, z: 0.5, ease: 'out' },
  { t: 28.08, x: 1.28, z: 0.5 },
  { t: 28.22, x: 0.84, z: 0.04, ease: 'inout' },
  { t: 28.34, x: 0.84, z: 0.04 },
  { t: 28.46, x: 0.56, z: 0.22, ease: 'out' },
  { t: 28.56, x: 0.56, z: 0.22 },
  { t: 28.86, x: 0.98, z: 0.3, ease: 'out' },
  { t: 29.3, x: 1.0, z: 0.3 },
  // Hollow Purple
  { t: 30.2, x: 1.0, z: 0.3 },
  { t: 30.36, x: 0.74, z: 0.32, ease: 'out' },
  { t: 31.4, x: 0.74, z: 0.32 },
  // Final blow: cut to Gojo already standing over Sukuna, raises a hand, palm strike
  { t: 31.4, x: 0.74, z: 0.32 },
  { t: 32.05, x: 0.74, z: 0.32 },
  { t: 32.06, x: -4.38, z: 0.1 },
  { t: 33.62, x: -4.38, z: 0.1 },
  { t: 33.86, x: -4.5, z: 0.08, ease: 'out' },
  { t: 34.4, x: -4.42, z: 0.1, ease: 'inout' },
  { t: DURATION + 0.2, x: -4.42, z: 0.1 },
];

export const SUKUNA_ROOT: RootKey[] = [
  { t: 0.0, x: -2.7, z: -0.1, yaw: SUKUNA_YAW },
  { t: 2.4, x: -2.7, z: -0.1 },
  // Blue rush: hops back from Gojo's palm
  { t: 3.62, x: -2.7, z: -0.1 },
  { t: 3.9, x: -3.6, z: -0.32, ease: 'out' },
  { t: 4.65, x: -3.6, z: -0.32 },
  // Opening slashes
  { t: 4.7, x: -3.25, z: -0.22, ease: 'inout' },
  { t: 5.0, x: -3.25, z: -0.22 },
  { t: 5.2, x: -2.65, z: -0.12, ease: 'inout' },
  { t: 5.8, x: -2.65, z: -0.12 },
  { t: 5.95, x: -2.15, z: -0.05, ease: 'inout' },
  { t: 6.45, x: -2.15, z: -0.05 },
  { t: 6.6, x: -2.15, z: -0.05 },
  // Brawl (steps in to meet every strike)
  { t: 7.26, x: -1.05, z: 0.14, ease: 'inout' },
  { t: 7.3, x: -1.05, z: 0.14 },
  { t: 7.64, x: -0.98, z: 0.14 },
  { t: 7.86, x: -0.74, z: 0.1, ease: 'out' },
  { t: 7.9, x: -0.74, z: 0.1 },
  { t: 8.2, x: -0.32, z: 0.12, ease: 'in' },
  { t: 8.34, x: -0.36, z: 0.12 },
  { t: 8.48, x: -0.24, z: 0.12, ease: 'out' },
  { t: 8.8, x: -1.3, y: 0.1, z: 0.05, ease: 'out' },
  { t: 8.94, x: -1.56, y: 0, z: 0.0, ease: 'in' },
  { t: 9.1, x: -1.6, z: 0.0 },
  // Catches Gojo's kick with the extra arms, absorbs it, then yanks him in and hurls him away
  { t: 9.28, x: -1.62, z: 0.04, ease: 'inout' },
  { t: 9.42, x: -1.6, z: 0.06, ease: 'out' },
  { t: EVENTS.throwCatch, x: -1.66, z: 0.06, ease: 'out' },
  { t: 9.56, x: -1.68, z: 0.055, ease: 'out' },
  { t: 9.7, x: -1.64, z: 0.06, ease: 'inout' },
  { t: EVENTS.catchHoldEnd, x: -1.66, z: 0.06 },
  { t: EVENTS.throwRelease, x: -1.56, z: 0.06, ease: 'out' },
  { t: 9.98, x: -1.46, z: 0.04, ease: 'inout' },
  { t: EVENTS.throwLand, x: -1.56, z: 0.03, ease: 'inout' },
  { t: 10.3, x: -1.72, z: 0.0, ease: 'inout' },
  { t: 10.7, x: -1.72, z: 0.0 },
  // Clash lock (mirror: roots at −0.40 m, hips drop 5 cm, same hold and break timing)
  { t: 10.84, x: -1.15, z: 0.12, ease: 'out' },
  { t: EVENTS.lockContact, x: -0.42, y: -0.05, z: 0.19, ease: 'out' },
  { t: 11.04, x: -0.4, y: -0.05, z: 0.2 },
  { t: 11.3, x: -0.41, y: -0.05, z: 0.19, ease: 'inout' },
  { t: 11.6, x: -0.392, y: -0.05, z: 0.2, ease: 'inout' },
  { t: 11.88, x: -0.4, y: -0.05, z: 0.19 },
  { t: EVENTS.lockBreak, x: -0.52, z: 0.19, ease: 'out' },
  { t: EVENTS.lockEnd, x: -2.3, z: 0.02, ease: 'out' },
  // Taunt: saunters in, spreads all four arms
  { t: 12.5, x: -2.2, z: 0.02 },
  { t: 13.2, x: -1.95, z: 0.02, ease: 'inout' },
  { t: 13.55, x: -1.95, z: 0.02 },
  { t: 14.0, x: -2.1, z: 0.0, ease: 'inout' },
  // Dismantle barrage: leaps and hovers
  { t: 14.16, x: -2.78, y: 0.52, z: -0.2, ease: 'out' },
  { t: 14.4, x: -2.92, y: 0.95, z: -0.32, ease: 'out' },
  { t: 16.3, x: -2.92, y: 0.95, z: -0.32 },
  { t: 16.75, x: -2.72, y: 0, z: -0.2, ease: 'in' },
  { t: 17.66, x: -2.72, z: -0.2 },
  // Red blast: blown across the street into a car
  { t: 17.9, x: -4.25, y: 0.65, z: -0.42, ease: 'out' },
  { t: 18.12, x: -5.05, y: 0.3, z: -0.5, ease: 'lin' },
  { t: 18.32, x: -5.35, y: 0, z: -0.52, ease: 'in' },
  { t: 19.7, x: -5.35, z: -0.52 },
  { t: 19.8, x: -5.25, z: -0.5 },
  // Domain: casts on the street, then dashes back to the shrine steps as the domain cuts in.
  // Animated the whole way: no teleport at the cut, and he walks back out behind the
  // camera during Gojo's close-up instead of popping back.
  { t: EVENTS.domainCast, x: -5.25, z: -0.5 },
  { t: 20.4, x: -5.25, z: -0.5 },
  { t: 21.06, x: -8.6, z: 2.0, ease: 'inout' },
  { t: 25.08, x: -8.6, z: 2.0 },
  { t: 26.28, x: -5.25, z: -0.5, ease: 'inout' },
  { t: 26.3, x: -5.25, z: -0.5 },
  // Final exchange: runs in to face Gojo under the tight profile shot
  { t: 26.95, x: -1.32, z: 0.02, ease: 'inout' },
  { t: 27.66, x: -1.32, z: 0.02 },
  { t: 27.9, x: -1.46, z: 0.04, ease: 'out' },
  { t: 28.12, x: -1.3, z: 0.02, ease: 'inout' },
  { t: 28.32, x: -1.16, z: 0.06, ease: 'inout' },
  { t: 28.5, x: -1.16, z: 0.06 },
  { t: 28.86, x: -2.45, z: -0.1, ease: 'out' },
  { t: 29.3, x: -2.5, z: -0.1 },
  // Hollow Purple: hit at 30.74, flung across the street
  { t: 30.74, x: -2.5, z: -0.1 },
  { t: 30.98, x: -4.0, y: 0.85, z: -0.36, ease: 'out' },
  { t: 31.2, x: -5.15, y: 0.3, z: -0.46, ease: 'lin' },
  { t: 31.42, x: -5.45, y: 0, z: -0.45, ease: 'in' },
  { t: 33.56, x: -5.45, z: -0.45 },
  // Last desperate lunge at Gojo, then the final blow sends him down
  { t: 33.8, x: -4.95, z: -0.2, ease: 'out' },
  { t: 33.86, x: -4.95, z: -0.2 },
  { t: 34.1, x: -5.3, y: 0.35, z: -0.3, ease: 'out' },
  { t: 34.42, x: -6.35, y: 0, z: -0.42, ease: 'in' },
  { t: DURATION + 0.2, x: -6.3, z: -0.42 },
];

// ----------------------------------------------------------------- clip tracks
export const GOJO_CLIPS: ClipSeg[] = [
  { t: 0.0, clip: 'fighting_idle', loop: true },
  { t: 2.4, clip: 'power_up', speed: 0.95, from: 0.08 },
  { t: 3.25, clip: 'run_anime', loop: true, speed: 1.35 },
  { t: 3.84, clip: 'two_hand_blast', speed: 1.0 },
  { t: 4.42, clip: 'fighting_idle', loop: true },
  { t: 4.83, clip: 'dodge_back', speed: 1.4 },
  { t: 5.44, clip: 'jump_start', speed: 1.15 },
  { t: 5.6, clip: 'jump_air', speed: 0.8, from: 0.55 },
  { t: 5.92, clip: 'jump_land', speed: 1.6 },
  { t: 6.05, clip: 'roll', speed: 1.0, from: 0.15 },
  { t: 6.48, clip: 'run_anime', loop: true, speed: 1.3 },
  { t: 7.3, clip: 'fighting_idle', loop: true },
  { t: 7.32, clip: 'punch_jab', speed: 1.25 },
  { t: 7.62, clip: 'punch_cross', speed: 1.25 },
  { t: 7.92, clip: 'defend', speed: 1.2 },
  { t: 8.4, clip: 'melee_hook', speed: 1.05 },
  { t: 8.92, clip: 'fighting_idle', loop: true },
  { t: 9.0, clip: 'run_anime', loop: true, speed: 1.4 },
  // Kick: clip apex (RightUpLeg 140° at local ~0.63) lands on the catch, then freezes there
  { t: EVENTS.kickStart, clip: 'kick_breach', speed: 1.75, from: 0.08 },
  { t: EVENTS.throwCatch, clip: 'kick_breach', speed: 0, from: 0.78 },
  { t: EVENTS.throwRelease, clip: 'hit_chest', speed: 1.3 },
  { t: 9.92, clip: 'hit_knockback', speed: 1.55 },
  { t: 10.14, clip: 'roll', speed: 1.8, from: 0.25 },
  // Clash lock
  { t: 10.62, clip: 'run_anime', loop: true, speed: 1.5 },
  { t: 10.96, clip: 'fighting_idle', loop: true },
  // Taunt: holds, then resets
  { t: 13.35, clip: 'fighting_idle', loop: true },
  // Dismantle barrage
  { t: 14.65, clip: 'dodge_back', speed: 1.3 },
  { t: 15.04, clip: 'jump_start', speed: 1.1 },
  { t: 15.3, clip: 'jump_air', speed: 0.8, from: 0.55 },
  { t: 15.66, clip: 'jump_air', speed: 0.7, from: 0.55 },
  { t: 15.9, clip: 'defend', speed: 1.25 },
  { t: 16.26, clip: 'power_up', speed: 0.72, from: 0.05 },
  { t: 17.32, clip: 'fighting_idle', loop: true },
  { t: 17.54, clip: 'two_hand_blast', speed: 1.15 },
  { t: 18.05, clip: 'fighting_idle', loop: true },
  // Domain: guard up, cut, knocked back, rises with a blue aura
  { t: 22.92, clip: 'defend', speed: 1.2 },
  { t: 23.82, clip: 'fighting_idle', loop: true },
  { t: 24.42, clip: 'hit_chest', speed: 1.2 },
  { t: 24.86, clip: 'fighting_idle', loop: true },
  { t: 25.36, clip: 'power_up', speed: 0.85, from: 0.05 },
  { t: 26.26, clip: 'fighting_idle', loop: true },
  // Final exchange
  { t: 26.34, clip: 'walk', loop: true, speed: 1.4 },
  { t: 26.95, clip: 'fighting_idle', loop: true },
  { t: 27.72, clip: 'strafe_left', loop: true, speed: 1.2 },
  { t: 28.32, clip: 'run_anime', loop: true, speed: 1.5 },
  { t: 28.44, clip: 'punch_cross', speed: 1.2 },
  { t: 28.86, clip: 'fighting_idle', loop: true },
  // Hollow Purple
  { t: 29.3, clip: 'power_up', speed: 0.88, from: 0.05 },
  { t: 30.14, clip: 'fighting_idle', loop: true },
  { t: 30.36, clip: 'two_hand_blast', speed: 1.0 },
  { t: 30.82, clip: 'fighting_idle', loop: true },
  // Final blow
  { t: 32.06, clip: 'fighting_idle', loop: true },
  { t: 33.68, clip: 'spell_shoot', speed: 0.85 },
  { t: 34.08, clip: 'fighting_idle', loop: true },
  { t: 34.62, clip: 'victory', speed: 0.85 },
  { t: 36.1, clip: 'victory', speed: 0.42, from: 1.15 },
];

export const SUKUNA_CLIPS: ClipSeg[] = [
  { t: 0.0, clip: 'fighting_idle', loop: true, speed: 0.9 },
  { t: 3.66, clip: 'dodge_back', speed: 1.5 },
  { t: 4.18, clip: 'fighting_idle', loop: true },
  { t: 4.55, clip: 'sword_regular_a', speed: 1.0 },
  { t: 5.12, clip: 'fighting_idle', loop: true },
  { t: 5.3, clip: 'melee_hook', speed: 1.0 },
  { t: 5.84, clip: 'fighting_idle', loop: true },
  { t: 5.96, clip: 'sword_regular_a', speed: 1.0 },
  { t: 6.5, clip: 'run_anime', loop: true, speed: 1.25 },
  { t: 7.3, clip: 'defend', speed: 1.2 },
  { t: 7.7, clip: 'dodge_back', speed: 1.5 },
  { t: 7.86, clip: 'melee_hook', speed: 1.0 },
  { t: 8.38, clip: 'punch_cross', speed: 1.25 },
  { t: 8.8, clip: 'hit_chest', speed: 1.2 },
  { t: 9.18, clip: 'fighting_idle', loop: true },
  { t: 9.3, clip: 'defend', speed: 1.4 },
  { t: 9.62, clip: 'defend', speed: 0.55, from: 0.35 },
  { t: 9.82, clip: 'overhand_throw', speed: 1.55, from: 0.08 },
  { t: 10.5, clip: 'fighting_idle', loop: true },
  // Clash lock
  { t: 10.64, clip: 'run_anime', loop: true, speed: 1.5 },
  { t: 10.96, clip: 'fighting_idle', loop: true },
  // Taunt
  { t: 12.55, clip: 'insult', speed: 1.0, from: 0.35 },
  { t: 13.92, clip: 'fighting_idle', loop: true },
  // Dismantle barrage
  { t: 13.95, clip: 'jump_start', speed: 0.85 },
  { t: 14.22, clip: 'jump_air', from: 0.5, speed: 0.08 },
  { t: 16.06, clip: 'jump_air', speed: 0.9, from: 0.7 },
  { t: 16.38, clip: 'jump_land', speed: 1.5 },
  { t: 16.9, clip: 'fighting_idle', loop: true },
  // Red hit
  { t: 17.72, clip: 'hit_knockback', speed: 1.0 },
  { t: 18.52, clip: 'idle_hurt', loop: true, speed: 0.45 },
  // Domain
  { t: 19.82, clip: 'power_up', speed: 1.15 },
  { t: 20.46, clip: 'run_anime', loop: true, speed: 1.4 },
  { t: 21.06, clip: 'fighting_idle', loop: true },
  { t: 25.08, clip: 'walk', loop: true, speed: 1.85 },
  { t: 26.3, clip: 'run_anime', loop: true, speed: 1.35 },
  { t: 26.95, clip: 'fighting_idle', loop: true },
  // Final exchange
  { t: 27.68, clip: 'sword_regular_a', speed: 1.4 },
  { t: 27.92, clip: 'sword_regular_b', speed: 1.2 },
  { t: 28.16, clip: 'melee_hook', speed: 1.2 },
  { t: 28.38, clip: 'fighting_idle', loop: true },
  { t: 28.5, clip: 'hit_chest', speed: 1.2 },
  { t: 28.74, clip: 'hit_knockback', speed: 1.0 },
  { t: 29.32, clip: 'fighting_idle', loop: true },
  // Hollow Purple
  { t: 30.74, clip: 'hit_knockback', speed: 1.25 },
  // Final blow: down, drags himself up, lunges, falls
  { t: 31.42, clip: 'idle_hurt', loop: true, speed: 0.45 },
  { t: 33.56, clip: 'melee_hook', speed: 1.2 },
  { t: 33.86, clip: 'hit_knockback', speed: 1.3 },
  { t: 34.06, clip: 'death_a', speed: 1.5, from: 1.6 },
];

// --------------------------------------------------------- custom posed frames
// Round 6/7: clash-lock grip. The Broadside GLBs have finger bones (the earlier docs were
// wrong about that); curl all four fingers (index, middle, ring, pinky) and wrap the thumb
// over the forearm during the hold, so all four hands read as a grip and not an open palm.
// Round 7 closes the pinky (was left open) and swings the thumb across the forearm with a
// mix of y (across the palm) and z (curl). The window matches the wrist poses, so the curl
// fades in and out with the hand pose.
const LOCK_GRIP_POSES: PoseSeg[] = [];
for (const side of ['Left', 'Right']) {
  for (const finger of ['Index', 'Middle', 'Ring', 'Pinky']) {
    for (const joint of ['1', '2', '3']) {
      LOCK_GRIP_POSES.push({
        t0: 11.0,
        t1: 11.94,
        bone: `${side}Hand${finger}${joint}`,
        e: [0, 0, -0.9],
        in: 0.08,
        out: 0.08,
      });
    }
  }
  const thumbWrap: [string, [number, number, number]][] = [
    ['1', [-0.5, 0.7, -1.25]],
    ['2', [-0.4, 0.6, -1.05]],
    ['3', [-0.35, 0.5, -0.85]],
  ];
  for (const [joint, e] of thumbWrap) {
    LOCK_GRIP_POSES.push({
      t0: 11.0,
      t1: 11.94,
      bone: `${side}HandThumb${joint}`,
      e,
      in: 0.08,
      out: 0.08,
    });
  }
}

// Euler XYZ overrides on top of the clip, in raw bone space (VRM: front = -Z).
export const GOJO_POSES: PoseSeg[] = [
  // Clash lock: torso tips in slightly over the dropped hips; the roots stop at ±0.40 m so
  // the fighters stay a clear arm's length apart, with the forearms bridging the space. Arm
  // bones are solved by IK in actors.ts and the wrists flatten the palms onto the lock.
  { t0: 10.98, t1: 11.96, bone: 'Spine', e: [-0.05, 0, 0], in: 0.1, out: 0.08 },
  { t0: 10.98, t1: 11.96, bone: 'Spine1', e: [-0.1, 0, 0], in: 0.1, out: 0.08 },
  { t0: 10.98, t1: 11.96, bone: 'Spine2', e: [-0.04, 0, 0], in: 0.1, out: 0.08 },
  { t0: 11.0, t1: 11.94, bone: 'Head', e: [0.05, 0, 0.06], in: 0.14, out: 0.08 },
  { t0: 11.0, t1: 11.94, bone: 'RightHand', e: [0.55, 0, 0.12], in: 0.08, out: 0.07 },
  { t0: 11.0, t1: 11.94, bone: 'LeftHand', e: [0.55, 0, -0.12], in: 0.08, out: 0.07 },
  // Left shoulder rolls forward so the lower hand reaches the grip and stays clear of the lead
  // forearms.
  { t0: 10.98, t1: 11.96, bone: 'LeftShoulder', e: [0, -0.85, 0.53], in: 0.1, out: 0.08 },
  ...LOCK_GRIP_POSES,
  // Taunt reaction: chin dips, shoulders set
  { t0: 12.9, t1: 13.95, bone: 'Spine1', e: [0.08, 0, 0], in: 0.25, out: 0.1 },
  { t0: 12.9, t1: 13.95, bone: 'Head', e: [0.14, 0, 0], in: 0.25, out: 0.1 },
  // Red charge: right palm thrust forward, body coiled
  { t0: 16.85, t1: 17.62, bone: 'RightArm', e: [0.1, 1.3, 0.32], in: 0.2, out: 0.06 },
  { t0: 16.85, t1: 17.62, bone: 'RightForeArm', e: [0, -0.5, 0.15], in: 0.2, out: 0.06 },
  { t0: 16.85, t1: 17.62, bone: 'Spine1', e: [0.1, -0.2, 0], in: 0.2, out: 0.06 },
  // Domain: guard up (forearms crossed) while the barrier takes the slashes
  { t0: 22.92, t1: 24.42, bone: 'RightArm', e: [0.36, 1.15, 0.36], in: 0.16, out: 0.08 },
  { t0: 22.92, t1: 24.42, bone: 'RightForeArm', e: [0, -1.35, 0.55], in: 0.16, out: 0.08 },
  { t0: 22.92, t1: 24.42, bone: 'LeftArm', e: [0.36, -1.15, 0.36], in: 0.16, out: 0.08 },
  { t0: 22.92, t1: 24.42, bone: 'LeftForeArm', e: [0, 1.35, 0.55], in: 0.16, out: 0.08 },
  { t0: 22.92, t1: 24.42, bone: 'Spine1', e: [0.08, 0, 0], in: 0.16, out: 0.08 },
  // Barrier shatters: knocked back, head snaps
  { t0: 24.44, t1: 24.84, bone: 'Spine1', e: [-0.24, 0.12, 0.08], in: 0.05, out: 0.22 },
  { t0: 24.44, t1: 24.84, bone: 'Head', e: [-0.22, 0.15, 0], in: 0.05, out: 0.22 },
  // Final exchange: dashing palm strike
  { t0: 28.44, t1: 28.74, bone: 'RightArm', e: [0.12, 1.36, 0.4], in: 0.06, out: 0.14 },
  { t0: 28.44, t1: 28.74, bone: 'RightForeArm', e: [0, -0.32, 0.1], in: 0.06, out: 0.14 },
  { t0: 28.44, t1: 28.74, bone: 'Spine1', e: [0.16, -0.24, 0], in: 0.06, out: 0.14 },
  // Hollow Purple: both hands drawn together in front, cradling the merged orb
  { t0: 29.3, t1: 30.34, bone: 'RightArm', e: [0.2, 1.22, 0.42], in: 0.22, out: 0.06 },
  { t0: 29.3, t1: 30.34, bone: 'RightForeArm', e: [0, -1.0, 0.3], in: 0.22, out: 0.06 },
  { t0: 29.3, t1: 30.34, bone: 'LeftArm', e: [0.2, -1.22, 0.42], in: 0.22, out: 0.06 },
  { t0: 29.3, t1: 30.34, bone: 'LeftForeArm', e: [0, 1.0, 0.3], in: 0.22, out: 0.06 },
  { t0: 29.3, t1: 30.34, bone: 'Spine1', e: [0.06, 0, 0], in: 0.22, out: 0.06 },
  // Final blow: raises his right hand with a small Blue spark, then the palm thrust
  { t0: 32.5, t1: 33.72, bone: 'RightArm', e: [0.18, 1.24, 0.55], in: 0.3, out: 0.06 },
  { t0: 32.5, t1: 33.72, bone: 'RightForeArm', e: [0, -0.92, 0.34], in: 0.3, out: 0.06 },
  { t0: 32.5, t1: 33.72, bone: 'Spine1', e: [0.04, 0.12, 0], in: 0.3, out: 0.06 },
  { t0: 33.7, t1: 34.02, bone: 'RightArm', e: [0.1, 1.4, 0.38], in: 0.06, out: 0.14 },
  { t0: 33.7, t1: 34.02, bone: 'RightForeArm', e: [0, -0.22, 0.06], in: 0.06, out: 0.14 },
  { t0: 33.7, t1: 34.02, bone: 'Spine1', e: [0.16, -0.22, 0], in: 0.06, out: 0.14 },
];

export const SUKUNA_POSES: PoseSeg[] = [
  // Opening slash follow-through: left arm whips across to answer the right
  { t0: 4.9, t1: 5.12, bone: 'LeftArm', e: [0, -1.3, -0.2], in: 0.08, out: 0.1 },
  { t0: 5.46, t1: 5.68, bone: 'LeftArm', e: [0, -0.85, 0.5], in: 0.08, out: 0.1 },
  { t0: 6.08, t1: 6.3, bone: 'LeftArm', e: [0, -1.3, -0.2], in: 0.08, out: 0.1 },
  // Clash lock: torso tips in slightly over the dropped hips, mirroring Gojo (arms solved by IK)
  { t0: 10.98, t1: 11.96, bone: 'Spine', e: [-0.05, 0, 0], in: 0.1, out: 0.08 },
  { t0: 10.98, t1: 11.96, bone: 'Spine1', e: [-0.1, 0, 0], in: 0.1, out: 0.08 },
  { t0: 10.98, t1: 11.96, bone: 'Spine2', e: [-0.04, 0, 0], in: 0.1, out: 0.08 },
  { t0: 11.0, t1: 11.94, bone: 'Head', e: [0.05, 0, -0.06], in: 0.14, out: 0.08 },
  { t0: 11.0, t1: 11.94, bone: 'RightHand', e: [0.55, 0, 0.12], in: 0.08, out: 0.07 },
  { t0: 11.0, t1: 11.94, bone: 'LeftHand', e: [0.55, 0, -0.12], in: 0.08, out: 0.07 },
  ...LOCK_GRIP_POSES,
  // Taunt: head tips back, chest open
  { t0: 12.6, t1: 13.9, bone: 'Spine1', e: [-0.1, 0, 0], in: 0.2, out: 0.14 },
  { t0: 12.6, t1: 13.9, bone: 'Head', e: [-0.06, 0.2, 0.1], in: 0.25, out: 0.14 },
  // Airborne barrage: both main arms hurl slashes in alternation
  { t0: 14.56, t1: 14.78, bone: 'RightArm', e: [0, 0.9, 1.45], in: 0.06, out: 0.08 },
  { t0: 14.56, t1: 14.78, bone: 'LeftArm', e: [0, -1.35, -0.25], in: 0.06, out: 0.08 },
  { t0: 14.94, t1: 15.16, bone: 'RightArm', e: [0, 1.35, -0.25], in: 0.06, out: 0.08 },
  { t0: 14.94, t1: 15.16, bone: 'LeftArm', e: [0, -0.9, 1.45], in: 0.06, out: 0.08 },
  { t0: 15.3, t1: 15.52, bone: 'RightArm', e: [0, 0.9, 1.45], in: 0.06, out: 0.08 },
  { t0: 15.3, t1: 15.52, bone: 'LeftArm', e: [0, -1.35, -0.25], in: 0.06, out: 0.08 },
  { t0: 15.68, t1: 15.9, bone: 'RightArm', e: [0, 1.35, -0.25], in: 0.06, out: 0.08 },
  { t0: 15.68, t1: 15.9, bone: 'LeftArm', e: [0, -0.9, 1.45], in: 0.06, out: 0.08 },
  // Domain hand seal: both hands pressed together in front of the chest (released as he dashes to the steps)
  { t0: 19.86, t1: 20.4, bone: 'RightArm', e: [0.1, 1.2, 0.42], in: 0.2, out: 0.14 },
  { t0: 19.86, t1: 20.4, bone: 'RightForeArm', e: [0, -1.15, 0.35], in: 0.2, out: 0.14 },
  { t0: 19.86, t1: 20.4, bone: 'LeftArm', e: [0.1, -1.2, 0.42], in: 0.2, out: 0.14 },
  { t0: 19.86, t1: 20.4, bone: 'LeftForeArm', e: [0, 1.15, 0.35], in: 0.2, out: 0.14 },
  { t0: 19.86, t1: 20.4, bone: 'Head', e: [0.12, 0, 0], in: 0.25, out: 0.14 },
  // Domain dominance: arms spread wide, head back
  { t0: 21.04, t1: 23.0, bone: 'RightArm', e: [0, 0.2, 0.42], in: 0.18, out: 0.2 },
  { t0: 21.04, t1: 23.0, bone: 'LeftArm', e: [0, -0.2, 0.42], in: 0.18, out: 0.2 },
  { t0: 21.04, t1: 23.0, bone: 'Head', e: [-0.1, 0, 0.05], in: 0.2, out: 0.2 },
  // Domain slashes: gestures from the shrine steps while the barrier breaks
  { t0: 23.18, t1: 23.4, bone: 'RightArm', e: [0, 0.9, 1.45], in: 0.06, out: 0.08 },
  { t0: 23.58, t1: 23.8, bone: 'RightArm', e: [0, 1.35, -0.25], in: 0.06, out: 0.08 },
  { t0: 24.1, t1: 24.32, bone: 'RightArm', e: [0, 0.9, 1.45], in: 0.06, out: 0.08 },
  { t0: 24.44, t1: 24.66, bone: 'LeftArm', e: [0, -0.85, 1.3], in: 0.06, out: 0.08 },
  { t0: 24.7, t1: 24.92, bone: 'RightArm', e: [0, 1.35, -0.25], in: 0.06, out: 0.08 },
  { t0: 25.3, t1: 25.52, bone: 'RightArm', e: [0, 0.5, 1.1], in: 0.08, out: 0.1 },
  // Final lunge: both main arms reach for Gojo
  { t0: 33.56, t1: 33.9, bone: 'RightArm', e: [0.1, 1.25, 0.45], in: 0.08, out: 0.06 },
  { t0: 33.56, t1: 33.9, bone: 'LeftArm', e: [0.1, -1.25, 0.45], in: 0.08, out: 0.06 },
  // Staggered by Gojo's hook
  { t0: 8.8, t1: 9.28, bone: 'LeftArm', e: [0, -1.1, 0.4], in: 0.05, out: 0.14 },
  { t0: 8.8, t1: 9.28, bone: 'Head', e: [-0.16, 0.1, 0], in: 0.05, out: 0.16 },
  // New brawl pattern: brace for the kick, four-arm catch and hold, yank and overhead throw
  { t0: 9.28, t1: 9.82, bone: 'Spine1', e: [0.08, -0.2, 0.04], in: 0.1, out: 0.1 },
  { t0: 9.46, t1: 9.82, bone: 'RightArm', e: [0, 0.55, 0.9], in: 0.08, out: 0.08 },
  { t0: 9.46, t1: 9.82, bone: 'LeftArm', e: [0, -0.55, 0.9], in: 0.08, out: 0.08 },
  { t0: 9.82, t1: 10.04, bone: 'Spine1', e: [0.26, 0.26, -0.06], in: 0.06, out: 0.14 },
];

// Four-arm windows for Sukuna (close-up, brawl throw, lock, taunt, barrage, domain, exchange, finish).
export const SUKUNA_ARMS: ArmsKey[] = [
  { t0: 1.7, t1: 2.4, raise: 0.92, spread: 0.8, swing: 0.0, in: 0.24, out: 0.1 },
  { t0: 4.72, t1: 6.55, raise: 0.58, spread: 0.55, swing: 0.35, in: 0.24, out: 0.22 },
  { t0: 9.12, t1: 10.2, raise: 0.55, spread: 0.42, swing: 0.05, in: 0.12, out: 0.2, reach: true },
  { t0: 10.86, t1: 12.12, raise: 0.5, spread: 0.4, swing: 0.15, in: 0.18, out: 0.16 },
  { t0: 12.55, t1: 14.02, raise: 0.95, spread: 0.95, swing: 0.25, in: 0.2, out: 0.12 },
  { t0: 14.02, t1: 16.42, raise: 0.9, spread: 0.75, swing: 1.0, in: 0.14, out: 0.2 },
  { t0: 20.84, t1: 26.3, raise: 0.92, spread: 0.86, swing: 0.08, in: 0.24, out: 0.16 },
  { t0: 26.72, t1: 29.3, raise: 0.8, spread: 0.62, swing: 0.3, in: 0.2, out: 0.18 },
  { t0: 33.3, t1: 34.08, raise: 0.75, spread: 0.5, swing: 0.8, in: 0.14, out: 0.1 },
  { t0: 34.95, t1: DURATION + 0.2, raise: 0.16, spread: 0.22, swing: 0.0, in: 0.5, out: 0.2 },
];

// Round 15b: kick catch wrist targets for Sukuna's two extra top arms (world space).
// `open` is the extended, open-claw pose as the kick comes in; `clamp` closes around the leg
// of Gojo's frozen kick (Gojo root x = −0.32 → knee ≈ [-0.73, 1.32], foot ≈ [-1.13, 1.05],
// Sukuna root x = −1.66 → shoulders ≈ x −1.64 / −1.75). The arm on the +Z side (sgn −1)
// grips the shin; the arm on the −Z side (sgn +1) grips the ankle.
export const CATCH_ARMS: {
  sgn: -1 | 1;
  open: [number, number, number];
  clamp: [number, number, number];
}[] = [
  { sgn: -1, open: [-0.9, 1.26, 0.36], clamp: [-1.02, 1.12, 0.15] },
  { sgn: 1, open: [-0.86, 1.24, -0.34], clamp: [-1.08, 1.08, -0.1] },
];

// Clash lock IK: both fighters' wrists are pinned around the middle (x ≈ 0) so their forearms
// meet and grip across the clear gap between the bodies for the whole hold, while the roots
// strain in and out against the lock and the targets tremble.
export const GOJO_IK: IkSeg[] = [
  {
    t0: 10.98,
    t1: 11.92,
    in: 0.05,
    out: 0.06,
    tremble: 0.006,
    push: 0.008,
    arms: [
      // lead hand clamps Sukuna's right forearm; lower hand grips Sukuna's right wrist below it
      { arm: 'right', target: [-0.03, 1.28, 0.28], pole: [0.42, 0.8, 0.16] },
      { arm: 'left', target: [0.03, 1.18, 0.3], pole: [0.55, 0.75, 0.52] },
    ],
  },
];

export const SUKUNA_IK: IkSeg[] = [
  {
    t0: 10.98,
    t1: 11.92,
    in: 0.05,
    out: 0.06,
    tremble: 0.006,
    push: -0.008,
    arms: [
      // lead hand clamps Gojo's right forearm near his wrist; rear hand braces at wrist height
      { arm: 'right', target: [0.06, 1.24, 0.26], pole: [-0.42, 0.8, 0.42] },
      { arm: 'left', target: [-0.04, 1.28, 0.1], pole: [-0.6, 0.85, 0.06] },
    ],
  },
];

// Round 15b: lock distance hold, applied each frame before the wrist IK is re-pinned.
// Both roots are nudged toward each other only when the head-bone centre gap exceeds the cap
// (headGap, metres) or the chest-bone gap exceeds chestGap. The authored roots stop at ±0.40 m
// so the natural gap sits at about 0.84-0.88 m head to head (faces a clear ~25-30 cm apart)
// with the forearms bridging the space; the solver keeps the gap from opening wider and the
// slow strain push keeps it alive. Hold window 11.02-11.9, gap opens after 11.9.
export const LOCK_HOLD = {
  t0: 11.02,
  t1: 11.9,
  in: 0.04,
  out: 0.04,
  headGap: 0.86,
  chestGap: 0.86,
  strain: 0.006,
  strainRate: 5.6,
  maxShift: 0.3,
} as const;

export interface LockHoldState {
  w: number;
  headGap: number;
  chestGap: number;
}

// Pass `out` to reuse an existing state object (no per-frame allocation).
export function evalLockHold(
  T: number,
  out: LockHoldState = { w: 0, headGap: 0, chestGap: 0 }
): LockHoldState {
  const c = LOCK_HOLD;
  if (T < c.t0 || T > c.t1) {
    out.w = 0;
    out.headGap = c.headGap;
    out.chestGap = c.chestGap;
    return out;
  }
  const wIn = c.in > 0 ? Math.min(1, (T - c.t0) / c.in) : 1;
  const wOut = c.out > 0 ? Math.min(1, (c.t1 - T) / c.out) : 1;
  const w = Math.max(0, Math.min(1, Math.min(wIn, wOut)));
  out.w = w * w * (3 - 2 * w);
  const push = c.strain * Math.sin((T - c.t0) * c.strainRate);
  out.headGap = c.headGap + push;
  out.chestGap = c.chestGap + push;
  return out;
}

// ------------------------------------------------------------------ evaluation
function ease(kind: Ease | undefined, s: number): number {
  switch (kind) {
    case 'in':
      return s * s;
    case 'out':
      return 1 - (1 - s) * (1 - s);
    case 'inout':
      return s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
    default:
      return s;
  }
}

export interface RootPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

// Pass `out` to reuse an existing pose object (no per-frame allocation).
export function evalRoot(
  keys: RootKey[],
  T: number,
  out: RootPose = { x: 0, y: 0, z: 0, yaw: 0 }
): RootPose {
  const k0 = keys[0];
  if (T <= k0.t) {
    out.x = k0.x;
    out.y = k0.y ?? 0;
    out.z = k0.z;
    out.yaw = k0.yaw ?? 0;
    return out;
  }
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (T <= b.t) {
      const span = b.t - a.t || 1e-6;
      const s = ease(b.ease, Math.min(1, Math.max(0, (T - a.t) / span)));
      const ya = a.yaw ?? k0.yaw ?? 0;
      const yb = b.yaw ?? ya;
      out.x = a.x + (b.x - a.x) * s;
      out.y = (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * s;
      out.z = a.z + (b.z - a.z) * s;
      out.yaw = ya + (yb - ya) * s;
      return out;
    }
  }
  const last = keys[keys.length - 1];
  let yaw = 0;
  for (let i = keys.length - 1; i >= 0; i--) {
    if (keys[i].yaw !== undefined) {
      yaw = keys[i].yaw as number;
      break;
    }
  }
  out.x = last.x;
  out.y = last.y ?? 0;
  out.z = last.z;
  out.yaw = yaw;
  return out;
}

export interface ActiveClip {
  index: number;
  seg: ClipSeg;
  local: number;
}

// Pass `out` to reuse an existing clip state object (no per-frame allocation).
export function evalClip(
  segs: ClipSeg[],
  T: number,
  durations: Record<string, number>,
  out: ActiveClip = { index: 0, seg: segs[0], local: 0 }
): ActiveClip {
  let index = 0;
  for (let i = 0; i < segs.length; i++) if (segs[i].t <= T) index = i;
  const seg = segs[index];
  const dur = durations[seg.clip] ?? 1;
  let local = (seg.from ?? 0) + (T - seg.t) * (seg.speed ?? 1);
  if (seg.loop) {
    local = ((local % dur) + dur) % dur;
  } else {
    local = Math.min(Math.max(local, 0), Math.max(0, dur - 1e-3));
  }
  out.index = index;
  out.seg = seg;
  out.local = local;
  return out;
}

export interface PoseState {
  bone: string;
  e: [number, number, number];
  w: number;
}

// Active pose overrides, one slot per bone (strongest weight wins). Pass `out` to reuse
// the state array and its slots (no per-frame allocation).
export function evalPoses(poses: PoseSeg[], T: number, out: PoseState[] = []): PoseState[] {
  let count = 0;
  for (let i = 0; i < poses.length; i++) {
    const p = poses[i];
    if (T < p.t0 || T > p.t1) continue;
    const fin = p.in ?? 0.12;
    const fout = p.out ?? 0.12;
    const wIn = fin > 0 ? Math.min(1, (T - p.t0) / fin) : 1;
    const wOut = fout > 0 ? Math.min(1, (p.t1 - T) / fout) : 1;
    const w = Math.max(0, Math.min(1, Math.min(wIn, wOut)));
    const smoothed = w * w * (3 - 2 * w);
    let slot = -1;
    for (let j = 0; j < count; j++) {
      if (out[j].bone === p.bone) {
        slot = j;
        break;
      }
    }
    if (slot < 0) {
      let s = out[count];
      if (!s) {
        s = { bone: p.bone, e: [0, 0, 0], w: 0 };
        out[count] = s;
      }
      s.bone = p.bone;
      s.e = p.e;
      s.w = smoothed;
      count++;
    } else if (w >= out[slot].w) {
      out[slot].e = p.e;
      out[slot].w = smoothed;
    }
  }
  out.length = count;
  return out;
}

export interface ArmsState {
  w: number; // 0..1 visibility / scale weight
  raise: number;
  spread: number;
  swing: number;
  reach: number; // 0..1 top pair shoots forward (round 15b catch)
  clamp: number; // 0..1 top pair clamps down on the caught kick
}

// Active window of Sukuna's four-arm rig; null when the arms are hidden.
// Pass `out` to reuse an existing state object (no per-frame allocation).
export function evalArms(keys: ArmsKey[], T: number, out?: ArmsState): ArmsState | null {
  for (const k of keys) {
    if (T < k.t0 || T > k.t1) continue;
    const fin = k.in ?? 0.18;
    const fout = k.out ?? 0.18;
    const wIn = fin > 0 ? Math.min(1, (T - k.t0) / fin) : 1;
    const wOut = fout > 0 ? Math.min(1, (k.t1 - T) / fout) : 1;
    const w = Math.max(0, Math.min(1, Math.min(wIn, wOut)));
    if (w <= 0.001) return null;
    const res = out ?? { w: 0, raise: 0, spread: 0, swing: 0, reach: 0, clamp: 0 };
    res.w = w * w * (3 - 2 * w);
    res.raise = k.raise;
    res.spread = k.spread;
    res.swing = k.swing ?? 0;
    res.reach = 0;
    res.clamp = 0;
    if (k.reach) {
      const ss = (x: number) => {
        const u = Math.max(0, Math.min(1, x));
        return u * u * (3 - 2 * u);
      };
      // top pair shoots out as the kick extends, clamps at contact, holds, then retracts
      res.reach = ss((T - EVENTS.catchReachIn) / (EVENTS.catchReachHit - EVENTS.catchReachIn));
      if (T > EVENTS.catchHoldEnd) {
        res.reach *=
          1 - ss((T - EVENTS.catchHoldEnd) / (EVENTS.catchRetractEnd - EVENTS.catchHoldEnd));
      }
      res.clamp = ss((T - EVENTS.catchClampIn) / (EVENTS.catchClampHit - EVENTS.catchClampIn));
      if (T > EVENTS.catchHoldEnd) {
        res.clamp *=
          1 - ss((T - EVENTS.catchHoldEnd) / (EVENTS.catchClampOut - EVENTS.catchHoldEnd));
      }
    }
    return res;
  }
  return null;
}

// World point relative to an actor's root: forward (f) along facing, lateral (l) to its right, up (u).
export function actorPoint(
  root: RootPose,
  f: number,
  u: number,
  l: number
): [number, number, number] {
  const fx = Math.sin(root.yaw);
  const fz = Math.cos(root.yaw);
  // right = forward x up  ->  (fz, 0, -fx) in a Y-up left-handed screen sense; we only need a stable lateral.
  const rx = fz;
  const rz = -fx;
  return [root.x + fx * f + rx * l, root.y + u, root.z + fz * f + rz * l];
}

// Active IK arm targets (with deterministic strain sway + tremble baked in).
export interface IkState {
  arm: 'left' | 'right';
  target: [number, number, number];
  pole: [number, number, number];
  w: number;
}

// Pass `out` to reuse an existing state array and its target arrays (no per-frame allocation).
export function evalIk(segs: IkSeg[], T: number, out: IkState[] = []): IkState[] {
  let count = 0;
  for (const seg of segs) {
    if (T < seg.t0 || T > seg.t1) continue;
    const fin = seg.in ?? 0.1;
    const fout = seg.out ?? 0.1;
    const wIn = fin > 0 ? Math.min(1, (T - seg.t0) / fin) : 1;
    const wOut = fout > 0 ? Math.min(1, (seg.t1 - T) / fout) : 1;
    const w = Math.max(0, Math.min(1, Math.min(wIn, wOut)));
    if (w <= 0.001) continue;
    const ws = w * w * (3 - 2 * w);
    const tr = seg.tremble ?? 0;
    const push = (seg.push ?? 0) * Math.sin((T - seg.t0) * 5.6);
    for (let i = 0; i < seg.arms.length; i++) {
      const a = seg.arms[i];
      const p = i * 1.7 + (a.arm === 'left' ? 0.9 : 0);
      const jx = (Math.sin(T * 47.3 + p) * 0.6 + Math.sin(T * 73.9 + p * 2.1) * 0.4) * tr;
      const jy =
        (Math.sin(T * 53.1 + p + 1.1) * 0.6 + Math.sin(T * 67.7 + p * 1.7) * 0.4) * tr * 0.85;
      const jz = Math.sin(T * 41.9 + p + 2.3) * tr * 0.55;
      let s = out[count];
      if (!s) {
        s = { arm: a.arm, target: [0, 0, 0], pole: a.pole, w: 0 };
        out[count] = s;
      }
      s.arm = a.arm;
      s.pole = a.pole;
      s.w = ws;
      s.target[0] = a.target[0] + push + jx;
      s.target[1] = a.target[1] + jy;
      s.target[2] = a.target[2] + jz;
      count++;
    }
  }
  out.length = count;
  return out;
}

export function beatAt(T: number): Beat {
  let b = BEATS[0];
  for (const x of BEATS) if (x.t <= T) b = x;
  return b;
}
