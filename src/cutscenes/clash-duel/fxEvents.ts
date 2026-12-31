// Time-stamped effect events read by vfx.ts, overlay.ts and duel.ts.
// All effect rendering is stateless (a pure function of T) so seeks are exact.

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

// ---------------------------------------------------------------- inverted frames
// Black-and-white inverted impact frames (canvas is inverted + desaturated).
export interface InvertFx {
  t: number;
  d: number;
  kind?: 'invert' | 'white' | 'black';
}
export const INVERTS: InvertFx[] = [
  // Blue rush palm strike
  { t: 4.16, d: 0.05 },
  { t: 4.25, d: 0.04 },
  // Brawl: Sukuna's counter lands
  { t: 8.5, d: 0.05 },
  { t: 8.58, d: 0.04 },
  // Gojo's hook lands
  { t: 9.07, d: 0.055 },
  { t: 9.16, d: 0.045 },
  // Sukuna's counter punch lands
  { t: 10.11, d: 0.055 },
  { t: 10.2, d: 0.045 },
  // Dismantle barrier block
  { t: 13.12, d: 0.05 },
  // Red blast
  { t: 14.93, d: 0.06 },
  { t: 15.02, d: 0.045 },
  { t: 15.3, d: 0.055 },
  { t: 15.39, d: 0.045 },
  // Domain expansion slam
  { t: 17.65, d: 0.06 },
  { t: 17.74, d: 0.045 },
  // Hollow Purple
  { t: 21.64, d: 0.065 },
  { t: 21.74, d: 0.05 },
  { t: 21.94, d: 0.06 },
  { t: 22.04, d: 0.05 },
];

// Monochrome flash overlays (alpha peaks then fades).
export const FLASHES: { t: number; d: number; color: string; peak: number }[] = [
  { t: 4.16, d: 0.35, color: '#bfe4ff', peak: 0.62 },
  { t: 9.07, d: 0.26, color: '#ffffff', peak: 0.42 },
  { t: 10.11, d: 0.26, color: '#ffe9e9', peak: 0.42 },
  { t: 13.1, d: 0.28, color: '#a6d8ff', peak: 0.5 },
  { t: 14.93, d: 0.5, color: '#ffd7c9', peak: 0.72 },
  { t: 15.3, d: 0.45, color: '#ffb199', peak: 0.5 },
  { t: 17.65, d: 0.5, color: '#ffffff', peak: 0.68 },
  { t: 21.64, d: 0.6, color: '#f1dcff', peak: 0.72 },
  { t: 21.94, d: 0.5, color: '#ffffff', peak: 0.55 },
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
const G = 0.0;
export const SLASHES: SlashFx[] = [
  // Beat 2 — Sukuna's three opening slashes at Gojo
  {
    t: 5.24,
    dur: 0.26,
    from: [-3.0, 1.5, -0.2],
    to: [3.2, 1.25, 0.35],
    color: 'crimson',
    size: 1.55,
    tilt: 0.22,
    ground: true,
    trail: 0.5,
  },
  {
    t: 5.9,
    dur: 0.28,
    from: [-2.5, 1.35, -0.1],
    to: [3.4, 0.55, 0.35],
    color: 'crimson',
    size: 1.5,
    tilt: -0.3,
    ground: true,
    trail: 0.5,
  },
  {
    t: 6.5,
    dur: 0.24,
    from: [-2.0, 1.2, -0.05],
    to: [3.3, 1.7, 0.8],
    color: 'crimson',
    size: 1.6,
    tilt: 0.42,
    ground: true,
    trail: 0.5,
  },
  // Beat 4 — Dismantle barrage from the air (three waves of four)
  {
    t: 11.8,
    dur: 0.42,
    from: [-2.8, 2.0, -0.3],
    to: [2.6, 1.2, 0.3],
    color: 'crimson',
    size: 1.35,
    tilt: 0.05,
    ground: true,
    trail: 0.55,
  },
  {
    t: 11.86,
    dur: 0.42,
    from: [-2.8, 2.0, -0.3],
    to: [2.9, 0.55, 0.55],
    color: 'crimson',
    size: 1.2,
    tilt: -0.35,
    ground: true,
    trail: 0.55,
  },
  {
    t: 11.98,
    dur: 0.42,
    from: [-2.8, 2.0, -0.3],
    to: [2.4, 1.75, 0.9],
    color: 'crimson',
    size: 1.25,
    tilt: 0.5,
    ground: true,
    trail: 0.55,
  },
  {
    t: 12.06,
    dur: 0.42,
    from: [-2.8, 2.0, -0.3],
    to: [2.2, 0.85, 0.15],
    color: 'crimson',
    size: 1.3,
    tilt: -0.12,
    ground: true,
    trail: 0.55,
  },
  {
    t: 12.16,
    dur: 0.4,
    from: [-2.8, 1.9, -0.3],
    to: [2.5, 1.5, 0.4],
    color: 'crimson',
    size: 1.4,
    tilt: 0.25,
    ground: true,
    trail: 0.5,
  },
  {
    t: 12.24,
    dur: 0.4,
    from: [-2.8, 1.9, -0.3],
    to: [2.8, 0.9, 0.95],
    color: 'crimson',
    size: 1.15,
    tilt: -0.5,
    ground: true,
    trail: 0.5,
  },
  {
    t: 12.36,
    dur: 0.4,
    from: [-2.8, 1.8, -0.3],
    to: [2.3, 1.9, 0.7],
    color: 'crimson',
    size: 1.25,
    tilt: 0.55,
    ground: true,
    trail: 0.5,
  },
  {
    t: 12.42,
    dur: 0.4,
    from: [-2.8, 1.8, -0.3],
    to: [2.6, 0.45, 0.2],
    color: 'crimson',
    size: 1.2,
    tilt: -0.1,
    ground: true,
    trail: 0.5,
  },
  {
    t: 12.52,
    dur: 0.36,
    from: [-2.8, 1.85, -0.3],
    to: [2.45, 1.35, 0.8],
    color: 'crimson',
    size: 1.5,
    tilt: 0.3,
    ground: true,
    trail: 0.45,
  },
  {
    t: 12.58,
    dur: 0.36,
    from: [-2.8, 1.85, -0.3],
    to: [2.5, 0.7, 0.5],
    color: 'crimson',
    size: 1.2,
    tilt: -0.28,
    ground: true,
    trail: 0.45,
  },
  {
    t: 12.68,
    dur: 0.36,
    from: [-2.8, 1.75, -0.3],
    to: [2.7, 1.6, 0.85],
    color: 'crimson',
    size: 1.3,
    tilt: 0.45,
    ground: true,
    trail: 0.45,
  },
  {
    t: 12.74,
    dur: 0.36,
    from: [-2.8, 1.75, -0.3],
    to: [2.8, 1.0, 0.85],
    color: 'crimson',
    size: 1.25,
    tilt: 0.0,
    ground: true,
    trail: 0.45,
  },
  // Domain slashes raining on Gojo (19.0 – 19.4), blocked
  {
    t: 18.96,
    dur: 0.26,
    from: [-3.4, 2.2, 0.1],
    to: [3.0, 1.45, 0.6],
    color: 'crimson',
    size: 1.3,
    tilt: 0.3,
    ground: false,
    trail: 0.4,
  },
  {
    t: 19.04,
    dur: 0.26,
    from: [-3.0, 1.1, 0.2],
    to: [3.0, 1.2, 0.75],
    color: 'crimson',
    size: 1.25,
    tilt: -0.35,
    ground: false,
    trail: 0.4,
  },
  {
    t: 19.14,
    dur: 0.26,
    from: [-2.4, 2.6, 0.3],
    to: [2.9, 1.6, 0.8],
    color: 'crimson',
    size: 1.2,
    tilt: 0.5,
    ground: false,
    trail: 0.4,
  },
  {
    t: 19.22,
    dur: 0.26,
    from: [-2.8, 1.8, 0.2],
    to: [2.9, 0.9, 0.8],
    color: 'crimson',
    size: 1.35,
    tilt: -0.1,
    ground: false,
    trail: 0.4,
  },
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
export const SMEARS: SmearFx[] = [
  { t: 2.98, d: 0.2, x: 0.62, y: 0.56, dir: -1, color: 'blue', scale: 0.55, curve: 0.3 },
  { t: 3.62, d: 0.12, x: 0.5, y: 0.58, dir: -1, color: 'blue', scale: 1.5, curve: 0.05 },
  { t: 3.78, d: 0.12, x: 0.5, y: 0.58, dir: -1, color: 'blue', scale: 1.7, curve: 0.04 },
  { t: 4.12, d: 0.14, x: 0.5, y: 0.55, dir: -1, color: 'blue', scale: 1.3, curve: 0.1 },
  { t: 5.26, d: 0.12, x: 0.5, y: 0.5, dir: 1, color: 'crimson', scale: 1.6, curve: 0.3 },
  { t: 5.92, d: 0.12, x: 0.5, y: 0.5, dir: 1, color: 'crimson', scale: 1.6, curve: -0.3 },
  { t: 6.52, d: 0.12, x: 0.5, y: 0.5, dir: 1, color: 'crimson', scale: 1.6, curve: 0.35 },
  { t: 8.0, d: 0.1, x: 0.5, y: 0.5, dir: -1, color: 'white', scale: 1.0, curve: 0.15 },
  { t: 8.28, d: 0.1, x: 0.5, y: 0.5, dir: -1, color: 'white', scale: 1.1, curve: 0.1 },
  { t: 8.5, d: 0.11, x: 0.5, y: 0.52, dir: 1, color: 'white', scale: 1.35, curve: 0.22 },
  { t: 9.02, d: 0.12, x: 0.5, y: 0.52, dir: -1, color: 'white', scale: 1.4, curve: 0.2 },
  { t: 9.72, d: 0.12, x: 0.5, y: 0.55, dir: -1, color: 'white', scale: 1.4, curve: 0.3 },
  { t: 10.07, d: 0.11, x: 0.5, y: 0.52, dir: 1, color: 'white', scale: 1.4, curve: 0.2 },
  { t: 14.76, d: 0.16, x: 0.5, y: 0.5, dir: -1, color: 'red', scale: 1.9, curve: 0.1 },
  { t: 21.24, d: 0.2, x: 0.5, y: 0.5, dir: -1, color: 'purple', scale: 2.3, curve: 0.06 },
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
  // Gojo gathers Limitless Blue in his palm
  {
    t0: 2.72,
    t1: 4.16,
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
  // Red charge
  {
    t0: 13.56,
    t1: 14.96,
    follow: 'gojo',
    offset: [0.6, 1.44, 0.22],
    color: 'red',
    r0: 0.05,
    r1: 0.42,
    attack: 1.8,
    burst: 2.2,
    light: 10,
    particles: true,
  },
  // Blue half of Hollow Purple (right hand)
  {
    t0: 19.42,
    t1: 21.22,
    follow: 'gojo',
    offset: [0.52, 1.42, 0.36],
    color: 'blue',
    r0: 0.04,
    r1: 0.24,
    attack: 1.2,
    light: 4,
    particles: true,
  },
  // Red half of Hollow Purple (left hand)
  {
    t0: 19.68,
    t1: 21.22,
    follow: 'gojo',
    offset: [0.55, 1.42, -0.34],
    color: 'red',
    r0: 0.04,
    r1: 0.24,
    attack: 1.2,
    light: 4,
    particles: true,
  },
  // Merged Hollow Purple
  {
    t0: 20.14,
    t1: 21.66,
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
  // Purple projectile travelling down the street
  {
    t0: 21.3,
    t1: 22.2,
    follow: 'world',
    pos: [0.6, 1.45, 0.48],
    offset: [-9.4, 1.6, -0.9],
    color: 'purple',
    r0: 0.6,
    r1: 2.6,
    attack: 0.7,
    light: 22,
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
  // Red blast rips across the street toward Sukuna
  {
    t0: 14.8,
    t1: 15.55,
    from: [1.95, 1.44, 0.8],
    to: [-4.4, 1.2, -0.4],
    color: 'red',
    r0: 0.25,
    r1: 1.55,
    core: true,
  },
  // Blue palm burst (whiff) after the rush
  {
    t0: 4.12,
    t1: 4.5,
    from: [-0.55, 1.4, 0.2],
    to: [-2.6, 1.35, 0.0],
    color: 'blue',
    r0: 0.2,
    r1: 0.9,
    core: true,
  },
  // Hollow Purple annihilation ray
  {
    t0: 21.34,
    t1: 22.5,
    from: [1.5, 1.46, 0.5],
    to: [-9.8, 2.2, -1.0],
    color: 'purple',
    r0: 0.5,
    r1: 2.9,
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
const gp = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
export const BURSTS: BurstFx[] = [
  // Blue rush trail / palm attack
  {
    t: 3.58,
    d: 0.8,
    pos: [2.5, 1.3, 0.2],
    n: 26,
    color: 'blue',
    speed: 3.4,
    gravity: -1.0,
    spread: 0.55,
    size: 0.05,
    dir: [-1, 0.1, 0],
  },
  {
    t: 4.14,
    d: 0.75,
    pos: [-0.75, 1.35, 0.2],
    n: 60,
    color: 'blue',
    speed: 7.5,
    gravity: 1.5,
    spread: 0.35,
    size: 0.06,
    dir: [-1, 0.05, 0],
  },
  {
    t: 4.16,
    d: 0.6,
    pos: [-0.9, 1.35, 0.2],
    n: 24,
    color: 'white',
    speed: 2.6,
    gravity: 0,
    spread: 1,
    size: 0.05,
  },
  // Sukuna's slashes hitting the street / car
  {
    t: 5.5,
    d: 0.9,
    pos: [2.85, 0.5, 0.4],
    n: 34,
    color: 'crimson',
    speed: 4.2,
    gravity: 6.5,
    spread: 0.6,
    size: 0.045,
    dir: [0.6, 0.8, 0.1],
  },
  {
    t: 6.2,
    d: 0.9,
    pos: [3.0, 0.3, 0.4],
    n: 44,
    color: 'crimson',
    speed: 4.8,
    gravity: 7.5,
    spread: 0.55,
    size: 0.05,
    dir: [0.5, 0.85, 0.1],
  },
  {
    t: 6.78,
    d: 0.8,
    pos: [3.15, 0.8, 1.2],
    n: 30,
    color: 'crimson',
    speed: 3.8,
    gravity: 6.0,
    spread: 0.6,
    size: 0.045,
    dir: [0.5, 0.7, 0.5],
  },
  // Brawl hit sparks
  {
    t: 8.02,
    d: 0.32,
    pos: [0.2, 1.42, 0.15],
    n: 16,
    color: 'white',
    speed: 3.2,
    gravity: 3,
    spread: 0.8,
    size: 0.035,
  },
  {
    t: 8.5,
    d: 0.36,
    pos: [0.45, 1.42, 0.18],
    n: 24,
    color: 'gold',
    speed: 4.2,
    gravity: 3,
    spread: 0.8,
    size: 0.04,
  },
  {
    t: 9.07,
    d: 0.6,
    pos: [-0.35, 1.4, 0.12],
    n: 42,
    color: 'gold',
    speed: 6.5,
    gravity: 4,
    spread: 0.75,
    size: 0.05,
    dir: [-1, 0.1, 0],
  },
  {
    t: 9.07,
    d: 0.5,
    pos: [-0.35, 1.4, 0.12],
    n: 22,
    color: 'white',
    speed: 3.2,
    gravity: 0.5,
    spread: 1,
    size: 0.05,
  },
  {
    t: 9.84,
    d: 0.45,
    pos: [-1.6, 1.1, 0.05],
    n: 26,
    color: 'gold',
    speed: 4.6,
    gravity: 5,
    spread: 0.8,
    size: 0.045,
  },
  {
    t: 10.1,
    d: 0.55,
    pos: [-1.2, 1.42, 0.08],
    n: 40,
    color: 'gold',
    speed: 6.2,
    gravity: 4,
    spread: 0.75,
    size: 0.05,
    dir: [1, 0.1, 0],
  },
  {
    t: 10.1,
    d: 0.5,
    pos: [-1.2, 1.42, 0.08],
    n: 20,
    color: 'white',
    speed: 3.2,
    gravity: 0.5,
    spread: 1,
    size: 0.05,
  },
  // Dismantle barrage impacts across the street
  {
    t: 12.14,
    d: 0.7,
    pos: [2.7, 0.25, 0.35],
    n: 28,
    color: 'crimson',
    speed: 4.4,
    gravity: 7,
    spread: 0.55,
    size: 0.045,
    dir: [0.5, 0.85, 0.2],
  },
  {
    t: 12.24,
    d: 0.7,
    pos: [2.0, 0.3, 0.55],
    n: 22,
    color: 'crimson',
    speed: 3.8,
    gravity: 7,
    spread: 0.6,
    size: 0.04,
    dir: [0.4, 0.9, 0.2],
  },
  {
    t: 12.44,
    d: 0.7,
    pos: [2.45, 0.3, 0.5],
    n: 24,
    color: 'crimson',
    speed: 4.2,
    gravity: 7,
    spread: 0.55,
    size: 0.045,
    dir: [0.5, 0.85, 0.2],
  },
  {
    t: 12.56,
    d: 0.7,
    pos: [3.15, 0.4, 0.2],
    n: 26,
    color: 'crimson',
    speed: 4.4,
    gravity: 7,
    spread: 0.6,
    size: 0.045,
    dir: [0.6, 0.8, 0.1],
  },
  {
    t: 12.8,
    d: 0.7,
    pos: [2.5, 0.35, 0.8],
    n: 30,
    color: 'crimson',
    speed: 4.6,
    gravity: 7,
    spread: 0.55,
    size: 0.045,
    dir: [0.5, 0.85, 0.3],
  },
  // Barrier blocks at 13.1
  {
    t: 13.12,
    d: 0.5,
    pos: [1.75, 1.35, 0.72],
    n: 30,
    color: 'blue',
    speed: 5.5,
    gravity: 1.5,
    spread: 0.75,
    size: 0.05,
    dir: [-1, 0.1, 0],
  },
  {
    t: 13.12,
    d: 0.45,
    pos: [1.75, 1.35, 0.72],
    n: 18,
    color: 'white',
    speed: 3.4,
    gravity: 0,
    spread: 1,
    size: 0.05,
  },
  {
    t: 19.0,
    d: 0.45,
    pos: [1.8, 1.35, 0.6],
    n: 16,
    color: 'blue',
    speed: 4.5,
    gravity: 1,
    spread: 0.75,
    size: 0.045,
    dir: [-1, 0.1, 0],
  },
  {
    t: 19.08,
    d: 0.45,
    pos: [1.8, 1.3, 0.6],
    n: 16,
    color: 'blue',
    speed: 4.5,
    gravity: 1,
    spread: 0.75,
    size: 0.045,
    dir: [-1, 0.1, 0],
  },
  {
    t: 19.18,
    d: 0.45,
    pos: [1.8, 1.35, 0.6],
    n: 16,
    color: 'blue',
    speed: 4.5,
    gravity: 1,
    spread: 0.75,
    size: 0.045,
    dir: [-1, 0.1, 0],
  },
  // Red charge + blast
  {
    t: 14.8,
    d: 0.9,
    pos: [1.9, 1.42, 0.78],
    n: 50,
    color: 'red',
    speed: 7.5,
    gravity: 1.2,
    spread: 0.4,
    size: 0.06,
    dir: [-1, 0.02, -0.05],
  },
  {
    t: 14.94,
    d: 0.8,
    pos: [-2.7, 1.3, -0.2],
    n: 60,
    color: 'red',
    speed: 8.0,
    gravity: 2.5,
    spread: 0.55,
    size: 0.065,
    dir: [-1, 0.15, -0.1],
  },
  {
    t: 15.3,
    d: 1.1,
    pos: [-5.3, 0.8, -0.5],
    n: 70,
    color: 'red',
    speed: 7.0,
    gravity: 6,
    spread: 0.65,
    size: 0.065,
    dir: [0.2, 0.85, 0.15],
  },
  {
    t: 15.3,
    d: 0.9,
    pos: [-5.3, 0.9, -0.5],
    n: 36,
    color: 'gold',
    speed: 4.6,
    gravity: 4,
    spread: 0.8,
    size: 0.05,
  },
  // Domain expansion eruption around Sukuna
  {
    t: 17.62,
    d: 1.3,
    pos: [-5.2, 0.4, -0.5],
    n: 80,
    color: 'crimson',
    speed: 7.0,
    gravity: -1.8,
    spread: 0.3,
    size: 0.07,
    dir: [0, 1, 0],
  },
  {
    t: 17.66,
    d: 1.0,
    pos: [-5.2, 1.2, -0.5],
    n: 40,
    color: 'ink',
    speed: 5.0,
    gravity: -2.4,
    spread: 0.7,
    size: 0.09,
    dir: [0, 1, 0],
  },
  {
    t: 17.7,
    d: 0.9,
    pos: [-5.2, 0.8, -0.5],
    n: 44,
    color: 'white',
    speed: 5.0,
    gravity: 1.5,
    spread: 1,
    size: 0.055,
  },
  // Hollow Purple merge + launch
  {
    t: 20.2,
    d: 0.8,
    pos: [1.45, 1.42, 0.42],
    n: 26,
    color: 'blue',
    speed: 2.6,
    gravity: 0,
    spread: 1,
    size: 0.045,
  },
  {
    t: 20.3,
    d: 0.9,
    pos: [1.45, 1.42, 0.42],
    n: 26,
    color: 'red',
    speed: 2.6,
    gravity: 0,
    spread: 1,
    size: 0.045,
  },
  {
    t: 21.34,
    d: 1.4,
    pos: [1.4, 1.46, 0.48],
    n: 90,
    color: 'purple',
    speed: 9.0,
    gravity: 0.5,
    spread: 0.35,
    size: 0.07,
    dir: [-1, 0.04, -0.05],
  },
  {
    t: 21.66,
    d: 1.5,
    pos: [-3.2, 2.0, -0.5],
    n: 140,
    color: 'purple',
    speed: 12.0,
    gravity: 0.8,
    spread: 0.7,
    size: 0.08,
    dir: [-0.4, 0.5, -0.2],
  },
  {
    t: 21.66,
    d: 1.3,
    pos: [-3.2, 2.0, -0.5],
    n: 80,
    color: 'white',
    speed: 9.0,
    gravity: 0.2,
    spread: 1,
    size: 0.07,
  },
  {
    t: 21.74,
    d: 1.6,
    pos: [-8.6, 3.0, -1.0],
    n: 70,
    color: 'purple',
    speed: 9.0,
    gravity: 4.0,
    spread: 0.8,
    size: 0.08,
  },
  {
    t: 22.42,
    d: 0.9,
    pos: [-5.9, 0.3, -0.5],
    n: 40,
    color: 'white',
    speed: 2.6,
    gravity: 2.6,
    spread: 0.9,
    size: 0.05,
  },
  // Aftermath embers
  {
    t: 23.6,
    d: 2.4,
    pos: [0.9, 0.4, 0.4],
    n: 26,
    color: 'purple',
    speed: 0.9,
    gravity: -0.8,
    spread: 1,
    size: 0.045,
  },
  {
    t: 23.8,
    d: 2.2,
    pos: [-2.4, 0.5, 0.0],
    n: 22,
    color: 'gold',
    speed: 0.8,
    gravity: -0.6,
    spread: 1,
    size: 0.04,
  },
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
export const RINGS: RingFx[] = [
  { t: 4.16, d: 0.5, pos: [-0.8, 1.32, 0.2], color: 'blue', r0: 0.2, r1: 3.2 },
  { t: 9.07, d: 0.42, pos: [-0.4, 1.4, 0.12], color: 'gold', r0: 0.15, r1: 2.0 },
  { t: 10.1, d: 0.42, pos: [-1.2, 1.4, 0.08], color: 'gold', r0: 0.15, r1: 2.2 },
  { t: 13.12, d: 0.5, pos: [1.78, 1.35, 0.7], color: 'blue', r0: 0.2, r1: 2.8 },
  { t: 14.94, d: 0.7, pos: [-2.4, 1.2, -0.15], color: 'red', r0: 0.4, r1: 5.5 },
  { t: 15.3, d: 0.7, pos: [-5.3, 0.8, -0.5], color: 'crimson', r0: 0.4, r1: 4.2 },
  { t: 15.34, d: 0.9, pos: [-5.0, 0.06, -0.5], color: 'red', r0: 0.6, r1: 7.0, flat: true },
  { t: 17.64, d: 0.9, pos: [-5.2, 0.08, -0.5], color: 'crimson', r0: 0.5, r1: 11.0, flat: true },
  { t: 17.66, d: 0.8, pos: [-5.2, 2.2, -0.5], color: 'ink', r0: 0.5, r1: 6.0 },
  { t: 21.36, d: 0.6, pos: [0.6, 1.45, 0.48], color: 'purple', r0: 0.3, r1: 4.0 },
  { t: 21.66, d: 1.3, pos: [-2.6, 1.8, -0.4], color: 'purple', r0: 1.0, r1: 15.0 },
  { t: 21.7, d: 1.5, pos: [-2.6, 0.08, -0.4], color: 'purple', r0: 1.0, r1: 17.0, flat: true },
  { t: 21.98, d: 1.2, pos: [-5.4, 1.4, -0.5], color: 'white', r0: 1.0, r1: 10.0 },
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
  ...chunksFor(4.16, [-1.0, 0.2, 0.2], 12, 3.2, 11, [-1.0, 1.6, 0]),
  ...chunksFor(5.64, [2.85, 0.5, 0.4], 12, 3.4, 21, [0.9, 3.2, 0.2]),
  ...chunksFor(6.24, [3.0, 0.2, 0.4], 16, 3.8, 31, [0.7, 3.6, 0.2]),
  ...chunksFor(6.82, [3.1, 0.6, 1.15], 12, 3.2, 41, [0.8, 2.8, 0.6]),
  ...chunksFor(9.07, [-0.6, 0.15, 0.1], 10, 2.6, 51, [-0.8, 2.6, 0]),
  ...chunksFor(10.1, [-1.7, 0.15, 0.05], 12, 2.8, 61, [0.9, 2.8, 0]),
  ...chunksFor(12.14, [2.7, 0.15, 0.35], 9, 2.6, 71, [0.5, 2.4, 0.2]),
  ...chunksFor(12.56, [3.1, 0.15, 0.25], 12, 3.0, 81, [0.7, 3.0, 0.2]),
  ...chunksFor(14.96, [-2.8, 0.2, -0.2], 22, 4.6, 91, [-2.6, 3.2, -0.2]),
  ...chunksFor(15.3, [-5.3, 0.6, -0.5], 34, 5.4, 101, [-1.8, 4.6, -0.4]),
  ...chunksFor(17.64, [-5.2, 0.3, -0.5], 24, 4.4, 111, [0.0, 5.2, 0.0]),
  ...chunksFor(21.5, [-3.4, 0.5, -0.2], 24, 5.0, 121, [-2.2, 3.4, -0.2]),
  ...chunksFor(21.7, [-6.6, 1.4, -0.7], 36, 6.4, 131, [-2.4, 5.0, -0.5]),
  ...chunksFor(22.42, [-5.8, 0.2, -0.5], 14, 2.8, 141, [0.3, 2.2, 0]),
];

// Cars that get launched/flipped by specific impacts (index into arena car slots).
export const CAR_TOSSES: {
  t: number;
  car: number;
  vel: [number, number, number];
  spin: [number, number, number];
  dur: number;
}[] = [
  // car 1 (the one parked behind Gojo, x ≈ 3.6) is split by Sukuna's first slashes -> handled by car cut; tossed by barrage
  { t: 12.2, car: 1, vel: [1.8, 4.4, 1.0], spin: [5.0, 1.2, 3.0], dur: 1.8 },
  // car 0 near Sukuna's landing zone gets hammered away by the Red blast
  { t: 14.96, car: 0, vel: [-5.4, 4.6, -1.4], spin: [-6.0, 2.0, 5.0], dur: 2.2 },
  // car 2 in front of the shrine flips into the air on Purple
  { t: 21.58, car: 2, vel: [-3.4, 6.6, 2.0], spin: [7.0, 2.5, -4.0], dur: 2.4 },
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
  { t: 5.64, d: 1.4, pos: [2.9, 0.6, 0.4], r0: 0.3, r1: 1.5, n: 7, color: '#6b6472', rise: 0.7 },
  { t: 6.24, d: 1.6, pos: [3.0, 0.5, 0.45], r0: 0.4, r1: 1.9, n: 9, color: '#6b6472', rise: 0.8 },
  { t: 9.1, d: 1.2, pos: [-0.7, 0.5, 0.1], r0: 0.3, r1: 1.3, n: 6, color: '#5b5563', rise: 0.6 },
  { t: 12.3, d: 1.5, pos: [2.5, 0.5, 0.5], r0: 0.4, r1: 1.8, n: 8, color: '#5b5563', rise: 0.8 },
  { t: 14.0, d: 1.0, pos: [-2.7, 0.4, -0.2], r0: 0.3, r1: 1.4, n: 6, color: '#5b5563', rise: 0.5 },
  {
    t: 15.32,
    d: 2.6,
    pos: [-5.3, 0.8, -0.5],
    r0: 0.7,
    r1: 3.4,
    n: 14,
    color: '#4f4959',
    rise: 1.4,
  },
  { t: 16.4, d: 3.0, pos: [-4.8, 2.0, -0.4], r0: 2.0, r1: 4.6, n: 12, color: '#3d3947', rise: 1.0 },
  {
    t: 17.66,
    d: 3.0,
    pos: [-5.2, 0.8, -0.5],
    r0: 0.8,
    r1: 4.0,
    n: 12,
    color: '#2a1c24',
    rise: 1.2,
  },
  {
    t: 21.72,
    d: 3.4,
    pos: [-2.6, 1.2, -0.4],
    r0: 1.4,
    r1: 6.0,
    n: 18,
    color: '#3b2c4a',
    rise: 1.2,
  },
  { t: 22.5, d: 2.6, pos: [-5.8, 0.5, -0.5], r0: 0.5, r1: 2.2, n: 8, color: '#45404f', rise: 0.8 },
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
  { t0: 3.56, t1: 4.16, actor: 'gojo', color: 'blue', width: 0.5, h: 1.15, lat: 0.2 },
  { t0: 14.78, t1: 15.0, actor: 'gojo', color: 'red', width: 0.4, h: 1.35, lat: 0.2 },
  { t0: 21.3, t1: 21.62, actor: 'gojo', color: 'purple', width: 0.7, h: 1.4, lat: 0.05 },
  { t0: 21.5, t1: 22.1, actor: 'sukuna', color: 'purple', width: 0.6, h: 1.2, lat: 0.0 },
  { t0: 15.0, t1: 15.52, actor: 'sukuna', color: 'red', width: 0.6, h: 1.2, lat: 0.0 },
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
export const KANJI: KanjiFx[] = [
  // Face-off title card
  {
    t0: 0.18,
    t1: 1.1,
    text: '渋谷事変',
    sub: 'SHIBUYA INCIDENT — NIGHT',
    color: 'white',
    style: 'ink',
    pos: 'center',
    size: 'xl',
  },
  {
    t0: 0.42,
    t1: 1.12,
    text: '五条 悟  VS  両面宿儺',
    color: 'crimson',
    style: 'tag',
    pos: 'bottom',
    size: 'md',
  },
  {
    t0: 1.16,
    t1: 1.98,
    text: '五条 悟',
    sub: 'GOJO SATORU — THE STRONGEST',
    color: 'blue',
    style: 'name',
    pos: 'left',
    size: 'lg',
  },
  {
    t0: 2.04,
    t1: 2.72,
    text: '両面宿儺',
    sub: 'RYOMEN SUKUNA — KING OF CURSES',
    color: 'red',
    style: 'name',
    pos: 'right',
    size: 'lg',
  },
  // Blue
  {
    t0: 2.6,
    t1: 3.04,
    text: '術式順転',
    sub: 'CURSED TECHNIQUE LAPSE',
    color: 'blue',
    style: 'tag',
    pos: 'mid-left',
    size: 'md',
  },
  {
    t0: 3.06,
    t1: 3.6,
    text: '蒼',
    sub: 'BLUE',
    color: 'blue',
    style: 'slam',
    pos: 'mid-left',
    size: 'xl',
  },
  {
    t0: 3.62,
    t1: 4.4,
    text: '蒼',
    color: 'blue',
    style: 'brush',
    pos: 'mid-right',
    size: 'lg',
    rot: -8,
  },
  // Dismantle slashes
  {
    t0: 5.26,
    t1: 5.72,
    text: '解',
    color: 'crimson',
    style: 'brush',
    pos: 'mid-left',
    size: 'xl',
    rot: -6,
  },
  {
    t0: 5.94,
    t1: 6.34,
    text: '解',
    color: 'crimson',
    style: 'brush',
    pos: 'mid-right',
    size: 'lg',
    rot: 8,
  },
  {
    t0: 6.52,
    t1: 6.94,
    text: '解',
    color: 'crimson',
    style: 'brush',
    pos: 'top',
    size: 'lg',
    rot: -4,
  },
  // Brawl calls
  {
    t0: 9.02,
    t1: 9.4,
    text: '撃',
    sub: 'IMPACT',
    color: 'gold',
    style: 'slam',
    pos: 'mid-left',
    size: 'xl',
    rot: -7,
  },
  {
    t0: 10.06,
    t1: 10.44,
    text: '反撃',
    sub: 'COUNTER',
    color: 'gold',
    style: 'slam',
    pos: 'mid-right',
    size: 'xl',
    rot: 6,
  },
  // Dismantle barrage
  {
    t0: 11.42,
    t1: 12.05,
    text: '解',
    sub: 'DISMANTLE',
    color: 'crimson',
    style: 'slam',
    pos: 'center',
    size: 'giant',
    rot: -5,
  },
  {
    t0: 12.08,
    t1: 12.5,
    text: '解',
    color: 'crimson',
    style: 'brush',
    pos: 'left',
    size: 'xl',
    rot: 7,
  },
  {
    t0: 12.52,
    t1: 12.95,
    text: '解',
    color: 'crimson',
    style: 'brush',
    pos: 'right',
    size: 'xl',
    rot: -8,
  },
  {
    t0: 13.08,
    t1: 13.6,
    text: '防',
    sub: 'GUARD',
    color: 'blue',
    style: 'slam',
    pos: 'center',
    size: 'lg',
  },
  // Red
  {
    t0: 13.66,
    t1: 14.3,
    text: '術式反転',
    sub: 'CURSED TECHNIQUE REVERSAL',
    color: 'red',
    style: 'tag',
    pos: 'mid-left',
    size: 'md',
  },
  {
    t0: 14.28,
    t1: 15.3,
    text: '赫',
    sub: 'RED',
    color: 'red',
    style: 'slam',
    pos: 'center',
    size: 'giant',
  },
  // Domain
  {
    t0: 17.56,
    t1: 18.62,
    text: '領域展開',
    sub: 'DOMAIN EXPANSION',
    color: 'ink',
    style: 'ink',
    pos: 'center',
    size: 'giant',
  },
  {
    t0: 18.18,
    t1: 19.28,
    text: '伏魔御廚子',
    sub: 'MALEVOLENT SHRINE',
    color: 'crimson',
    style: 'vertical',
    pos: 'mid-right',
    size: 'xl',
  },
  // Purple
  {
    t0: 19.2,
    t1: 19.72,
    text: '術式順転「蒼」',
    color: 'blue',
    style: 'tag',
    pos: 'mid-right',
    size: 'sm',
  },
  {
    t0: 19.76,
    t1: 20.32,
    text: '術式反転「赫」',
    color: 'red',
    style: 'tag',
    pos: 'mid-right',
    size: 'sm',
  },
  {
    t0: 20.36,
    t1: 21.18,
    text: '虚式',
    sub: 'HOLLOW TECHNIQUE',
    color: 'purple',
    style: 'tag',
    pos: 'mid-left',
    size: 'md',
  },
  {
    t0: 20.4,
    t1: 21.34,
    text: '茈',
    sub: 'PURPLE',
    color: 'purple',
    style: 'slam',
    pos: 'center',
    size: 'giant',
  },
  {
    t0: 21.34,
    t1: 22.1,
    text: '虚式「茈」',
    sub: 'HOLLOW PURPLE',
    color: 'purple',
    style: 'band',
    pos: 'top',
    size: 'lg',
  },
  // Aftermath
  {
    t0: 23.58,
    t1: 24.5,
    text: '決着',
    sub: 'THE CLASH ENDS',
    color: 'white',
    style: 'ink',
    pos: 'center',
    size: 'xl',
  },
  {
    t0: 24.42,
    t1: 26.1,
    text: '勝者 五条 悟',
    sub: 'WINNER — GOJO SATORU',
    color: 'blue',
    style: 'name',
    pos: 'left',
    size: 'lg',
  },
];

// Small-red-tick hit markers (manga style) at exact impact times.
export const IMPACT_MARKS: {
  t: number;
  d: number;
  x: number;
  y: number;
  color: FxColor;
  scale: number;
}[] = [
  { t: 4.16, d: 0.3, x: 0.36, y: 0.5, color: 'blue', scale: 1.4 },
  { t: 8.02, d: 0.2, x: 0.5, y: 0.52, color: 'white', scale: 0.7 },
  { t: 8.5, d: 0.22, x: 0.56, y: 0.5, color: 'gold', scale: 0.8 },
  { t: 9.07, d: 0.32, x: 0.43, y: 0.52, color: 'gold', scale: 1.4 },
  { t: 9.84, d: 0.2, x: 0.44, y: 0.56, color: 'white', scale: 0.7 },
  { t: 10.1, d: 0.32, x: 0.58, y: 0.52, color: 'gold', scale: 1.4 },
  { t: 13.12, d: 0.26, x: 0.62, y: 0.5, color: 'blue', scale: 1.0 },
  { t: 14.94, d: 0.42, x: 0.38, y: 0.5, color: 'red', scale: 2.0 },
  { t: 15.3, d: 0.36, x: 0.66, y: 0.56, color: 'crimson', scale: 1.6 },
  { t: 17.65, d: 0.36, x: 0.5, y: 0.46, color: 'crimson', scale: 1.8 },
  { t: 21.66, d: 0.5, x: 0.46, y: 0.5, color: 'purple', scale: 2.4 },
];
