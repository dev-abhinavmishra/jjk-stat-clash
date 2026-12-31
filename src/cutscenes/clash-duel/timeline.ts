// Choreography timeline for the Gojo vs Sukuna clash duel (round 2, 37.2 s).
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
  // Hand-to-hand brawl
  { t: 7.3, x: 1.05, z: 0.22 },
  { t: 7.52, x: 0.48, z: 0.14, ease: 'out' },
  { t: 7.6, x: 0.48, z: 0.14 },
  { t: 7.82, x: 0.26, z: 0.12, ease: 'out' },
  { t: 7.92, x: 0.26, z: 0.12 },
  { t: 8.14, x: 1.0, z: 0.2, ease: 'out' },
  { t: 8.36, x: 1.0, z: 0.2 },
  { t: 8.56, x: 0.22, z: 0.12, ease: 'in' },
  { t: 9.0, x: 0.22, z: 0.12 },
  { t: 9.05, x: 0.3, z: 0.12 },
  { t: 9.25, x: -0.55, z: 0.1, ease: 'inout' },
  { t: 9.54, x: -0.55, z: 0.1 },
  { t: 9.8, x: 0.85, y: 0.2, z: 0.15, ease: 'out' },
  { t: 10.04, x: 1.38, y: 0, z: 0.2, ease: 'in' },
  { t: 10.7, x: 1.38, z: 0.2 },
  // Clash lock: both rush to the middle, forearms crossed, then break apart
  { t: 10.86, x: 0.52, z: 0.24, ease: 'out' },
  { t: 11.0, x: 0.45, z: 0.24 },
  { t: 11.4, x: 0.5, z: 0.24, ease: 'inout' },
  { t: 11.62, x: 0.46, z: 0.24, ease: 'inout' },
  { t: 11.9, x: 0.46, z: 0.24 },
  { t: 12.14, x: 1.6, z: 0.2, ease: 'out' },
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
  // Brawl
  { t: 7.26, x: -1.05, z: 0.14, ease: 'inout' },
  { t: 7.3, x: -1.05, z: 0.14 },
  { t: 7.64, x: -1.05, z: 0.14 },
  { t: 7.86, x: -1.56, z: 0.1, ease: 'out' },
  { t: 7.9, x: -1.56, z: 0.1 },
  { t: 8.2, x: -0.78, z: 0.12, ease: 'in' },
  { t: 8.34, x: -0.7, z: 0.12 },
  { t: 8.48, x: -0.52, z: 0.12, ease: 'out' },
  { t: 8.8, x: -1.72, y: 0.1, z: 0.05, ease: 'out' },
  { t: 8.94, x: -1.92, y: 0, z: 0.0, ease: 'in' },
  { t: 9.28, x: -1.92, z: 0.0 },
  { t: 9.52, x: -2.58, z: 0.0, ease: 'out' },
  { t: 9.62, x: -2.44, z: 0.0, ease: 'out' },
  { t: 10.7, x: -2.44, z: 0.0 },
  // Clash lock
  { t: 10.86, x: -0.48, z: 0.18, ease: 'out' },
  { t: 11.0, x: -0.41, z: 0.18 },
  { t: 11.4, x: -0.46, z: 0.18, ease: 'inout' },
  { t: 11.62, x: -0.42, z: 0.18, ease: 'inout' },
  { t: 11.9, x: -0.42, z: 0.18 },
  { t: 12.14, x: -2.3, z: 0.02, ease: 'out' },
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
  // Domain: cast (19.8) on the street, then cut into the domain at the shrine steps
  // (the hard camera cut at 20.62 hides the jump; the tight close-up on Gojo hides the return)
  { t: 20.62, x: -5.25, z: -0.5 },
  { t: 20.63, x: -8.6, z: 2.0 },
  { t: 25.36, x: -8.6, z: 2.0 },
  { t: 25.38, x: -5.25, z: -0.5 },
  { t: 26.3, x: -5.25, z: -0.5 },
  // Final exchange: stalks in to face Gojo under the tight profile shot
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
  { t: 9.26, clip: 'kick_breach', speed: 1.2 },
  { t: 9.56, clip: 'hit_chest', speed: 1.2 },
  { t: 9.92, clip: 'fighting_idle', loop: true },
  // Clash lock
  { t: 10.72, clip: 'run_anime', loop: true, speed: 1.5 },
  { t: 10.95, clip: 'fighting_idle', loop: true },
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
  { t: 9.3, clip: 'defend', speed: 1.25 },
  { t: 9.52, clip: 'punch_cross', speed: 1.25 },
  { t: 9.96, clip: 'fighting_idle', loop: true },
  // Clash lock
  { t: 10.72, clip: 'run_anime', loop: true, speed: 1.5 },
  { t: 10.95, clip: 'fighting_idle', loop: true },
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
  { t: 19.82, clip: 'power_up', speed: 1.0 },
  { t: 20.42, clip: 'fighting_idle', loop: true },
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
// Euler XYZ overrides on top of the clip, in raw bone space (VRM: front = -Z).
export const GOJO_POSES: PoseSeg[] = [
  // Clash lock: both forearms crossed and braced, leaning into Sukuna
  { t0: 10.95, t1: 11.9, bone: 'RightArm', e: [0.1, 0.85, 0.55], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'RightForeArm', e: [0, -1.75, 0.15], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'LeftArm', e: [0.1, -0.85, 0.55], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'LeftForeArm', e: [0, 1.75, 0.15], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'Spine1', e: [0.08, 0, 0], in: 0.14, out: 0.08 },
  { t0: 10.95, t1: 11.9, bone: 'Head', e: [0.02, 0, 0.06], in: 0.16, out: 0.08 },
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
  // Clash lock: forearms crossed against Gojo's, leaning in
  { t0: 10.95, t1: 11.9, bone: 'RightArm', e: [0.1, 0.85, 0.55], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'RightForeArm', e: [0, -1.75, 0.15], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'LeftArm', e: [0.1, -0.85, 0.55], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'LeftForeArm', e: [0, 1.75, 0.15], in: 0.12, out: 0.1 },
  { t0: 10.95, t1: 11.9, bone: 'Spine1', e: [0.08, 0, 0], in: 0.14, out: 0.08 },
  { t0: 10.95, t1: 11.9, bone: 'Head', e: [0.02, 0, -0.06], in: 0.16, out: 0.08 },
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
  // Domain hand seal: both hands pressed together in front of the chest
  { t0: 19.86, t1: 21.1, bone: 'RightArm', e: [0.1, 1.2, 0.42], in: 0.2, out: 0.18 },
  { t0: 19.86, t1: 21.1, bone: 'RightForeArm', e: [0, -1.15, 0.35], in: 0.2, out: 0.18 },
  { t0: 19.86, t1: 21.1, bone: 'LeftArm', e: [0.1, -1.2, 0.42], in: 0.2, out: 0.18 },
  { t0: 19.86, t1: 21.1, bone: 'LeftForeArm', e: [0, 1.15, 0.35], in: 0.2, out: 0.18 },
  { t0: 19.86, t1: 21.1, bone: 'Head', e: [0.12, 0, 0], in: 0.25, out: 0.18 },
  // Domain dominance: arms spread wide, head back
  { t0: 21.1, t1: 23.0, bone: 'RightArm', e: [0, 0.2, 0.42], in: 0.18, out: 0.2 },
  { t0: 21.1, t1: 23.0, bone: 'LeftArm', e: [0, -0.2, 0.42], in: 0.18, out: 0.2 },
  { t0: 21.1, t1: 23.0, bone: 'Head', e: [-0.1, 0, 0.05], in: 0.2, out: 0.2 },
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
];

// Four-arm windows for Sukuna (close-up, lock, taunt, barrage, domain, exchange, finish).
export const SUKUNA_ARMS: ArmsKey[] = [
  { t0: 1.7, t1: 2.4, raise: 0.92, spread: 0.8, swing: 0.0, in: 0.24, out: 0.1 },
  { t0: 4.72, t1: 6.55, raise: 0.58, spread: 0.55, swing: 0.35, in: 0.24, out: 0.22 },
  { t0: 10.88, t1: 12.08, raise: 0.5, spread: 0.4, swing: 0.15, in: 0.2, out: 0.14 },
  { t0: 12.55, t1: 14.02, raise: 0.95, spread: 0.95, swing: 0.25, in: 0.2, out: 0.12 },
  { t0: 14.02, t1: 16.42, raise: 0.9, spread: 0.75, swing: 1.0, in: 0.14, out: 0.2 },
  { t0: 20.4, t1: 23.22, raise: 0.96, spread: 0.96, swing: 0.12, in: 0.3, out: 0.22 },
  { t0: 23.16, t1: 26.3, raise: 0.86, spread: 0.72, swing: 0.0, in: 0.2, out: 0.16 },
  { t0: 26.72, t1: 29.3, raise: 0.8, spread: 0.62, swing: 0.3, in: 0.2, out: 0.18 },
  { t0: 33.3, t1: 34.08, raise: 0.75, spread: 0.5, swing: 0.8, in: 0.14, out: 0.1 },
  { t0: 34.95, t1: DURATION + 0.2, raise: 0.16, spread: 0.22, swing: 0.0, in: 0.5, out: 0.2 },
];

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

export function evalRoot(keys: RootKey[], T: number): RootPose {
  if (T <= keys[0].t)
    return { x: keys[0].x, y: keys[0].y ?? 0, z: keys[0].z, yaw: keys[0].yaw ?? 0 };
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (T <= b.t) {
      const span = b.t - a.t || 1e-6;
      const s = ease(b.ease, Math.min(1, Math.max(0, (T - a.t) / span)));
      const ya = a.yaw ?? keys[0].yaw ?? 0;
      const yb = b.yaw ?? ya;
      return {
        x: a.x + (b.x - a.x) * s,
        y: (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * s,
        z: a.z + (b.z - a.z) * s,
        yaw: ya + (yb - ya) * s,
      };
    }
  }
  const last = keys[keys.length - 1];
  const yaw = [...keys].reverse().find((k) => k.yaw !== undefined)?.yaw ?? 0;
  return { x: last.x, y: last.y ?? 0, z: last.z, yaw };
}

export interface ActiveClip {
  index: number;
  seg: ClipSeg;
  local: number;
}

export function evalClip(
  segs: ClipSeg[],
  T: number,
  durations: Record<string, number>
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
  return { index, seg, local };
}

// Active pose overrides grouped by bone (strongest weight wins).
export function evalPoses(
  poses: PoseSeg[],
  T: number
): Map<string, { e: [number, number, number]; w: number }> {
  const out = new Map<string, { e: [number, number, number]; w: number }>();
  for (const p of poses) {
    if (T < p.t0 || T > p.t1) continue;
    const fin = p.in ?? 0.12;
    const fout = p.out ?? 0.12;
    const wIn = fin > 0 ? Math.min(1, (T - p.t0) / fin) : 1;
    const wOut = fout > 0 ? Math.min(1, (p.t1 - T) / fout) : 1;
    const w = Math.max(0, Math.min(1, Math.min(wIn, wOut)));
    const cur = out.get(p.bone);
    if (!cur || w >= cur.w) out.set(p.bone, { e: p.e, w: w * w * (3 - 2 * w) });
  }
  return out;
}

export interface ArmsState {
  w: number; // 0..1 visibility / scale weight
  raise: number;
  spread: number;
  swing: number;
}

// Active window of Sukuna's four-arm rig; null when the arms are hidden.
export function evalArms(keys: ArmsKey[], T: number): ArmsState | null {
  for (const k of keys) {
    if (T < k.t0 || T > k.t1) continue;
    const fin = k.in ?? 0.18;
    const fout = k.out ?? 0.18;
    const wIn = fin > 0 ? Math.min(1, (T - k.t0) / fin) : 1;
    const wOut = fout > 0 ? Math.min(1, (k.t1 - T) / fout) : 1;
    const w = Math.max(0, Math.min(1, Math.min(wIn, wOut)));
    if (w <= 0.001) return null;
    return { w: w * w * (3 - 2 * w), raise: k.raise, spread: k.spread, swing: k.swing ?? 0 };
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

export function beatAt(T: number): Beat {
  let b = BEATS[0];
  for (const x of BEATS) if (x.t <= T) b = x;
  return b;
}
