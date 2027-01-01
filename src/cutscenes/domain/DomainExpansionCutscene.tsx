import React from 'react';
import * as THREE from 'three';
import type { CutsceneProps } from '../types';
import { CutsceneEngine, type CutsceneSetupContext } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { SpeedLines } from '../core/SpeedLines';
import {
  createToonAssets,
  disposeToonAssets,
  flat,
  toon,
  updateToonTime,
  type ToonAssets,
} from '../core/assets';
import {
  POSE_HANDSIGN,
  POSE_HERO,
  POSE_IDLE,
  POSE_RELEASE,
  applyPose,
  clamp01,
  clamped,
  easeOutCubic,
  lerpPose,
  smooth,
} from '../core/motion';
import { buildFighter, FIGHTER_PRESETS, type FighterOptions } from '../core/fighter';
import { createGlbActor, type GlbActor, type GlbCharacterId } from '../core/glb';
import { buildSilhouette } from '../core/silhouette';
import {
  addGlowSprite,
  addGround,
  addMoon,
  addSealRing,
  addShockRing,
  addSlashArc,
  addStars,
  addTorii,
  buildEmbers,
  getSoftGlowTexture,
  getSoftRingTexture,
  mulberry32,
  updateEmbers,
} from '../core/fx';
import './domainExpansion.css';

export interface DomainTiming {
  release: number;
  domain: number;
  settle: number;
  duration: number;
}

/** Full: 3.0s total. Short: 1.9s total for repeat viewings. */
export const DOMAIN_TIMINGS: Record<'full' | 'short', DomainTiming> = {
  full: { release: 0.85, domain: 1.3, settle: 2.05, duration: 3.0 },
  short: { release: 0.55, domain: 0.84, settle: 1.3, duration: 1.9 },
};

export function getDomainTiming(short = false): DomainTiming {
  return short ? DOMAIN_TIMINGS.short : DOMAIN_TIMINGS.full;
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface DomainPreset {
  kanji: string;
  name: string;
  caster: string;
  primary: string;
  accent: string;
  bg: string;
  ground: string;
  fighter: FighterOptions;
  glb: GlbCharacterId | null;
  introCam: [number, number, number];
  introTarget: [number, number, number];
  wideCam: [number, number, number];
  wideTarget: [number, number, number];
  wideFov: number;
  settleCam: [number, number, number];
  settleTarget: [number, number, number];
  emberColors: number[];
  stars: boolean;
}

export const DOMAIN_PRESETS: Record<string, DomainPreset> = {
  void: {
    kanji: '無量空処',
    name: 'UNLIMITED VOID',
    caster: 'SATORU GOJO',
    primary: '#38bdf8',
    accent: '#e0f2fe',
    bg: '#02040e',
    ground: '#070b18',
    fighter: FIGHTER_PRESETS.gojo,
    glb: 'gojo',
    introCam: [0.95, 1.2, 5.5],
    introTarget: [0, 1.42, 0.95],
    wideCam: [0.75, 2.0, 8.0],
    wideTarget: [0, 2.0, -0.7],
    wideFov: 39,
    settleCam: [1.25, 1.68, 6.9],
    settleTarget: [0, 1.82, -0.4],
    emberColors: [0x38bdf8, 0xe0f2fe, 0xffffff],
    stars: true,
  },
  shrine: {
    kanji: '伏魔御廚子',
    name: 'MALEVOLENT SHRINE',
    caster: 'RYOMEN SUKUNA',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#070205',
    ground: '#14060a',
    fighter: FIGHTER_PRESETS.sukuna,
    glb: 'sukuna',
    introCam: [0.95, 1.2, 5.5],
    introTarget: [0, 1.46, 0.95],
    wideCam: [1.0, 2.25, 9.0],
    wideTarget: [0, 2.85, -0.9],
    wideFov: 41,
    settleCam: [1.45, 1.95, 7.7],
    settleTarget: [0, 2.5, -0.8],
    emberColors: [0xef3340, 0xf5c451, 0xffe6c0],
    stars: false,
  },
  shadow: {
    kanji: '嵌合暗翳庭',
    name: 'CHIMERA SHADOW GARDEN',
    caster: 'MEGUMI FUSHIGURO',
    primary: '#818cf8',
    accent: '#c7d2fe',
    bg: '#03030b',
    ground: '#080a19',
    fighter: FIGHTER_PRESETS.megumi,
    glb: null,
    introCam: [0.95, 1.2, 5.5],
    introTarget: [0, 1.42, 0.95],
    wideCam: [0.85, 2.05, 8.2],
    wideTarget: [0, 2.2, -0.8],
    wideFov: 39,
    settleCam: [1.3, 1.72, 7.0],
    settleTarget: [0, 1.98, -0.6],
    emberColors: [0x818cf8, 0xc7d2fe, 0x4f46e5],
    stars: true,
  },
  gamble: {
    kanji: '坐殺博徒',
    name: 'IDLE DEATH GAMBLE',
    caster: 'KINJI HAKARI',
    primary: '#f5c451',
    accent: '#4ade80',
    bg: '#060405',
    ground: '#120d08',
    fighter: FIGHTER_PRESETS.hakari,
    glb: null,
    introCam: [0.95, 1.2, 5.5],
    introTarget: [0, 1.42, 0.95],
    wideCam: [0.75, 2.0, 8.0],
    wideTarget: [0, 2.25, -0.6],
    wideFov: 39,
    settleCam: [1.25, 1.7, 6.9],
    settleTarget: [0, 2.02, -0.4],
    emberColors: [0xf5c451, 0x4ade80, 0xfff3d0],
    stars: false,
  },
};

interface Landmark {
  group: THREE.Group;
  update: (t: number, burst: number, low: boolean) => void;
}

function buildVoidLandmark(assets: ToonAssets, lowAtStart: boolean): Landmark {
  const group = new THREE.Group();
  const cx = 0;
  const cy = 3.0;
  const cz = -2.9;
  const center = v3(cx, cy, cz);

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.62, 2),
    new THREE.MeshBasicMaterial({ color: '#f4fbff', fog: false, toneMapped: false })
  );
  core.position.copy(center);
  group.add(core);
  const coreGlow = addGlowSprite(group, assets, {
    color: '#7dd3fc',
    x: cx,
    y: cy,
    z: cz - 0.3,
    size: 8.6,
    opacity: 0.62,
  });
  addGlowSprite(group, assets, {
    color: '#2563eb',
    x: cx,
    y: cy,
    z: cz - 0.7,
    size: 14,
    opacity: 0.3,
  });

  const ringSpecs = [
    { r: 1.55, tube: 0.045, color: '#7dd3fc', tx: 0.42, ty: 0.2, speed: 0.9, phase: 0 },
    { r: 2.1, tube: 0.03, color: '#e0f2fe', tx: -0.62, ty: 0.5, speed: -0.62, phase: 1.2 },
    { r: 2.7, tube: 0.022, color: '#38bdf8', tx: 1.0, ty: -0.3, speed: 0.42, phase: 2.1 },
    { r: 3.25, tube: 0.016, color: '#93c5fd', tx: -0.25, ty: 0.9, speed: -0.32, phase: 0.6 },
  ];
  const rings = ringSpecs.map((spec, i) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.r * 2.7, spec.r * 2.7),
      new THREE.MeshBasicMaterial({
        map: getSoftRingTexture(),
        color: spec.color,
        transparent: true,
        opacity: 0.82 - i * 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    mesh.position.copy(center);
    group.add(mesh);
    return { mesh, spec };
  });

  // Streams of "information" shards orbiting the void core.
  const shardCount = lowAtStart ? 14 : 32;
  const shardSeeds: Array<{
    a: number;
    r: number;
    y: number;
    speed: number;
    size: number;
    phase: number;
  }> = [];
  const rand = mulberry32(808);
  for (let i = 0; i < shardCount; i++) {
    shardSeeds.push({
      a: rand() * Math.PI * 2,
      r: 2.1 + rand() * 2.4,
      y: (rand() - 0.5) * 3.4,
      speed: 0.5 + rand() * 0.9,
      size: 0.5 + rand() * 1.0,
      phase: rand() * Math.PI * 2,
    });
  }
  const shardGeo = new THREE.OctahedronGeometry(0.1, 0);
  const shardMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const cLight = new THREE.Color('#bae6fd');
  const cMid = new THREE.Color('#38bdf8');
  const cWhite = new THREE.Color('#ffffff');
  for (let i = 0; i < shardCount; i++) {
    shards.setColorAt(i, i % 5 === 0 ? cWhite : i % 2 === 0 ? cLight : cMid);
  }
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  group.add(shards);

  const dummy = new THREE.Object3D();
  const update = (t: number, _burst: number, low: boolean) => {
    shards.count = low ? Math.min(shardCount, 14) : shardCount;
    core.scale.setScalar(1 + Math.sin(t * 5.2) * 0.06);
    core.rotation.y = t * 0.5;
    const cg = 1 + Math.sin(t * 4.4) * 0.08;
    coreGlow.scale.set(cg, cg, 1);
    rings.forEach(({ mesh, spec }) => {
      mesh.rotation.set(spec.tx, spec.ty, t * spec.speed + spec.phase);
    });
    for (let i = 0; i < shardCount; i++) {
      const s = shardSeeds[i];
      const a = s.a + t * s.speed;
      dummy.position.set(
        cx + Math.cos(a) * s.r,
        cy + s.y + Math.sin(t * 1.4 + s.phase) * 0.26,
        cz + Math.sin(a) * s.r * 0.72
      );
      dummy.rotation.set(t * 1.3 + s.phase, t * 0.9 + a, s.phase);
      dummy.scale.setScalar(s.size);
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
  };

  return { group, update };
}

function buildShrineLandmark(assets: ToonAssets, lowAtStart: boolean): Landmark {
  const group = new THREE.Group();

  // Blood moon behind the shrine
  addMoon(group, assets, {
    x: 0,
    y: 4.45,
    z: -9.5,
    radius: 2.9,
    color: '#b91c25',
    glowColor: '#ef3340',
  });

  const bone = toon(assets, '#e6d5bb');
  const boneShade = toon(assets, '#a58d72');
  const dark = flat('#160a0e');
  const pillarDark = toon(assets, '#2a0b12');
  const pillarRed = toon(assets, '#8f1a22');
  const roofDark = toon(assets, '#1e080d');
  const gold = toon(assets, '#f5c451');

  // ---- Giant demon skull ----
  const skull = new THREE.Group();
  const add = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1],
    outline = 1.05
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    parent.add(mesh);
    if (outline > 0) {
      const ink = new THREE.Mesh(geo, assets.outline);
      ink.position.copy(mesh.position);
      ink.rotation.copy(mesh.rotation);
      ink.scale.copy(mesh.scale).multiplyScalar(outline);
      parent.add(ink);
    }
    return mesh;
  };

  add(
    skull,
    new THREE.SphereGeometry(1.02, 16, 12),
    bone,
    [0, 4.28, -3.6],
    [0, 0, 0],
    [1.12, 0.98, 0.86],
    1.045
  );
  add(
    skull,
    new THREE.BoxGeometry(1.62, 0.3, 0.5),
    bone,
    [0, 4.6, -2.94],
    [-0.16, 0, 0],
    [1, 1, 1],
    1.05
  );
  add(
    skull,
    new THREE.BoxGeometry(0.98, 0.46, 0.56),
    boneShade,
    [0, 3.55, -3.0],
    [0, 0, 0],
    [1, 1, 1],
    1.05
  );
  // Eye sockets + burning pupils
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#ff5a3c', fog: false, toneMapped: false });
  const pupils: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    add(
      skull,
      new THREE.SphereGeometry(0.31, 10, 8),
      dark,
      [side * 0.45, 4.2, -2.7],
      [0, 0, side * 0.22],
      [1.05, 0.82, 0.5],
      0
    );
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), pupilMat);
    pupil.position.set(side * 0.45, 4.2, -2.46);
    skull.add(pupil);
    pupils.push(pupil);
    addGlowSprite(skull, assets, {
      color: '#ff4a36',
      x: side * 0.45,
      y: 4.2,
      z: -2.42,
      size: 1.05,
      opacity: 0.85,
    });
  }
  // Nose cavity
  add(
    skull,
    new THREE.ConeGeometry(0.15, 0.3, 4),
    dark,
    [0, 3.93, -2.68],
    [0.2, 0, 0],
    [1, 1, 0.6],
    0
  );
  // Teeth + fangs
  for (let i = 0; i < 8; i++) {
    const x = -0.56 + i * 0.16;
    const h = i === 0 || i === 7 ? 0.4 : 0.24;
    add(
      skull,
      new THREE.ConeGeometry(0.07, h, 4),
      boneShade,
      [x, 3.66 - h * 0.35, -2.66],
      [0, 0, Math.PI],
      [1, 1, 0.8],
      0
    );
  }
  // Horns
  for (const side of [-1, 1]) {
    add(
      skull,
      new THREE.ConeGeometry(0.27, 2.45, 6),
      bone,
      [side * 1.3, 5.12, -3.55],
      [0, 0, side * -0.82],
      [1, 1, 0.9],
      1.055
    );
    add(
      skull,
      new THREE.TorusGeometry(0.22, 0.05, 5, 12),
      gold,
      [side * 1.0, 4.62, -3.55],
      [Math.PI / 2, 0, side * -0.82],
      [1, 1, 1],
      0
    );
  }
  group.add(skull);

  // ---- Shrine pillars + roof frame ----
  for (const side of [-1, 1]) {
    add(
      group,
      new THREE.CylinderGeometry(0.32, 0.42, 5.5, 8),
      pillarDark,
      [side * 2.85, 2.75, -3.0],
      [0, 0, 0],
      [1, 1, 1],
      1.045
    );
    for (const y of [0.9, 3.0, 4.75]) {
      add(
        group,
        new THREE.BoxGeometry(0.86, 0.2, 0.86),
        pillarRed,
        [side * 2.85, y, -3.0],
        [0, 0, 0],
        [1, 1, 1],
        1.06
      );
    }
    add(
      group,
      new THREE.CylinderGeometry(0.58, 0.66, 0.42, 8),
      roofDark,
      [side * 2.85, 0.21, -3.0],
      [0, 0, 0],
      [1, 1, 1],
      1.05
    );
  }
  add(
    group,
    new THREE.BoxGeometry(6.8, 0.34, 0.62),
    pillarRed,
    [0, 5.62, -3.0],
    [0, 0, 0],
    [1, 1, 1],
    1.05
  );
  add(
    group,
    new THREE.BoxGeometry(7.5, 0.2, 0.86),
    roofDark,
    [0, 5.87, -3.0],
    [0, 0, 0],
    [1, 1, 1],
    1.04
  );
  for (const side of [-1, 1]) {
    add(
      group,
      new THREE.BoxGeometry(1.15, 0.3, 0.66),
      roofDark,
      [side * 3.72, 5.76, -3.0],
      [0, 0, side * 0.3],
      [1, 1, 1],
      1.05
    );
  }
  // Gold finials on the roof lintel ends
  for (const side of [-1, 1]) {
    add(
      group,
      new THREE.SphereGeometry(0.16, 8, 6),
      gold,
      [side * 2.85, 5.7, -3.0],
      [0, 0, 0],
      [1, 1, 1],
      1.06
    );
  }

  // Floating embers of cursed energy around the shrine
  const embers = buildEmbers(assets, {
    count: lowAtStart ? 12 : 26,
    colors: [0xef3340, 0xf5c451, 0xffd9a0],
    volume: { x: 7, y: 4.4, z: 3.2, cx: 0, cy: 0.4, cz: -1.2 },
    size: 0.08,
    seed: 222,
  });
  group.add(embers.points);

  const update = (t: number, _burst: number, low: boolean) => {
    const pulse = 1 + Math.sin(t * 7.5) * 0.16;
    pupils.forEach((p) => p.scale.setScalar(pulse));
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, 1.5);
  };
  return { group, update };
}

function buildShadowLandmark(assets: ToonAssets, lowAtStart: boolean): Landmark {
  const group = new THREE.Group();
  addMoon(group, assets, {
    x: 0.55,
    y: 5.35,
    z: -12.5,
    radius: 2.25,
    color: '#b9c4ff',
    glowColor: '#6366f1',
  });
  addStars(group, {
    count: lowAtStart ? 30 : 70,
    seed: 66,
    spreadX: 32,
    spreadY: 14,
    y: 1.6,
    z: -14,
  });

  addGlowSprite(group, assets, {
    color: '#4f46e5',
    x: 0,
    y: 2.7,
    z: -4.4,
    size: 10,
    opacity: 0.36,
  });

  addTorii(group, assets, {
    color: '#231f4e',
    accent: '#6366f1',
    dark: '#0b0a1c',
    scale: 1.95,
    x: 0,
    z: -5.2,
    outline: false,
  });

  // Monumental seal gate
  const seal = addSealRing(group, assets, {
    radius: 2.1,
    color: '#c7d2fe',
    accent: '#818cf8',
    ticks: 24,
    thickness: 0.05,
    opacity: 0.92,
    x: 0,
    y: 2.75,
    z: -3.3,
  });
  const sealOuter = addSealRing(group, assets, {
    radius: 2.62,
    color: '#6366f1',
    accent: '#c7d2fe',
    ticks: 32,
    thickness: 0.03,
    opacity: 0.45,
    x: 0,
    y: 2.75,
    z: -3.55,
  });
  const shadowCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.78, 1),
    new THREE.MeshBasicMaterial({ color: '#04030b', fog: false, toneMapped: false })
  );
  shadowCore.position.set(0, 2.75, -3.3);
  group.add(shadowCore);
  const coreGlow = addGlowSprite(group, assets, {
    color: '#818cf8',
    x: 0,
    y: 2.75,
    z: -3.7,
    size: 5.4,
    opacity: 0.42,
  });

  // Obsidian shadow spires
  const spireMat = toon(assets, '#11142f');
  const spireSpecs: Array<[number, number, number, number, number]> = [
    [-3.7, 2.3, -2.6, 4.8, 0.2],
    [3.8, 2.2, -2.4, 4.5, -0.18],
    [-5.0, 1.9, -4.4, 5.4, 0.14],
    [5.1, 1.8, -4.2, 5.0, -0.12],
    [-2.95, 1.4, -1.2, 2.8, 0.3],
    [3.0, 1.3, -1.1, 2.6, -0.3],
  ];
  for (const [x, y, z, h, tilt] of spireSpecs) {
    const geo = new THREE.ConeGeometry(0.62, h, 5);
    const spire = new THREE.Mesh(geo, spireMat);
    spire.position.set(x, y, z);
    spire.rotation.z = tilt;
    group.add(spire);
    const ink = new THREE.Mesh(geo, assets.outline);
    ink.position.copy(spire.position);
    ink.rotation.copy(spire.rotation);
    ink.scale.setScalar(1.05);
    group.add(ink);
  }

  // Orbiting shadow chunks
  const count = lowAtStart ? 12 : 24;
  const rand = mulberry32(515);
  const seeds: Array<{ a: number; r: number; y: number; s: number; speed: number; phase: number }> =
    [];
  for (let i = 0; i < count; i++) {
    seeds.push({
      a: rand() * Math.PI * 2,
      r: 2.4 + rand() * 2.6,
      y: 3.0 + (rand() - 0.5) * 3.6,
      s: 0.5 + rand() * 1.2,
      speed: 0.25 + rand() * 0.5,
      phase: rand() * Math.PI * 2,
    });
  }
  const chunkGeo = new THREE.TetrahedronGeometry(0.16, 0);
  const chunkMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const chunks = new THREE.InstancedMesh(chunkGeo, chunkMat, count);
  chunks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const cDark = new THREE.Color('#0b0b22');
  const cIndigo = new THREE.Color('#4f46e5');
  const cLight = new THREE.Color('#a5b4fc');
  for (let i = 0; i < count; i++) {
    chunks.setColorAt(i, i % 6 === 0 ? cLight : i % 3 === 0 ? cIndigo : cDark);
  }
  if (chunks.instanceColor) chunks.instanceColor.needsUpdate = true;
  group.add(chunks);

  const embers = buildEmbers(assets, {
    count: lowAtStart ? 12 : 26,
    colors: [0x818cf8, 0xc7d2fe, 0x4f46e5],
    volume: { x: 7, y: 4.2, z: 3, cx: 0, cy: 0.2, cz: -0.6 },
    size: 0.07,
    seed: 333,
  });
  group.add(embers.points);

  const dummy = new THREE.Object3D();
  const update = (t: number, _burst: number, low: boolean) => {
    seal.group.rotation.z = t * 0.75;
    sealOuter.group.rotation.z = -t * 0.5;
    shadowCore.rotation.set(t * 0.4, t * 0.6, 0);
    const cg = 1 + Math.sin(t * 4.6) * 0.1;
    coreGlow.scale.set(cg, cg, 1);
    coreGlow.visible = !low;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const a = s.a + t * s.speed;
      dummy.position.set(
        Math.cos(a) * s.r,
        s.y + Math.sin(t * 1.1 + s.phase) * 0.28,
        -2.2 + Math.sin(a) * s.r * 0.55
      );
      dummy.rotation.set(t * 0.8 + s.phase, t * 0.6 + a, s.phase);
      dummy.scale.setScalar(s.s);
      dummy.updateMatrix();
      chunks.setMatrixAt(i, dummy.matrix);
    }
    chunks.instanceMatrix.needsUpdate = true;
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, 1.1);
  };
  return { group, update };
}

function buildGambleLandmark(assets: ToonAssets, lowAtStart: boolean): Landmark {
  const group = new THREE.Group();
  const gold = toon(assets, '#f5c451');
  const goldBasic = flat('#f5c451', { toneMapped: false, fog: false });
  const green = flat('#4ade80', { toneMapped: false, fog: false });
  const dark = toon(assets, '#221607');
  const darkInk = toon(assets, '#0f0a04');

  addGlowSprite(group, assets, {
    color: '#f5c451',
    x: 0,
    y: 3.0,
    z: -4.8,
    size: 11,
    opacity: 0.36,
  });
  addGlowSprite(group, assets, {
    color: '#4ade80',
    x: 0.5,
    y: 2.6,
    z: -5.0,
    size: 9,
    opacity: 0.22,
  });

  // ---- Neon parlor frame ----
  const add = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    outline = 1.05
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    parent.add(mesh);
    if (outline > 0) {
      const ink = new THREE.Mesh(geo, assets.outline);
      ink.position.copy(mesh.position);
      ink.rotation.copy(mesh.rotation);
      ink.scale.setScalar(outline);
      parent.add(ink);
    }
    return mesh;
  };

  for (const side of [-1, 1]) {
    add(group, new THREE.BoxGeometry(0.36, 5.6, 0.4), dark, [side * 2.85, 2.8, -3.4]);
    for (let i = 0; i < 6; i++) {
      add(
        group,
        new THREE.BoxGeometry(0.54, 0.14, 0.56),
        i % 2 === 0 ? goldBasic : green,
        [side * 2.85, 0.75 + i * 0.86, -3.38],
        [0, 0, 0],
        0
      );
    }
  }
  add(group, new THREE.BoxGeometry(6.4, 0.4, 0.55), gold, [0, 5.72, -3.4]);
  add(group, new THREE.BoxGeometry(6.9, 0.2, 0.72), darkInk, [0, 5.96, -3.4]);
  add(group, new THREE.BoxGeometry(2.6, 0.62, 0.26), darkInk, [0, 5.25, -3.15], [0, 0, 0], 0);
  for (let i = 0; i < 5; i++) {
    add(
      group,
      new THREE.BoxGeometry(0.3, 0.12, 0.3),
      i % 2 === 0 ? goldBasic : green,
      [-1.0 + i * 0.5, 5.25, -2.98],
      [0, 0, 0],
      0
    );
  }

  // ---- Giant roulette wheel ----
  const wheel = new THREE.Group();
  wheel.position.set(0, 3.0, -3.0);
  group.add(wheel);
  const wedgeColors = [
    '#f5c451',
    '#1c2a12',
    '#4ade80',
    '#241708',
    '#f5c451',
    '#2f1c08',
    '#4ade80',
    '#1c2a12',
  ];
  for (let i = 0; i < 8; i++) {
    const wedge = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 1.48, 6, 1, i * (Math.PI / 4), Math.PI / 4),
      new THREE.MeshBasicMaterial({
        color: wedgeColors[i],
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      })
    );
    wedge.position.z = i * 0.012;
    wheel.add(wedge);
  }
  const rimMat = new THREE.MeshBasicMaterial({ color: '#f5c451', fog: false, toneMapped: false });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.1, 6, 44), rimMat);
  wheel.add(rim);
  const rimInk = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.132, 6, 44), assets.outline);
  rimInk.position.z = -0.03;
  wheel.add(rimInk);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(1.54, 0.04, 5, 40), green);
  wheel.add(innerRim);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), goldBasic);
  hub.position.z = 0.12;
  wheel.add(hub);
  const hubInk = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 5, 20), assets.outline);
  hubInk.position.z = 0.08;
  wheel.add(hubInk);

  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 7, 6),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#ffe9a8' : '#7dffb0',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      })
    );
    bulb.position.set(Math.cos(a) * 2.06, Math.sin(a) * 2.06, 0.12);
    wheel.add(bulb);
    bulbs.push(bulb);
    addGlowSprite(wheel, assets, {
      color: i % 2 === 0 ? '#f5c451' : '#4ade80',
      x: Math.cos(a) * 2.06,
      y: Math.sin(a) * 2.06,
      z: 0.14,
      size: 0.85,
      opacity: 0.7,
    });
  }
  // Pointer
  const pointer = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.56, 4),
    flat('#ff3b4e', { toneMapped: false, fog: false })
  );
  pointer.position.set(0, 2.12, 0.25);
  pointer.rotation.z = Math.PI;
  group.add(pointer);

  // Floating chips
  const count = lowAtStart ? 14 : 28;
  const rand = mulberry32(909);
  const seeds: Array<{
    a: number;
    r: number;
    y: number;
    z: number;
    s: number;
    speed: number;
    phase: number;
  }> = [];
  for (let i = 0; i < count; i++) {
    seeds.push({
      a: rand() * Math.PI * 2,
      r: 2.3 + rand() * 2.2,
      y: 3.0 + (rand() - 0.5) * 3.2,
      z: -1.6 + rand() * 2.2,
      s: 0.6 + rand() * 0.9,
      speed: 0.4 + rand() * 0.8,
      phase: rand() * Math.PI * 2,
    });
  }
  const chipGeo = new THREE.BoxGeometry(0.16, 0.16, 0.05);
  const chipMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false });
  const chips = new THREE.InstancedMesh(chipGeo, chipMat, count);
  chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const cGold = new THREE.Color('#f5c451');
  const cGreen = new THREE.Color('#4ade80');
  const cCream = new THREE.Color('#fff3d0');
  for (let i = 0; i < count; i++) {
    chips.setColorAt(i, i % 3 === 0 ? cGreen : i % 2 === 0 ? cCream : cGold);
  }
  if (chips.instanceColor) chips.instanceColor.needsUpdate = true;
  group.add(chips);

  const embers = buildEmbers(assets, {
    count: lowAtStart ? 14 : 28,
    colors: [0xf5c451, 0x4ade80, 0xfff3d0],
    volume: { x: 7, y: 4.4, z: 3, cx: 0, cy: 0.2, cz: -0.6 },
    size: 0.075,
    seed: 444,
  });
  group.add(embers.points);

  const dummy = new THREE.Object3D();
  const update = (t: number, _burst: number, low: boolean) => {
    wheel.rotation.z = -t * 1.7;
    bulbs.forEach((b, i) => {
      const pulse = 0.7 + Math.abs(Math.sin(t * 6 + i * 0.7)) * 0.7;
      b.scale.setScalar(pulse);
    });
    pointer.rotation.z = Math.PI + Math.sin(t * 22) * 0.08;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const a = s.a + t * s.speed;
      dummy.position.set(
        Math.cos(a) * s.r,
        s.y + Math.sin(t * 1.6 + s.phase) * 0.3,
        s.z + Math.sin(a) * s.r * 0.35
      );
      dummy.rotation.set(t * 1.2 + s.phase, t * 0.9 + a, s.phase);
      dummy.scale.setScalar(s.s);
      dummy.updateMatrix();
      chips.setMatrixAt(i, dummy.matrix);
    }
    chips.instanceMatrix.needsUpdate = true;
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, 1.3);
  };
  return { group, update };
}

function buildLandmark(variant: string, assets: ToonAssets, low: boolean): Landmark {
  if (variant === 'shrine') return buildShrineLandmark(assets, low);
  if (variant === 'shadow') return buildShadowLandmark(assets, low);
  if (variant === 'gamble') return buildGambleLandmark(assets, low);
  return buildVoidLandmark(assets, low);
}

function setupDomain(
  ctx: CutsceneSetupContext,
  preset: DomainPreset,
  variant: string,
  timing: DomainTiming
) {
  const { scene, camera, sceneRoot } = ctx;
  const { release: T_RELEASE, domain: T_DOMAIN, settle: T_SETTLE, duration: DURATION } = timing;
  const releaseDur = Math.max(0.05, T_DOMAIN - T_RELEASE);
  const domainDur = Math.max(0.05, T_SETTLE - T_DOMAIN);
  const settleDur = Math.max(0.05, DURATION - T_SETTLE);
  const lowAtStart = ctx.isLow();
  const assets: ToonAssets = createToonAssets();
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 10, 38);

  // ---- Shared environment ----
  addGround(sceneRoot, assets, {
    radius: 20,
    color: preset.ground,
    poolColor: preset.primary,
    poolOpacity: 0.2,
  });
  if (preset.stars) {
    addStars(sceneRoot, {
      count: lowAtStart ? 36 : 80,
      seed: 101,
      spreadX: 36,
      spreadY: 16,
      y: 1.4,
      z: -15,
    });
  }
  // Distant silhouettes for depth
  addTorii(sceneRoot, assets, {
    color: '#0d0b18',
    accent: '#1a1730',
    dark: '#07050d',
    scale: 2.4,
    x: variant === 'void' ? -0.6 : 0.4,
    z: -12,
    outline: false,
  });

  scene.add(new THREE.HemisphereLight(0x4a4170, 0x07060c, 1.15));
  const key = new THREE.DirectionalLight(0xffe8c8, 1.55);
  key.position.set(2.5, 6.5, 7);
  scene.add(key);
  const rimA = new THREE.DirectionalLight(new THREE.Color(preset.primary), 2.5);
  rimA.position.set(-6.5, 4, -1.5);
  scene.add(rimA);
  const rimB = new THREE.DirectionalLight(new THREE.Color(preset.accent), 2.1);
  rimB.position.set(6.5, 3.4, -1.2);
  scene.add(rimB);
  const casterLight = new THREE.PointLight(new THREE.Color(preset.primary), 18, 9, 2);
  casterLight.position.set(0, 1.55, 2.6);
  scene.add(casterLight);
  // Warm face fill so the caster reads clearly against every domain sky.
  const faceFill = new THREE.PointLight(0xffe6c8, 9, 8, 2);
  faceFill.position.set(0, 2.2, 3.3);
  scene.add(faceFill);

  // ---- Caster: real GLB character (code-built rig only if the GLB fails) ----
  let fighter: ReturnType<typeof buildFighter> | null = null;
  let glbActor: GlbActor | null = null;
  let silhouette: THREE.Group | null = null;
  let cancelled = false;
  const casterX = 0;
  const casterZ = 0.95;
  const attachFallback = () => {
    if (cancelled || fighter || glbActor) return;
    fighter = buildFighter(assets, preset.fighter);
    fighter.root.position.set(casterX, 0, casterZ);
    fighter.root.rotation.y = 0.16;
    sceneRoot.add(fighter.root);
  };
  if (preset.glb) {
    createGlbActor(preset.glb, { glow: 0.24 })
      .then((actor) => {
        if (cancelled) {
          actor.dispose();
          return;
        }
        glbActor = actor;
        actor.root.position.set(casterX, 0, casterZ);
        actor.root.rotation.y = 0.2;
        actor.root.scale.setScalar(1.04);
        actor.setExpression({ angry: 0.85 });
        actor.play('spell_idle', { loop: true, fade: 0 });
        sceneRoot.add(actor.root);
      })
      .catch(attachFallback);
  } else {
    // No authored model for this caster yet: use the generic silhouette.
    silhouette = buildSilhouette(preset.primary, 2.0);
    silhouette.position.set(casterX, 0, casterZ);
    silhouette.rotation.y = 0.16;
    silhouette.scale.setScalar(1.04);
    sceneRoot.add(silhouette);
  }

  const aura = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: 0,
    y: 1.22,
    z: 0.45,
    size: 3.5,
    opacity: 0.24,
  });
  const pool = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: 0,
    y: 0.04,
    z: 1.1,
    size: 3.6,
    opacity: 0.3,
  });
  pool.rotation.x = -Math.PI / 2;

  // ---- Landmark ----
  const landmark = buildLandmark(variant, assets, lowAtStart);
  sceneRoot.add(landmark.group);

  // ---- Charge orb between the caster's hands ----
  const orbMat = new THREE.MeshBasicMaterial({
    map: getSoftGlowTexture(),
    color: preset.accent,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const orb = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), orbMat);
  orb.position.set(0, 1.44, 1.42);
  orb.visible = false;
  sceneRoot.add(orb);
  const orbGlow = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: 0,
    y: 1.44,
    z: 1.4,
    size: 0.85,
    opacity: 0.38,
  });
  orbGlow.visible = false;

  // ---- Impact rings + slash ----
  const slash = addSlashArc(sceneRoot, preset.accent, {
    radius: 1.55,
    thickness: 0.08,
    coreColor: preset.primary,
  });
  const shockCaster = addShockRing(sceneRoot, preset.accent, 0.95);
  const shockDomain = addShockRing(sceneRoot, preset.primary, 0.9);

  // ---- Embers across the domain ----
  const embers = buildEmbers(assets, {
    count: lowAtStart ? 16 : 36,
    colors: preset.emberColors,
    volume: { x: 8.5, y: 4.6, z: 4.2, cx: 0, cy: 0.15, cz: -0.4 },
    size: 0.075,
    seed: 77,
  });
  sceneRoot.add(embers.points);

  const introCam0 = v3(...preset.introCam);
  const introCam1 = v3(0.42, 1.46, 4.25);
  const introTarget0 = v3(...preset.introTarget);
  const introTarget1 = v3(0, 1.44, 0.95);

  const update = (t: number, dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    glbActor?.update(dt);
    if (silhouette) silhouette.position.y = Math.sin(t * 1.7) * 0.014;
    const glb = glbActor;
    if (glb) {
      if (t < T_RELEASE) glb.play('spell_idle', { loop: true, fade: 0.12, timeScale: 1.05 });
      else if (t < T_DOMAIN) glb.play('spell_shoot', { loop: false, fade: 0.06, timeScale: 0.8 });
      else if (t < T_SETTLE + settleDur * 0.25)
        glb.play('power_up', { loop: false, fade: 0.08, timeScale: 1.15 });
      else glb.play('spell_idle', { loop: true, fade: 0.16 });
    }
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, t > T_RELEASE ? 1.7 : 1.0);

    const camPos = v3(0, 1.5, 5);
    const camTarget = v3(0, 1.44, 0.95);
    let fov = 34;
    let shake = 0.008;
    let roll = 0;
    let phase = 'intro';
    let shot = 'seal';
    let step = 0;
    let showTitle = false;
    let burst = 0;
    let auraO = 0.24;
    let orbScale = 0;
    let orbOpacity = 0;

    slash.group.visible = false;
    shockCaster.visible = false;
    shockDomain.visible = false;
    orb.visible = false;
    orbGlow.visible = false;

    const idle = clamped(POSE_IDLE, t, 0.8);
    const handsign = clamped(POSE_HANDSIGN, t, 0.9);

    if (t < T_RELEASE) {
      // Hand seal + charge: slow push-in on the caster.
      step = 0;
      if (t < T_RELEASE * 0.63) {
        phase = 'intro';
        shot = 'seal';
      } else {
        phase = 'charge';
        shot = 'seal';
      }
      const u = smooth(t / T_RELEASE);
      camPos.lerpVectors(introCam0, introCam1, u);
      camTarget.lerpVectors(introTarget0, introTarget1, u);
      fov = 34 - u * 0.6;
      shake = 0.01 + smooth(clamp01((t - T_RELEASE * 0.6) / (T_RELEASE * 0.4))) * 0.024;
      if (fighter) applyPose(fighter, lerpPose(idle, handsign, smooth(t / (T_RELEASE * 0.33))));
      burst = 0;
      auraO = 0.24 + smooth(t / T_RELEASE) * 0.4 + Math.sin(t * 5.6) * 0.04;
      orbScale = 0.2 + smooth(clamp01((t - T_RELEASE * 0.23) / (T_RELEASE * 0.77))) * 0.68;
      orbOpacity = smooth(clamp01((t - T_RELEASE * 0.23) / (T_RELEASE * 0.33)));
      casterLight.intensity = 16 + smooth(t / T_RELEASE) * 28;
    } else if (t < T_DOMAIN) {
      // Release: domain erupts behind the caster.
      phase = 'impact';
      shot = 'release';
      step = 1;
      const u = clamp01((t - T_RELEASE) / releaseDur);
      const k = easeOutCubic(u);
      burst = k;
      camPos.lerpVectors(introCam1, v3(...preset.wideCam), k);
      camTarget.lerpVectors(introTarget1, v3(...preset.wideTarget), k);
      fov = 33.4 + (preset.wideFov - 33.4) * k;
      shake = 0.17 * (1 - u) + 0.022 * u;
      roll = 0.03 * smooth(clamp01(u / 0.12)) * (1 - u);
      if (fighter)
        applyPose(
          fighter,
          lerpPose(handsign, POSE_RELEASE, smooth(clamp01((t - T_RELEASE) / 0.14)))
        );
      auraO = 0.95;
      orbScale = 0.88 + k * 2.6;
      orbOpacity = Math.max(0, 0.9 - k * 1.4);
      casterLight.intensity = 46;

      slash.group.visible = true;
      slash.group.position.set(0, 1.52, 1.3);
      slash.group.rotation.set(0, 0, 0.4 - k * 0.7);
      const ss = 0.6 + k * 1.4;
      slash.group.scale.set(ss, ss, 1);
      slash.mats[0].opacity = Math.max(0, 0.95 - k * 1.05);
      slash.mats[1].opacity = Math.max(0, 0.95 - k * 1.05);

      shockCaster.visible = true;
      shockCaster.position.set(0, 0.05, 0.95);
      const g1 = 0.6 + 6.8 * k;
      shockCaster.scale.set(g1, g1, 1);
      (shockCaster.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.95;

      if (u > 0.12) {
        const k2 = clamp01((u - 0.12) / 0.88);
        shockDomain.visible = true;
        shockDomain.position.set(0, 0.06, -0.5);
        const g2 = 0.8 + 10 * easeOutCubic(k2);
        shockDomain.scale.set(g2, g2, 1);
        (shockDomain.material as THREE.MeshBasicMaterial).opacity = (1 - k2) * 0.8;
      }
    } else if (t < T_SETTLE) {
      // Domain slam: giant name kanji over the revealed domain.
      phase = 'domain';
      shot = 'slam';
      step = 2;
      showTitle = true;
      burst = 1;
      const u = smooth((t - T_DOMAIN) / domainDur);
      const wideCam = v3(...preset.wideCam);
      const settleCam = v3(...preset.settleCam);
      const wideTarget = v3(...preset.wideTarget);
      const settleTarget = v3(...preset.settleTarget);
      camPos.lerpVectors(wideCam, settleCam, u * 0.22);
      camTarget.lerpVectors(wideTarget, settleTarget, u * 0.22);
      fov = preset.wideFov;
      shake = 0.022 * (1 - u * 0.4);
      roll = 0;
      const settleU = smooth(clamp01((t - (T_DOMAIN + domainDur * 0.22)) / (domainDur * 0.78)));
      if (fighter) applyPose(fighter, clamped(lerpPose(POSE_RELEASE, POSE_HERO, settleU), t, 0.7));
      auraO = 0.8;
      casterLight.intensity = 36;
    } else {
      // Hero settle: lockup nameplate while the caster stands in the domain.
      phase = 'settle';
      shot = 'hero';
      step = 3;
      showTitle = true;
      burst = 1;
      const u = smooth((t - T_SETTLE) / settleDur);
      const wideCam = v3(...preset.wideCam);
      const settleCam = v3(...preset.settleCam);
      const wideTarget = v3(...preset.wideTarget);
      const settleTarget = v3(...preset.settleTarget);
      camPos.lerpVectors(wideCam, settleCam, 0.22 + u * 0.78);
      camTarget.lerpVectors(wideTarget, settleTarget, 0.22 + u * 0.78);
      fov = preset.wideFov - 1.4 * smooth(clamp01((t - T_SETTLE) / (settleDur * 0.3)));
      shake = 0.0132 * (1 - u * 0.5);
      if (fighter) applyPose(fighter, clamped(POSE_HERO, t, 0.85));
      auraO = 0.66 + Math.sin(t * 3.6) * 0.05;
      casterLight.intensity = 32;
    }

    // Landmark erupts from the ground during release, then holds full scale.
    landmark.group.visible = burst > 0.001;
    if (landmark.group.visible) {
      landmark.group.position.y = -(1 - burst) * 0.85;
      const ls = 0.7 + 0.3 * burst;
      landmark.group.scale.setScalar(ls);
      landmark.update(t, burst, low);
      if (low)
        landmark.group.traverse((obj) => {
          // Low quality: hide additive glow sprites and sprite-like planes to save fill rate.
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && (mesh.material as THREE.MeshBasicMaterial)?.map) {
            mesh.visible = false;
          }
        });
    }

    // Caster extras
    aura.material.opacity = auraO;
    aura.visible = !low;
    const as = 1 + Math.sin(t * 5.2) * 0.05;
    aura.scale.set(as, as, 1);
    if (orbOpacity > 0.01) {
      orb.visible = true;
      orbGlow.visible = !low;
      orb.scale.setScalar(orbScale);
      orbMat.opacity = orbOpacity;
      orbGlow.scale.setScalar(Math.max(0.1, orbScale * 1.15));
      orbGlow.material.opacity = orbOpacity * 0.6;
    }

    // Camera
    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.62;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const pt = t * 47;
    const sx = (Math.sin(pt * 1.8) + Math.sin(pt * 3.1 + 1.3)) * 0.5 * shake;
    const sy = (Math.sin(pt * 2.2 + 0.5) + Math.sin(pt * 4.0 + 2.0)) * 0.5 * shake;
    camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(camTarget);
    camera.rotation.z += roll;

    ctx.emit(phase, shot, step, showTitle);
  };

  return {
    update,
    dispose: () => {
      cancelled = true;
      glbActor?.dispose();
      disposeToonAssets(assets);
    },
  };
}

export default function DomainExpansionCutscene({
  variant = 'void',
  kanji,
  title,
  subtitle,
  short = false,
  onClose,
}: CutsceneProps) {
  const key = DOMAIN_PRESETS[variant] ? variant : 'void';
  const preset = DOMAIN_PRESETS[key];
  const timing = getDomainTiming(short);
  const overlayKanji = kanji || preset.kanji;
  const overlayName = title || preset.name;
  const overlayCaster = subtitle || preset.caster;

  return (
    <CutsceneStage
      label={`Domain Expansion cutscene: ${overlayName}`}
      title="DOMAIN EXPANSION"
      duration={timing.duration}
      onClose={onClose}
      rootClassName={() => 'dm-root'}
      createEngine={({ container, callbacks }) =>
        new CutsceneEngine({
          container,
          duration: timing.duration,
          callbacks,
          setup: (ctx) => setupDomain(ctx, preset, key, timing),
        })
      }
      renderOverlay={(state) => {
        const { step, phase } = state;
        return (
          <div
            className="dm-overlay"
            style={
              {
                '--dm-primary': preset.primary,
                '--dm-accent': preset.accent,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            {step >= 1 && (
              <SpeedLines
                seed={key === 'shrine' ? 13 : key === 'shadow' ? 23 : key === 'gamble' ? 37 : 7}
                count={step === 1 ? 62 : step === 2 ? 46 : 26}
                accent={preset.primary}
                className={`dm-speed ${step === 3 ? 'is-fading' : ''}`}
                inner={step === 1 ? 235 : step === 2 ? 275 : 310}
              />
            )}

            {step === 0 && (
              <>
                <div className="dm-eyebrow">
                  <span className="dm-chip">DOMAIN EXPANSION</span>
                  <span className="dm-eyebrow-text">領域展開</span>
                </div>
                {phase === 'charge' && (
                  <div className="dm-charge-label">CURSED ENERGY CONVERGING // 領域展開</div>
                )}
              </>
            )}

            {step === 1 && (
              <>
                <div className="cs-flash-white" />
                <div className="cs-flash" />
                <div className="cs-slashbar" style={{ top: '46%', transform: 'rotate(-11deg)' }} />
                <div
                  className="cs-slashbar cs-slashbar-b"
                  style={{ top: '52%', transform: 'rotate(7deg)' }}
                />
              </>
            )}

            {step >= 2 && (
              <div className="dm-ribbon">
                <span>DOMAIN EXPANSION</span>
                <span className="dm-ribbon-dot">●</span>
                <span>領域展開</span>
              </div>
            )}

            {step === 2 && (
              <div className="dm-slam">
                <div className="dm-slam-kanji">{overlayKanji}</div>
                <div className="dm-slam-name">{overlayName}</div>
                <div className="dm-slam-sub">DOMAIN EXPANSION // 領域展開</div>
              </div>
            )}

            {step === 3 && (
              <div className="dm-lockup">
                <div className="dm-lockup-kanji">{overlayKanji}</div>
                <div className="dm-lockup-body">
                  <div className="dm-lockup-kicker">DOMAIN EXPANSION // 領域展開</div>
                  <div className="dm-lockup-name">{overlayName}</div>
                  <div className="dm-lockup-caster">CAST BY {overlayCaster}</div>
                </div>
              </div>
            )}
          </div>
        );
      }}
    />
  );
}
