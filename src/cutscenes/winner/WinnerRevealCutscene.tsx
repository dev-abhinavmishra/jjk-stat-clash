import React from 'react';
import * as THREE from 'three';
import type { CutsceneProps } from '../types';
import { CutsceneEngine, type CutsceneSetupContext } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { SpeedLines } from '../core/SpeedLines';
import {
  createToonAssets,
  disposeToonAssets,
  updateToonTime,
  type ToonAssets,
} from '../core/assets';
import {
  POSE_DODGE,
  POSE_HERO,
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
  addShockRing,
  addStars,
  addTorii,
  buildEmbers,
  getSoftRingTexture,
  mulberry32,
  updateEmbers,
} from '../core/fx';
import './winnerReveal.css';

export interface WinnerTiming {
  burst: number;
  reveal: number;
  hold: number;
  duration: number;
}

/** Full: 3.5s max. Short: 2.2s total for repeat viewings. */
export const WINNER_TIMINGS: Record<'full' | 'short', WinnerTiming> = {
  full: { burst: 0.85, reveal: 1.45, hold: 2.35, duration: 3.5 },
  short: { burst: 0.55, reveal: 0.95, hold: 1.5, duration: 2.2 },
};

export function getWinnerTiming(short = false): WinnerTiming {
  return short ? WINNER_TIMINGS.short : WINNER_TIMINGS.full;
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface WinnerPreset {
  kanji: string;
  title: string;
  primary: string;
  accent: string;
  bg: string;
  ground: string;
  moon: string;
  fighter: FighterOptions;
  glb: GlbCharacterId | null;
  emberColors: number[];
  chipColors: number[];
}

export const WINNER_PRESETS: Record<string, WinnerPreset> = {
  crimson: {
    kanji: '勝利',
    title: 'VICTORY',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#07050d',
    ground: '#120c16',
    moon: '#f8dc98',
    fighter: FIGHTER_PRESETS.yuji,
    glb: 'yuji',
    emberColors: [0xf5c451, 0xef3340, 0xfff0c8],
    chipColors: [0xf5c451, 0xef3340, 0xfff3d0],
  },
  azure: {
    kanji: '勝利',
    title: 'VICTORY',
    primary: '#38bdf8',
    accent: '#e0f2fe',
    bg: '#03060f',
    ground: '#0a1222',
    moon: '#d6e8ff',
    fighter: FIGHTER_PRESETS.gojo,
    glb: 'gojo',
    emberColors: [0xe0f2fe, 0x38bdf8, 0xffffff],
    chipColors: [0xe0f2fe, 0x38bdf8, 0xffffff],
  },
  gold: {
    kanji: '勝利',
    title: 'VICTORY',
    primary: '#f5c451',
    accent: '#ef3340',
    bg: '#08060a',
    ground: '#15100c',
    moon: '#ffe6a8',
    fighter: FIGHTER_PRESETS.todo,
    glb: 'todo',
    emberColors: [0xf5c451, 0xef3340, 0xfff3d0],
    chipColors: [0xf5c451, 0xef3340, 0xfff3d0],
  },
  shrine: {
    kanji: '勝利',
    title: 'VICTORY',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#070205',
    ground: '#14060a',
    moon: '#ffd6c0',
    fighter: FIGHTER_PRESETS.sukuna,
    glb: 'sukuna',
    emberColors: [0xef3340, 0xf5c451, 0xffe6c0],
    chipColors: [0xef3340, 0xf5c451, 0xffe6c0],
  },
  shadow: {
    kanji: '勝利',
    title: 'VICTORY',
    primary: '#818cf8',
    accent: '#c7d2fe',
    bg: '#03030b',
    ground: '#080a19',
    moon: '#b8c4ff',
    fighter: FIGHTER_PRESETS.megumi,
    glb: null,
    emberColors: [0x818cf8, 0xc7d2fe, 0x4f46e5],
    chipColors: [0x818cf8, 0xc7d2fe, 0x4f46e5],
  },
  gamble: {
    kanji: '勝利',
    title: 'VICTORY',
    primary: '#f5c451',
    accent: '#4ade80',
    bg: '#08060a',
    ground: '#15100c',
    moon: '#ffe6a8',
    fighter: FIGHTER_PRESETS.hakari,
    glb: null,
    emberColors: [0xf5c451, 0x4ade80, 0xfff3d0],
    chipColors: [0xf5c451, 0x4ade80, 0xfff3d0],
  },
};

function setupWinner(ctx: CutsceneSetupContext, preset: WinnerPreset, timing: WinnerTiming) {
  const { scene, camera, sceneRoot } = ctx;
  const { burst: T_BURST, reveal: T_REVEAL, hold: T_HOLD, duration: DURATION } = timing;
  const burstDur = Math.max(0.05, T_REVEAL - T_BURST);
  const revealDur = Math.max(0.05, T_HOLD - T_REVEAL);
  const lowAtStart = ctx.isLow();
  const assets: ToonAssets = createToonAssets();
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 11, 36);

  // ---- Backdrop ----
  addMoon(sceneRoot, assets, {
    x: 0,
    y: 4.15,
    z: -12.5,
    radius: 2.65,
    color: preset.moon,
    glowColor: preset.accent,
  });
  addStars(sceneRoot, {
    count: lowAtStart ? 40 : 100,
    seed: 31,
    spreadX: 36,
    spreadY: 16,
    y: 1.2,
    z: -15,
  });
  addGround(sceneRoot, assets, {
    radius: 18,
    color: preset.ground,
    poolColor: preset.accent,
    poolOpacity: 0.16,
  });
  addTorii(sceneRoot, assets, {
    color: '#1c1524',
    accent: '#3a2c44',
    dark: '#0c0810',
    scale: 2.1,
    z: -8.2,
    outline: false,
  });

  // ---- Lights ----
  scene.add(new THREE.HemisphereLight(0x4a4468, 0x0a0710, 1.15));
  const key = new THREE.DirectionalLight(0xffe8c4, 1.85);
  key.position.set(-2, 7, 7);
  scene.add(key);
  const rimA = new THREE.DirectionalLight(new THREE.Color(preset.accent), 2.5);
  rimA.position.set(-6, 4.2, -2);
  scene.add(rimA);
  const rimB = new THREE.DirectionalLight(new THREE.Color(preset.primary), 2.1);
  rimB.position.set(6, 3.4, 0.5);
  scene.add(rimB);
  const heroLight = new THREE.PointLight(new THREE.Color(preset.accent), 22, 10, 2);
  heroLight.position.set(0, 2.3, 2.4);
  scene.add(heroLight);

  // ---- Dais ----
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.55, 0.24, 28),
    new THREE.MeshToonMaterial({ color: '#1a1624', gradientMap: assets.gradientMap })
  );
  dais.position.y = 0.12;
  sceneRoot.add(dais);
  const daisInk = new THREE.Mesh(dais.geometry, assets.outline);
  daisInk.position.copy(dais.position);
  daisInk.scale.set(1.025, 1.02, 1.025);
  sceneRoot.add(daisInk);

  const makeDaisRing = (radius: number, color: string, opacity: number) => {
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2.7, radius * 2.7),
      new THREE.MeshBasicMaterial({
        map: getSoftRingTexture(),
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.255;
    sceneRoot.add(ring);
    return ring;
  };
  const daisRingA = makeDaisRing(2.12, preset.accent, 0.85);
  const daisRingB = makeDaisRing(1.62, preset.primary, 0.45);
  const daisGlow = addGlowSprite(sceneRoot, assets, {
    color: preset.accent,
    x: 0,
    y: 0.27,
    z: 0.2,
    size: 5.6,
    opacity: 0.32,
  });
  daisGlow.rotation.x = -Math.PI / 2;

  // ---- Hero: real GLB character (falls back to the code-built rig on load error) ----
  let hero: ReturnType<typeof buildFighter> | null = null;
  let glbActor: GlbActor | null = null;
  let silhouette: THREE.Group | null = null;
  let cancelled = false;
  const attachFallback = () => {
    if (cancelled || hero || glbActor) return;
    hero = buildFighter(assets, preset.fighter);
    hero.root.position.set(0, 0.24, 0.2);
    hero.root.rotation.y = 0.12;
    sceneRoot.add(hero.root);
  };
  if (preset.glb) {
    createGlbActor(preset.glb)
      .then((actor) => {
        if (cancelled) {
          actor.dispose();
          return;
        }
        glbActor = actor;
        actor.root.position.set(0, 0.24, 0.2);
        actor.root.rotation.y = 0.16;
        actor.root.scale.setScalar(1.04);
        actor.setExpression({ angry: 0.75, look_up: 0.15 });
        actor.play('idle', { loop: true, fade: 0 });
        sceneRoot.add(actor.root);
      })
      .catch(attachFallback);
  } else {
    // No authored model for this winner yet: use the generic silhouette.
    silhouette = buildSilhouette(preset.primary, 2.0);
    silhouette.position.set(0, 0.24, 0.2);
    silhouette.rotation.y = 0.16;
    silhouette.scale.setScalar(1.04);
    sceneRoot.add(silhouette);
  }

  const aura = addGlowSprite(sceneRoot, assets, {
    color: preset.accent,
    x: 0,
    y: 1.55,
    z: -0.2,
    size: 3.9,
    opacity: 0.3,
  });

  // ---- Halo + rays behind the winner ----
  const halo = new THREE.Group();
  halo.position.set(0, 1.95, -0.6);
  sceneRoot.add(halo);
  const haloMatOuter = new THREE.MeshBasicMaterial({
    map: getSoftRingTexture(),
    color: preset.accent,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const haloMatInner = new THREE.MeshBasicMaterial({
    map: getSoftRingTexture(),
    color: preset.primary,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  haloMatOuter.side = THREE.DoubleSide;
  haloMatInner.side = THREE.DoubleSide;
  const haloOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.72 * 2.8, 1.72 * 2.8), haloMatOuter);
  const haloInner = new THREE.Mesh(new THREE.PlaneGeometry(2.0 * 2.8, 2.0 * 2.8), haloMatInner);
  const haloGlow = addGlowSprite(halo, assets, {
    color: preset.accent,
    x: 0,
    y: 0,
    z: -0.3,
    size: 6.4,
    opacity: 0.35,
  });
  halo.add(haloOuter, haloInner);

  const rays = new THREE.Group();
  rays.position.set(0, 1.95, -0.7);
  sceneRoot.add(rays);
  const rayMats: THREE.MeshBasicMaterial[] = [];
  const rayGeo = new THREE.PlaneGeometry(0.14, 4.8);
  const rayCount = 10;
  for (let i = 0; i < rayCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? preset.accent : preset.primary,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    rayMats.push(mat);
    const ray = new THREE.Mesh(rayGeo, mat);
    const a = (i / rayCount) * Math.PI * 2;
    ray.position.set(Math.cos(a) * 2.15, Math.sin(a) * 2.15, 0);
    ray.rotation.z = a + Math.PI / 2;
    rays.add(ray);
  }
  rays.visible = false;

  // ---- Banners on either side ----
  const banners: Array<{ cloth: THREE.Mesh; side: number }> = [];
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 3.9, 6),
      new THREE.MeshToonMaterial({ color: '#231c2c', gradientMap: assets.gradientMap })
    );
    pole.position.set(side * 3.15, 1.95, -0.9);
    sceneRoot.add(pole);
    const poleInk = new THREE.Mesh(pole.geometry, assets.outline);
    poleInk.position.copy(pole.position);
    poleInk.scale.setScalar(1.07);
    sceneRoot.add(poleInk);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 8, 6),
      new THREE.MeshToonMaterial({ color: preset.accent, gradientMap: assets.gradientMap })
    );
    cap.position.set(side * 3.15, 3.93, -0.9);
    sceneRoot.add(cap);
    const cross = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.95, 5),
      new THREE.MeshToonMaterial({ color: '#231c2c', gradientMap: assets.gradientMap })
    );
    cross.rotation.z = Math.PI / 2;
    cross.position.set(side * (3.15 - 0.42), 3.62, -0.9);
    sceneRoot.add(cross);

    const clothGeo = new THREE.BoxGeometry(0.66, 2.05, 0.035);
    const cloth = new THREE.Mesh(
      clothGeo,
      new THREE.MeshToonMaterial({ color: preset.primary, gradientMap: assets.gradientMap })
    );
    cloth.position.set(side * (3.15 - 0.62), 2.55, -0.86);
    sceneRoot.add(cloth);
    const clothInk = new THREE.Mesh(clothGeo, assets.outline);
    clothInk.scale.setScalar(1.05);
    cloth.add(clothInk);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.6, 0.04),
      new THREE.MeshBasicMaterial({ color: preset.accent, fog: false })
    );
    stripe.position.set(0, 0.35, 0.02);
    cloth.add(stripe);
    const stripe2 = stripe.clone();
    stripe2.position.y = -0.42;
    stripe2.scale.set(0.2, 0.36, 1);
    cloth.add(stripe2);
    banners.push({ cloth, side });
  }

  const shock = addShockRing(sceneRoot, preset.accent, 0.95);

  // ---- Embers + falling gold flakes ----
  const embers = buildEmbers(assets, {
    count: lowAtStart ? 18 : 42,
    colors: preset.emberColors,
    volume: { x: 6.4, y: 5.0, z: 3.0, cx: 0, cy: 0.25, cz: 0.1 },
    size: 0.075,
    seed: 91,
  });
  sceneRoot.add(embers.points);

  const flakeCount = lowAtStart ? 12 : 26;
  const rand = mulberry32(606);
  const flakeSeeds: Array<{
    x: number;
    z: number;
    phase: number;
    speed: number;
    s: number;
    spin: number;
  }> = [];
  for (let i = 0; i < flakeCount; i++) {
    flakeSeeds.push({
      x: (rand() - 0.5) * 8,
      z: -1.6 + rand() * 3.4,
      phase: rand() * 5.6,
      speed: 0.55 + rand() * 0.65,
      s: 0.6 + rand() * 0.9,
      spin: 0.8 + rand() * 1.8,
    });
  }
  const flakeGeo = new THREE.PlaneGeometry(0.09, 0.15);
  const flakeMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    fog: false,
    toneMapped: false,
  });
  const flakes = new THREE.InstancedMesh(flakeGeo, flakeMat, flakeCount);
  flakes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const cA = new THREE.Color(preset.accent);
  const cP = new THREE.Color(preset.primary);
  const cW = new THREE.Color('#fff6e2');
  for (let i = 0; i < flakeCount; i++) {
    flakes.setColorAt(i, i % 3 === 0 ? cW : i % 2 === 0 ? cA : cP);
  }
  if (flakes.instanceColor) flakes.instanceColor.needsUpdate = true;
  sceneRoot.add(flakes);

  const heroBaseY = 0.24;
  const dummy = new THREE.Object3D();

  const update = (t: number, dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    glbActor?.update(dt);
    // Clip direction for the GLB winner.
    const glb = glbActor;
    if (glb) {
      if (t < T_BURST * 0.65) glb.play('idle', { loop: true, fade: 0.12 });
      else if (t < T_BURST) glb.play('power_up', { loop: false, fade: 0.12, timeScale: 0.85 });
      else if (t < T_HOLD) glb.play('victory', { loop: false, fade: 0.08, timeScale: 1.18 });
      else glb.play('victory', { loop: false, fade: 0.12, timeScale: 0.62 });
    }
    // Low quality (device tier or frame-guard drop): drop particles and glows.
    embers.points.visible = !low;
    flakes.visible = !low;
    if (!low) updateEmbers(embers, t, t > T_BURST ? 1.85 : 1.0);

    const camPos = v3(1.2, 1.3, 4.4);
    const camTarget = v3(0, 1.62, 0.3);
    let fov = 34;
    let shake = 0.008;
    let roll = 0;
    let phase = 'intro';
    let shot = 'low';
    let step = 0;
    let showTitle = false;
    let haloScale = 0.35;
    let haloO = 0.12;
    let rayO = 0;
    let auraO = 0.24;
    let flashRing = 0;

    shock.visible = false;
    rays.visible = false;

    const idleHero = clamped(POSE_HERO, t, 0.8);

    if (t < T_BURST) {
      // Low angle: the winner rises from a crouch as the dais lights up.
      phase = 'intro';
      shot = 'low';
      step = 0;
      const u = smooth(t / T_BURST);
      camPos.lerpVectors(v3(1.95, 0.78, 4.1), v3(1.05, 1.34, 4.35), u);
      camTarget.set(0, 1.56 + u * 0.1, 0.32);
      fov = 33 + u;
      shake = 0.009;
      if (hero)
        applyPose(
          hero,
          lerpPose(
            clamped(POSE_DODGE, t, 0.6),
            idleHero,
            smooth(clamp01((t - T_BURST * 0.08) / (T_BURST * 0.82)))
          )
        );
      auraO = 0.2 + u * 0.28;
      haloScale = 0.3 + u * 0.18;
      haloO = 0.08 + u * 0.16;
      heroLight.intensity = 14 + u * 18;
    } else if (t < T_REVEAL) {
      // Burst: halo ignites, hero pose snaps in.
      phase = 'burst';
      shot = 'hero';
      step = 1;
      showTitle = true;
      const u = clamp01((t - T_BURST) / burstDur);
      const k = easeOutCubic(u);
      camPos.lerpVectors(v3(1.05, 1.34, 4.35), v3(0.75, 1.1, 5.9), k);
      camTarget.lerpVectors(v3(0, 1.66, 0.32), v3(0, 1.55, 0.25), smooth(u));
      fov = 34 + smooth(u);
      shake = 0.09 * (1 - u * 0.55);
      roll = 0.028 * smooth(clamp01(u / 0.12)) * (1 - u * 0.6);
      if (hero) applyPose(hero, clamped(POSE_HERO, t, 1.0));
      auraO = 0.72;
      haloScale = 0.48 + k * 1.02;
      haloO = 0.95;
      rayO = k * 0.5;
      flashRing = k;
      heroLight.intensity = 46;

      if (u > 0.02) {
        const r = clamp01(u / 0.98);
        const grow = 0.7 + 7 * easeOutCubic(r);
        shock.visible = true;
        shock.position.set(0, 0.265, 0.2);
        shock.scale.set(grow, grow, 1);
        (shock.material as THREE.MeshBasicMaterial).opacity = (1 - r) * 0.95;
      }
    } else if (t < T_HOLD) {
      // Reveal: pull wide, winner name arrives.
      phase = 'reveal';
      shot = 'wide';
      step = 2;
      showTitle = true;
      const u = smooth((t - T_REVEAL) / revealDur);
      camPos.lerpVectors(v3(0.75, 1.1, 5.9), v3(0.25, 1.02, 5.7), u);
      camTarget.lerpVectors(v3(0, 1.55, 0.25), v3(0, 1.5, 0.22), u);
      fov = 35 + u;
      shake = 0.0405 - u * 0.0305;
      roll = 0.0112 * (1 - u);
      if (hero) applyPose(hero, idleHero);
      auraO = 0.62 + Math.sin(t * 3.8) * 0.05;
      haloScale = 1.5 + Math.sin(t * 2.6) * 0.025;
      haloO = 0.85;
      rayO = 0.42 + Math.sin(t * 3.2) * 0.06;
      heroLight.intensity = 36;
    } else {
      // Hold: slow push-in on the champion.
      phase = 'hold';
      shot = 'hero';
      step = 3;
      showTitle = true;
      const u = smooth((t - T_HOLD) / (DURATION - T_HOLD));
      camPos.lerpVectors(v3(0.25, 1.02, 5.7), v3(0.06, 1.24, 5.05), u);
      camTarget.lerpVectors(v3(0, 1.5, 0.22), v3(0, 1.58, 0.28), u);
      fov = 36 - u * 0.6;
      shake = 0.01 - u * 0.002;
      if (hero) applyPose(hero, clamped(POSE_HERO, t, 0.9));
      auraO = 0.64 + Math.sin(t * 3.6) * 0.05;
      haloScale = 1.52 + Math.sin(t * 2.4) * 0.03;
      haloO = 0.88;
      rayO = 0.4 + Math.sin(t * 3.1) * 0.07;
      heroLight.intensity = 34;
    }

    // Hero root settles upright with the pose.
    if (hero) hero.root.position.y = heroBaseY;
    if (glb) glb.root.position.y = heroBaseY + Math.sin(t * 2.1) * 0.008;
    if (silhouette) silhouette.position.y = heroBaseY + Math.sin(t * 2.1) * 0.008;

    // Halo + rays
    halo.rotation.z = t * 0.28;
    halo.scale.setScalar(haloScale);
    haloMatOuter.opacity = haloO;
    haloMatInner.opacity = haloO * 0.75;
    haloGlow.material.opacity = haloO * 0.42;
    haloGlow.visible = !low;
    if (rayO > 0.01 && !low) {
      rays.visible = true;
      rays.rotation.z = -t * 0.16;
      rayMats.forEach((m, i) => {
        m.opacity = rayO * (0.55 + Math.abs(Math.sin(t * 2.4 + i * 0.8)) * 0.45);
      });
      rays.scale.setScalar(0.75 + flashRing * 0.25);
    }

    aura.material.opacity = auraO;
    aura.visible = !low;
    const as = 1 + Math.sin(t * 4.8) * 0.05;
    aura.scale.set(as, as, 1);

    daisRingA.rotation.z = t * 0.3;
    daisRingB.rotation.z = -t * 0.45;
    daisGlow.material.opacity = 0.28 + (haloO - 0.1) * 0.34;
    daisGlow.visible = !low;

    // Banners flutter
    banners.forEach(({ cloth, side }) => {
      cloth.rotation.y = Math.sin(t * 2.6 + side * 0.7) * 0.22;
      cloth.rotation.z = Math.sin(t * 2.1 + side) * 0.05 + side * 0.035;
    });

    // Falling flakes
    if (!low) {
      for (let i = 0; i < flakeCount; i++) {
        const s = flakeSeeds[i];
        const fall = (s.phase + t * s.speed) % 5.4;
        dummy.position.set(s.x + Math.sin(t * 1.2 + s.phase) * 0.45, 5.3 - fall, s.z);
        dummy.rotation.set(t * s.spin + s.phase, t * s.spin * 0.6, s.phase);
        dummy.scale.setScalar(s.s * (0.75 + Math.sin(t * 3 + s.phase) * 0.2));
        dummy.updateMatrix();
        flakes.setMatrixAt(i, dummy.matrix);
      }
      flakes.instanceMatrix.needsUpdate = true;
    }

    // Camera
    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.64;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const pt = t * 43;
    const sx = (Math.sin(pt * 1.8) + Math.sin(pt * 3.1 + 1.1)) * 0.5 * shake;
    const sy = (Math.sin(pt * 2.2 + 0.5) + Math.sin(pt * 3.9 + 1.8)) * 0.5 * shake;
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

export default function WinnerRevealCutscene({
  variant = 'crimson',
  kanji,
  title,
  names,
  subtitle,
  short = false,
  onClose,
}: CutsceneProps) {
  const key = WINNER_PRESETS[variant] ? variant : 'crimson';
  const preset = WINNER_PRESETS[key];
  const timing = getWinnerTiming(short);
  const overlayKanji = kanji || preset.kanji;
  const overlayTitle = title || preset.title;
  const winnerName = (names?.[0] || 'PLAYER ONE').toUpperCase();
  const scoreline = (subtitle || 'CLASH COMPLETE // 勝負あり').toUpperCase();

  return (
    <CutsceneStage
      label={`Winner reveal cutscene: ${winnerName}`}
      title="WINNER REVEAL"
      duration={timing.duration}
      onClose={onClose}
      rootClassName={() => 'wr-root'}
      createEngine={({ container, callbacks }) =>
        new CutsceneEngine({
          container,
          duration: timing.duration,
          callbacks,
          setup: (ctx) => setupWinner(ctx, preset, timing),
        })
      }
      renderOverlay={(state) => {
        const { step } = state;
        return (
          <div
            className="wr-overlay"
            style={
              {
                '--wr-primary': preset.primary,
                '--wr-accent': preset.accent,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            {step === 1 && (
              <SpeedLines
                seed={19}
                count={58}
                color="#fff4dc"
                accent={preset.accent}
                className="wr-speed"
                inner={245}
              />
            )}
            {step >= 2 && (
              <SpeedLines
                seed={23}
                count={22}
                color="#fff4dc"
                accent={preset.accent}
                className="wr-speed is-fading"
                inner={320}
              />
            )}

            {step === 0 && (
              <div className="wr-eyebrow">
                <span className="wr-chip">MATCH COMPLETE</span>
                <span className="wr-eyebrow-text">勝負あり</span>
              </div>
            )}

            {step === 1 && (
              <>
                <div className="cs-flash-white" />
                <div
                  className="cs-flash"
                  style={{
                    background: `radial-gradient(circle at 50% 48%, #fff, ${preset.accent} 30%, ${preset.primary} 58%, transparent 78%)`,
                  }}
                />
                <div className="cs-slashbar" style={{ top: '43%', transform: 'rotate(-12deg)' }} />
                <div
                  className="cs-slashbar cs-slashbar-b"
                  style={{ top: '56%', transform: 'rotate(8deg)' }}
                />
                <div className="wr-slam">
                  <div className="wr-slam-kanji">{overlayKanji}</div>
                  <div className="wr-slam-title">{overlayTitle}</div>
                  <div className="wr-slam-sub">MATCH COMPLETE // 勝負あり</div>
                </div>
              </>
            )}

            {step >= 2 && (
              <>
                <div className="wr-crest">
                  <span className="wr-crest-kanji">{overlayKanji}</span>
                  <span className="wr-crest-body">
                    <span className="wr-crest-title">{overlayTitle}</span>
                    <span className="wr-crest-sub">MATCH COMPLETE // 勝負あり</span>
                  </span>
                </div>
                <div className="wr-winner">
                  <div className="wr-winner-kicker">
                    <span className="wr-winner-dot">✦</span>
                    WINNER <span className="wr-winner-slash">//</span> 勝者
                    <span className="wr-winner-dot">✦</span>
                  </div>
                  <div className="wr-winner-name">{winnerName}</div>
                  <div className="wr-winner-score">{scoreline}</div>
                </div>
              </>
            )}
          </div>
        );
      }}
    />
  );
}
