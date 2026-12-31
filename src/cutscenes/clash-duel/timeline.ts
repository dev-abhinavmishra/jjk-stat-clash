// Choreography timeline for the Gojo vs Sukuna clash duel.
// Everything is evaluated as a pure function of time T so the duel can be
// seeked, paused and replayed deterministically.

export const DURATION = 26.4;

export type Ease = 'lin' | 'in' | 'out' | 'inout';

export interface Beat {
  id: string;
  t: number;
  label: string;
}

export const BEATS: Beat[] = [
  { id: 'faceoff', t: 0.0, label: 'Face-off' },
  { id: 'blue', t: 2.7, label: 'Limitless Blue' },
  { id: 'slash', t: 5.2, label: 'Dismantle slash' },
  { id: 'brawl', t: 7.8, label: 'Hand-to-hand' },
  { id: 'dismantle', t: 11.2, label: 'Dismantle barrage' },
  { id: 'red', t: 14.2, label: 'Reversal Red' },
  { id: 'domain', t: 17.0, label: 'Domain Expansion' },
  { id: 'purple', t: 20.2, label: 'Hollow Purple' },
  { id: 'aftermath', t: 22.3, label: 'Aftermath' },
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

const HALF_PI = Math.PI / 2;

export const GOJO_YAW = -HALF_PI; // faces -X
export const SUKUNA_YAW = HALF_PI; // faces +X

// ---------------------------------------------------------------- root motion
export const GOJO_ROOT: RootKey[] = [
  { t: 0.0, x: 2.7, z: 0.2, yaw: GOJO_YAW },
  { t: 3.55, x: 2.7, z: 0.2 },
  { t: 3.74, x: 1.95, y: 0.14, z: 0.2, ease: 'in' },
  { t: 4.02, x: -0.25, y: 0.06, z: 0.2, ease: 'out' },
  { t: 4.14, x: -0.5, y: 0, z: 0.2, ease: 'out' },
  { t: 4.5, x: -0.5, z: 0.2 },
  { t: 4.78, x: -0.28, z: 0.26, ease: 'inout' },
  { t: 5.32, x: -0.28, z: 0.26 },
  { t: 5.62, x: 0.9, z: 0.32, ease: 'out' },
  { t: 5.93, x: 0.9, z: 0.32 },
  { t: 6.1, x: 1.08, y: 0.82, z: 0.34, ease: 'out' },
  { t: 6.26, x: 1.3, y: 0.74, z: 0.34, ease: 'lin' },
  { t: 6.42, x: 1.46, y: 0, z: 0.34, ease: 'in' },
  { t: 6.55, x: 1.46, z: 0.34 },
  { t: 6.94, x: 2.2, z: 1.0, ease: 'inout' },
  { t: 7.03, x: 2.2, z: 1.0 },
  { t: 7.75, x: 1.05, z: 0.22, ease: 'inout' },
  { t: 7.8, x: 1.05, z: 0.22 },
  { t: 8.02, x: 0.48, z: 0.14, ease: 'out' },
  { t: 8.1, x: 0.48, z: 0.14 },
  { t: 8.32, x: 0.26, z: 0.12, ease: 'out' },
  { t: 8.42, x: 0.26, z: 0.12 },
  { t: 8.64, x: 1.0, z: 0.2, ease: 'out' },
  { t: 8.86, x: 1.0, z: 0.2 },
  { t: 9.06, x: 0.22, z: 0.12, ease: 'in' },
  { t: 9.5, x: 0.22, z: 0.12 },
  { t: 9.55, x: 0.3, z: 0.12 },
  { t: 9.75, x: -0.55, z: 0.1, ease: 'inout' },
  { t: 10.04, x: -0.55, z: 0.1 },
  { t: 10.3, x: 0.85, y: 0.2, z: 0.15, ease: 'out' },
  { t: 10.54, x: 1.38, y: 0, z: 0.2, ease: 'in' },
  { t: 11.2, x: 1.38, z: 0.2 },
  { t: 11.85, x: 1.38, z: 0.2 },
  { t: 12.22, x: 2.3, z: 0.3, ease: 'out' },
  { t: 12.26, x: 2.3, z: 0.3 },
  { t: 12.66, x: 2.52, z: 0.95, ease: 'inout' },
  { t: 12.72, x: 2.52, z: 0.95 },
  { t: 12.88, x: 2.52, y: 0.78, z: 0.9, ease: 'out' },
  { t: 13.02, x: 2.46, y: 0.42, z: 0.88, ease: 'lin' },
  { t: 13.14, x: 2.34, y: 0, z: 0.84, ease: 'in' },
  { t: 13.4, x: 2.34, z: 0.84 },
  { t: 13.48, x: 2.05, z: 0.8, ease: 'out' },
  { t: 14.2, x: 2.0, z: 0.8 },
  { t: 14.74, x: 2.0, z: 0.8 },
  { t: 14.96, x: 1.58, z: 0.7, ease: 'out' },
  { t: 15.5, x: 1.58, z: 0.7 },
  { t: 16.1, x: 1.5, z: 0.62, ease: 'inout' },
  { t: 17.0, x: 1.42, z: 0.55 },
  { t: 19.0, x: 1.42, z: 0.55 },
  { t: 19.3, x: 1.72, z: 0.55, ease: 'out' },
  { t: 19.9, x: 1.68, z: 0.52, ease: 'inout' },
  { t: 21.2, x: 1.68, z: 0.52 },
  { t: 21.42, x: 1.34, z: 0.48, ease: 'out' },
  { t: 22.4, x: 1.3, z: 0.48 },
  { t: 23.2, x: 1.05, z: 0.42, ease: 'inout' },
  { t: 26.6, x: 1.0, z: 0.4 },
];

export const SUKUNA_ROOT: RootKey[] = [
  { t: 0.0, x: -2.7, z: -0.1, yaw: SUKUNA_YAW },
  { t: 3.92, x: -2.7, z: -0.1 },
  { t: 4.2, x: -3.6, z: -0.32, ease: 'out' },
  { t: 4.95, x: -3.6, z: -0.32 },
  { t: 5.2, x: -3.25, z: -0.22, ease: 'inout' },
  { t: 5.5, x: -3.25, z: -0.22 },
  { t: 5.7, x: -2.65, z: -0.12, ease: 'inout' },
  { t: 6.3, x: -2.65, z: -0.12 },
  { t: 6.45, x: -2.15, z: -0.05, ease: 'inout' },
  { t: 6.95, x: -2.15, z: -0.05 },
  { t: 7.1, x: -2.15, z: -0.05 },
  { t: 7.76, x: -1.05, z: 0.14, ease: 'inout' },
  { t: 8.14, x: -1.05, z: 0.14 },
  { t: 8.36, x: -1.56, z: 0.1, ease: 'out' },
  { t: 8.4, x: -1.56, z: 0.1 },
  { t: 8.7, x: -0.78, z: 0.12, ease: 'in' },
  { t: 8.84, x: -0.7, z: 0.12 },
  { t: 8.98, x: -0.52, z: 0.12, ease: 'out' },
  { t: 9.3, x: -1.72, y: 0.1, z: 0.05, ease: 'out' },
  { t: 9.44, x: -1.92, y: 0, z: 0.0, ease: 'in' },
  { t: 9.78, x: -1.92, z: 0.0 },
  { t: 10.02, x: -2.58, z: 0.0, ease: 'out' },
  { t: 10.12, x: -2.44, z: 0.0, ease: 'out' },
  { t: 11.1, x: -2.44, z: 0.0 },
  { t: 11.36, x: -2.78, y: 0.52, z: -0.2, ease: 'out' },
  { t: 11.6, x: -2.92, y: 0.95, z: -0.32, ease: 'out' },
  { t: 13.5, x: -2.92, y: 0.95, z: -0.32 },
  { t: 13.95, x: -2.72, y: 0, z: -0.2, ease: 'in' },
  { t: 14.86, x: -2.72, z: -0.2 },
  { t: 15.1, x: -4.25, y: 0.65, z: -0.42, ease: 'out' },
  { t: 15.32, x: -5.05, y: 0.3, z: -0.5, ease: 'lin' },
  { t: 15.52, x: -5.35, y: 0, z: -0.52, ease: 'in' },
  { t: 16.9, x: -5.35, z: -0.52 },
  { t: 17.0, x: -5.25, z: -0.5 },
  { t: 19.2, x: -5.25, z: -0.5 },
  { t: 19.9, x: -4.55, z: -0.36, ease: 'inout' },
  { t: 21.44, x: -4.55, z: -0.36 },
  { t: 21.86, x: -5.35, y: 0.85, z: -0.48, ease: 'out' },
  { t: 22.42, x: -5.95, y: 0, z: -0.5, ease: 'in' },
  { t: 26.6, x: -5.9, z: -0.5 },
];

// ----------------------------------------------------------------- clip tracks
export const GOJO_CLIPS: ClipSeg[] = [
  { t: 0.0, clip: 'fighting_idle', loop: true },
  { t: 2.7, clip: 'power_up', speed: 0.95, from: 0.08 },
  { t: 3.55, clip: 'run_anime', loop: true, speed: 1.35 },
  { t: 4.14, clip: 'two_hand_blast', speed: 1.0 },
  { t: 4.72, clip: 'fighting_idle', loop: true },
  { t: 5.33, clip: 'dodge_back', speed: 1.4 },
  { t: 5.94, clip: 'jump_start', speed: 1.15 },
  { t: 6.1, clip: 'jump_air', speed: 0.8, from: 0.55 },
  { t: 6.42, clip: 'jump_land', speed: 1.6 },
  { t: 6.55, clip: 'roll', speed: 1.0, from: 0.15 },
  { t: 6.98, clip: 'run_anime', loop: true, speed: 1.3 },
  { t: 7.8, clip: 'fighting_idle', loop: true },
  { t: 7.82, clip: 'punch_jab', speed: 1.25 },
  { t: 8.12, clip: 'punch_cross', speed: 1.25 },
  { t: 8.42, clip: 'defend', speed: 1.2 },
  { t: 8.9, clip: 'melee_hook', speed: 1.05 },
  { t: 9.42, clip: 'fighting_idle', loop: true },
  { t: 9.5, clip: 'run_anime', loop: true, speed: 1.4 },
  { t: 9.76, clip: 'kick_breach', speed: 1.2 },
  { t: 10.06, clip: 'hit_chest', speed: 1.2 },
  { t: 10.42, clip: 'fighting_idle', loop: true },
  { t: 11.85, clip: 'dodge_back', speed: 1.3 },
  { t: 12.24, clip: 'jump_start', speed: 1.1 },
  { t: 12.5, clip: 'jump_air', speed: 0.8, from: 0.55 },
  { t: 12.86, clip: 'jump_start', speed: 1.2 },
  { t: 12.86, clip: 'jump_air', speed: 0.7, from: 0.55 },
  { t: 13.1, clip: 'defend', speed: 1.25 },
  { t: 13.46, clip: 'power_up', speed: 0.72, from: 0.05 },
  { t: 14.52, clip: 'fighting_idle', loop: true },
  { t: 14.74, clip: 'two_hand_blast', speed: 1.15 },
  { t: 15.25, clip: 'fighting_idle', loop: true },
  { t: 18.85, clip: 'defend', speed: 1.2 },
  { t: 19.3, clip: 'fighting_idle', loop: true },
  { t: 20.2, clip: 'power_up', speed: 0.88, from: 0.05 },
  { t: 21.04, clip: 'fighting_idle', loop: true },
  { t: 21.26, clip: 'two_hand_blast', speed: 1.0 },
  { t: 21.72, clip: 'fighting_idle', loop: true },
  { t: 23.45, clip: 'victory', speed: 0.85 },
  { t: 25.2, clip: 'victory', speed: 0.5, from: 1.2 },
];

export const SUKUNA_CLIPS: ClipSeg[] = [
  { t: 0.0, clip: 'fighting_idle', loop: true, speed: 0.9 },
  { t: 3.96, clip: 'dodge_back', speed: 1.5 },
  { t: 4.48, clip: 'fighting_idle', loop: true },
  { t: 5.05, clip: 'sword_regular_a', speed: 1.0 },
  { t: 5.62, clip: 'fighting_idle', loop: true },
  { t: 5.8, clip: 'melee_hook', speed: 1.0 },
  { t: 6.34, clip: 'fighting_idle', loop: true },
  { t: 6.46, clip: 'sword_regular_a', speed: 1.0 },
  { t: 7.0, clip: 'run_anime', loop: true, speed: 1.25 },
  { t: 7.78, clip: 'defend', speed: 1.2 },
  { t: 8.2, clip: 'dodge_back', speed: 1.5 },
  { t: 8.36, clip: 'melee_hook', speed: 1.0 },
  { t: 8.88, clip: 'punch_cross', speed: 1.25 },
  { t: 9.3, clip: 'hit_chest', speed: 1.2 },
  { t: 9.68, clip: 'fighting_idle', loop: true },
  { t: 9.8, clip: 'defend', speed: 1.25 },
  { t: 10.02, clip: 'punch_cross', speed: 1.25 },
  { t: 10.46, clip: 'fighting_idle', loop: true },
  { t: 11.12, clip: 'jump_start', speed: 0.85 },
  { t: 11.42, clip: 'jump_air', from: 0.5, speed: 0.08 },
  { t: 13.26, clip: 'jump_air', speed: 0.9, from: 0.7 },
  { t: 13.58, clip: 'jump_land', speed: 1.5 },
  { t: 14.1, clip: 'fighting_idle', loop: true },
  { t: 14.92, clip: 'hit_knockback', speed: 1.0 },
  { t: 15.72, clip: 'idle_hurt', loop: true, speed: 0.45 },
  { t: 17.0, clip: 'power_up', speed: 1.0 },
  { t: 17.6, clip: 'fighting_idle', loop: true },
  { t: 19.1, clip: 'fighting_idle', loop: true },
  { t: 20.95, clip: 'defend', speed: 1.2 },
  { t: 21.45, clip: 'hit_knockback', speed: 1.25 },
  { t: 22.42, clip: 'death_a', speed: 1.4, from: 1.8 },
];

// --------------------------------------------------------- custom posed frames
// Euler XYZ overrides on top of the clip, in raw bone space (VRM: front = -Z).
export const GOJO_POSES: PoseSeg[] = [
  // Red charge: right palm thrust forward, body coiled
  { t0: 14.1, t1: 14.8, bone: 'RightArm', e: [0.1, 1.3, 0.32], in: 0.2, out: 0.06 },
  { t0: 14.1, t1: 14.8, bone: 'RightForeArm', e: [0, -0.5, 0.15], in: 0.2, out: 0.06 },
  { t0: 14.1, t1: 14.8, bone: 'Spine1', e: [0.1, -0.2, 0], in: 0.2, out: 0.06 },
  // Hollow Purple: both hands drawn together in front, cradling the merged orb
  { t0: 20.2, t1: 21.02, bone: 'RightArm', e: [0.2, 1.22, 0.42], in: 0.22, out: 0.06 },
  { t0: 20.2, t1: 21.02, bone: 'RightForeArm', e: [0, -1.0, 0.3], in: 0.22, out: 0.06 },
  { t0: 20.2, t1: 21.02, bone: 'LeftArm', e: [0.2, -1.22, 0.42], in: 0.22, out: 0.06 },
  { t0: 20.2, t1: 21.02, bone: 'LeftForeArm', e: [0, 1.0, 0.3], in: 0.22, out: 0.06 },
  { t0: 20.2, t1: 21.02, bone: 'Spine1', e: [0.06, 0, 0], in: 0.22, out: 0.06 },
  // Aftermath: hand comes up to the blindfold
  { t0: 23.5, t1: 25.3, bone: 'RightArm', e: [0.1, 0.85, 0.95], in: 0.45, out: 0.4 },
  { t0: 23.5, t1: 25.3, bone: 'RightForeArm', e: [0, -1.5, 0.5], in: 0.45, out: 0.4 },
];

export const SUKUNA_POSES: PoseSeg[] = [
  // Domain hand seal: both hands pressed together in front of the chest
  { t0: 17.6, t1: 19.1, bone: 'RightArm', e: [0.1, 1.2, 0.42], in: 0.2, out: 0.18 },
  { t0: 17.6, t1: 19.1, bone: 'RightForeArm', e: [0, -1.15, 0.35], in: 0.2, out: 0.18 },
  { t0: 17.6, t1: 19.1, bone: 'LeftArm', e: [0.1, -1.2, 0.42], in: 0.2, out: 0.18 },
  { t0: 17.6, t1: 19.1, bone: 'LeftForeArm', e: [0, 1.15, 0.35], in: 0.2, out: 0.18 },
  { t0: 17.6, t1: 19.1, bone: 'Head', e: [0.12, 0, 0], in: 0.25, out: 0.18 },
  // Domain dominance: arms spread wide, head back
  { t0: 19.1, t1: 20.4, bone: 'RightArm', e: [0, 0.25, 0.55], in: 0.18, out: 0.2 },
  { t0: 19.1, t1: 20.4, bone: 'LeftArm', e: [0, -0.25, 0.55], in: 0.18, out: 0.2 },
  { t0: 19.1, t1: 20.4, bone: 'Head', e: [-0.08, 0, 0], in: 0.2, out: 0.2 },
  // Airborne barrage: right arm hurling slashes
  { t0: 11.76, t1: 11.98, bone: 'RightArm', e: [0, 0.9, 1.45], in: 0.06, out: 0.08 },
  { t0: 12.14, t1: 12.36, bone: 'RightArm', e: [0, 1.35, -0.25], in: 0.06, out: 0.08 },
  { t0: 12.5, t1: 12.72, bone: 'RightArm', e: [0, 0.9, 1.45], in: 0.06, out: 0.08 },
  { t0: 12.88, t1: 13.1, bone: 'RightArm', e: [0, 1.35, -0.25], in: 0.06, out: 0.08 },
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
