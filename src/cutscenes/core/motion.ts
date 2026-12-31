import * as THREE from 'three';

/** Shared pose / easing helpers for the code-built cutscene characters. */

const POSE_KEYS = [
  'rigY',
  'rigRX',
  'rigRZ',
  'torsoX',
  'torsoY',
  'torsoZ',
  'headX',
  'headY',
  'headZ',
  'armLX',
  'armLY',
  'armLZ',
  'foreLX',
  'foreLY',
  'foreLZ',
  'armRX',
  'armRY',
  'armRZ',
  'foreRX',
  'foreRY',
  'foreRZ',
  'legLX',
  'legLY',
  'legLZ',
  'shinLX',
  'legRX',
  'legRY',
  'legRZ',
  'shinRX',
] as const;

type PoseKey = (typeof POSE_KEYS)[number];
export type Pose = Record<PoseKey, number>;

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smooth(u: number): number {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
}

export function easeOutCubic(u: number): number {
  const k = clamp01(u);
  return 1 - Math.pow(1 - k, 3);
}

export function easeInCubic(u: number): number {
  const k = clamp01(u);
  return k * k * k;
}

export function easeOutExpo(u: number): number {
  const k = clamp01(u);
  return k === 1 ? 1 : 1 - Math.pow(2, -10 * k);
}

export function makePose(partial: Partial<Pose> = {}): Pose {
  const pose = {} as Pose;
  for (const key of POSE_KEYS) pose[key] = 0;
  return { ...pose, ...partial };
}

export function lerpPose(a: Pose, b: Pose, u: number): Pose {
  const out = {} as Pose;
  const k = clamp01(u);
  for (const key of POSE_KEYS) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
}

/** Adds subtle breathing so held poses never look frozen. */
export function clamped(pose: Pose, t: number, amp = 1): Pose {
  return {
    ...pose,
    rigY: pose.rigY + Math.sin(t * 2.15) * 0.011 * amp,
    torsoX: pose.torsoX + Math.sin(t * 2.15 + 0.6) * 0.013 * amp,
    headY: pose.headY + Math.sin(t * 1.1) * 0.025 * amp,
  };
}

export interface PoseRig {
  rig: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  foreL: THREE.Group;
  foreR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
}

export function applyPose(rig: PoseRig, pose: Pose): void {
  rig.rig.position.y = pose.rigY;
  rig.rig.rotation.set(pose.rigRX, 0, pose.rigRZ);
  rig.torso.rotation.set(pose.torsoX, pose.torsoY, pose.torsoZ);
  rig.head.rotation.set(pose.headX, pose.headY, pose.headZ);
  rig.armL.rotation.set(pose.armLX, pose.armLY, pose.armLZ);
  rig.foreL.rotation.set(pose.foreLX, pose.foreLY, pose.foreLZ);
  rig.armR.rotation.set(pose.armRX, pose.armRY, pose.armRZ);
  rig.foreR.rotation.set(pose.foreRX, pose.foreRY, pose.foreRZ);
  rig.legL.rotation.set(pose.legLX, pose.legLY, pose.legLZ);
  rig.shinL.rotation.set(pose.shinLX, 0, 0);
  rig.legR.rotation.set(pose.legRX, pose.legRY, pose.legRZ);
  rig.shinR.rotation.set(pose.shinRX, 0, 0);
}

export function placeRig(
  rig: { root: THREE.Object3D },
  x: number,
  y: number,
  z: number,
  yaw: number
): void {
  rig.root.position.set(x, y, z);
  rig.root.rotation.y = yaw;
}

/** Yaw that turns a character at `from` toward `to`, biased toward the camera. */
export function faceYaw(from: THREE.Vector3, to: THREE.Vector3, cameraBias = 0): number {
  return Math.atan2(to.x - from.x, to.z - from.z + cameraBias);
}

// ---- Reusable poses (rig conventions shared with the Black Flash scene) ----

export const POSE_IDLE = makePose({
  torsoX: -0.03,
  headY: 0.02,
  armLX: 0.04,
  armLZ: 0.22,
  foreLX: -0.2,
  armRX: -0.02,
  armRZ: -0.22,
  foreRX: -0.24,
  legLX: -0.08,
  legLZ: 0.13,
  shinLX: 0.14,
  legRX: 0.08,
  legRZ: -0.13,
  shinRX: 0.14,
});

export const POSE_GUARD = makePose({
  rigY: -0.06,
  torsoX: 0.1,
  torsoY: -0.12,
  headY: 0.12,
  armLX: -0.85,
  armLZ: 0.12,
  foreLX: -1.45,
  armRX: -0.65,
  armRZ: -0.15,
  foreRX: -1.55,
  legLX: -0.26,
  legLZ: 0.14,
  shinLX: 0.42,
  legRX: 0.22,
  legRZ: -0.14,
  shinRX: 0.3,
});

export const POSE_POWER = makePose({
  rigY: -0.1,
  torsoX: 0.12,
  headX: -0.08,
  armLX: -0.25,
  armLZ: 0.62,
  foreLX: -0.92,
  foreLZ: -0.35,
  armRX: -0.25,
  armRZ: -0.62,
  foreRX: -0.92,
  foreRZ: 0.35,
  legLX: -0.2,
  legLZ: 0.2,
  shinLX: 0.38,
  legRX: 0.2,
  legRZ: -0.2,
  shinRX: 0.3,
});

export const POSE_COIL = makePose({
  rigY: -0.27,
  torsoX: 0.2,
  torsoY: -0.6,
  headY: 0.45,
  armRX: 0.75,
  armRZ: -0.35,
  foreRX: -1.5,
  armLX: -1.15,
  armLZ: 0.22,
  foreLX: -1.3,
  legLX: -0.42,
  legLZ: 0.18,
  shinLX: 0.78,
  legRX: 0.34,
  legRZ: -0.18,
  shinRX: 0.55,
});

export const POSE_DASH = makePose({
  rigY: -0.08,
  rigRX: 0.34,
  torsoX: 0.12,
  torsoY: 0.25,
  headY: -0.2,
  armRX: 0.55,
  armRZ: -0.25,
  foreRX: -1.55,
  armLX: -1.2,
  armLZ: 0.2,
  foreLX: -1.0,
  legLX: -0.85,
  legLZ: 0.1,
  shinLX: 0.95,
  legRX: 0.7,
  legRZ: -0.12,
  shinRX: 0.35,
});

export const POSE_PUNCH = makePose({
  rigY: -0.14,
  rigRX: 0.06,
  torsoX: 0.18,
  torsoY: 0.62,
  headY: -0.45,
  armRX: -1.58,
  armRZ: 0.06,
  foreRX: -0.04,
  armLX: 0.8,
  armLZ: 0.35,
  foreLX: -0.55,
  legLX: -0.62,
  legLZ: 0.14,
  shinLX: 0.72,
  legRX: 0.52,
  legRZ: -0.16,
  shinRX: 0.2,
});

export const POSE_HANDSIGN = makePose({
  rigY: -0.04,
  torsoX: 0.05,
  headX: -0.04,
  armLX: -1.02,
  armLZ: 0.3,
  foreLX: -1.52,
  foreLZ: -0.44,
  armRX: -1.02,
  armRZ: -0.3,
  foreRX: -1.52,
  foreRZ: 0.44,
  legLX: -0.16,
  legLZ: 0.16,
  shinLX: 0.26,
  legRX: 0.16,
  legRZ: -0.16,
  shinRX: 0.22,
});

export const POSE_RELEASE = makePose({
  rigY: -0.05,
  torsoX: -0.14,
  headX: -0.2,
  armLX: 0.38,
  armLZ: 1.0,
  foreLX: -0.24,
  armRX: 0.38,
  armRZ: -1.0,
  foreRX: -0.24,
  legLX: -0.14,
  legLZ: 0.2,
  shinLX: 0.22,
  legRX: 0.14,
  legRZ: -0.2,
  shinRX: 0.2,
});

export const POSE_HERO = makePose({
  torsoX: -0.06,
  torsoY: 0.15,
  headX: -0.06,
  headY: -0.1,
  armRX: -0.22,
  armRZ: -0.3,
  foreRX: -0.35,
  armLX: 0.05,
  armLZ: 0.22,
  foreLX: -0.25,
  legLX: -0.12,
  legLZ: 0.17,
  shinLX: 0.16,
  legRX: 0.12,
  legRZ: -0.17,
  shinRX: 0.16,
});

export const POSE_DODGE = makePose({
  rigY: -0.42,
  rigRX: 0.1,
  torsoX: 0.42,
  torsoY: -0.3,
  headX: -0.2,
  headY: 0.2,
  armLX: -0.9,
  armLZ: 0.3,
  foreLX: -1.3,
  armRX: -0.5,
  armRZ: -0.3,
  foreRX: -1.3,
  legLX: -0.75,
  legLZ: 0.25,
  shinLX: 1.2,
  legRX: 0.55,
  legRZ: -0.3,
  shinRX: 0.9,
});
