// Time-stamped effect events read by vfx.ts, overlay.ts and duel.ts (round 3, 37.2 s).
// All effect rendering is stateless (a pure function of T) so seeks are exact.
import { EVENTS } from './timeline';

export type FxColor = 'blue' | 'red' | 'purple' | 'white' | 'crimson' | 'ink' | 'gold';

export const COLORS: Record<FxColor, { core: string; glow: string; hex: number; css: string }> = {
  blue: { core: '#e8f6ff', glow: '#2f8dff', hex: 0x3f9bff, css: '#53a8ff' },
  red: { core: '#fff0e6', glow: '#ff2d2d', hex: 0xff3a2a, css: '#ff3b30' },
  purple: { core: '#f6e9ff', glow: '#9b3cff', hex: 0x9a3cff, css: '#b26bff' },
  white: { core: '#ffffff', glow: '#cfe4ff', hex: 0xf3f7ff, css: '#ffffff' },
  crimson: { core: '#ffe6ea', glow: '#c1122f', hex: 0xd0183a, css: '#e0244a' },
  ink: { core: '#0b0a0d', glow: '#1a1620', hex: 0x0b0a0d, css: '#0b0a0d' },
  gold: { core: '#fff6d8', glow: '#f2b64a', hex: 0xf2b64a, css: '#f6c667' },
};

// ---------------------------------------------------------------- impact frames
// kind: invert = classic negative, white = bleached overexposed, black = crushed dark.
export interface InvertFx {
  t: number;
  d: number;
  kind?: 'invert' | 'white' | 'black';
}
export const INVERTS: InvertFx[] = [
  // Blue rush palm whiff
  { t: 3.86, d: 0.05, kind: 'white' },
  { t: 3.95, d: 0.04, kind: 'invert' },
  // Brawl: jab / Sukuna's counter / Gojo's hook / Gojo's kick / Sukuna's counter
  { t: 7.72, d: 0.035, kind: 'white' },
  { t: 8.0, d: 0.05, kind: 'invert' },
  { t: 8.08, d: 0.04, kind: 'black' },
  { t: 8.57, d: 0.05, kind: 'white' },
  { t: 8.66, d: 0.04, kind: 'invert' },
  // Round 15b: no full-frame impact frames on the kick catch or the lock hold - the catch and
  // the held gap must stay readable. Contact gets a soft flash, the break gets the invert.
  // Clash lock: contact and break
  { t: EVENTS.lockContact, d: 0.04, kind: 'invert' },
  { t: EVENTS.lockBreak, d: 0.06, kind: 'invert' },
  { t: 12.1, d: 0.05, kind: 'white' },
  // Gojo's glare after the taunt
  { t: 13.58, d: 0.04, kind: 'invert' },
  // Dismantle barrier block
  { t: 15.92, d: 0.05, kind: 'invert' },
  { t: 16.01, d: 0.035, kind: 'white' },
  // Red blast
  { t: 17.74, d: 0.06, kind: 'invert' },
  { t: 17.84, d: 0.04, kind: 'white' },
  { t: 18.1, d: 0.055, kind: 'black' },
  { t: 18.2, d: 0.045, kind: 'invert' },
  // Domain expansion slam
  { t: EVENTS.shrineRise[0], d: 0.06, kind: 'invert' },
  { t: EVENTS.shrineRise[0] + 0.1, d: 0.045, kind: 'white' },
  { t: EVENTS.domainCut + 0.04, d: 0.04, kind: 'invert' },
  // Barrier shatters, Gojo cut
  { t: EVENTS.barrierBreak, d: 0.05, kind: 'white' },
  { t: EVENTS.barrierBreak2, d: 0.055, kind: 'invert' },
  { t: EVENTS.barrierBlack, d: 0.045, kind: 'black' },
  { t: EVENTS.domainStreetBack, d: 0.05, kind: 'invert' },
  // Final exchange palm
  { t: 28.5, d: 0.06, kind: 'invert' },
  { t: 28.62, d: 0.045, kind: 'black' },
  { t: 28.86, d: 0.04, kind: 'white' },
  // Hollow Purple
  { t: 30.74, d: 0.065, kind: 'white' },
  { t: 30.86, d: 0.05, kind: 'invert' },
  { t: 31.05, d: 0.06, kind: 'black' },
  { t: 31.16, d: 0.05, kind: 'invert' },
  // Final blow (white invert invert black white)
  { t: 33.84, d: 0.045, kind: 'white' },
  { t: 33.9, d: 0.055, kind: 'invert' },
  { t: 33.99, d: 0.05, kind: 'invert' },
  { t: 34.1, d: 0.07, kind: 'black' },
  { t: 34.22, d: 0.05, kind: 'white' },
];

// Monochrome flash overlays (alpha peaks then fades).
export const FLASHES: { t: number; d: number; color: string; peak: number }[] = [
  { t: 3.86, d: 0.35, color: '#bfe4ff', peak: 0.62 },
  { t: 7.72, d: 0.18, color: '#ffffff', peak: 0.22 },
  { t: 8.0, d: 0.24, color: '#ffe9e9', peak: 0.36 },
  { t: 8.57, d: 0.28, color: '#ffffff', peak: 0.48 },
  { t: EVENTS.throwCatch, d: 0.12, color: '#fff2d0', peak: 0.18 },
  { t: EVENTS.throwRelease, d: 0.18, color: '#ffe9e9', peak: 0.26 },
  { t: EVENTS.lockContact, d: 0.12, color: '#fff2de', peak: 0.3 },
  { t: EVENTS.lockBreak, d: 0.42, color: '#ffffff', peak: 0.6 },
  { t: 13.58, d: 0.28, color: '#eaf4ff', peak: 0.3 },
  { t: 15.92, d: 0.28, color: '#a6d8ff', peak: 0.5 },
  { t: 17.6, d: 0.3, color: '#ffb199', peak: 0.42 },
  { t: 17.74, d: 0.5, color: '#ffd7c9', peak: 0.72 },
  { t: 18.1, d: 0.45, color: '#ffb199', peak: 0.5 },
  { t: EVENTS.shrineRise[0], d: 0.5, color: '#ffffff', peak: 0.68 },
  { t: EVENTS.domainCut + 0.04, d: 0.45, color: '#ffd0c0', peak: 0.5 },
  { t: EVENTS.barrierBreak, d: 0.35, color: '#cfe6ff', peak: 0.58 },
  { t: EVENTS.barrierBreak2, d: 0.3, color: '#ffe9e9', peak: 0.42 },
  { t: EVENTS.domainStreetBack, d: 0.45, color: '#ffd7c9', peak: 0.5 },
  { t: 28.5, d: 0.34, color: '#fff2d0', peak: 0.55 },
  { t: 28.86, d: 0.25, color: '#ffffff', peak: 0.35 },
  { t: 30.42, d: 0.3, color: '#d9b8ff', peak: 0.4 },
  { t: 30.74, d: 0.6, color: '#f1dcff', peak: 0.72 },
  { t: 31.05, d: 0.5, color: '#ffffff', peak: 0.55 },
  { t: 33.86, d: 0.4, color: '#cfe9ff', peak: 0.85 },
  { t: 33.96, d: 0.35, color: '#ffffff', peak: 0.55 },
  { t: 34.42, d: 0.25, color: '#ffffff', peak: 0.3 },
];

// ---------------------------------------------------------------- 3D slash arcs
// Flying Dismantle crescents. from/to are world positions; the arc lies across travel.
export interface SlashFx {
  t: number;
  dur: number;
  from: [number, number, number];
  to: [number, number, number];
  color: FxColor;
  size: number; // arc radius
  tilt: number; // roll around travel axis
  ground?: boolean; // leaves a glowing cut on the ground where it lands
  trail?: number;
}
const slash = (
  t: number,
  dur: number,
  from: [number, number, number],
  to: [number, number, number],
  size: number,
  tilt: number,
  opts: { ground?: boolean; trail?: number; color?: FxColor } = {}
): SlashFx => ({
  t,
  dur,
  from,
  to,
  color: opts.color ?? 'crimson',
  size,
  tilt,
  ground: opts.ground ?? false,
  trail: opts.trail ?? 0.45,
});

export const SLASHES: SlashFx[] = [
  // Dismantle slashes (4.78 - 6.28): Gojo dodges; slash 1 cuts the parked car, slashes 2 and 3
  // carve the road in the foreground. The grooves come from CARVES below.
  slash(4.78, 0.28, [-3.25, 1.5, -0.22], [4.0, 0.95, -0.85], 1.9, 0.25, { trail: 0.5 }),
  slash(5.42, 0.28, [-2.65, 1.35, -0.12], [2.55, 0.18, 2.05], 1.85, -0.3, { trail: 0.5 }),
  slash(6.0, 0.28, [-2.15, 1.2, -0.05], [0.55, 0.15, 2.8], 1.9, 0.42, { trail: 0.5 }),
  // Dismantle barrage from the air (three waves of four, 14.6 - 15.54)
  slash(14.6, 0.42, [-2.9, 2.0, -0.3], [2.5, 1.3, 0.3], 1.35, 0.05, { ground: true, trail: 0.55 }),
  slash(14.66, 0.42, [-2.9, 2.0, -0.3], [2.8, 0.65, 0.55], 1.2, -0.35, {
    ground: true,
    trail: 0.55,
  }),
  slash(14.78, 0.42, [-2.9, 2.0, -0.3], [2.35, 1.8, 0.85], 1.25, 0.5, {
    ground: true,
    trail: 0.55,
  }),
  slash(14.86, 0.42, [-2.9, 2.0, -0.3], [2.2, 0.95, 0.2], 1.3, -0.12, {
    ground: true,
    trail: 0.55,
  }),
  slash(14.96, 0.4, [-2.9, 1.9, -0.3], [2.5, 1.55, 0.4], 1.4, 0.25, { ground: true, trail: 0.5 }),
  slash(15.04, 0.4, [-2.9, 1.9, -0.3], [2.75, 1.0, 0.95], 1.15, -0.5, { ground: true, trail: 0.5 }),
  slash(15.16, 0.4, [-2.9, 1.8, -0.3], [2.25, 1.95, 0.7], 1.25, 0.55, { ground: true, trail: 0.5 }),
  slash(15.22, 0.4, [-2.9, 1.8, -0.3], [2.6, 0.55, 0.25], 1.2, -0.1, { ground: true, trail: 0.5 }),
  slash(15.32, 0.36, [-2.9, 1.85, -0.3], [2.4, 1.45, 0.85], 1.5, 0.3, {
    ground: true,
    trail: 0.45,
  }),
  slash(15.38, 0.36, [-2.9, 1.85, -0.3], [2.5, 0.8, 0.5], 1.2, -0.28, {
    ground: true,
    trail: 0.45,
  }),
  slash(15.48, 0.36, [-2.9, 1.75, -0.3], [2.7, 1.7, 0.85], 1.3, 0.45, {
    ground: true,
    trail: 0.45,
  }),
  slash(15.54, 0.36, [-2.9, 1.75, -0.3], [2.8, 1.05, 0.85], 1.25, 0.0, {
    ground: true,
    trail: 0.45,
  }),
  // Final crescent of the barrage, stopped by Gojo's barrier
  slash(15.74, 0.18, [-2.6, 1.9, -0.1], [0.9, 1.32, 0.58], 1.45, 0.18, { trail: 0.4 }),
  // Domain: crescent hail hammering Gojo's barrier (each slash launches 0.2s before its EVENTS.barrierHits arrival)
  slash(EVENTS.barrierHits[0] - 0.2, 0.2, [-3.2, 2.0, -0.2], [0.9, 1.5, 0.56], 1.25, 0.3, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierHits[1] - 0.2, 0.2, [-2.8, 1.1, -0.1], [0.9, 1.15, 0.56], 1.15, -0.35, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierHits[2] - 0.2, 0.2, [-2.4, 2.4, 0.0], [0.9, 1.55, 0.56], 1.3, 0.5, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierHits[3] - 0.2, 0.2, [-3.0, 1.7, -0.2], [0.9, 1.25, 0.6], 1.2, -0.1, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierHits[4] - 0.2, 0.2, [-2.6, 0.9, 0.0], [0.9, 1.05, 0.52], 1.15, 0.35, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierHits[5] - 0.2, 0.2, [-3.2, 2.2, -0.1], [0.9, 1.6, 0.58], 1.35, -0.4, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierHits[6] - 0.2, 0.2, [-2.5, 1.4, 0.1], [0.9, 1.35, 0.56], 1.2, 0.2, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierHits[7] - 0.2, 0.2, [-2.9, 1.0, -0.1], [0.9, 1.1, 0.54], 1.25, -0.25, {
    trail: 0.35,
  }),
  slash(EVENTS.barrierBreak - 0.2, 0.2, [-3.4, 1.9, -0.2], [0.9, 1.35, 0.56], 1.65, 0.15, {
    trail: 0.4,
  }),
  // Final exchange: four-arm flurry Gojo weaves through (27.74 - 28.38)
  slash(27.74, 0.16, [-1.6, 1.75, 0.02], [1.35, 1.2, 0.5], 1.15, 0.3, { trail: 0.32 }),
  slash(27.85, 0.16, [-1.4, 1.0, 0.02], [1.3, 1.55, 0.45], 1.1, -0.4, { trail: 0.32 }),
  slash(27.96, 0.16, [-1.7, 1.5, 0.04], [0.95, 0.95, 0.1], 1.2, 0.15, { trail: 0.32 }),
  slash(28.06, 0.16, [-1.5, 1.9, 0.02], [0.8, 1.35, 0.0], 1.1, -0.25, { trail: 0.32 }),
  slash(28.16, 0.16, [-1.3, 1.2, 0.05], [0.75, 1.6, 0.05], 1.25, 0.45, { trail: 0.32 }),
  slash(28.24, 0.14, [-1.6, 1.6, 0.02], [0.55, 1.15, 0.2], 1.3, -0.15, { trail: 0.32 }),
];

// ---------------------------------------------------------------- street carves
// Round 15b: a Dismantle slash tears a glowing groove across the asphalt. `from`/`to` are
// ground points (x, z); the groove draws from `from` to `to`, flashes white-hot on arrival,
// cools to a steady ember, and fades over the last 0.35 s of its life (just before the brawl).
export interface CarveFx {
  t: number;
  from: [number, number];
  to: [number, number];
  width: number;
  life: number;
}
export const CARVES: CarveFx[] = [
  // slash 1 runs through the parked car and the road under it
  { t: EVENTS.cutCar, from: [1.55, -0.35], to: [5.0, -1.0], width: 0.62, life: 2.2 },
  // slash 2 lands in the right foreground while Gojo is airborne
  { t: 5.68, from: [0.34, 1.12], to: [2.62, 2.1], width: 0.56, life: 1.62 },
  // slash 3 lands in the left foreground as Gojo lands and rolls
  { t: 6.26, from: [-0.76, 1.42], to: [0.55, 2.8], width: 0.58, life: 1.04 },
];

// --------------------------------------------------------------- 2D smear frames
// Hand-drawn smear arcs that pop for 2-4 frames on the fastest swings.
export interface SmearFx {
  t: number;
  d: number;
  x: number;
  y: number;
  dir: 1 | -1; // screen sweep direction
  color: FxColor;
  scale: number;
  curve: number;
}
const smear = (
  t: number,
  dur: number,
  x: number,
  y: number,
  dir: 1 | -1,
  color: FxColor,
  scale: number,
  curve: number
): SmearFx => ({ t, d: dur, x, y, dir, color, scale, curve });
export const SMEARS: SmearFx[] = [
  // Blue charge + rush
  smear(2.68, 0.2, 0.62, 0.56, -1, 'blue', 0.55, 0.3),
  smear(3.32, 0.12, 0.5, 0.58, -1, 'blue', 1.5, 0.05),
  smear(3.48, 0.12, 0.5, 0.58, -1, 'blue', 1.7, 0.04),
  smear(3.82, 0.14, 0.5, 0.55, -1, 'blue', 1.3, 0.1),
  // Opening slashes
  smear(4.74, 0.12, 0.5, 0.5, 1, 'crimson', 1.6, 0.3),
  smear(5.42, 0.12, 0.5, 0.5, 1, 'crimson', 1.6, -0.3),
  smear(6.02, 0.12, 0.5, 0.5, 1, 'crimson', 1.6, 0.35),
  // Brawl
  smear(7.5, 0.1, 0.5, 0.5, -1, 'white', 1.0, 0.15),
  smear(7.78, 0.1, 0.5, 0.5, -1, 'white', 1.1, 0.1),
  smear(8.0, 0.11, 0.5, 0.52, 1, 'white', 1.35, 0.22),
  smear(8.54, 0.12, 0.5, 0.52, -1, 'white', 1.4, 0.2),
  // four-arm catch: kick wind-up, gold clamp at contact, crimson yank and throw, white slam
  smear(EVENTS.throwCatch, 0.09, 0.44, 0.56, 1, 'gold', 0.6, 0.06),
  smear(9.84, 0.12, 0.5, 0.5, -1, 'crimson', 1.5, -0.15),
  smear(EVENTS.throwRelease, 0.14, 0.48, 0.46, 1, 'crimson', 1.7, 0.2),
  smear(EVENTS.throwLand, 0.14, 0.58, 0.58, 1, 'white', 1.7, 0.1),
  // Clash lock: contact, strain, break apart (nothing full-frame during the hold)
  // kept low (across the locked forearms, not the faces) so the held gap stays visible
  smear(EVENTS.lockContact, 0.16, 0.5, 0.55, 1, 'white', 0.85, 0.14),
  smear(11.2, 0.14, 0.5, 0.59, -1, 'white', 0.55, 0.18),
  smear(11.5, 0.12, 0.52, 0.58, 1, 'gold', 0.55, 0.1),
  smear(EVENTS.lockBreak - 0.01, 0.22, 0.5, 0.5, -1, 'white', 1.8, 0.12),
  smear(12.04, 0.2, 0.5, 0.5, 1, 'white', 1.6, -0.15),
  smear(12.1, 0.18, 0.5, 0.52, 1, 'gold', 1.5, 0.1),
  // Dismantle barrage
  smear(14.62, 0.14, 0.5, 0.5, -1, 'crimson', 1.6, 0.3),
  smear(15.0, 0.14, 0.5, 0.5, -1, 'crimson', 1.5, -0.3),
  smear(15.36, 0.14, 0.5, 0.5, -1, 'crimson', 1.7, 0.25),
  // Red
  smear(17.6, 0.16, 0.5, 0.5, -1, 'red', 1.9, 0.1),
  smear(17.76, 0.18, 0.48, 0.5, -1, 'red', 2.1, -0.08),
  // Domain eruption + barrier blocks
  smear(EVENTS.domainCast + 0.04, 0.2, 0.5, 0.5, -1, 'crimson', 2.1, 0.08),
  smear(EVENTS.barrierHits[1], 0.12, 0.56, 0.5, -1, 'white', 1.2, 0.15),
  smear(EVENTS.barrierHits[3], 0.12, 0.56, 0.5, -1, 'white', 1.3, -0.15),
  smear(EVENTS.barrierBreak, 0.2, 0.44, 0.5, 1, 'blue', 1.9, 0.1),
  smear(EVENTS.barrierBreak2, 0.14, 0.46, 0.52, 1, 'white', 1.5, 0.18),
  // Domain shatter + Gojo rises
  smear(EVENTS.domainStreetBack, 0.2, 0.5, 0.5, -1, 'crimson', 2.0, 0.06),
  // Final exchange weaves + palm
  smear(27.76, 0.12, 0.5, 0.52, -1, 'white', 1.3, 0.2),
  smear(27.9, 0.12, 0.5, 0.52, 1, 'white', 1.3, -0.2),
  smear(28.04, 0.12, 0.5, 0.52, -1, 'white', 1.4, 0.18),
  smear(28.18, 0.12, 0.5, 0.52, 1, 'white', 1.5, -0.15),
  smear(28.32, 0.14, 0.5, 0.5, -1, 'crimson', 1.7, 0.1),
  smear(28.5, 0.16, 0.44, 0.52, -1, 'gold', 1.8, 0.12),
  smear(28.86, 0.12, 0.42, 0.52, -1, 'white', 1.5, 0.15),
  // Hollow Purple
  smear(30.36, 0.2, 0.5, 0.5, -1, 'purple', 2.3, 0.06),
  smear(30.74, 0.2, 0.5, 0.5, -1, 'purple', 2.4, -0.06),
  // Final blow
  smear(33.54, 0.14, 0.42, 0.52, 1, 'crimson', 1.7, -0.25),
  smear(33.7, 0.14, 0.52, 0.52, -1, 'blue', 1.6, 0.2),
  smear(33.86, 0.22, 0.46, 0.5, -1, 'blue', 2.2, 0.08),
  smear(33.95, 0.18, 0.46, 0.5, 1, 'white', 1.8, -0.12),
  smear(34.42, 0.16, 0.56, 0.56, 1, 'white', 1.5, 0.15),
];

// ------------------------------------------------------------- energy orbs / beams
export interface OrbFx {
  t0: number;
  t1: number;
  follow: 'gojo' | 'sukuna' | 'world';
  pos?: [number, number, number]; // used when follow === 'world'
  offset: [number, number, number]; // forward, up, lateral relative to the actor (world absolute for 'world')
  color: FxColor;
  r0: number; // radius at t0
  r1: number; // radius at t1
  attack?: number; // growth exponent
  burst?: number; // radius at t1 explosion
  light?: number;
  particles?: boolean;
}
export const ORBS: OrbFx[] = [
  // Gojo gathers Limitless Blue in his palm (2.42 - 3.86)
  {
    t0: 2.42,
    t1: 3.86,
    follow: 'gojo',
    offset: [0.62, 1.14, 0.18],
    color: 'blue',
    r0: 0.04,
    r1: 0.33,
    attack: 1.6,
    burst: 1.5,
    light: 8,
    particles: true,
  },
  // Reversal Red charge (16.86 - 17.74)
  {
    t0: 16.86,
    t1: 17.74,
    follow: 'gojo',
    offset: [0.66, 1.32, 0.24],
    color: 'red',
    r0: 0.05,
    r1: 0.42,
    attack: 1.8,
    burst: 2.2,
    light: 10,
    particles: true,
  },
  // Blue half of Hollow Purple (right hand, 29.32 - 30.34)
  {
    t0: 29.32,
    t1: 30.34,
    follow: 'gojo',
    offset: [0.52, 1.42, 0.36],
    color: 'blue',
    r0: 0.04,
    r1: 0.24,
    attack: 1.2,
    light: 4,
    particles: true,
  },
  // Red half of Hollow Purple (left hand, 29.5 - 30.34)
  {
    t0: 29.5,
    t1: 30.34,
    follow: 'gojo',
    offset: [0.55, 1.42, -0.34],
    color: 'red',
    r0: 0.04,
    r1: 0.24,
    attack: 1.2,
    light: 4,
    particles: true,
  },
  // Merged Hollow Purple (29.9 - 30.42)
  {
    t0: 29.9,
    t1: 30.42,
    follow: 'gojo',
    offset: [0.72, 1.42, 0.02],
    color: 'purple',
    r0: 0.02,
    r1: 0.62,
    attack: 2.0,
    burst: 6.5,
    light: 16,
    particles: true,
  },
  // Purple projectile travelling down the street (30.38 - 31.28)
  {
    t0: 30.38,
    t1: 31.28,
    follow: 'world',
    pos: [0.35, 1.44, 0.32],
    offset: [-9.6, 1.7, -0.95],
    color: 'purple',
    r0: 0.6,
    r1: 2.6,
    attack: 0.7,
    light: 22,
    particles: true,
  },
  // Final blow: Gojo raises a small Blue spark in his hand (32.96 - 33.86)
  {
    t0: 32.96,
    t1: 33.86,
    follow: 'gojo',
    offset: [0.45, 1.66, 0.14],
    color: 'blue',
    r0: 0.03,
    r1: 0.26,
    attack: 1.5,
    burst: 1.7,
    light: 8,
    particles: true,
  },
];

export interface BeamFx {
  t0: number;
  t1: number;
  from: [number, number, number];
  to: [number, number, number];
  color: FxColor;
  r0: number;
  r1: number;
  core?: boolean;
}
export const BEAMS: BeamFx[] = [
  // Blue palm burst (whiff) after the rush
  {
    t0: 3.82,
    t1: 4.2,
    from: [-0.55, 1.4, 0.2],
    to: [-2.6, 1.35, 0.0],
    color: 'blue',
    r0: 0.2,
    r1: 0.9,
    core: true,
  },
  // Red blast rips across the street toward Sukuna (17.6 - 18.15)
  {
    t0: 17.6,
    t1: 18.15,
    from: [1.85, 1.44, 0.82],
    to: [-5.2, 1.15, -0.48],
    color: 'red',
    r0: 0.25,
    r1: 1.55,
    core: true,
  },
  // Hollow Purple annihilation ray (30.4 - 31.56)
  {
    t0: 30.4,
    t1: 31.56,
    from: [1.3, 1.46, 0.42],
    to: [-9.8, 2.2, -1.0],
    color: 'purple',
    r0: 0.5,
    r1: 2.9,
    core: true,
  },
  // Final blow: short Blue lance that punches Sukuna off his feet (33.86 - 34.06)
  {
    t0: 33.86,
    t1: 34.06,
    from: [-4.5, 1.42, 0.26],
    to: [-5.75, 1.34, -0.16],
    color: 'blue',
    r0: 0.18,
    r1: 0.6,
    core: true,
  },
];

// ------------------------------------------------------------ burst particle clouds
export interface BurstFx {
  t: number;
  d: number; // particle lifetime
  pos: [number, number, number];
  n: number;
  color: FxColor;
  speed: number;
  up?: number;
  gravity?: number;
  spread?: number; // 0..1 directional spread around +Z, 1 = sphere
  size?: number;
  dir?: [number, number, number];
  ring?: boolean;
}
const burst = (
  t: number,
  d: number,
  pos: [number, number, number],
  n: number,
  color: FxColor,
  speed: number,
  o: { g?: number; sp?: number; size?: number; dir?: [number, number, number] } = {}
): BurstFx => ({
  t,
  d,
  pos,
  n,
  color,
  speed,
  gravity: o.g ?? 0,
  spread: o.sp ?? 1,
  size: o.size ?? 0.05,
  dir: o.dir,
});

export const BURSTS: BurstFx[] = [
  // Blue rush trail / palm whiff
  burst(3.26, 0.8, [2.5, 1.3, 0.2], 26, 'blue', 3.4, {
    g: -1.0,
    sp: 0.55,
    size: 0.05,
    dir: [-1, 0.1, 0],
  }),
  burst(3.84, 0.75, [-0.75, 1.35, 0.2], 60, 'blue', 7.5, {
    g: 1.5,
    sp: 0.35,
    size: 0.06,
    dir: [-1, 0.05, 0],
  }),
  burst(3.86, 0.6, [-0.9, 1.35, 0.2], 24, 'white', 2.6, { size: 0.05 }),
  // Sukuna's slashes cutting the car and carving the street (round 15b: all three in view)
  burst(EVENTS.cutCar, 0.6, [4.0, 1.0, -0.85], 34, 'gold', 4.6, {
    g: 5,
    sp: 0.9,
    size: 0.05,
    dir: [0.2, 0.9, 0.3],
  }),
  burst(EVENTS.cutCar, 0.45, [4.0, 1.0, -0.85], 16, 'white', 2.8, { g: 1.5, size: 0.045 }),
  burst(5.68, 0.55, [1.48, 0.2, 1.6], 26, 'crimson', 3.6, {
    g: 5.5,
    sp: 0.7,
    size: 0.045,
    dir: [0.3, 0.9, 0.2],
  }),
  burst(5.68, 0.4, [1.48, 0.2, 1.6], 10, 'white', 2.2, { g: 1.5, size: 0.04 }),
  burst(6.26, 0.5, [-0.1, 0.2, 2.1], 24, 'crimson', 3.4, {
    g: 5.5,
    sp: 0.7,
    size: 0.045,
    dir: [-0.2, 0.9, 0.2],
  }),
  burst(6.26, 0.4, [-0.1, 0.2, 2.1], 10, 'white', 2.2, { g: 1.5, size: 0.04 }),
  // Brawl hit sparks
  burst(7.52, 0.32, [0.2, 1.42, 0.15], 16, 'white', 3.2, { g: 3, sp: 0.8, size: 0.035 }),
  burst(7.72, 0.22, [0.1, 1.42, 0.14], 10, 'white', 2.6, { g: 2, sp: 0.8, size: 0.03 }),
  burst(8.0, 0.36, [0.45, 1.42, 0.18], 24, 'gold', 4.2, { g: 3, sp: 0.8, size: 0.04 }),
  burst(8.57, 0.6, [-0.35, 1.4, 0.12], 42, 'gold', 6.5, {
    g: 4,
    sp: 0.75,
    size: 0.05,
    dir: [-1, 0.1, 0],
  }),
  burst(8.57, 0.5, [-0.35, 1.4, 0.12], 22, 'white', 3.2, { g: 0.5, size: 0.05 }),
  // kick catch contact (small: the caught leg and the clamping arms stay readable)
  burst(EVENTS.throwCatch, 0.32, [-1.04, 1.1, 0.06], 16, 'gold', 2.2, {
    g: 1.5,
    sp: 0.6,
    size: 0.03,
    dir: [1, 0.1, 0],
  }),
  burst(EVENTS.throwCatch, 0.3, [-1.04, 1.1, 0.06], 8, 'white', 1.8, { g: 0.5, size: 0.035 }),
  // Clash lock: forearm contact, light strain, break apart (hold stays clear)
  burst(EVENTS.lockContact, 0.4, [0.0, 1.32, 0.24], 20, 'gold', 3.2, {
    g: 1.5,
    sp: 0.75,
    size: 0.035,
  }),
  burst(EVENTS.lockContact, 0.36, [0.0, 1.32, 0.24], 10, 'white', 2.2, { size: 0.04 }),
  burst(11.2, 0.4, [0.02, 1.24, 0.25], 10, 'gold', 2.2, {
    g: 2,
    sp: 0.6,
    size: 0.03,
    dir: [1, 0.05, 0],
  }),
  burst(11.5, 0.32, [0.0, 1.24, 0.25], 8, 'gold', 2.0, {
    g: 1.6,
    sp: 0.6,
    size: 0.03,
    dir: [1, 0.05, 0],
  }),
  burst(11.72, 0.4, [-0.02, 1.24, 0.25], 10, 'gold', 2.4, {
    g: 2,
    sp: 0.6,
    size: 0.035,
    dir: [-1, 0.05, 0],
  }),
  burst(EVENTS.lockBreak, 0.7, [0.0, 1.32, 0.22], 46, 'white', 7.0, {
    g: 1,
    sp: 0.95,
    size: 0.055,
  }),
  burst(EVENTS.lockBreak, 0.65, [0.0, 1.32, 0.22], 34, 'gold', 6.0, { g: 2, sp: 0.9, size: 0.05 }),
  burst(EVENTS.lockBreak + 0.04, 0.5, [0.0, 1.3, 0.22], 22, 'blue', 4.5, { size: 0.045 }),
  // Taunt: dark aura spills off Sukuna as all four arms unfurl
  burst(12.55, 1.2, [-2.05, 1.5, 0.02], 24, 'crimson', 1.6, { g: -0.9, size: 0.035 }),
  burst(13.35, 0.7, [-1.98, 1.5, 0.02], 18, 'white', 1.8, { g: -0.6, size: 0.035 }),
  // Dismantle barrage impacts across the street
  burst(14.94, 0.7, [2.6, 0.25, 0.35], 28, 'crimson', 4.4, {
    g: 7,
    sp: 0.55,
    size: 0.045,
    dir: [0.5, 0.85, 0.2],
  }),
  burst(15.04, 0.7, [2.0, 0.3, 0.55], 22, 'crimson', 3.8, {
    g: 7,
    sp: 0.6,
    size: 0.04,
    dir: [0.4, 0.9, 0.2],
  }),
  burst(15.24, 0.7, [2.45, 0.3, 0.5], 24, 'crimson', 4.2, {
    g: 7,
    sp: 0.55,
    size: 0.045,
    dir: [0.5, 0.85, 0.2],
  }),
  burst(15.36, 0.7, [3.15, 0.4, 0.2], 26, 'crimson', 4.4, {
    g: 7,
    sp: 0.6,
    size: 0.045,
    dir: [0.6, 0.8, 0.1],
  }),
  burst(15.6, 0.7, [2.5, 0.35, 0.8], 30, 'crimson', 4.6, {
    g: 7,
    sp: 0.55,
    size: 0.045,
    dir: [0.5, 0.85, 0.3],
  }),
  burst(15.92, 0.5, [0.95, 1.34, 0.58], 30, 'blue', 5.5, {
    g: 1.5,
    sp: 0.75,
    size: 0.05,
    dir: [-1, 0.1, 0],
  }),
  burst(15.92, 0.45, [0.95, 1.34, 0.58], 18, 'white', 3.4, { size: 0.05 }),
  // Red charge + blast
  burst(17.6, 0.9, [1.86, 1.42, 0.8], 50, 'red', 7.5, {
    g: 1.2,
    sp: 0.4,
    size: 0.06,
    dir: [-1, 0.02, -0.05],
  }),
  burst(17.76, 0.8, [-3.0, 1.3, -0.25], 60, 'red', 8.0, {
    g: 2.5,
    sp: 0.55,
    size: 0.065,
    dir: [-1, 0.15, -0.1],
  }),
  burst(18.1, 1.1, [-5.3, 0.8, -0.5], 70, 'red', 7.0, {
    g: 6,
    sp: 0.65,
    size: 0.065,
    dir: [0.2, 0.85, 0.15],
  }),
  burst(18.1, 0.9, [-5.3, 0.9, -0.5], 36, 'gold', 4.6, { g: 4, sp: 0.8, size: 0.05 }),
  // New brawl pattern: four-arm clamp on the caught kick, heave, hard landing
  burst(EVENTS.throwCatch, 0.45, [-1.06, 1.1, 0.06], 16, 'gold', 2.4, {
    g: 1.6,
    sp: 0.75,
    size: 0.03,
    dir: [-0.4, 0.2, 0],
  }),
  burst(9.86, 0.4, [-0.75, 1.65, 0.12], 14, 'crimson', 2.6, {
    g: 1.0,
    sp: 0.7,
    size: 0.04,
    dir: [-0.6, 0.4, 0],
  }),
  burst(EVENTS.throwLand, 0.65, [1.4, 0.35, 0.2], 30, 'white', 4.8, {
    g: 6.0,
    sp: 0.7,
    size: 0.05,
    dir: [0.3, 0.9, 0],
  }),
  burst(EVENTS.throwLand, 0.55, [1.4, 0.3, 0.2], 18, 'gold', 3.6, { g: 5.0, sp: 0.6, size: 0.045 }),
  // Domain eruption around Sukuna
  burst(EVENTS.domainCast + 0.04, 1.3, [-5.2, 0.4, -0.5], 80, 'crimson', 7.0, {
    g: -1.8,
    sp: 0.3,
    size: 0.07,
    dir: [0, 1, 0],
  }),
  burst(EVENTS.domainCast + 0.16, 1.0, [-5.2, 1.2, -0.5], 40, 'ink', 5.0, {
    g: -2.4,
    sp: 0.7,
    size: 0.09,
    dir: [0, 1, 0],
  }),
  burst(EVENTS.domainCast + 0.2, 0.9, [-5.2, 0.8, -0.5], 44, 'white', 5.0, { g: 1.5, size: 0.055 }),
  // Domain interior drifting embers
  burst(20.8, 2.4, [-4.8, 0.8, -0.6], 30, 'crimson', 1.2, { g: -0.6, size: 0.04 }),
  burst(21.5, 2.0, [-3.0, 0.9, 0.2], 24, 'crimson', 1.0, { g: -0.5, size: 0.035 }),
  // Barrier blocks (every pulse in EVENTS.barrierHits) and shatter
  burst(EVENTS.barrierHits[1], 0.4, [0.92, 1.25, 0.56], 14, 'blue', 4.6, {
    g: 1,
    sp: 0.75,
    size: 0.045,
    dir: [-1, 0.05, 0],
  }),
  burst(EVENTS.barrierHits[3], 0.4, [0.92, 1.3, 0.56], 14, 'blue', 4.6, {
    g: 1,
    sp: 0.75,
    size: 0.045,
    dir: [-1, 0.05, 0],
  }),
  burst(EVENTS.barrierHits[5], 0.4, [0.92, 1.3, 0.56], 16, 'blue', 4.8, {
    g: 1,
    sp: 0.75,
    size: 0.045,
    dir: [-1, 0.05, 0],
  }),
  burst(EVENTS.barrierHits[7], 0.4, [0.92, 1.2, 0.56], 16, 'blue', 4.8, {
    g: 1,
    sp: 0.75,
    size: 0.045,
    dir: [-1, 0.05, 0],
  }),
  burst(EVENTS.barrierBreak, 0.6, [0.9, 1.32, 0.56], 40, 'blue', 7.0, {
    g: 1.2,
    sp: 0.85,
    size: 0.055,
  }),
  burst(EVENTS.barrierBreak, 0.55, [0.9, 1.32, 0.56], 30, 'white', 5.0, { size: 0.05 }),
  burst(EVENTS.barrierBreak, 0.5, [0.9, 1.32, 0.56], 20, 'gold', 4.4, {
    g: 2,
    sp: 0.85,
    size: 0.045,
  }),
  burst(EVENTS.barrierBreak2, 0.5, [1.2, 1.42, 0.57], 24, 'gold', 5.2, {
    g: 3,
    sp: 0.8,
    size: 0.045,
  }),
  // Gojo rises: blue aura sparks
  burst(25.5, 1.0, [1.55, 1.1, 0.5], 24, 'blue', 2.2, { g: -0.8, size: 0.04 }),
  // Domain shatters
  burst(EVENTS.domainStreetBack, 1.3, [-5.0, 1.2, -0.5], 60, 'crimson', 5.0, { g: 1, size: 0.06 }),
  burst(EVENTS.domainStreetBack, 1.1, [-5.0, 1.4, -0.5], 30, 'ink', 4.0, { g: 0.5, size: 0.07 }),
  burst(EVENTS.domainStreetBack, 0.7, [1.1, 1.3, 0.5], 30, 'white', 3.6, { size: 0.05 }),
  // Final exchange: flurry deflections + palm strike
  burst(27.8, 0.3, [1.3, 1.4, 0.45], 10, 'white', 3.0, { g: 1, sp: 0.8, size: 0.03 }),
  burst(28.0, 0.3, [0.95, 1.2, 0.1], 10, 'white', 3.0, { g: 1, sp: 0.8, size: 0.03 }),
  burst(28.12, 0.3, [0.8, 1.4, 0.0], 12, 'white', 3.2, { g: 1, sp: 0.8, size: 0.03 }),
  burst(28.3, 0.4, [0.86, 1.3, 0.06], 14, 'crimson', 3.6, { g: 2, sp: 0.8, size: 0.035 }),
  burst(28.5, 0.65, [-0.85, 1.38, 0.15], 44, 'gold', 6.5, {
    g: 4,
    sp: 0.75,
    size: 0.05,
    dir: [-1, 0.1, 0],
  }),
  burst(28.5, 0.55, [-0.85, 1.38, 0.15], 24, 'white', 3.4, { g: 0.5, size: 0.05 }),
  burst(28.86, 0.5, [-2.35, 1.0, -0.08], 18, 'white', 3.2, { g: 2, sp: 0.85, size: 0.04 }),
  // Hollow Purple merge + launch + hit
  burst(29.94, 0.8, [0.45, 1.42, 0.66], 26, 'blue', 2.6, { size: 0.045 }),
  burst(30.0, 0.8, [0.45, 1.42, 0.0], 26, 'red', 2.6, { size: 0.045 }),
  burst(30.38, 1.4, [0.3, 1.44, 0.32], 90, 'purple', 9.0, {
    g: 0.5,
    sp: 0.35,
    size: 0.07,
    dir: [-1, 0.04, -0.05],
  }),
  burst(30.74, 1.5, [-3.2, 1.7, -0.2], 140, 'purple', 12.0, {
    g: 0.8,
    sp: 0.7,
    size: 0.08,
    dir: [-0.4, 0.5, -0.2],
  }),
  burst(30.74, 1.3, [-3.2, 1.7, -0.2], 80, 'white', 9.0, { g: 0.2, size: 0.07 }),
  burst(30.86, 1.6, [-8.6, 3.0, -1.0], 70, 'purple', 9.0, { g: 4, sp: 0.8, size: 0.08 }),
  burst(31.44, 0.9, [-6.0, 0.3, -0.45], 40, 'white', 2.6, { g: 2.6, sp: 0.9, size: 0.05 }),
  // Aftermath embers
  burst(31.5, 2.0, [-2.8, 0.5, -0.1], 26, 'purple', 0.9, { g: -0.8, size: 0.045 }),
  burst(31.72, 2.0, [-4.6, 0.6, -0.3], 22, 'gold', 0.8, { g: -0.6, size: 0.04 }),
  // Final blow: lunge, Blue palm, knockback, landing
  burst(33.56, 0.6, [-5.3, 0.25, -0.35], 10, 'white', 2.0, {
    g: 2,
    sp: 0.8,
    size: 0.035,
    dir: [1, 0.2, 0.1],
  }),
  burst(33.7, 0.5, [-4.9, 1.2, -0.2], 16, 'crimson', 3.0, {
    g: 1,
    sp: 0.85,
    size: 0.035,
    dir: [1, 0.1, 0.1],
  }),
  burst(33.86, 0.8, [-4.95, 1.38, 0.16], 54, 'blue', 7.5, {
    g: 1.5,
    sp: 0.4,
    size: 0.055,
    dir: [-1, 0.05, 0],
  }),
  burst(33.86, 0.7, [-4.95, 1.38, 0.16], 30, 'white', 3.4, { size: 0.055 }),
  burst(33.88, 0.7, [-5.15, 1.3, -0.02], 24, 'blue', 5.0, {
    g: 1,
    sp: 0.85,
    size: 0.05,
    dir: [-1, 0.1, -0.05],
  }),
  burst(34.1, 0.7, [-5.4, 1.1, -0.3], 24, 'blue', 4.6, {
    g: 1.2,
    sp: 0.8,
    size: 0.045,
    dir: [-1, 0.1, -0.05],
  }),
  burst(34.42, 0.9, [-6.2, 0.35, -0.42], 30, 'white', 2.6, { g: 2.6, sp: 0.9, size: 0.05 }),
  burst(34.42, 0.9, [-6.2, 0.35, -0.42], 18, 'gold', 2.2, { g: 2.4, sp: 0.9, size: 0.04 }),
];

// Expanding shock rings (on the ground or facing camera).
export interface RingFx {
  t: number;
  d: number;
  pos: [number, number, number];
  color: FxColor;
  r0: number;
  r1: number;
  flat?: boolean; // lies on the ground
}
const ring = (
  t: number,
  d: number,
  pos: [number, number, number],
  color: FxColor,
  r0: number,
  r1: number,
  flat = false
): RingFx => ({ t, d, pos, color, r0, r1, flat });
export const RINGS: RingFx[] = [
  ring(3.86, 0.5, [-0.8, 1.32, 0.2], 'blue', 0.2, 3.2),
  ring(7.72, 0.26, [0.1, 1.42, 0.14], 'white', 0.1, 1.2),
  ring(8.57, 0.42, [-0.4, 1.4, 0.12], 'gold', 0.15, 2.0),
  // Four-arm catch (small, at the caught leg), throw and landing
  ring(EVENTS.throwCatch, 0.26, [-1.06, 1.1, 0.08], 'gold', 0.1, 0.8),
  ring(EVENTS.throwLand, 0.36, [1.4, 0.78, 0.2], 'gold', 0.15, 2.0),
  ring(EVENTS.throwLand, 0.5, [1.4, 0.1, 0.2], 'white', 0.25, 2.8, true),
  // Clash lock: contact and break (no ring over the held gap)
  ring(EVENTS.lockContact, 0.3, [0.0, 1.3, 0.24], 'gold', 0.12, 1.4),
  ring(EVENTS.lockBreak, 0.65, [0.0, 1.3, 0.2], 'white', 0.3, 5.5),
  ring(EVENTS.lockBreak, 0.8, [0.0, 0.06, 0.2], 'gold', 0.5, 6.5, true),
  // Taunt
  ring(12.62, 0.8, [-2.02, 1.45, 0.02], 'crimson', 0.4, 2.6),
  ring(13.42, 0.5, [-1.98, 1.5, 0.02], 'red', 0.2, 1.8),
  // Barrier block + barrage
  ring(15.92, 0.5, [0.95, 1.34, 0.58], 'blue', 0.2, 2.8),
  // Red
  ring(17.74, 0.7, [-2.6, 1.2, -0.18], 'red', 0.4, 5.5),
  ring(18.1, 0.7, [-5.3, 0.8, -0.5], 'crimson', 0.4, 4.2),
  ring(18.14, 0.9, [-5.0, 0.06, -0.5], 'red', 0.6, 7.0, true),
  // Domain eruption
  ring(EVENTS.domainCast + 0.04, 0.9, [-5.2, 0.08, -0.5], 'crimson', 0.5, 11.0, true),
  ring(EVENTS.shrineRise[0], 0.8, [-5.2, 2.2, -0.5], 'ink', 0.5, 6.0),
  ring(EVENTS.domainCut + 0.04, 0.9, [-5.4, 0.08, -0.7], 'crimson', 1.0, 8.0, true),
  // Barrier blocks
  ring(EVENTS.barrierHits[1], 0.36, [0.9, 1.3, 0.56], 'blue', 0.2, 1.7),
  ring(EVENTS.barrierHits[5], 0.36, [0.9, 1.3, 0.56], 'blue', 0.2, 1.8),
  ring(EVENTS.barrierBreak, 0.55, [0.88, 1.32, 0.56], 'blue', 0.3, 3.6),
  ring(EVENTS.barrierBreak + 0.02, 0.7, [0.9, 0.06, 0.56], 'blue', 0.4, 5.0, true),
  // Gojo rises
  ring(25.5, 0.8, [1.6, 0.06, 0.5], 'blue', 0.4, 3.2, true),
  // Domain shatter
  ring(EVENTS.domainStreetBack, 1.0, [-3.2, 0.08, -0.3], 'crimson', 2.0, 16.0, true),
  ring(EVENTS.domainStreetBack, 0.7, [-3.2, 2.0, -0.4], 'crimson', 1.0, 12.0),
  ring(EVENTS.domainStreetBack + 0.02, 0.6, [0.8, 1.3, 0.4], 'white', 0.5, 6.0),
  // Final exchange
  ring(28.5, 0.5, [-0.85, 1.38, 0.15], 'gold', 0.2, 3.2),
  ring(28.5, 0.65, [-0.85, 0.06, 0.15], 'gold', 0.4, 4.5, true),
  ring(28.86, 0.45, [-2.35, 0.8, -0.08], 'white', 0.3, 2.4),
  // Hollow Purple
  ring(30.4, 0.6, [0.3, 1.45, 0.32], 'purple', 0.3, 4.0),
  ring(30.74, 1.3, [-2.6, 1.6, -0.2], 'purple', 1.0, 15.0),
  ring(30.78, 1.5, [-2.6, 0.08, -0.2], 'purple', 1.0, 17.0, true),
  ring(31.05, 1.2, [-5.6, 1.4, -0.45], 'white', 1.0, 10.0),
  // Final blow
  ring(31.44, 0.6, [-5.8, 0.06, -0.42], 'crimson', 0.3, 3.0, true),
  ring(33.86, 0.55, [-4.95, 1.38, 0.16], 'blue', 0.2, 4.2),
  ring(33.86, 0.35, [-4.95, 1.38, 0.16], 'white', 0.1, 2.4),
  ring(33.86, 0.8, [-4.95, 0.06, 0.16], 'blue', 0.4, 6.0, true),
  ring(34.42, 0.6, [-6.2, 0.3, -0.42], 'white', 0.3, 3.2, true),
];

// --------------------------------------------------------- debris tosses (instanced)
// Concrete chunks thrown out of the street at impacts, on closed-form arcs.
export interface ChunkFx {
  t: number;
  pos: [number, number, number];
  vel: [number, number, number];
  spin: number;
  size: number;
  life: number;
}
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function chunksFor(
  t: number,
  pos: [number, number, number],
  n: number,
  power: number,
  seed: number,
  base: [number, number, number]
): ChunkFx[] {
  const rnd = lcg(seed);
  const out: ChunkFx[] = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const sp = (0.35 + rnd() * 0.65) * power;
    const up = (0.6 + rnd() * 0.9) * power;
    out.push({
      t,
      pos: [pos[0] + (rnd() - 0.5) * 0.4, pos[1] + rnd() * 0.25, pos[2] + (rnd() - 0.5) * 0.4],
      vel: [base[0] + Math.cos(a) * sp * 0.5, base[1] + up, base[2] + Math.sin(a) * sp * 0.6],
      spin: (rnd() - 0.5) * 14,
      size: 0.07 + rnd() * 0.2,
      life: 1.2 + rnd() * 1.1,
    });
  }
  return out;
}
export const CHUNKS: ChunkFx[] = [
  ...chunksFor(3.86, [-1.0, 0.2, 0.2], 12, 3.2, 11, [-1.0, 1.6, 0]),
  ...chunksFor(EVENTS.cutCar, [4.0, 0.3, -0.85], 14, 3.4, 21, [0.4, 3.2, -0.2]),
  ...chunksFor(5.68, [1.48, 0.12, 1.6], 10, 3.0, 31, [0.2, 2.8, 0.3]),
  ...chunksFor(6.26, [-0.1, 0.12, 2.1], 10, 3.0, 41, [-0.2, 2.6, 0.4]),
  ...chunksFor(8.57, [-0.6, 0.15, 0.1], 10, 2.6, 51, [-0.8, 2.6, 0]),
  ...chunksFor(EVENTS.throwCatch, [-1.05, 0.15, 0.06], 5, 1.8, 61, [0.7, 2.0, 0]),
  ...chunksFor(EVENTS.throwLand, [1.4, 0.15, 0.2], 14, 3.2, 241, [0.7, 2.8, 0]),
  ...chunksFor(EVENTS.lockBreak, [0.0, 0.2, 0.2], 20, 3.6, 161, [0.0, 3.0, 0]),
  ...chunksFor(14.94, [2.6, 0.15, 0.35], 9, 2.6, 71, [0.5, 2.4, 0.2]),
  ...chunksFor(15.36, [3.0, 0.15, 0.25], 12, 3.0, 81, [0.7, 3.0, 0.2]),
  ...chunksFor(17.76, [-2.8, 0.2, -0.2], 22, 4.6, 91, [-2.6, 3.2, -0.2]),
  ...chunksFor(18.1, [-5.3, 0.3, -0.5], 30, 5.0, 101, [-1.8, 4.6, -0.4]),
  ...chunksFor(EVENTS.shrineRise[0], [-5.2, 0.3, -0.5], 24, 4.4, 111, [0.0, 5.2, 0.0]),
  ...chunksFor(EVENTS.barrierBreak, [0.8, 0.15, 0.56], 12, 3.0, 171, [-1.2, 2.6, 0.2]),
  ...chunksFor(EVENTS.domainStreetBack, [-4.6, 0.5, -0.3], 18, 4.0, 181, [-1.6, 3.4, -0.3]),
  ...chunksFor(28.5, [-1.0, 0.15, 0.12], 12, 2.8, 191, [-1.0, 2.6, 0]),
  ...chunksFor(28.86, [-2.4, 0.15, -0.08], 10, 2.6, 201, [-1.0, 2.4, 0]),
  ...chunksFor(30.62, [-3.4, 0.5, -0.2], 24, 5.0, 121, [-2.2, 3.4, -0.2]),
  ...chunksFor(30.86, [-6.4, 1.2, -0.6], 34, 6.2, 131, [-2.4, 5.0, -0.5]),
  ...chunksFor(31.45, [-5.9, 0.2, -0.45], 14, 2.8, 141, [0.3, 2.2, 0]),
  ...chunksFor(31.44, [-5.8, 0.15, -0.42], 12, 2.6, 211, [-0.5, 2.2, 0]),
  ...chunksFor(33.86, [-4.95, 0.35, 0.0], 26, 4.6, 221, [-2.4, 3.4, -0.2]),
  ...chunksFor(34.42, [-6.2, 0.2, -0.4], 16, 3.2, 231, [-1.2, 2.8, -0.3]),
];

// Cars that get launched/flipped by specific impacts (index into arena car slots).
export const CAR_TOSSES: {
  t: number;
  car: number;
  vel: [number, number, number];
  spin: [number, number, number];
  dur: number;
}[] = [
  // car 1 (behind Gojo) is slashed at 5.0, then tossed away by the barrage
  { t: 15.0, car: 1, vel: [1.8, 4.4, 1.0], spin: [5.0, 1.2, 3.0], dur: 1.8 },
  // car 0 near Sukuna's crash zone gets hammered away by the Red blast
  { t: 17.76, car: 0, vel: [-5.4, 4.6, -1.4], spin: [-6.0, 2.0, 5.0], dur: 2.2 },
  // car 2 in front of the shrine is swallowed and flipped by Purple
  { t: 30.74, car: 2, vel: [-3.4, 6.6, 2.0], spin: [7.0, 2.5, -4.0], dur: 2.4 },
];

// Dust clouds (closed-form expanding smoke puffs, rendered as additive/soft sprites).
export interface DustFx {
  t: number;
  d: number;
  pos: [number, number, number];
  r0: number;
  r1: number;
  n: number;
  color: string;
  rise?: number;
}
export const DUST: DustFx[] = [
  {
    t: EVENTS.cutCar,
    d: 1.3,
    pos: [4.0, 0.7, -0.85],
    r0: 0.3,
    r1: 1.4,
    n: 7,
    color: '#6b6472',
    rise: 0.7,
  },
  { t: 5.68, d: 0.8, pos: [1.48, 0.1, 1.6], r0: 0.16, r1: 0.5, n: 2, color: '#6b6472', rise: 0.18 },
  {
    t: 6.26,
    d: 0.7,
    pos: [-0.1, 0.1, 2.1],
    r0: 0.15,
    r1: 0.45,
    n: 2,
    color: '#6b6472',
    rise: 0.15,
  },
  { t: 8.6, d: 1.2, pos: [-0.7, 0.5, 0.1], r0: 0.3, r1: 1.3, n: 6, color: '#5b5563', rise: 0.6 },
  {
    t: EVENTS.throwLand,
    d: 1.3,
    pos: [1.4, 0.45, 0.2],
    r0: 0.3,
    r1: 1.7,
    n: 8,
    color: '#5b5563',
    rise: 0.7,
  },
  {
    t: EVENTS.lockBreak,
    d: 1.6,
    pos: [0.0, 0.5, 0.2],
    r0: 0.4,
    r1: 2.4,
    n: 9,
    color: '#5b5563',
    rise: 0.7,
  },
  { t: 15.1, d: 1.5, pos: [2.5, 0.5, 0.5], r0: 0.4, r1: 1.8, n: 8, color: '#5b5563', rise: 0.8 },
  { t: 16.6, d: 1.0, pos: [-2.7, 0.4, -0.2], r0: 0.3, r1: 1.4, n: 6, color: '#5b5563', rise: 0.5 },
  {
    t: 18.12,
    d: 2.6,
    pos: [-5.3, 0.8, -0.5],
    r0: 0.7,
    r1: 3.4,
    n: 14,
    color: '#4f4959',
    rise: 1.4,
  },
  { t: 18.9, d: 3.0, pos: [-4.9, 1.6, -0.4], r0: 1.6, r1: 4.2, n: 10, color: '#3d3947', rise: 1.0 },
  {
    t: EVENTS.shrineRise[0],
    d: 3.0,
    pos: [-5.2, 0.8, -0.5],
    r0: 0.8,
    r1: 4.0,
    n: 12,
    color: '#2a1c24',
    rise: 1.2,
  },
  {
    t: EVENTS.domainGrade[1],
    d: 3.2,
    pos: [-4.6, 1.2, -0.4],
    r0: 1.6,
    r1: 5.5,
    n: 14,
    color: '#3b1420',
    rise: 0.8,
  },
  {
    t: EVENTS.barrierBreak,
    d: 1.4,
    pos: [1.2, 0.7, 0.57],
    r0: 0.3,
    r1: 1.8,
    n: 7,
    color: '#4a5a73',
    rise: 0.7,
  },
  {
    t: EVENTS.domainStreetBack,
    d: 2.2,
    pos: [-4.8, 0.7, -0.4],
    r0: 0.8,
    r1: 3.4,
    n: 10,
    color: '#3d2430',
    rise: 1.0,
  },
  { t: 28.5, d: 1.2, pos: [-1.0, 0.5, 0.12], r0: 0.3, r1: 1.5, n: 6, color: '#5b5563', rise: 0.6 },
  { t: 28.9, d: 1.2, pos: [-2.4, 0.5, -0.08], r0: 0.3, r1: 1.6, n: 6, color: '#5b5563', rise: 0.6 },
  {
    t: 30.78,
    d: 3.0,
    pos: [-2.5, 1.1, -0.2],
    r0: 1.2,
    r1: 5.4,
    n: 16,
    color: '#3b2c4a',
    rise: 1.2,
  },
  {
    t: 31.44,
    d: 2.4,
    pos: [-5.8, 0.4, -0.42],
    r0: 0.5,
    r1: 2.4,
    n: 9,
    color: '#4f4959',
    rise: 1.0,
  },
  {
    t: 33.56,
    d: 0.9,
    pos: [-5.3, 0.3, -0.35],
    r0: 0.25,
    r1: 1.1,
    n: 5,
    color: '#5b5563',
    rise: 0.5,
  },
  {
    t: 33.86,
    d: 1.8,
    pos: [-4.95, 1.0, 0.1],
    r0: 0.5,
    r1: 2.6,
    n: 10,
    color: '#3d4f66',
    rise: 0.9,
  },
  {
    t: 34.42,
    d: 1.6,
    pos: [-6.2, 0.4, -0.42],
    r0: 0.4,
    r1: 2.2,
    n: 8,
    color: '#4f4959',
    rise: 0.8,
  },
];

// Ribbon trails that follow a character for a window.
export interface TrailFx {
  t0: number;
  t1: number;
  actor: 'gojo' | 'sukuna';
  color: FxColor;
  width: number;
  h: number;
  lat: number;
}
export const TRAILS: TrailFx[] = [
  { t0: 3.26, t1: 3.86, actor: 'gojo', color: 'blue', width: 0.5, h: 1.15, lat: 0.2 },
  { t0: 17.6, t1: 17.86, actor: 'gojo', color: 'red', width: 0.4, h: 1.35, lat: 0.2 },
  { t0: 17.76, t1: 18.3, actor: 'sukuna', color: 'red', width: 0.6, h: 1.2, lat: 0.0 },
  { t0: 28.32, t1: 28.6, actor: 'gojo', color: 'blue', width: 0.45, h: 1.2, lat: 0.15 },
  { t0: 30.36, t1: 30.68, actor: 'gojo', color: 'purple', width: 0.7, h: 1.4, lat: 0.05 },
  { t0: 30.74, t1: 31.44, actor: 'sukuna', color: 'purple', width: 0.6, h: 1.2, lat: 0.0 },
];

// ---------------------------------------------------------- kanji / typography
export interface KanjiFx {
  t0: number;
  t1: number;
  text: string;
  sub?: string;
  color: FxColor;
  style: 'slam' | 'ink' | 'brush' | 'vertical' | 'tag' | 'band' | 'name';
  pos: 'center' | 'left' | 'right' | 'top' | 'bottom' | 'mid-left' | 'mid-right';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'giant';
  rot?: number;
}
const k = (
  t0: number,
  t1: number,
  text: string,
  color: FxColor,
  style: KanjiFx['style'],
  pos: KanjiFx['pos'],
  size: KanjiFx['size'],
  o: { sub?: string; rot?: number } = {}
): KanjiFx => ({ t0, t1, text, color, style, pos, size, sub: o.sub, rot: o.rot });

export const KANJI: KanjiFx[] = [
  // Face-off title card
  k(0.18, 1.0, '渋谷事変', 'white', 'ink', 'center', 'xl', { sub: 'SHIBUYA INCIDENT — NIGHT' }),
  k(0.4, 1.02, '五条 悟  VS  両面宿儺', 'crimson', 'tag', 'bottom', 'md'),
  k(1.0, 1.7, '五条 悟', 'blue', 'name', 'left', 'lg', { sub: 'GOJO SATORU — THE STRONGEST' }),
  k(1.78, 2.46, '両面宿儺', 'red', 'name', 'right', 'lg', {
    sub: 'RYOMEN SUKUNA — KING OF CURSES',
  }),
  // Limitless Blue
  k(2.36, 2.74, '術式順転', 'blue', 'tag', 'mid-left', 'md', { sub: 'CURSED TECHNIQUE LAPSE' }),
  k(2.76, 3.26, '蒼', 'blue', 'slam', 'mid-left', 'xl', { sub: 'BLUE' }),
  k(3.3, 4.08, '蒼', 'blue', 'brush', 'mid-right', 'lg', { rot: -8 }),
  // Dismantle slashes
  k(4.78, 5.2, '解', 'crimson', 'brush', 'mid-left', 'xl', { rot: -6 }),
  k(5.44, 5.82, '解', 'crimson', 'brush', 'mid-right', 'lg', { rot: 8 }),
  k(6.04, 6.44, '解', 'crimson', 'brush', 'top', 'lg', { rot: -4 }),
  // Brawl calls
  k(8.52, 8.9, '撃', 'gold', 'slam', 'mid-left', 'xl', { sub: 'IMPACT', rot: -7 }),
  k(9.64, 9.96, '反撃', 'gold', 'slam', 'mid-right', 'xl', { sub: 'COUNTER', rot: 6 }),
  k(9.92, 10.42, '投', 'crimson', 'brush', 'mid-left', 'lg', { sub: 'THROW', rot: -5 }),
  k(EVENTS.throwLand, EVENTS.throwLand + 0.46, '砕', 'white', 'slam', 'center', 'md', {
    sub: 'SLAM',
    rot: 4,
  }),
  // Clash lock
  k(10.96, 11.4, '激突', 'white', 'tag', 'top', 'md', { sub: 'CLASH LOCK' }),
  k(11.44, 11.98, '拮抗', 'gold', 'slam', 'top', 'lg', { sub: 'DEADLOCK' }),
  // Taunt
  k(12.62, 13.42, '来い', 'crimson', 'brush', 'mid-left', 'xl', { sub: 'COME ON', rot: -6 }),
  // Dismantle barrage
  k(14.24, 14.9, '解', 'crimson', 'slam', 'center', 'giant', { sub: 'DISMANTLE', rot: -5 }),
  k(14.92, 15.34, '解', 'crimson', 'brush', 'left', 'xl', { rot: 7 }),
  k(15.36, 15.76, '解', 'crimson', 'brush', 'right', 'xl', { rot: -8 }),
  k(15.9, 16.38, '防', 'blue', 'slam', 'center', 'lg', { sub: 'GUARD' }),
  // Reversal Red
  k(16.62, 17.2, '術式反転', 'red', 'tag', 'mid-left', 'md', { sub: 'CURSED TECHNIQUE REVERSAL' }),
  k(17.18, 17.98, '赫', 'red', 'slam', 'center', 'giant', { sub: 'RED' }),
  // Domain
  k(EVENTS.shrineRise[0] - 0.04, 20.86, '領域展開', 'ink', 'ink', 'center', 'giant', {
    sub: 'DOMAIN EXPANSION',
  }),
  k(EVENTS.domainGrade[1], 22.3, '伏魔御廚子', 'crimson', 'vertical', 'mid-right', 'xl', {
    sub: 'MALEVOLENT SHRINE',
  }),
  k(EVENTS.barrierBreak + 0.02, 24.9, '崩', 'blue', 'slam', 'center', 'lg', {
    sub: 'BARRIER BREAK',
  }),
  // Final exchange
  k(EVENTS.shrineShatter[1] - 0.01, 27.56, '最終決戦', 'white', 'tag', 'top', 'md', {
    sub: 'FINAL EXCHANGE',
  }),
  k(28.5, 28.94, '砕', 'gold', 'brush', 'mid-left', 'xl', { rot: -7 }),
  // Hollow Purple
  k(29.34, 29.84, '術式順転「蒼」', 'blue', 'tag', 'mid-right', 'sm'),
  k(29.86, 30.34, '術式反転「赫」', 'red', 'tag', 'mid-right', 'sm'),
  k(29.46, 30.28, '虚式', 'purple', 'tag', 'mid-left', 'md', { sub: 'HOLLOW TECHNIQUE' }),
  k(29.5, 30.44, '茈', 'purple', 'slam', 'center', 'giant', { sub: 'PURPLE' }),
  k(30.44, 31.2, '虚式「茈」', 'purple', 'band', 'top', 'lg', { sub: 'HOLLOW PURPLE' }),
  // Final blow + aftermath
  k(33.9, 34.5, '撃', 'blue', 'slam', 'mid-left', 'xl', { sub: 'FINAL BLOW', rot: -6 }),
  k(34.85, 35.82, '決着', 'white', 'ink', 'center', 'xl', { sub: 'THE CLASH ENDS' }),
  k(35.65, 37.05, '勝者 五条 悟', 'blue', 'name', 'left', 'lg', { sub: 'WINNER — GOJO SATORU' }),
];

// Manga-style hit markers at exact impact times. Kinds: star (spiky burst),
// burst (double star), slash (diagonal cut ticks), ring (clean shock ring).
export const IMPACT_MARKS: {
  t: number;
  d: number;
  x: number;
  y: number;
  color: FxColor;
  scale: number;
  kind?: 'star' | 'burst' | 'slash' | 'ring';
}[] = [
  { t: 3.86, d: 0.3, x: 0.36, y: 0.5, color: 'blue', scale: 1.4, kind: 'burst' },
  { t: 7.72, d: 0.18, x: 0.5, y: 0.52, color: 'white', scale: 0.6, kind: 'star' },
  { t: 8.0, d: 0.22, x: 0.56, y: 0.5, color: 'gold', scale: 0.75, kind: 'star' },
  { t: 8.57, d: 0.32, x: 0.43, y: 0.52, color: 'gold', scale: 1.5, kind: 'burst' },
  { t: EVENTS.throwCatch, d: 0.24, x: 0.42, y: 0.5, color: 'gold', scale: 0.75, kind: 'ring' },
  { t: EVENTS.throwLand, d: 0.34, x: 0.64, y: 0.62, color: 'white', scale: 1.4, kind: 'burst' },
  { t: EVENTS.lockContact, d: 0.22, x: 0.5, y: 0.5, color: 'white', scale: 0.8, kind: 'ring' },
  { t: EVENTS.lockBreak, d: 0.38, x: 0.5, y: 0.5, color: 'white', scale: 1.9, kind: 'burst' },
  { t: 15.92, d: 0.26, x: 0.62, y: 0.5, color: 'blue', scale: 1.1, kind: 'ring' },
  { t: 17.74, d: 0.42, x: 0.36, y: 0.5, color: 'red', scale: 2.1, kind: 'burst' },
  { t: 18.1, d: 0.36, x: 0.62, y: 0.56, color: 'crimson', scale: 1.5, kind: 'star' },
  { t: EVENTS.shrineRise[0], d: 0.36, x: 0.5, y: 0.46, color: 'crimson', scale: 2.0, kind: 'ring' },
  { t: EVENTS.barrierBreak, d: 0.34, x: 0.42, y: 0.5, color: 'blue', scale: 1.6, kind: 'burst' },
  { t: 28.5, d: 0.32, x: 0.42, y: 0.52, color: 'gold', scale: 1.5, kind: 'burst' },
  { t: 30.74, d: 0.5, x: 0.46, y: 0.5, color: 'purple', scale: 2.4, kind: 'burst' },
  { t: 33.86, d: 0.42, x: 0.46, y: 0.52, color: 'blue', scale: 1.9, kind: 'star' },
  { t: 34.42, d: 0.26, x: 0.56, y: 0.62, color: 'white', scale: 1.0, kind: 'ring' },
];
