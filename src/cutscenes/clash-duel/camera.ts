// Camera shot list, snap zooms, impact shake and handheld drift.
import { DURATION, type Ease } from './timeline';

export interface CamState {
  px: number;
  py: number;
  pz: number;
  lx: number;
  ly: number;
  lz: number;
  fov: number;
  roll: number;
}

interface Shot {
  t0: number;
  t1: number;
  a: { p: [number, number, number]; l: [number, number, number]; fov: number; roll?: number };
  b: { p: [number, number, number]; l: [number, number, number]; fov: number; roll?: number };
  ease?: Ease;
  cut?: boolean; // hard cut at t0 (no blending with previous shot)
}

export const SHOTS: Shot[] = [
  // 0. Face-off: crane down the ruined street onto the two fighters
  {
    t0: 0.0,
    t1: 1.05,
    ease: 'out',
    a: { p: [0.6, 7.4, 14.6], l: [0.0, 3.6, -6.0], fov: 46 },
    b: { p: [0.3, 2.3, 9.8], l: [0.0, 1.45, 0.1], fov: 40 },
  },
  // 1. Gojo close-up (white hair, blindfold): camera in front of him
  {
    t0: 1.05,
    t1: 1.95,
    ease: 'inout',
    cut: true,
    a: { p: [0.95, 1.68, 1.78], l: [2.66, 1.6, 0.2], fov: 35, roll: -0.03 },
    b: { p: [1.38, 1.64, 1.3], l: [2.66, 1.58, 0.2], fov: 28, roll: 0.02 },
  },
  // 2. Sukuna close-up (markings, grin)
  {
    t0: 1.95,
    t1: 2.7,
    ease: 'inout',
    cut: true,
    a: { p: [-1.05, 1.62, 1.62], l: [-2.68, 1.56, -0.08], fov: 35, roll: 0.03 },
    b: { p: [-1.45, 1.58, 1.18], l: [-2.68, 1.54, -0.08], fov: 27, roll: -0.02 },
  },
  // 3. Blue charge: low hero angle from Gojo's front-right
  {
    t0: 2.7,
    t1: 3.55,
    ease: 'inout',
    cut: true,
    a: { p: [0.55, 1.35, 2.75], l: [2.62, 1.42, 0.2], fov: 40 },
    b: { p: [1.15, 1.42, 2.15], l: [2.55, 1.42, 0.2], fov: 32 },
  },
  // 4. Blue rush: whip pan ahead of Gojo as he blurs past
  {
    t0: 3.55,
    t1: 4.15,
    ease: 'inout',
    cut: true,
    a: { p: [-3.1, 1.35, 3.3], l: [2.4, 1.35, 0.2], fov: 42, roll: 0.06 },
    b: { p: [-3.5, 1.3, 2.7], l: [-0.6, 1.28, 0.2], fov: 36, roll: -0.05 },
  },
  // 5. Blue palm strike whiff
  {
    t0: 4.15,
    t1: 4.76,
    ease: 'out',
    cut: true,
    a: { p: [-2.9, 1.42, 3.0], l: [-0.75, 1.35, 0.18], fov: 40 },
    b: { p: [-2.35, 1.36, 2.55], l: [-0.85, 1.32, 0.15], fov: 30 },
  },
  // 6. Reset two-shot
  {
    t0: 4.76,
    t1: 5.2,
    ease: 'inout',
    cut: true,
    a: { p: [-0.6, 1.62, 7.2], l: [-1.85, 1.35, -0.05], fov: 42 },
    b: { p: [-0.7, 1.58, 6.7], l: [-1.9, 1.35, -0.05], fov: 40 },
  },
  // 7. Slash 1: Sukuna's crescent flies at Gojo
  {
    t0: 5.2,
    t1: 5.7,
    ease: 'out',
    cut: true,
    a: { p: [-1.5, 1.52, 5.9], l: [-2.15, 1.34, -0.1], fov: 43 },
    b: { p: [-1.3, 1.46, 5.35], l: [-1.9, 1.3, -0.1], fov: 38 },
  },
  // 8. Slash 2 / Gojo jumps
  {
    t0: 5.7,
    t1: 6.4,
    ease: 'inout',
    cut: true,
    a: { p: [-1.25, 0.85, 4.0], l: [0.75, 1.55, 0.3], fov: 45 },
    b: { p: [-0.3, 1.05, 3.5], l: [1.05, 1.55, 0.32], fov: 38 },
  },
  // 9. Slash 3 & roll
  {
    t0: 6.4,
    t1: 7.1,
    ease: 'inout',
    cut: true,
    a: { p: [0.1, 1.46, 4.9], l: [1.15, 1.15, 0.5], fov: 40 },
    b: { p: [0.75, 1.4, 4.5], l: [1.85, 1.1, 0.8], fov: 35 },
  },
  // 10. Approach
  {
    t0: 7.1,
    t1: 7.8,
    ease: 'inout',
    cut: true,
    a: { p: [-0.6, 1.52, 5.5], l: [0.35, 1.3, 0.15], fov: 41 },
    b: { p: [-0.85, 1.5, 5.0], l: [0.0, 1.3, 0.15], fov: 37 },
  },
  // 11. Brawl: jab / cross / block
  {
    t0: 7.8,
    t1: 8.36,
    ease: 'inout',
    cut: true,
    a: { p: [0.45, 1.5, 4.3], l: [-0.2, 1.32, 0.12], fov: 38 },
    b: { p: [0.05, 1.46, 3.8], l: [-0.15, 1.32, 0.12], fov: 34 },
  },
  // 12. Counter exchange
  {
    t0: 8.36,
    t1: 8.95,
    ease: 'inout',
    cut: true,
    a: { p: [-1.75, 1.46, 3.3], l: [-0.15, 1.32, 0.14], fov: 37 },
    b: { p: [-1.25, 1.42, 2.85], l: [-0.25, 1.32, 0.14], fov: 31 },
  },
  // 13. Gojo's hook lands
  {
    t0: 8.95,
    t1: 9.5,
    ease: 'out',
    cut: true,
    a: { p: [0.3, 1.46, 3.0], l: [-0.45, 1.34, 0.12], fov: 36 },
    b: { p: [0.0, 1.4, 2.65], l: [-0.55, 1.32, 0.12], fov: 28 },
  },
  // 14. Kick: low angle from Gojo's front
  {
    t0: 9.5,
    t1: 10.04,
    ease: 'inout',
    cut: true,
    a: { p: [-2.55, 1.1, 3.7], l: [-0.8, 1.28, 0.1], fov: 43 },
    b: { p: [-2.9, 1.18, 3.2], l: [-0.95, 1.28, 0.1], fov: 37 },
  },
  // 15. Sukuna's counter / reset
  {
    t0: 10.04,
    t1: 11.2,
    ease: 'out',
    cut: true,
    a: { p: [0.0, 1.46, 5.4], l: [-0.65, 1.3, 0.08], fov: 41 },
    b: { p: [0.25, 1.46, 5.8], l: [-0.55, 1.3, 0.08], fov: 40 },
  },
  // 16. Sukuna leaps
  {
    t0: 11.2,
    t1: 11.75,
    ease: 'inout',
    cut: true,
    a: { p: [-0.2, 0.86, 4.6], l: [-2.55, 1.75, -0.2], fov: 47 },
    b: { p: [-0.45, 0.95, 5.0], l: [-2.9, 2.0, -0.3], fov: 43 },
  },
  // 17. Dismantle barrage: wide tracking
  {
    t0: 11.75,
    t1: 12.78,
    ease: 'inout',
    cut: true,
    a: { p: [0.25, 1.45, 7.5], l: [-0.35, 1.55, 0.1], fov: 45 },
    b: { p: [0.9, 1.35, 6.5], l: [0.25, 1.5, 0.3], fov: 40 },
  },
  // 18. Gojo cornered, jumping and blocking
  {
    t0: 12.78,
    t1: 13.5,
    ease: 'out',
    cut: true,
    a: { p: [0.85, 1.18, 3.35], l: [2.4, 1.38, 0.86], fov: 39 },
    b: { p: [1.3, 1.3, 2.95], l: [2.3, 1.36, 0.86], fov: 32 },
  },
  // 19. Red charge: push in on Gojo's front
  {
    t0: 13.5,
    t1: 14.74,
    ease: 'inout',
    cut: true,
    a: { p: [0.1, 1.48, 2.45], l: [2.02, 1.42, 0.8], fov: 37, roll: 0.02 },
    b: { p: [0.78, 1.56, 1.65], l: [2.0, 1.44, 0.8], fov: 26, roll: -0.03 },
  },
  // 20. Red blast over Gojo's shoulder toward Sukuna
  {
    t0: 14.74,
    t1: 15.26,
    ease: 'out',
    cut: true,
    a: { p: [3.95, 1.95, 3.3], l: [-2.0, 1.3, 0.0], fov: 48, roll: 0.04 },
    b: { p: [3.6, 1.85, 3.05], l: [-2.4, 1.26, -0.05], fov: 43, roll: -0.03 },
  },
  // 21. Sukuna crash
  {
    t0: 15.26,
    t1: 16.3,
    ease: 'out',
    cut: true,
    a: { p: [-1.35, 1.38, 5.3], l: [-4.65, 1.05, -0.45], fov: 44 },
    b: { p: [-2.15, 1.26, 4.65], l: [-5.05, 0.95, -0.48], fov: 36 },
  },
  // 22. Rubble settles
  {
    t0: 16.3,
    t1: 17.0,
    ease: 'inout',
    cut: true,
    a: { p: [-2.55, 1.28, 4.7], l: [-5.15, 0.95, -0.5], fov: 36 },
    b: { p: [-2.85, 1.22, 4.3], l: [-5.2, 0.95, -0.5], fov: 33 },
  },
  // 23. Sukuna rises / domain begins
  {
    t0: 17.0,
    t1: 17.62,
    ease: 'inout',
    cut: true,
    a: { p: [-2.9, 1.05, 5.9], l: [-5.15, 1.25, -0.48], fov: 40 },
    b: { p: [-2.5, 1.0, 6.6], l: [-5.3, 1.5, -0.48], fov: 45 },
  },
  // 24. Domain reveal: shrine erupts behind Sukuna
  {
    t0: 17.62,
    t1: 18.5,
    ease: 'out',
    cut: true,
    a: { p: [-1.9, 1.0, 7.0], l: [-5.7, 2.2, -0.7], fov: 46, roll: -0.05 },
    b: { p: [-1.0, 1.5, 9.8], l: [-6.0, 3.6, -1.2], fov: 52, roll: 0.03 },
  },
  // 25. Domain wide
  {
    t0: 18.5,
    t1: 19.3,
    ease: 'inout',
    cut: true,
    a: { p: [-0.6, 1.8, 10.8], l: [-5.6, 3.2, -1.2], fov: 52 },
    b: { p: [0.1, 1.9, 9.6], l: [-4.9, 2.7, -1.0], fov: 48 },
  },
  // 26. Gojo inside the domain: front 3/4
  {
    t0: 19.3,
    t1: 20.2,
    ease: 'inout',
    cut: true,
    a: { p: [-0.3, 1.52, 2.45], l: [1.55, 1.48, 0.55], fov: 35 },
    b: { p: [0.22, 1.54, 2.0], l: [1.6, 1.48, 0.55], fov: 28 },
  },
  // 27. Purple merge: both palms come together
  {
    t0: 20.2,
    t1: 21.2,
    ease: 'inout',
    cut: true,
    a: { p: [0.3, 1.54, 2.05], l: [1.65, 1.47, 0.52], fov: 32 },
    b: { p: [0.88, 1.58, 1.68], l: [1.62, 1.48, 0.52], fov: 26 },
  },
  // 28. Purple launch: wide side view of the beam
  {
    t0: 21.2,
    t1: 22.2,
    ease: 'out',
    cut: true,
    a: { p: [0.7, 1.9, 8.4], l: [-1.8, 1.75, -0.15], fov: 53, roll: 0.04 },
    b: { p: [0.1, 2.1, 10.0], l: [-2.2, 1.9, -0.25], fov: 57, roll: -0.02 },
  },
  // 29. Aftermath two-shot: Gojo standing, Sukuna down
  {
    t0: 22.2,
    t1: 23.6,
    ease: 'inout',
    cut: true,
    a: { p: [-1.5, 1.62, 7.7], l: [-2.3, 1.0, -0.1], fov: 44 },
    b: { p: [-1.7, 1.48, 7.1], l: [-2.35, 0.98, -0.1], fov: 42 },
  },
  // 30. Final hero wide
  {
    t0: 23.6,
    t1: DURATION + 0.2,
    ease: 'inout',
    cut: true,
    a: { p: [-1.9, 1.42, 8.8], l: [-1.85, 1.05, -0.1], fov: 43 },
    b: { p: [-2.15, 1.32, 8.1], l: [-1.7, 1.0, -0.1], fov: 40 },
  },
];

// Snap zooms / punch-ins: instant FOV kick that relaxes back.
export const SNAPS: { t: number; d: number; fov: number; push?: number }[] = [
  { t: 1.62, d: 0.22, fov: -6 },
  { t: 2.4, d: 0.22, fov: -6 },
  { t: 4.2, d: 0.28, fov: -7, push: 0.25 },
  { t: 5.3, d: 0.24, fov: -6, push: 0.2 },
  { t: 6.12, d: 0.25, fov: -4 },
  { t: 8.02, d: 0.2, fov: -4 },
  { t: 8.5, d: 0.22, fov: -5 },
  { t: 9.06, d: 0.32, fov: -9, push: 0.4 },
  { t: 9.82, d: 0.22, fov: -5 },
  { t: 10.1, d: 0.32, fov: -8, push: 0.3 },
  { t: 11.86, d: 0.24, fov: -5 },
  { t: 13.1, d: 0.22, fov: -4 },
  { t: 14.76, d: 0.28, fov: -6, push: 0.2 },
  { t: 15.3, d: 0.4, fov: -10, push: 0.5 },
  { t: 17.64, d: 0.42, fov: -9, push: 0.3 },
  { t: 20.96, d: 0.3, fov: -6 },
  { t: 21.68, d: 0.5, fov: -11, push: 0.4 },
  { t: 24.0, d: 0.4, fov: -4 },
];

// Camera shake impulses: t (start), amp (world metres), d (seconds).
export const SHAKES: { t: number; amp: number; d: number }[] = [
  { t: 4.2, amp: 0.07, d: 0.38 },
  { t: 5.32, amp: 0.035, d: 0.22 },
  { t: 5.64, amp: 0.06, d: 0.3 },
  { t: 6.1, amp: 0.03, d: 0.2 },
  { t: 6.44, amp: 0.07, d: 0.35 },
  { t: 8.02, amp: 0.04, d: 0.22 },
  { t: 8.5, amp: 0.055, d: 0.26 },
  { t: 9.06, amp: 0.13, d: 0.5 },
  { t: 9.72, amp: 0.03, d: 0.2 },
  { t: 9.84, amp: 0.05, d: 0.26 },
  { t: 10.1, amp: 0.13, d: 0.5 },
  { t: 11.9, amp: 0.03, d: 0.2 },
  { t: 12.34, amp: 0.04, d: 0.24 },
  { t: 12.72, amp: 0.035, d: 0.22 },
  { t: 13.1, amp: 0.08, d: 0.36 },
  { t: 14.8, amp: 0.07, d: 0.34 },
  { t: 14.96, amp: 0.17, d: 0.75 },
  { t: 15.3, amp: 0.14, d: 0.6 },
  { t: 17.04, amp: 0.1, d: 0.55 },
  { t: 17.64, amp: 0.13, d: 0.85 },
  { t: 18.35, amp: 0.06, d: 0.5 },
  { t: 19.05, amp: 0.05, d: 0.4 },
  { t: 21.4, amp: 0.16, d: 0.85 },
  { t: 21.68, amp: 0.26, d: 1.25 },
  { t: 22.0, amp: 0.11, d: 0.85 },
];

// Continuous rumble windows: amplitude + duration (window start/end).
export const RUMBLES: { t0: number; t1: number; amp: number }[] = [
  { t0: 17.66, t1: 19.3, amp: 0.018 },
  { t0: 21.3, t1: 22.6, amp: 0.03 },
];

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

// cheap deterministic noise
function hash(n: number, seed: number): number {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function noise(t: number, seed: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const a = hash(i, seed);
  const b = hash(i + 1, seed);
  const u = f * f * (3 - 2 * f);
  return (a + (b - a) * u) * 2 - 1;
}

export function evalCamera(T: number): CamState {
  let shot: Shot = SHOTS[SHOTS.length - 1];
  for (const s of SHOTS) {
    if (T >= s.t0 && T <= s.t1) {
      shot = s;
      break;
    }
  }
  const span = shot.t1 - shot.t0 || 1e-6;
  const s = ease(shot.ease, Math.min(1, Math.max(0, (T - shot.t0) / span)));
  const a = shot.a;
  const b = shot.b;
  const out: CamState = {
    px: a.p[0] + (b.p[0] - a.p[0]) * s,
    py: a.p[1] + (b.p[1] - a.p[1]) * s,
    pz: a.p[2] + (b.p[2] - a.p[2]) * s,
    lx: a.l[0] + (b.l[0] - a.l[0]) * s,
    ly: a.l[1] + (b.l[1] - a.l[1]) * s,
    lz: a.l[2] + (b.l[2] - a.l[2]) * s,
    fov: a.fov + (b.fov - a.fov) * s,
    roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * s,
  };

  // handheld drift (stronger during the brawl)
  const drift = T > 7.8 && T < 11.2 ? 0.018 : 0.011;
  out.px += noise(T * 0.9, 1) * drift;
  out.py += noise(T * 1.1, 2) * drift * 0.8;
  out.lx += noise(T * 1.3, 3) * drift * 0.5;
  out.ly += noise(T * 1.2, 4) * drift * 0.5;
  out.roll += noise(T * 0.7, 5) * 0.008;

  // snap zooms
  for (const z of SNAPS) {
    const k = T - z.t;
    if (k < 0 || k > z.d) continue;
    const u = k / z.d;
    const env = Math.exp(-4.2 * u) * (1 - u);
    out.fov += z.fov * Math.min(1, 1.6 * Math.exp(-3.0 * u));
    if (z.push) {
      const dx = out.lx - out.px;
      const dy = out.ly - out.py;
      const dz = out.lz - out.pz;
      const len = Math.hypot(dx, dy, dz) || 1;
      const push = (z.push * env) / len;
      out.px += dx * push * 1.2;
      out.py += dy * push;
      out.pz += dz * push * 1.2;
    }
  }

  // impulse shakes
  for (let i = 0; i < SHAKES.length; i++) {
    const sh = SHAKES[i];
    const k = T - sh.t;
    if (k < 0 || k > sh.d) continue;
    const env = Math.pow(1 - k / sh.d, 1.6) * sh.amp;
    out.px += noise(T * 34, 10 + i) * env;
    out.py += noise(T * 38, 20 + i) * env;
    out.lx += noise(T * 30, 30 + i) * env * 0.7;
    out.ly += noise(T * 33, 40 + i) * env * 0.7;
    out.roll += noise(T * 26, 50 + i) * env * 0.16;
  }
  // continuous rumbles
  for (let i = 0; i < RUMBLES.length; i++) {
    const rb = RUMBLES[i];
    if (T < rb.t0 || T > rb.t1) continue;
    const fade = Math.min(1, (T - rb.t0) / 0.2, (rb.t1 - T) / 0.3);
    out.px += noise(T * 21, 60 + i) * rb.amp * fade;
    out.py += noise(T * 24, 70 + i) * rb.amp * fade;
    out.lx += noise(T * 19, 80 + i) * rb.amp * 0.6 * fade;
    out.ly += noise(T * 22, 90 + i) * rb.amp * 0.6 * fade;
  }
  return out;
}
