import React from 'react';
import * as THREE from 'three';
import type { CutsceneProps } from '../types';
import { CutsceneEngine, type CutsceneHooks, type CutsceneSetupContext } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { SpeedLines } from '../core/SpeedLines';
import {
  createToonAssets,
  disposeToonAssets,
  updateToonTime,
  type ToonAssets,
} from '../core/assets';
import {
  POSE_COIL,
  POSE_DASH,
  POSE_GUARD,
  POSE_IDLE,
  POSE_POWER,
  POSE_PUNCH,
  applyPose,
  clamp01,
  clamped,
  easeOutCubic,
  faceYaw,
  lerpPose,
  placeRig,
  smooth,
} from '../core/motion';
import { buildFighter, FIGHTER_PRESETS, type FighterOptions } from '../core/fighter';
import { createGlbActor, type GlbActor, type GlbCharacterId } from '../core/glb';
import { buildSilhouette } from '../core/silhouette';
import {
  addGlowSprite,
  addGround,
  addMoon,
  addShockRing,
  addSlashArc,
  addStars,
  addTorii,
  buildEmbers,
  getSoftGlowTexture,
  updateEmbers,
} from '../core/fx';
import './faceoff.css';

export interface FaceoffTiming {
  p1: number;
  p2: number;
  duel: number;
  clash: number;
  duration: number;
}

/** Full: 2.5s total. Short: 1.6s total for repeat viewings. */
export const FACEOFF_TIMINGS: Record<'full' | 'short', FaceoffTiming> = {
  full: { p1: 0.62, p2: 1.04, duel: 1.5, clash: 1.86, duration: 2.5 },
  short: { p1: 0.38, p2: 0.64, duel: 0.92, clash: 1.16, duration: 1.6 },
};

export function getFaceoffTiming(short = false): FaceoffTiming {
  return short ? FACEOFF_TIMINGS.short : FACEOFF_TIMINGS.full;
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface FaceoffPreset {
  names: [string, string];
  looks: [FighterOptions, FighterOptions];
  glb: [GlbCharacterId | null, GlbCharacterId | null];
  accentA: string;
  accentB: string;
  bg: string;
  ground: string;
  moon: string;
  torii: string;
}

export const FACEOFF_PRESETS: Record<string, FaceoffPreset> = {
  'yuji-todo': {
    names: ['YUJI ITADORI', 'AOI TODO'],
    looks: [FIGHTER_PRESETS.yuji, FIGHTER_PRESETS.todo],
    glb: ['yuji', 'todo'],
    accentA: '#ef3340',
    accentB: '#f5c451',
    bg: '#05060d',
    ground: '#0e121a',
    moon: '#f8dc98',
    torii: '#32121b',
  },
  'gojo-sukuna': {
    names: ['SATORU GOJO', 'RYOMEN SUKUNA'],
    looks: [FIGHTER_PRESETS.gojo, FIGHTER_PRESETS.sukuna],
    glb: ['gojo', 'sukuna'],
    accentA: '#38bdf8',
    accentB: '#ef3340',
    bg: '#03040c',
    ground: '#0a0d18',
    moon: '#cfe4ff',
    torii: '#1d1830',
  },
  'megumi-yuji': {
    names: ['MEGUMI FUSHIGURO', 'YUJI ITADORI'],
    looks: [FIGHTER_PRESETS.megumi, FIGHTER_PRESETS.yuji],
    glb: [null, 'yuji'],
    accentA: '#818cf8',
    accentB: '#ef3340',
    bg: '#04040c',
    ground: '#0b0d18',
    moon: '#b8c4ff',
    torii: '#1a1533',
  },
};

function setupFaceoff(
  ctx: CutsceneSetupContext,
  preset: FaceoffPreset,
  names: [string, string],
  timing: FaceoffTiming
): CutsceneHooks {
  const { scene, camera, sceneRoot } = ctx;
  const { p1: T_P1, p2: T_P2, duel: T_DUEL, clash: T_CLASH, duration: DURATION } = timing;
  const p1Dur = Math.max(0.05, T_P2 - T_P1);
  const p2Dur = Math.max(0.05, T_DUEL - T_P2);
  const clashDur = Math.max(0.05, DURATION - T_CLASH);
  const lowAtStart = ctx.isLow();
  const assets: ToonAssets = createToonAssets();
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 9, 34);

  // ---- Backdrop ----
  addMoon(sceneRoot, assets, {
    x: 0.1,
    y: 4.35,
    z: -17,
    radius: 2.35,
    color: preset.moon,
    glowColor: preset.moon,
  });
  addStars(sceneRoot, {
    count: lowAtStart ? 45 : 110,
    seed: 91,
    spreadX: 36,
    spreadY: 16,
    y: 1.2,
    z: -16,
  });
  addGround(sceneRoot, assets, {
    radius: 17,
    color: preset.ground,
    poolColor: preset.moon,
    poolOpacity: 0.14,
  });
  addTorii(sceneRoot, assets, {
    color: preset.torii,
    accent: '#5a2530',
    dark: '#0d070d',
    scale: 1.85,
    x: 0,
    z: -10.5,
    outline: false,
  });
  // Flanking rock silhouettes
  const rockMat = new THREE.MeshToonMaterial({ color: '#0d1018', gradientMap: assets.gradientMap });
  for (const [x, z, s] of [
    [-5.6, -5.5, 1.5],
    [5.7, -5.2, 1.7],
    [-7.4, -9, 2.2],
    [7.6, -8.6, 2.0],
  ] as const) {
    const rock = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.2 * s, 6), rockMat);
    rock.position.set(x, 1.4 * s, z);
    rock.rotation.y = x * 0.4;
    sceneRoot.add(rock);
  }

  // ---- Lights ----
  scene.add(new THREE.HemisphereLight(0x3a4a7a, 0x07080d, 1.2));
  const key = new THREE.DirectionalLight(0xffe2b0, 1.85);
  key.position.set(-2, 7, 7);
  scene.add(key);
  const rimA = new THREE.DirectionalLight(new THREE.Color(preset.accentA), 2.4);
  rimA.position.set(-7, 3.4, -1);
  scene.add(rimA);
  const rimB = new THREE.DirectionalLight(new THREE.Color(preset.accentB), 2.4);
  rimB.position.set(7, 3.4, -1);
  scene.add(rimB);
  const glowA = new THREE.PointLight(new THREE.Color(preset.accentA), 14, 8, 2);
  glowA.position.set(-1.8, 1.35, 1.1);
  scene.add(glowA);
  const glowB = new THREE.PointLight(new THREE.Color(preset.accentB), 14, 8, 2);
  glowB.position.set(1.8, 1.35, 1.1);
  scene.add(glowB);

  // ---- Fighters: real GLB actors (code-built rigs only if a GLB fails) ----
  const AX = -1.25;
  const BX = 1.25;
  const AZ = 0.15;
  const BZ = 0.05;
  const topFor = (id: GlbCharacterId | null) =>
    id === 'todo' ? 1.82 : id === 'hanami' ? 1.94 : id === 'gojo' || id === 'sukuna' ? 1.8 : 1.8;
  const topA = topFor(preset.glb[0]);
  const topB = topFor(preset.glb[1]);
  let fighterA: ReturnType<typeof buildFighter> | null = null;
  let fighterB: ReturnType<typeof buildFighter> | null = null;
  let glbA: GlbActor | null = null;
  let glbB: GlbActor | null = null;
  let silA: THREE.Group | null = null;
  let silB: THREE.Group | null = null;
  let cancelled = false;
  const posA = new THREE.Vector3(AX, 0, AZ);
  const posB = new THREE.Vector3(BX, 0, BZ);
  const placeA = (x: number, y: number, z: number, yaw: number) => {
    posA.set(x, y, z);
    if (glbA) {
      glbA.root.position.set(x, y, z);
      glbA.root.rotation.y = yaw;
    }
    if (silA) {
      silA.position.set(x, y, z);
      silA.rotation.y = yaw;
    }
    if (fighterA) placeRig(fighterA, x, y, z, yaw);
  };
  const placeB = (x: number, y: number, z: number, yaw: number) => {
    posB.set(x, y, z);
    if (glbB) {
      glbB.root.position.set(x, y, z);
      glbB.root.rotation.y = yaw;
    }
    if (silB) {
      silB.position.set(x, y, z);
      silB.rotation.y = yaw;
    }
    if (fighterB) placeRig(fighterB, x, y, z, yaw);
  };
  const poseA = (pose: Parameters<typeof applyPose>[1]) => {
    if (fighterA) applyPose(fighterA, pose);
  };
  const poseB = (pose: Parameters<typeof applyPose>[1]) => {
    if (fighterB) applyPose(fighterB, pose);
  };
  const attachFallback = (side: 0 | 1) => {
    if (cancelled) return;
    if (preset.glb[side] === null) return;
    if (side === 0 && !fighterA && !glbA) {
      fighterA = buildFighter(assets, preset.looks[0]);
      sceneRoot.add(fighterA.root);
      fighterA.fistR.add(orbA);
      orbA.position.set(0, 0, 0);
      orbA.scale.setScalar(1);
    }
    if (side === 1 && !fighterB && !glbB) {
      fighterB = buildFighter(assets, preset.looks[1]);
      sceneRoot.add(fighterB.root);
      fighterB.fistR.add(orbB);
      orbB.position.set(0, 0, 0);
      orbB.scale.setScalar(1);
    }
  };

  // Aura glow planes + ground pools per fighter
  const auraA = addGlowSprite(sceneRoot, assets, {
    color: preset.accentA,
    x: AX,
    y: 1.15,
    z: -0.5,
    size: 3.1,
    opacity: 0.3,
  });
  const auraB = addGlowSprite(sceneRoot, assets, {
    color: preset.accentB,
    x: BX,
    y: 1.15,
    z: -0.5,
    size: 3.1,
    opacity: 0.3,
  });
  const poolA = addGlowSprite(sceneRoot, assets, {
    color: preset.accentA,
    x: AX,
    y: 0.04,
    z: 0.2,
    size: 3.6,
    opacity: 0.24,
  });
  poolA.rotation.x = -Math.PI / 2;
  const poolB = addGlowSprite(sceneRoot, assets, {
    color: preset.accentB,
    x: BX,
    y: 0.04,
    z: 0.2,
    size: 3.6,
    opacity: 0.24,
  });
  poolB.rotation.x = -Math.PI / 2;

  // Charge orbs at each fighter's right fist
  const orbMatA = new THREE.MeshBasicMaterial({
    map: getSoftGlowTexture(),
    color: preset.accentA,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const orbMatB = new THREE.MeshBasicMaterial({
    map: getSoftGlowTexture(),
    color: preset.accentB,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const orbGeo = new THREE.PlaneGeometry(0.78, 0.78);
  const orbA = new THREE.Mesh(orbGeo, orbMatA);
  const orbB = new THREE.Mesh(orbGeo, orbMatB);
  orbA.visible = false;
  orbB.visible = false;
  const attachOrb = (actor: GlbActor, orb: THREE.Mesh) => {
    const hand = actor.getBone('RightHand');
    if (hand) {
      hand.add(orb);
      orb.position.set(0, 0.09, 0);
      orb.scale.setScalar(0.78);
    }
  };
  ([0, 1] as const).forEach((side) => {
    const castId = preset.glb[side];
    if (!castId) {
      // No authored model for this character yet: show the generic silhouette.
      const sil = buildSilhouette(side === 0 ? preset.accentA : preset.accentB);
      sceneRoot.add(sil);
      if (side === 0) {
        silA = sil;
        placeA(AX, 0, AZ, faceYaw(v3(AX, 0, AZ), v3(BX, 0, BZ), 1.55));
      } else {
        silB = sil;
        placeB(BX, 0, BZ, faceYaw(v3(BX, 0, BZ), v3(AX, 0, AZ), 1.55));
      }
      return;
    }
    createGlbActor(castId)
      .then((actor) => {
        if (cancelled) {
          actor.dispose();
          return;
        }
        actor.setExpression({ angry: 0.8 });
        actor.play('idle', { loop: true, fade: 0 });
        sceneRoot.add(actor.root);
        if (side === 0) {
          glbA = actor;
          attachOrb(actor, orbA);
          placeA(AX, 0, AZ, faceYaw(v3(AX, 0, AZ), v3(BX, 0, BZ), 1.55));
        } else {
          glbB = actor;
          attachOrb(actor, orbB);
          placeB(BX, 0, BZ, faceYaw(v3(BX, 0, BZ), v3(AX, 0, AZ), 1.55));
        }
      })
      .catch(() => attachFallback(side));
  });

  // Clash smear + shock rings
  const smear = addSlashArc(sceneRoot, '#ff3b30', {
    radius: 1.05,
    thickness: 0.06,
    coreColor: '#fff4e8',
  });
  const shockA = addShockRing(sceneRoot, '#ffe7c4', 0.95);
  const shockB = addShockRing(sceneRoot, preset.accentA, 0.9);

  // ---- Embers ----
  const emberCount = lowAtStart ? 16 : 36;
  const embersRed = buildEmbers(assets, {
    count: emberCount,
    colors: [0xef3340, 0xff7a66, 0xf5c451],
    volume: { x: 3.2, y: 3.8, z: 2.2, cx: AX, cy: 0.15, cz: 0.2 },
    size: 0.075,
    seed: 21,
  });
  const embersBlue = buildEmbers(assets, {
    count: emberCount,
    colors: [new THREE.Color(preset.accentB).getHex(), 0xfff0c8, 0xffffff],
    volume: { x: 3.2, y: 3.8, z: 2.2, cx: BX, cy: 0.15, cz: 0.2 },
    size: 0.075,
    seed: 43,
  });
  const embersDust = buildEmbers(assets, {
    count: lowAtStart ? 14 : 30,
    colors: [0xffd9a0, 0xff8a70],
    volume: { x: 9, y: 3.4, z: 4.5, cx: 0, cy: 0.1, cz: -0.5 },
    size: 0.055,
    seed: 67,
  });
  sceneRoot.add(embersRed.points, embersBlue.points, embersDust.points);

  const update = (t: number, dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    glbA?.update(dt);
    glbB?.update(dt);
    if (glbA) {
      if (t < T_P1) glbA.play('idle', { loop: true, fade: 0.14 });
      else if (t < T_P1 + 0.06) glbA.play('fighting_idle', { loop: true, fade: 0.12 });
      else if (t < T_P2) glbA.play('power_up', { loop: false, fade: 0.1, timeScale: 1.2 });
      else if (t < T_CLASH + clashDur * 0.45)
        glbA.play('fighting_idle', { loop: true, fade: 0.16 });
      else if (t < T_CLASH + clashDur * 0.72)
        glbA.play('run_anime', { loop: true, fade: 0.06, timeScale: 1.1 });
      else glbA.play('punch_cross', { loop: false, fade: 0.05, timeScale: 1.25 });
    }
    if (glbB) {
      if (t < T_P1 + 0.06) glbB.play('idle', { loop: true, fade: 0.14 });
      else if (t < T_P2) glbB.play('power_up', { loop: false, fade: 0.1, timeScale: 1.2 });
      else if (t < T_CLASH + clashDur * 0.45)
        glbB.play('fighting_idle', { loop: true, fade: 0.16 });
      else if (t < T_CLASH + clashDur * 0.72)
        glbB.play('run_anime', { loop: true, fade: 0.06, timeScale: 1.1 });
      else glbB.play('punch_cross', { loop: false, fade: 0.05, timeScale: 1.25 });
    }
    // Low quality (device tier or frame-guard drop): half the aura embers,
    // no dust field and no additive glow planes.
    const emberDraw = low ? Math.ceil(emberCount / 2) : emberCount;
    embersRed.points.geometry.setDrawRange(0, emberDraw);
    embersBlue.points.geometry.setDrawRange(0, emberDraw);
    embersDust.points.visible = !low;
    updateEmbers(embersRed, t, 1.15);
    updateEmbers(embersBlue, t, 1.15);
    if (!low) updateEmbers(embersDust, t, 0.8);

    const camPos = v3(0, 1.3, 8.2);
    const camTarget = v3(0, 1.42, 0);
    let fov = 38;
    let shake = 0.01;
    let roll = 0;
    let phase = 'intro';
    let shot = 'wide';
    let step = 0;
    let showTitle = false;

    orbA.visible = false;
    orbB.visible = false;
    smear.group.visible = false;
    shockA.visible = false;
    shockB.visible = false;
    auraA.visible = !low;
    auraB.visible = !low;
    poolA.visible = !low;
    poolB.visible = !low;

    const idleA = clamped(POSE_IDLE, t, 0.9);
    const idleB = clamped(POSE_IDLE, t + 1.1, 0.9);
    const guardA = clamped(POSE_GUARD, t, 0.8);
    const guardB = clamped(POSE_GUARD, t + 0.8, 0.8);

    let auraAO = 0.26 + Math.sin(t * 3.4) * 0.05;
    let auraBO = 0.26 + Math.sin(t * 3.1 + 1.2) * 0.05;

    if (t < T_P1) {
      // Wide stare-down, slow push through the moonlit shrine gate.
      phase = 'intro';
      shot = 'wide';
      step = 0;
      const u = smooth(t / T_P1);
      camPos.lerpVectors(v3(0, 0.68, 9.2), v3(0, 1.46, 7.5), u);
      camTarget.set(0, 1.45, -0.1);
      fov = 40 - u * 2.5;
      shake = 0.008;
      placeA(AX, 0, AZ, faceYaw(v3(AX, 0, AZ), v3(BX, 0, BZ), 1.55));
      placeB(BX, 0, BZ, faceYaw(v3(BX, 0, BZ), v3(AX, 0, AZ), 1.55));
      poseA(lerpPose(idleA, guardA, smooth(t / Math.max(0.08, T_P1 * 0.8))));
      poseB(lerpPose(idleB, guardB, smooth(t / Math.max(0.08, T_P1 * 0.8))));
    } else if (t < T_P2) {
      // Snap punch-in on fighter A.
      phase = 'p1';
      shot = 'p1';
      step = 1;
      const u = clamp01((t - T_P1) / (T_P2 - T_P1));
      const zoom = easeOutCubic(u);
      camPos.set(AX + 1.36 - zoom * 0.14, 1.54, AZ + 4.15 - zoom * 0.72);
      camTarget.set(AX + 0.02, topA * 0.73, AZ);
      fov = 33;
      shake = 0.014 + zoom * 0.012;
      roll = -0.02 + zoom * 0.015;
      placeA(AX, 0, AZ, faceYaw(v3(AX, 0, AZ), v3(BX, 0, BZ), 1.55));
      placeB(BX, 0, BZ, faceYaw(v3(BX, 0, BZ), v3(AX, 0, AZ), 1.55));
      const power = lerpPose(
        guardA,
        POSE_POWER,
        smooth(clamp01((t - (T_P1 + 0.06)) / (p1Dur * 0.85)))
      );
      poseA(clamped(power, t, 1.3));
      poseB(guardB);
      auraAO =
        0.38 +
        smooth(clamp01((t - (T_P1 + 0.06)) / (p1Dur * 0.95))) * 0.4 +
        Math.sin(t * 14) * 0.04;
      orbA.visible = t > T_P1 + p1Dur * 0.25;
      if (orbA.visible) orbA.scale.setScalar(0.75 + Math.sin(t * 24) * 0.16 + u * 0.35);
      glowA.intensity = 14 + smooth(clamp01((t - (T_P1 + 0.06)) / (p1Dur * 0.95))) * 16;
    } else if (t < T_DUEL) {
      // Snap punch-in on fighter B.
      phase = 'p2';
      shot = 'p2';
      step = 2;
      const u = clamp01((t - T_P2) / (T_DUEL - T_P2));
      const zoom = easeOutCubic(u);
      camPos.set(BX - 1.34 + zoom * 0.14, 1.6, BZ + 4.2 - zoom * 0.72);
      camTarget.set(BX - 0.02, topB * 0.73, BZ);
      fov = 33;
      shake = 0.014 + zoom * 0.012;
      roll = 0.02 - zoom * 0.015;
      placeA(AX, 0, AZ, faceYaw(v3(AX, 0, AZ), v3(BX, 0, BZ), 1.55));
      placeB(BX, 0, BZ, faceYaw(v3(BX, 0, BZ), v3(AX, 0, AZ), 1.55));
      poseA(guardA);
      const power = lerpPose(
        guardB,
        POSE_POWER,
        smooth(clamp01((t - (T_P2 + 0.06)) / (p2Dur * 0.85)))
      );
      poseB(clamped(power, t + 0.5, 1.3));
      auraBO =
        0.38 +
        smooth(clamp01((t - (T_P2 + 0.06)) / (p2Dur * 0.95))) * 0.4 +
        Math.sin(t * 14 + 1) * 0.04;
      orbB.visible = t > T_P2 + p2Dur * 0.25;
      if (orbB.visible) orbB.scale.setScalar(0.75 + Math.sin(t * 24 + 1) * 0.16 + u * 0.35);
      glowB.intensity = 14 + smooth(clamp01((t - (T_P2 + 0.06)) / (p2Dur * 0.95))) * 16;
    } else if (t < T_CLASH) {
      // Both coil; camera pulls wide for the clash.
      phase = 'duel';
      shot = 'wide';
      step = 3;
      showTitle = true;
      const u = smooth((t - T_DUEL) / (T_CLASH - T_DUEL));
      camPos.lerpVectors(v3(0, 1.32, 6.8), v3(-0.15, 1.38, 5.9), u);
      camTarget.set(0, 1.44, 0.05);
      fov = 37;
      shake = 0.015 + u * 0.025;
      roll = Math.sin(t * 34) * 0.008;
      placeA(AX, 0, AZ, faceYaw(v3(AX, 0, AZ), v3(0, 0, 0.1), 1.2));
      placeB(BX, 0, BZ, faceYaw(v3(BX, 0, BZ), v3(0, 0, 0.1), 1.2));
      poseA(lerpPose(POSE_POWER, POSE_COIL, smooth(u)));
      poseB(lerpPose(POSE_POWER, POSE_COIL, smooth(u)));
      orbA.visible = true;
      orbB.visible = true;
      orbA.scale.setScalar(1.15 + Math.sin(t * 26) * 0.18);
      orbB.scale.setScalar(1.15 + Math.sin(t * 26 + 1) * 0.18);
      auraAO = 0.68 + Math.sin(t * 16) * 0.06;
      auraBO = 0.68 + Math.sin(t * 16 + 1) * 0.06;
      glowA.intensity = 26;
      glowB.intensity = 26;
    } else {
      // Clash: fighters stay split left and right, framed either side of the VS lockup.
      phase = 'clash';
      shot = 'impact';
      step = 4;
      showTitle = true;
      const u = clamp01((t - T_CLASH) / clashDur);
      const hit = smooth(clamp01(u / 0.3));
      placeA(AX, 0, AZ, faceYaw(v3(AX, 0, AZ), v3(0, 0, 0.1), 1.2));
      placeB(BX, 0, BZ, faceYaw(v3(BX, 0, BZ), v3(0, 0, 0.1), 1.2));
      poseA(lerpPose(POSE_POWER, POSE_PUNCH, hit));
      poseB(lerpPose(POSE_POWER, POSE_PUNCH, hit));
      orbA.visible = u < 0.45;
      orbB.visible = u < 0.45;
      auraAO = 0.8;
      auraBO = 0.8;
      glowA.intensity = 40;
      glowB.intensity = 40;

      // Smear crescent between the two fighters.
      smear.group.visible = true;
      smear.group.position.set(0, 1.38, 0.4);
      smear.group.rotation.set(0, 0, -0.7 + hit * 0.45);
      const ss = 0.75 + hit * 0.6;
      smear.group.scale.set(ss, ss, 1);
      smear.mats[0].opacity = Math.max(0, 0.95 - hit * 0.7);
      smear.mats[1].opacity = Math.max(0, 0.95 - hit * 0.7);

      if (u >= 0.3) {
        const k = clamp01((u - 0.3) / 0.7);
        const grow = 0.6 + 6.5 * easeOutCubic(k);
        shockA.visible = true;
        shockA.position.set(0, 0.04, 0.25);
        shockA.scale.set(grow, grow, 1);
        (shockA.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.95;
        shockB.visible = true;
        shockB.position.set(0, 0.05, 0.25);
        shockB.scale.set(grow * 0.7, grow * 0.7, 1);
        (shockB.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
      }

      camPos.set(0.2 - hit * 0.14, 1.38 + hit * 0.04, 6.2 - hit * 0.45);
      camTarget.set(0, 1.42, 0.15);
      fov = 38;
      shake = u >= 0.3 ? 0.19 * (1 - hit * 0.5) : 0.035 + hit * 0.03;
      roll = u >= 0.3 ? Math.sin(t * 62) * 0.022 * (1 - hit * 0.4) : -0.02;
    }

    auraA.material.opacity = auraAO;
    auraB.material.opacity = auraBO;
    auraA.position.set(posA.x, 1.15, posA.z - 0.5);
    auraB.position.set(posB.x, 1.15, posB.z - 0.5);
    const auraScale = 1 + Math.sin(t * 5.2) * 0.05;
    auraA.scale.set(auraScale, auraScale, 1);
    auraB.scale.set(auraScale, auraScale, 1);
    poolA.position.x = posA.x;
    poolB.position.x = posB.x;

    // Camera
    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.72;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const pt = t * 47;
    const sx = (Math.sin(pt * 1.9) + Math.sin(pt * 3.3 + 1.7)) * 0.5 * shake;
    const sy = (Math.sin(pt * 2.3 + 0.6) + Math.sin(pt * 4.1 + 2.1)) * 0.5 * shake;
    camera.position.set(
      camPos.x + sx,
      camPos.y + sy,
      camPos.z + Math.sin(pt * 2.8 + 1.2) * 0.3 * shake
    );
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(camTarget);
    camera.rotation.z += roll;

    ctx.emit(phase, shot, step, showTitle);
  };

  void names;

  return {
    update,
    dispose: () => {
      cancelled = true;
      glbA?.dispose();
      glbB?.dispose();
      disposeToonAssets(assets);
    },
  };
}

export default function FaceoffCutscene({
  variant = 'yuji-todo',
  names,
  short = false,
  onClose,
}: CutsceneProps) {
  const preset = FACEOFF_PRESETS[variant] || FACEOFF_PRESETS['yuji-todo'];
  const timing = getFaceoffTiming(short);
  const displayNames: [string, string] = [
    (names?.[0] || preset.names[0]).toUpperCase(),
    (names?.[1] || preset.names[1]).toUpperCase(),
  ];

  return (
    <CutsceneStage
      label={`Clash face-off cutscene: ${displayNames[0]} versus ${displayNames[1]}`}
      title="CLASH FACE-OFF"
      duration={timing.duration}
      onClose={onClose}
      rootClassName={() => 'fo-root'}
      createEngine={({ container, callbacks }) =>
        new CutsceneEngine({
          container,
          duration: timing.duration,
          callbacks,
          setup: (ctx) => setupFaceoff(ctx, preset, displayNames, timing),
        })
      }
      renderOverlay={(state) => {
        const { step, phase } = state;
        return (
          <div
            className="fo-overlay"
            style={
              {
                '--fo-a': preset.accentA,
                '--fo-b': preset.accentB,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            {step >= 3 && (
              <SpeedLines
                seed={step === 4 ? 31 : 17}
                count={step === 4 ? 64 : 40}
                accent={step === 4 ? '#ef3340' : preset.accentA}
                className="fo-speed"
                inner={step === 4 ? 215 : 300}
              />
            )}

            {step >= 1 && step <= 3 && (
              <div className={`fo-plate fo-plate-left ${step === 1 ? 'is-active' : 'is-side'}`}>
                <div className="fo-plate-kicker" style={{ color: preset.accentA }}>
                  PLAYER 01 // CURSED ENERGY RISING
                </div>
                <div className="fo-plate-name">{displayNames[0]}</div>
                <div className="fo-plate-rule" style={{ background: preset.accentA }} />
              </div>
            )}
            {step >= 2 && step <= 3 && (
              <div className={`fo-plate fo-plate-right ${step === 2 ? 'is-active' : 'is-side'}`}>
                <div className="fo-plate-kicker" style={{ color: preset.accentB }}>
                  PLAYER 02 // CURSED ENERGY RISING
                </div>
                <div className="fo-plate-name">{displayNames[1]}</div>
                <div className="fo-plate-rule" style={{ background: preset.accentB }} />
              </div>
            )}

            {step === 4 && (
              <>
                <div className="cs-flash-white" />
                <div className="cs-flash" />
                <div className="cs-slashbar" style={{ top: '46%', transform: 'rotate(-12deg)' }} />
                <div
                  className="cs-slashbar cs-slashbar-b"
                  style={{ top: '52%', transform: 'rotate(8deg)' }}
                />
                <div className="fo-clash" data-phase={phase}>
                  <div className="fo-clash-kanji">対峙</div>
                  <div className="fo-clash-row">
                    <span className="fo-clash-name fo-name-left">{displayNames[0]}</span>
                    <span className="fo-clash-vs">VS</span>
                    <span className="fo-clash-name fo-name-right">{displayNames[1]}</span>
                  </div>
                  <div className="fo-clash-kicker">
                    <span>CLASH START</span>
                    <span className="fo-clash-dot">●</span>
                    <span>開戦</span>
                  </div>
                </div>
              </>
            )}
          </div>
        );
      }}
    />
  );
}
