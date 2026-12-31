import React, { useEffect } from 'react';
import * as THREE from 'three';
import type { CutsceneProps } from '../types';
import { CutsceneEngine, type CutsceneSetupContext } from '../core/engine';
import { CutsceneStage } from '../core/CutsceneStage';
import { SpeedLines } from '../core/SpeedLines';
import {
  createToonAssets,
  disposeToonAssets,
  toon,
  updateToonTime,
  type ToonAssets,
} from '../core/assets';
import { clamp01, easeInCubic, easeOutCubic, smooth } from '../core/motion';
import { createGlbActor, type GlbActor } from '../core/glb';
import {
  addGlowSprite,
  addGround,
  addMoon,
  addSealRing,
  addShockRing,
  addStars,
  addTorii,
  buildEmbers,
  mulberry32,
  updateEmbers,
} from '../core/fx';
import { PHASE_TIMINGS, type PhaseVariant } from './timings';
import './phaseTransition.css';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const KANJI_FONT = "900 {size}px 'Noto Serif JP', 'Yu Mincho', 'Hiragino Mincho ProN', serif";

interface PhasePreset {
  kanji: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  chargeLabel: string;
  primary: string;
  accent: string;
  bg: string;
  torii: string;
}

export const PHASE_PRESETS: Record<PhaseVariant, PhasePreset> = {
  seal: {
    kanji: '結界',
    title: 'BARRIER PHASE',
    subtitle: 'THE VEIL DESCENDS',
    eyebrow: 'PHASE SHIFT // 結界',
    chargeLabel: 'BARRIER FORMING // 結界形成',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#05040c',
    torii: '#3a1420',
  },
  draft: {
    kanji: '選定',
    title: 'DRAFT PHASE',
    subtitle: 'CHOOSE YOUR SORCERER',
    eyebrow: 'PHASE SHIFT // 選定',
    chargeLabel: 'DRAFT FORMING // 選定開始',
    primary: '#4f7cff',
    accent: '#e8ecff',
    bg: '#03050e',
    torii: '#18224a',
  },
  lottery: {
    kanji: '抽選',
    title: 'LOTTERY PHASE',
    subtitle: 'FATE DRAWS THE LOT',
    eyebrow: 'PHASE SHIFT // 抽選',
    chargeLabel: 'FATE CONVERGING // 運命収束',
    primary: '#f5c451',
    accent: '#ff6a5c',
    bg: '#08050a',
    torii: '#4a2a16',
  },
};

function canvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function fitKanji(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  ctx.font = KANJI_FONT.replace('{size}', String(size));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function pulse(t: number, at: number, dur: number): number {
  if (t < at || t > at + dur) return 0;
  return 1 - (t - at) / dur;
}

function disposeActor(actor: GlbActor | null | undefined) {
  actor?.dispose();
}

/* ------------------------------------------------------------------ */
/* 1. BARRIER — warded ofuda curtain slams shut over the arena         */
/* ------------------------------------------------------------------ */

function makeOfudaTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#ecd9b6';
    ctx.fillRect(0, 0, w, h);
    // Aged paper grain
    const rand = mulberry32(404);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = `rgba(60, 32, 18, ${0.03 + rand() * 0.07})`;
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 14, 1 + rand() * 3);
    }
    // Column rules
    ctx.strokeStyle = '#7d1f24';
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    for (let col = 1; col < 3; col++) {
      ctx.beginPath();
      ctx.moveTo((w / 3) * col, 14);
      ctx.lineTo((w / 3) * col, h - 14);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const glyphs = [
      ['封', '結', '界', '呪', '術', '禁', '封', '界'],
      ['呪', '力', '封', '殺', '結', '界', '祓', '封'],
      ['禁', '術', '結', '界', '封', '呪', '封', '鎖'],
    ];
    ctx.fillStyle = '#160a0c';
    for (let col = 0; col < 3; col++) {
      const cx = (w / 3) * (col + 0.5);
      for (let row = 0; row < 8; row++) {
        fitKanji(ctx, glyphs[col][row], cx, 84 + row * 120, 92);
      }
    }
    // Red seal stamps
    for (const [sx, sy, glyph] of [
      [w / 6, h - 120, '封'],
      [w / 2, 120, '呪'],
      [(5 * w) / 6, h - 260, '禁'],
    ] as const) {
      ctx.fillStyle = '#c2242c';
      ctx.fillRect(sx - 44, sy - 44, 88, 88);
      ctx.strokeStyle = '#f6e7c8';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx - 34, sy - 34, 68, 68);
      ctx.fillStyle = '#f8ecd2';
      fitKanji(ctx, glyph, sx, sy + 2, 56);
    }
  });
}

interface CurtainRig {
  group: THREE.Group;
  ghostNear: THREE.Mesh;
  ghostFar: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  edgeMat: THREE.MeshBasicMaterial;
}

function buildCurtainHalf(
  parent: THREE.Object3D,
  assets: ToonAssets,
  side: -1 | 1,
  tex: THREE.CanvasTexture,
  accent: string
): CurtainRig {
  const group = new THREE.Group();
  const width = 3.46;
  const height = 5.3;
  const paperMat = new THREE.MeshBasicMaterial({ map: tex, color: '#f2e3c8', fog: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), paperMat);
  group.add(face);
  const glowMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: accent,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glowMat);
  glow.position.z = 0.012;
  group.add(glow);
  // Ink frame bars (top / bottom / outer edge)
  const barMat = toon(assets, '#1c0d12');
  const barGeoTop = new THREE.BoxGeometry(width + 0.18, 0.18, 0.1);
  const top = new THREE.Mesh(barGeoTop, barMat);
  top.position.set(0, height / 2 + 0.05, 0);
  group.add(top);
  const topInk = new THREE.Mesh(barGeoTop, assets.outline);
  topInk.position.copy(top.position);
  topInk.scale.set(1.04, 1.35, 1.2);
  group.add(topInk);
  const bottom = new THREE.Mesh(barGeoTop, barMat);
  bottom.position.set(0, -height / 2 - 0.05, 0);
  group.add(bottom);
  const bottomInk = new THREE.Mesh(barGeoTop, assets.outline);
  bottomInk.position.copy(bottom.position);
  bottomInk.scale.set(1.04, 1.35, 1.2);
  group.add(bottomInk);
  // Outer edge rail
  const sideGeo = new THREE.BoxGeometry(0.13, height + 0.1, 0.12);
  const rail = new THREE.Mesh(sideGeo, barMat);
  rail.position.set(-side * (width / 2 + 0.02), 0, 0);
  group.add(rail);
  // Gold edge strip on the seam side + glowing seam
  const edgeMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.07, height, 0.08), edgeMat);
  edge.position.set(side * (width / 2 - 0.02), 0, 0.03);
  group.add(edge);
  parent.add(group);

  // Smear ghosts trailing outward while the halves accelerate inward.
  const makeGhost = (tint: string, opacity: number) => {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: tint,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const ghost = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    parent.add(ghost);
    return ghost;
  };
  const ghostNear = makeGhost(accent, 0);
  const ghostFar = makeGhost('#ff3340', 0);
  return { group, ghostNear, ghostFar, glowMat, edgeMat };
}

function setupSeal(ctx: CutsceneSetupContext, preset: PhasePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets = createToonAssets();
  const timing = PHASE_TIMINGS.seal;
  const DURATION = timing.duration;
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 9, 34);

  addMoon(sceneRoot, assets, {
    x: 0.3,
    y: 4.75,
    z: -13.5,
    radius: 2.35,
    color: '#f6dfae',
    glowColor: preset.primary,
  });
  addStars(sceneRoot, {
    count: lowAtStart ? 40 : 100,
    seed: 12,
    spreadX: 34,
    spreadY: 16,
    y: 1.5,
    z: -15,
  });
  addGround(sceneRoot, assets, {
    radius: 18,
    color: '#0b0a14',
    poolColor: preset.primary,
    poolOpacity: 0.16,
  });
  addTorii(sceneRoot, assets, {
    color: preset.torii,
    accent: '#5a1a28',
    dark: '#0c070d',
    scale: 2.15,
    z: -8.6,
  });
  for (const side of [-1, 1]) {
    addTorii(sceneRoot, assets, {
      color: '#31101a',
      accent: '#4a1622',
      dark: '#0a060c',
      scale: 1.2,
      x: side * 4.9,
      z: -4.6,
      outline: false,
    });
  }

  scene.add(new THREE.HemisphereLight(0x3a3058, 0x08060b, 1.05));
  const key = new THREE.DirectionalLight(0xffe8c8, 1.6);
  key.position.set(2.4, 6.5, 7.5);
  scene.add(key);
  const rimRed = new THREE.DirectionalLight(new THREE.Color(preset.primary), 3.2);
  rimRed.position.set(-6.5, 4.2, -2.5);
  scene.add(rimRed);
  const rimGold = new THREE.DirectionalLight(new THREE.Color(preset.accent), 2.8);
  rimGold.position.set(6.5, 3.4, -1.8);
  scene.add(rimGold);
  const centerLight = new THREE.PointLight(new THREE.Color(preset.accent), 14, 10, 2);
  centerLight.position.set(0, 1.8, 2.4);
  scene.add(centerLight);

  // Rotating seal rings behind the sorcerer
  const sealA = addSealRing(sceneRoot, assets, {
    radius: 2.15,
    color: preset.primary,
    accent: preset.accent,
    ticks: 20,
    thickness: 0.05,
    opacity: 0.7,
    x: 0,
    y: 1.72,
    z: -1.6,
  });
  const sealB = addSealRing(sceneRoot, assets, {
    radius: 1.52,
    color: preset.accent,
    accent: preset.primary,
    ticks: 12,
    thickness: 0.035,
    opacity: 0.55,
    x: 0,
    y: 1.72,
    z: -1.5,
  });

  // Sorcerer silhouette behind the barrier (real GLB Todo, idle casting)
  let actor: GlbActor | null = null;
  let cancelled = false;
  const actorGlow = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: 0.1,
    y: 1.5,
    z: -2.15,
    size: 5.8,
    opacity: 0.4,
  });
  createGlbActor('todo', { lit: true })
    .then((a) => {
      if (cancelled) {
        a.dispose();
        return;
      }
      actor = a;
      a.root.position.set(0.1, 0, -1.55);
      a.root.rotation.y = 0.28;
      a.setExpression({ angry: 0.9 });
      a.play('spell_idle', { loop: true, fade: 0 });
      sceneRoot.add(a.root);
    })
    .catch(() => {
      // Barrier still plays without the figure if the GLB cannot load.
    });

  // Ofuda curtain halves
  const ofudaTex = makeOfudaTexture();
  const left = buildCurtainHalf(sceneRoot, assets, -1, ofudaTex, preset.accent);
  const right = buildCurtainHalf(sceneRoot, assets, 1, ofudaTex, preset.accent);
  const seamMat = new THREE.MeshBasicMaterial({
    color: '#fff4dc',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 5.5), seamMat);
  seam.position.set(0, 2.7, 1.06);
  sceneRoot.add(seam);
  const seamGlowMat = new THREE.MeshBasicMaterial({
    color: preset.primary,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const seamGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 5.9), seamGlowMat);
  seamGlow.position.set(0, 2.7, 0.98);
  sceneRoot.add(seamGlow);

  const shock = addShockRing(sceneRoot, preset.accent, 0.95);
  const embers = buildEmbers(assets, {
    count: lowAtStart ? 18 : 46,
    colors: [
      new THREE.Color(preset.primary).getHex(),
      new THREE.Color(preset.accent).getHex(),
      0xffe6c0,
    ],
    volume: { x: 8.6, y: 4.8, z: 3.6, cx: 0, cy: 0.1, cz: 0.4 },
    size: 0.075,
    seed: 55,
  });
  sceneRoot.add(embers.points);

  const closedX = 1.73;
  const setCurtain = (rig: CurtainRig, side: -1 | 1, x: number, y: number, rotZ: number) => {
    rig.group.position.set(x, y, 1.0);
    rig.group.rotation.set(0, 0, rotZ);
  };

  const update = (t: number, dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, t > 2.5 ? 2.0 : 1.0);
    actor?.update(dt);
    if (actor) {
      if (t < 2.45) actor.play('spell_idle', { loop: true, fade: 0.14, timeScale: 1.1 });
      else if (t < 3.1) actor.play('power_up', { loop: false, fade: 0.08, timeScale: 1.2 });
      else actor.play('idle_fold_arms', { loop: true, fade: 0.2 });
    }

    sealA.group.rotation.z = t * 0.42;
    sealB.group.rotation.z = -t * 0.6;
    const sealPop = t > 2.5 ? 1 + 0.18 * (1 - easeOutCubic(clamp01((t - 2.5) / 0.5))) : 1;
    sealA.group.scale.setScalar(sealPop);
    sealB.group.scale.setScalar(sealPop * 0.98);
    sealA.mats[0].opacity = 0.6 + Math.sin(t * 5) * 0.08;

    // Curtain motion: hover -> accelerate -> slam -> settled
    let cx = 0;
    let cy = 2.72;
    let tilt = 0.16;
    let blur = 0;
    if (t < 1.3) {
      const u = smooth(t / 1.3);
      cx = 4.55 + (1 - u) * 1.0;
      cy = 1.3 + u * 1.42 + Math.sin(t * 2.2) * 0.05;
      tilt = 0.16 - u * 0.08;
    } else if (t < 2.52) {
      const u = clamp01((t - 1.3) / 1.22);
      const e = easeInCubic(u);
      cx = 4.55 - (4.55 - closedX) * e;
      cy = 2.72 + Math.sin(t * 26) * 0.02 * e;
      tilt = 0.08 * (1 - e);
      blur = u * u;
    } else {
      const k = clamp01((t - 2.52) / 0.3);
      const bounce = t < 3.4 ? Math.sin((t - 2.52) * 32) * 0.035 * (1 - k) : 0;
      cx = closedX - bounce;
      cy = 2.72;
      tilt = 0;
    }
    setCurtain(left, -1, -cx, cy, -tilt);
    setCurtain(right, 1, cx, cy, tilt);
    // Ghosts trail outward behind the inward sweep.
    const setGhost = (
      rig: CurtainRig,
      side: -1 | 1,
      ghost: THREE.Mesh,
      offset: number,
      a: number
    ) => {
      ghost.position.set(side * (cx + offset), cy, 0.985);
      ghost.rotation.set(0, 0, side * tilt);
      (ghost.material as THREE.MeshBasicMaterial).opacity = blur * a;
    };
    setGhost(left, -1, left.ghostNear, 0.3, 0.4);
    setGhost(left, -1, left.ghostFar, 0.62, 0.22);
    setGhost(right, 1, right.ghostNear, 0.3, 0.4);
    setGhost(right, 1, right.ghostFar, 0.62, 0.22);
    left.ghostNear.visible = right.ghostNear.visible = blur > 0.02;
    left.ghostFar.visible = right.ghostFar.visible = blur > 0.02;

    const burn = smooth(clamp01((t - 2.55) / 0.9));
    const burnPulse = 0.5 + Math.sin(t * 9) * 0.5;
    left.glowMat.opacity = 0.2 + blur * 0.55 + burn * (0.28 + burnPulse * 0.25);
    right.glowMat.opacity = left.glowMat.opacity;
    left.edgeMat.opacity = 0.45 + burn * 0.5 + burnPulse * 0.2;
    right.edgeMat.opacity = left.edgeMat.opacity;

    // Slam shockwave + seam flash
    const slamK = clamp01((t - 2.52) / 0.62);
    shock.visible = t >= 2.52 && t < 3.2;
    if (shock.visible) {
      const grow = 0.7 + 9.5 * easeOutCubic(slamK);
      shock.position.set(0, 0.05, 0.95);
      shock.scale.set(grow, grow, 1);
      (shock.material as THREE.MeshBasicMaterial).opacity = (1 - slamK) * 0.95;
    }
    const seamIn = t >= 2.48 ? Math.max(0, 1 - Math.abs(t - 2.58) / 0.4) : 0;
    seam.visible = seamIn > 0.01 || t > 2.55;
    seamMat.opacity = seamIn * 1.0 + (t > 2.56 ? 0.18 + burnPulse * 0.1 : 0);
    seam.scale.set(1 + seamIn * 1.4, 1, 1);
    seamGlow.visible = t > 2.5;
    seamGlowMat.opacity = (t > 2.5 ? 0.14 + burnPulse * 0.12 : 0) + seamIn * 0.5;
    seamGlow.scale.set(0.7 + burn * 0.5, 1, 1);
    centerLight.intensity = 12 + blur * 26 + seamIn * 26 + (t > 2.5 ? 6 + burnPulse * 6 : 0);
    actorGlow.material.opacity =
      (0.36 + Math.sin(t * 4) * 0.06) * (1 - smooth(clamp01((t - 2.3) / 0.4)) * 0.8);
    if (!actor) actorGlow.visible = false;

    // Camera
    const camPos = v3(0, 1.6, 8);
    const camTarget = v3(0, 1.65, -0.2);
    let fov = 37;
    let shake = 0.008;
    let roll = 0;
    let phase = 'charge';
    let shot = 'wide';
    let step = 0;
    let showTitle = false;
    if (t < 1.5) {
      const u = smooth(t / 1.5);
      camPos.lerpVectors(v3(-2.5, 0.95, 10.2), v3(-0.6, 1.75, 8.35), u);
      camTarget.lerpVectors(v3(0.1, 1.7, -0.5), v3(0, 1.62, -0.2), u);
      fov = 38 - u * 2.4;
      roll = -0.018 * (1 - u);
    } else if (t < 2.52) {
      phase = 'curtain';
      shot = 'push';
      step = 1;
      const u = clamp01((t - 1.5) / 1.02);
      camPos.lerpVectors(v3(-0.6, 1.75, 8.35), v3(0.32, 1.5, 5.55), easeInCubic(u) * 0.6 + u * 0.4);
      camTarget.lerpVectors(v3(0, 1.62, -0.2), v3(0, 1.68, 0.6), u);
      fov = 35.6 - u * 3.4;
      shake = 0.01 + u * u * 0.055;
      roll = u * 0.02;
    } else if (t < 3.12) {
      phase = 'impact';
      shot = 'slam';
      step = 2;
      const k = clamp01((t - 2.52) / 0.6);
      camPos.set(0.16, 1.52, 4.95);
      camTarget.set(0, 1.7, 0.75);
      fov = 29.5 + k * 1.5;
      shake = 0.24 * (1 - k * 0.45);
      roll = Math.sin(t * 62) * 0.03 * (1 - k * 0.4);
    } else if (t < 4.15) {
      phase = 'burn';
      shot = 'seal';
      step = 3;
      const u = smooth((t - 3.12) / 1.03);
      camPos.lerpVectors(v3(0.16, 1.52, 4.95), v3(-0.7, 2.0, 7.35), easeOutCubic(u));
      camTarget.lerpVectors(v3(0, 1.7, 0.75), v3(0, 1.82, 0.55), u);
      fov = 31 + u * 3;
      shake = 0.02 * (1 - u);
    } else {
      phase = 'hold';
      shot = 'title';
      step = 4;
      showTitle = true;
      const u = smooth((t - 4.15) / (DURATION - 4.15));
      camPos.lerpVectors(v3(-0.7, 2.0, 7.35), v3(0.05, 1.62, 6.2), u);
      camTarget.set(0, 1.86, 0.5);
      fov = 34;
      shake = 0.007;
    }

    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.68;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const pt = t * 47;
    const sx = (Math.sin(pt * 1.9) + Math.sin(pt * 3.3 + 1.7)) * 0.5 * shake;
    const sy = (Math.sin(pt * 2.3 + 0.6) + Math.sin(pt * 4.1 + 2.1)) * 0.5 * shake;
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
      disposeActor(actor);
      ofudaTex.dispose();
      disposeToonAssets(assets);
    },
  };
}

/* ------------------------------------------------------------------ */
/* 2. DRAFT — cards orbit, three slots snap-lock, Yuji walks in        */
/* ------------------------------------------------------------------ */

const CARD_SPECS: Array<{ kanji: string; color: string; ink: string }> = [
  { kanji: '力', color: '#1e2c62', ink: '#e8ecff' },
  { kanji: '速', color: '#0f3c5c', ink: '#d8f1ff' },
  { kanji: '耐', color: '#3a2352', ink: '#f2dcff' },
  { kanji: '呪', color: '#4a1a26', ink: '#ffd9d0' },
  { kanji: '体', color: '#1b3b36', ink: '#d2fff2' },
  { kanji: '術', color: '#4b3512', ink: '#ffeabd' },
];

function makeCardTexture(index: number): THREE.CanvasTexture {
  const spec = CARD_SPECS[index % CARD_SPECS.length];
  return canvasTexture(256, 360, (ctx, w, h) => {
    ctx.fillStyle = spec.color;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = spec.ink;
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.fillStyle = spec.ink;
    fitKanji(ctx, spec.kanji, w / 2, h / 2 - 8, 150);
    ctx.font = '700 18px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`NO.${String(index + 1).padStart(2, '0')}`, w / 2, h - 40);
  });
}

interface SlotRig {
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
  innerMat: THREE.MeshBasicMaterial;
  glow: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
}

function buildSlot(
  parent: THREE.Object3D,
  assets: ToonAssets,
  x: number,
  color: string,
  accent: string
): SlotRig {
  const group = new THREE.Group();
  group.position.set(x, 2.95, -0.4);
  group.scale.setScalar(0.72);
  const w = 1.08;
  const h = 1.36;
  const bar = 0.075;
  const frameMat = toon(assets, '#8ea4ff');
  const addBar = (bw: number, bh: number, px: number, py: number) => {
    const geo = new THREE.BoxGeometry(bw, bh, 0.09);
    const mesh = new THREE.Mesh(geo, frameMat);
    mesh.position.set(px, py, 0);
    group.add(mesh);
    const ink = new THREE.Mesh(geo, assets.outline);
    ink.position.copy(mesh.position);
    ink.scale.set(1.06, 1.06, 1.6);
    group.add(ink);
  };
  addBar(w, bar, 0, h / 2 - bar / 2);
  addBar(w, bar, 0, -h / 2 + bar / 2);
  addBar(bar, h, -w / 2 + bar / 2, 0);
  addBar(bar, h, w / 2 - bar / 2, 0);
  const innerMat = new THREE.MeshBasicMaterial({
    color: '#050914',
    transparent: true,
    opacity: 0.82,
    fog: false,
  });
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(w - bar * 2, h - bar * 2), innerMat);
  inner.position.z = -0.02;
  group.add(inner);
  const beamMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.86), beamMat);
  beam.position.z = -0.01;
  group.add(beam);
  // Lock flash ring in the slot plane
  const ringMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.94, 4, 1), ringMat);
  ring.position.z = 0.06;
  ring.rotation.z = Math.PI / 4;
  group.add(ring);
  const glow = addGlowSprite(group, assets, {
    color: accent,
    x: 0,
    y: 0,
    z: -0.2,
    size: 3.2,
    opacity: 0.16,
  });
  parent.add(group);
  return { group, ring, ringMat, beamMat, innerMat, glow };
}

function setupDraft(ctx: CutsceneSetupContext, preset: PhasePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets = createToonAssets();
  const timing = PHASE_TIMINGS.draft;
  const DURATION = timing.duration;
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 9, 34);

  addMoon(sceneRoot, assets, {
    x: -4.6,
    y: 5.2,
    z: -13.5,
    radius: 1.45,
    color: '#dfe9ff',
    glowColor: preset.primary,
  });
  addStars(sceneRoot, {
    count: lowAtStart ? 36 : 95,
    seed: 21,
    spreadX: 34,
    spreadY: 16,
    y: 1.4,
    z: -15,
  });
  addGround(sceneRoot, assets, {
    radius: 18,
    color: '#070b18',
    poolColor: preset.primary,
    poolOpacity: 0.2,
  });
  addTorii(sceneRoot, assets, {
    color: '#131c3c',
    accent: '#24346a',
    dark: '#080b18',
    scale: 2.0,
    x: 0.4,
    z: -9.0,
    outline: false,
  });

  scene.add(new THREE.HemisphereLight(0x35426e, 0x070810, 1.1));
  const key = new THREE.DirectionalLight(0xfff0d8, 1.65);
  key.position.set(-2.5, 6.5, 7.5);
  scene.add(key);
  const rimBlue = new THREE.DirectionalLight(new THREE.Color(preset.primary), 3.1);
  rimBlue.position.set(6.2, 4.2, -2.2);
  scene.add(rimBlue);
  const rimWhite = new THREE.DirectionalLight(new THREE.Color(preset.accent), 2.4);
  rimWhite.position.set(-6.2, 3.4, -1.5);
  scene.add(rimWhite);
  const slotLight = new THREE.PointLight(new THREE.Color(preset.primary), 16, 9, 2);
  slotLight.position.set(0, 2.1, 2.2);
  scene.add(slotLight);

  // Floating card fan
  const cardTex = CARD_SPECS.map((_, i) => makeCardTexture(i));
  const cards: Array<{
    group: THREE.Group;
    phase: number;
    speed: number;
    radius: number;
    y: number;
  }> = [];
  const rand = mulberry32(77);
  for (let i = 0; i < 11; i++) {
    const group = new THREE.Group();
    const spec = CARD_SPECS[i % CARD_SPECS.length];
    const backGeo = new THREE.BoxGeometry(0.56, 0.8, 0.03);
    const back = new THREE.Mesh(backGeo, toon(assets, spec.color));
    group.add(back);
    const ink = new THREE.Mesh(backGeo, assets.outline);
    ink.scale.set(1.07, 1.06, 1.7);
    group.add(ink);
    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.78),
      new THREE.MeshBasicMaterial({ map: cardTex[i % cardTex.length], fog: false })
    );
    front.position.z = 0.02;
    group.add(front);
    const backFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.78),
      new THREE.MeshBasicMaterial({ map: cardTex[(i + 3) % cardTex.length], fog: false })
    );
    backFace.rotation.y = Math.PI;
    backFace.position.z = -0.02;
    group.add(backFace);
    sceneRoot.add(group);
    cards.push({
      group,
      phase: rand() * Math.PI * 2,
      speed: 0.55 + rand() * 0.45,
      radius: 2.1 + rand() * 0.9,
      y: 1.75 + rand() * 1.25,
    });
  }

  // Three lock slots: 力 / 速 / 耐
  const slots = [
    buildSlot(sceneRoot, assets, -1.3, preset.primary, preset.accent),
    buildSlot(sceneRoot, assets, 0, preset.primary, preset.accent),
    buildSlot(sceneRoot, assets, 1.3, preset.primary, preset.accent),
  ];
  const lockTimes = [1.6, 2.25, 3.1];
  const slotShock = addShockRing(sceneRoot, preset.accent, 0.9);

  // Hero enters as the slots lock (real GLB Yuji)
  let actor: GlbActor | null = null;
  let cancelled = false;
  createGlbActor('yuji', { lit: true })
    .then((a) => {
      if (cancelled) {
        a.dispose();
        return;
      }
      actor = a;
      a.root.visible = false;
      a.setExpression({ angry: 0.85 });
      a.play('walk', { loop: true, fade: 0 });
      sceneRoot.add(a.root);
    })
    .catch(() => {
      // Slots and typography still play if the GLB cannot load.
    });

  const embers = buildEmbers(assets, {
    count: lowAtStart ? 16 : 40,
    colors: [
      new THREE.Color(preset.primary).getHex(),
      new THREE.Color(preset.accent).getHex(),
      0xffffff,
    ],
    volume: { x: 8.4, y: 4.6, z: 3.2, cx: 0, cy: 0.15, cz: 0.2 },
    size: 0.07,
    seed: 33,
  });
  sceneRoot.add(embers.points);

  const update = (t: number, dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, 1.15);
    actor?.update(dt);

    // Which slots are locked and how fresh the hit is
    const lockedCount = lockTimes.filter((lt) => t >= lt).length;
    const fresh = lockTimes.map((lt) => pulse(t, lt, 0.55));
    const burstAt = lockTimes.reduce((acc, lt, i) => (fresh[i] > 0 ? i : acc), -1);

    // Cards orbit and speed up, then scatter when the hero arrives
    const orbitSpeed = 0.55 + lockedCount * 0.25;
    const scatter = smooth(clamp01((t - 3.55) / 0.85));
    cards.forEach((c, i) => {
      const a = c.phase + t * c.speed * orbitSpeed * 0.6 + i * 0.24;
      const intro = smooth(clamp01(t / 1.5));
      const rad = (0.7 + c.radius * (0.35 + 0.65 * intro)) * (1 + scatter * 1.6);
      c.group.visible = scatter < 0.96;
      c.group.position.set(
        Math.cos(a) * rad * 1.45 + (i % 2 === 0 ? -0.2 : 0.2),
        c.y + Math.sin(a * 1.7 + t * 1.4) * 0.28 + scatter * 1.1,
        -0.6 + Math.sin(a) * rad * 0.62
      );
      c.group.rotation.set(
        Math.sin(a * 2 + i) * 0.25,
        -a + Math.PI / 2 + Math.sin(t + i) * 0.15,
        Math.cos(a) * 0.18
      );
      const s = (0.82 + 0.18 * Math.sin(t * 2 + c.phase)) * (1 - scatter * 0.35);
      c.group.scale.setScalar(s);
    });

    // Slot frames drop in, wobble, then slam on their lock beat
    slots.forEach((slot, i) => {
      const lt = lockTimes[i];
      const appear = smooth(clamp01((t - (0.75 + i * 0.12)) / 0.5));
      const locked = t >= lt;
      const f = fresh[i];
      const k = locked ? easeOutCubic(clamp01((t - lt) / 0.42)) : 0;
      slot.group.visible = appear > 0.01;
      const baseY = 2.95 + (1 - appear) * 1.3;
      slot.group.position.y = baseY + (locked ? 0.05 * (1 - k) : Math.sin(t * 2.4 + i) * 0.04);
      slot.group.rotation.z = locked
        ? Math.sin((t - lt) * 42) * 0.05 * (1 - k)
        : Math.sin(t * 1.6 + i * 1.7) * 0.05;
      const scale = 0.72 * (0.86 + 0.14 * appear) * (locked ? 1 + 0.32 * (1 - k) : 1);
      slot.group.scale.setScalar(scale);
      slot.ringMat.opacity = f * 0.95;
      slot.ring.scale.setScalar(0.7 + (1 - f) * 1.7);
      slot.ring.rotation.z = Math.PI / 4 + (t - lt) * 3;
      slot.beamMat.opacity = locked ? 0.2 + Math.sin(t * 7 + i) * 0.06 : 0.06;
      slot.innerMat.color.set(locked ? '#0c1530' : '#050914');
      slot.glow.material.opacity = locked ? 0.26 + f * 0.3 : 0.08;
      slot.glow.visible = !low;
    });

    // Slot shockwave (vertical ring expands from newest locked slot)
    if (burstAt >= 0) {
      const f = fresh[burstAt];
      const lockT = lockTimes[burstAt];
      const grow = 0.5 + 4.2 * easeOutCubic(clamp01((t - lockT) / 0.55));
      slotShock.visible = true;
      slotShock.position.set(-1.3 + burstAt * 1.3, 0.06, 0.2);
      slotShock.scale.set(grow, grow, 1);
      (slotShock.material as THREE.MeshBasicMaterial).opacity = f * 0.85;
    } else {
      slotShock.visible = false;
    }
    slotLight.intensity = burstAt >= 0 ? 20 + fresh[burstAt] * 24 : 14;

    // Yuji walks into frame from the left
    if (actor) {
      const a = actor;
      const present = t > 1.75;
      a.root.visible = present;
      if (present) {
        const walkU = smooth(clamp01((t - 1.9) / 2.55));
        const x = 4.7 - 3.15 * walkU;
        const z = 0.2 + 0.62 * walkU;
        const bob = t < 4.3 ? Math.abs(Math.sin(t * 6.4)) * 0.035 : 0;
        a.root.position.set(x, bob, z);
        a.root.rotation.y = -0.6 + walkU * 0.32;
        a.root.scale.setScalar(1.06);
        if (t < 4.25) a.play('walk', { loop: true, fade: 0.16, timeScale: 1.05 });
        else if (t < 4.85) a.play('power_up', { loop: false, fade: 0.08, timeScale: 1.15 });
        else a.play('victory', { loop: false, fade: 0.1, timeScale: 0.85 });
      }
    }

    // Camera language: orbit -> snap focus per slot -> hero settle
    const camPos = v3(0, 1.8, 8);
    const camTarget = v3(0, 1.9, 0.2);
    let fov = 40;
    let shake = 0.008;
    let roll = 0;
    let phase = 'shuffle';
    let shot = 'orbit';
    let step = 0;
    let showTitle = false;
    if (t < 1.6) {
      const ang = -0.55 + t * 0.5;
      const r = 8.5 - t * 0.65;
      camPos.set(Math.sin(ang) * r, 1.8 + Math.sin(t * 1.6) * 0.28, Math.cos(ang) * r);
      camTarget.set(0, 1.85, 0.1);
      fov = 40;
      roll = Math.sin(ang) * 0.025;
    } else if (t < 2.25) {
      phase = 'lock1';
      shot = 'slot1';
      step = 1;
      const u = easeOutCubic(clamp01((t - 1.6) / 0.34));
      camPos.lerpVectors(v3(0.2, 1.82, 6.9), v3(-1.05, 1.95, 5.5), u);
      camTarget.lerpVectors(v3(0, 1.85, 0.2), v3(-1.3, 2.28, 0.1), u);
      fov = 38.5 - (1 - u) * 1.5;
      shake = 0.012 + fresh[0] * 0.11;
      roll = -0.025 + fresh[0] * 0.02;
    } else if (t < 3.1) {
      phase = 'lock2';
      shot = 'slot2';
      step = 2;
      const u = easeOutCubic(clamp01((t - 2.25) / 0.32));
      camPos.lerpVectors(
        v3(-1.05, 1.95, 5.5),
        v3(0.35, 1.98, 5.25),
        smooth(clamp01((t - 2.25) / 0.85))
      );
      camTarget.lerpVectors(v3(-1.3, 2.28, 0.1), v3(0, 2.32, 0.1), 1 - Math.pow(1 - u, 2));
      fov = 37.2;
      shake = 0.01 + fresh[1] * 0.11 + fresh[0] * 0.04;
      roll = 0.018 - fresh[1] * 0.025;
    } else if (t < 4.15) {
      phase = 'lock3';
      shot = 'slot3';
      step = 3;
      const u = smooth(clamp01((t - 3.1) / 1.05));
      camPos.lerpVectors(v3(0.35, 1.98, 5.25), v3(1.25, 1.86, 6.9), u);
      camTarget.lerpVectors(v3(0, 2.32, 0.1), v3(0.15, 2.1, 0.25), u);
      fov = 37.2 + u * 2.6;
      shake = 0.01 + fresh[2] * 0.12;
      roll = 0.022 * (1 - u);
    } else if (t < 4.95) {
      phase = 'walk';
      shot = 'hero';
      step = 4;
      const u = smooth(clamp01((t - 4.15) / 0.8));
      camPos.lerpVectors(v3(1.25, 1.86, 6.9), v3(-0.1, 1.74, 7.9), u);
      camTarget.lerpVectors(v3(0.15, 2.1, 0.25), v3(0.45, 1.88, 0.3), u);
      fov = 40 - u * 1.2;
      shake = 0.008 + pulse(t, 4.85, 0.3) * 0.05;
    } else {
      phase = 'hold';
      shot = 'title';
      step = 5;
      showTitle = true;
      const u = smooth(clamp01((t - 4.95) / (DURATION - 4.95)));
      camPos.lerpVectors(v3(-0.1, 1.74, 7.9), v3(-0.25, 1.6, 7.25), u);
      camTarget.set(0.45, 1.9, 0.3);
      fov = 39.2;
      shake = 0.006;
    }

    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.66;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const pt = t * 47;
    const sx = (Math.sin(pt * 1.9) + Math.sin(pt * 3.3 + 1.7)) * 0.5 * shake;
    const sy = (Math.sin(pt * 2.3 + 0.6) + Math.sin(pt * 4.1 + 2.1)) * 0.5 * shake;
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
      disposeActor(actor);
      cardTex.forEach((tex) => tex.dispose());
      disposeToonAssets(assets);
    },
  };
}

/* ------------------------------------------------------------------ */
/* 3. LOTTERY — weighted roulette wheel, ball drop, heavy deceleration */
/* ------------------------------------------------------------------ */

function makeWheelTexture(): THREE.CanvasTexture {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w / 2;
    const wedges = 12;
    const labels = ['運', '命', '吉', '凶', '当', '外', '呪', '福', '災', '魂', '刃', '天'];
    const colors = ['#5c0d19', '#160a12', '#c8952f', '#efe0bd'];
    for (let i = 0; i < wedges; i++) {
      const a0 = (i / wedges) * Math.PI * 2;
      const a1 = ((i + 1) / wedges) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.strokeStyle = '#f6d98a';
      ctx.lineWidth = 6;
      ctx.stroke();
      // Label
      const mid = (a0 + a1) / 2;
      ctx.save();
      ctx.translate(cx + Math.cos(mid) * r * 0.7, cy + Math.sin(mid) * r * 0.7);
      ctx.rotate(mid + Math.PI / 2);
      ctx.fillStyle = i % 4 === 3 ? '#7a1218' : '#fbe9bf';
      fitKanji(ctx, labels[i], 0, 0, 104);
      ctx.restore();
    }
    // Concentric rings
    ctx.strokeStyle = '#f6d98a';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    // Hub
    ctx.fillStyle = '#c2242c';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbe9bf';
    fitKanji(ctx, '運命', cx, cy - 6, 128);
  });
}

function setupLottery(ctx: CutsceneSetupContext, preset: PhasePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets = createToonAssets();
  const timing = PHASE_TIMINGS.lottery;
  const DURATION = timing.duration;
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 10, 36);

  addMoon(sceneRoot, assets, {
    x: 0.9,
    y: 4.65,
    z: -13.5,
    radius: 2.6,
    color: '#f7ddb0',
    glowColor: preset.primary,
  });
  addStars(sceneRoot, {
    count: lowAtStart ? 36 : 90,
    seed: 44,
    spreadX: 34,
    spreadY: 16,
    y: 1.4,
    z: -15,
  });
  addGround(sceneRoot, assets, {
    radius: 18,
    color: '#140d0c',
    poolColor: preset.primary,
    poolOpacity: 0.2,
  });
  addTorii(sceneRoot, assets, {
    color: '#3d1c16',
    accent: '#6a3018',
    dark: '#0d0707',
    scale: 2.1,
    x: -1.6,
    z: -9.4,
  });

  scene.add(new THREE.HemisphereLight(0x5a4234, 0x0b0707, 1.1));
  const key = new THREE.DirectionalLight(0xffe8c4, 1.75);
  key.position.set(-2.2, 6.5, 7.5);
  scene.add(key);
  const rimGold = new THREE.DirectionalLight(new THREE.Color(preset.primary), 3.4);
  rimGold.position.set(-6.4, 4.3, -2.2);
  scene.add(rimGold);
  const rimRed = new THREE.DirectionalLight(new THREE.Color(preset.accent), 3.0);
  rimRed.position.set(6.4, 3.4, -1.8);
  scene.add(rimRed);
  const wheelLight = new THREE.PointLight(new THREE.Color(preset.primary), 26, 11, 2);
  wheelLight.position.set(0.6, 2.6, 2.6);
  scene.add(wheelLight);

  // Floor magic circle
  const floorSeal = addSealRing(sceneRoot, assets, {
    radius: 2.9,
    color: preset.primary,
    accent: preset.accent,
    ticks: 24,
    thickness: 0.05,
    opacity: 0.55,
    y: 0.07,
    z: 0.2,
  });
  floorSeal.group.rotation.x = -Math.PI / 2;

  // Wheel assembly
  const wheelRoot = new THREE.Group();
  wheelRoot.position.set(0.55, 2.35, -0.25);
  wheelRoot.rotation.y = -0.1;
  wheelRoot.rotation.x = -0.06;
  sceneRoot.add(wheelRoot);

  const wheelTex = makeWheelTexture();
  const wheelGeo = new THREE.CylinderGeometry(2.02, 2.02, 0.18, 64);
  wheelGeo.rotateX(Math.PI / 2);
  const sideMat = toon(assets, '#2a1712');
  const faceMat = new THREE.MeshBasicMaterial({ map: wheelTex, color: '#ffffff', fog: false });
  const backMat = toon(assets, '#160b0a');
  const wheelMesh = new THREE.Mesh(wheelGeo, [sideMat, faceMat, backMat]);
  wheelRoot.add(wheelMesh);

  const rimGeo = new THREE.TorusGeometry(2.06, 0.1, 10, 64);
  const rimMat = toon(assets, '#d8a63c');
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.z = 0.02;
  wheelRoot.add(rim);
  const rimInk = new THREE.Mesh(rimGeo, assets.outline);
  rimInk.position.copy(rim.position);
  rimInk.scale.setScalar(1.055);
  wheelRoot.add(rimInk);

  // Rim pegs (fixed to the wheel)
  const pegMat = toon(assets, '#f6d98a');
  const pegs = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const peg = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), pegMat);
    peg.position.set(Math.cos(a) * 1.87, Math.sin(a) * 1.87, 0.12);
    pegs.add(peg);
  }
  wheelMesh.add(pegs);
  wheelMesh.add(
    (() => {
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.34, 0.12, 24),
        toon(assets, '#c2242c')
      );
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.16;
      return hub;
    })()
  );

  // Smear ghosts + energy ring
  const ghostMatA = new THREE.MeshBasicMaterial({
    map: wheelTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const ghostMatB = ghostMatA.clone();
  const ghostGeo = new THREE.CircleGeometry(2.0, 56);
  const ghostA = new THREE.Mesh(ghostGeo, ghostMatA);
  ghostA.position.z = 0.13;
  wheelRoot.add(ghostA);
  const ghostB = new THREE.Mesh(ghostGeo, ghostMatB);
  ghostB.position.z = 0.115;
  wheelRoot.add(ghostB);
  const smearMat = new THREE.MeshBasicMaterial({
    color: preset.primary,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const smearRing = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.42, 56), smearMat);
  smearRing.position.z = 0.05;
  wheelRoot.add(smearRing);

  // Pointer at the top of the wheel
  const pointer = new THREE.Group();
  pointer.position.set(0, 2.32, 0.28);
  const pointerMesh = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 4), toon(assets, '#f5d47c'));
  pointerMesh.rotation.x = Math.PI;
  pointerMesh.rotation.y = Math.PI / 4;
  pointer.add(pointerMesh);
  const pointerInk = new THREE.Mesh(pointerMesh.geometry, assets.outline);
  pointerInk.position.copy(pointerMesh.position);
  pointerInk.rotation.copy(pointerMesh.rotation);
  pointerInk.scale.setScalar(1.09);
  pointer.add(pointerInk);
  const pointerCap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), toon(assets, '#ef3340'));
  pointerCap.position.y = 0.3;
  pointer.add(pointerCap);
  wheelRoot.add(pointer);

  // Ball
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 14, 10),
    new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false })
  );
  const ballInk = new THREE.Mesh(ball.geometry, assets.outline);
  ballInk.scale.setScalar(1.2);
  ball.add(ballInk);
  wheelRoot.add(ball);

  // Rim-lit sorcerer silhouette (real GLB Todo, arms folded)
  let actor: GlbActor | null = null;
  let cancelled = false;
  const actorGlow = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: -2.25,
    y: 1.35,
    z: -1.5,
    size: 5.2,
    opacity: 0.36,
  });
  createGlbActor('todo', { lit: true })
    .then((a) => {
      if (cancelled) {
        a.dispose();
        return;
      }
      actor = a;
      a.root.position.set(-2.35, 0, -0.85);
      a.root.rotation.y = 0.55;
      a.root.scale.setScalar(1.06);
      a.setExpression({ angry: 0.55, look_right: 0.35 });
      a.play('idle_fold_arms', { loop: true, fade: 0 });
      sceneRoot.add(a.root);
    })
    .catch(() => {
      // Wheel scene still plays without the figure if the GLB cannot load.
    });

  const embers = buildEmbers(assets, {
    count: lowAtStart ? 16 : 42,
    colors: [
      new THREE.Color(preset.primary).getHex(),
      new THREE.Color(preset.accent).getHex(),
      0xfff3d0,
    ],
    volume: { x: 8.4, y: 4.8, z: 3.2, cx: 0, cy: 0.1, cz: 0.2 },
    size: 0.07,
    seed: 88,
  });
  sceneRoot.add(embers.points);

  const shock = addShockRing(sceneRoot, preset.accent, 0.95);
  let wheelAngle = 0.4;
  let lastT = 0;
  const LOCK_T = timing.swapAt; // 4.35
  const SPIN_START = 1.45;
  const DECEL_START = 2.85;

  const update = (t: number, dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, 1.25);
    actor?.update(dt);
    if (actor) actor.play('idle_fold_arms', { loop: true, fade: 0.2 });

    // Angular velocity profile (rad/s) with real weight.
    const dtStep = Math.max(0, t - lastT);
    lastT = t;
    let omega = 0.5;
    let blur = 0;
    let jolt = 0;
    if (t >= SPIN_START && t < DECEL_START) {
      const u = clamp01((t - SPIN_START) / (DECEL_START - SPIN_START));
      omega = 3 + 29 * smooth(u);
      blur = smooth(u) * 0.85 + 0.15;
    } else if (t >= DECEL_START && t < LOCK_T) {
      const k = clamp01((t - DECEL_START) / (LOCK_T - DECEL_START));
      omega = 32 * Math.pow(1 - k, 2.3);
      blur = Math.pow(1 - k, 1.4) * 0.9;
      // Peg ticks: little jolts as the pointer rides over pegs
      const tickWave = Math.abs(Math.sin(wheelAngle * 6));
      jolt = (1 - k) * tickWave;
    } else if (t >= LOCK_T) {
      omega = 0;
      blur = 0;
    }
    if (t < SPIN_START) blur = 0.03;
    wheelAngle += omega * dtStep;
    wheelMesh.rotation.z = wheelAngle;
    ghostA.rotation.z = wheelAngle - Math.min(0.35, omega * 0.012);
    ghostB.rotation.z = wheelAngle - Math.min(0.7, omega * 0.024);
    ghostMatA.opacity = Math.min(0.36, blur * 0.38);
    ghostMatB.opacity = Math.min(0.24, blur * 0.26);
    ghostA.visible = ghostB.visible = blur > 0.04;
    smearMat.opacity = Math.min(0.42, blur * 0.42);
    smearRing.visible = blur > 0.04;
    smearRing.rotation.z = -wheelAngle * 0.4;
    pointer.rotation.z = Math.sin(t * 58) * 0.09 * blur + jolt * 0.2;
    pointer.position.y = 2.32 + jolt * 0.03;

    // Wheel pop-in during summon + lock punch at impact
    const summon = smooth(clamp01(t / 1.2));
    const lockK = clamp01((t - LOCK_T) / 0.34);
    const lockScale = t >= LOCK_T ? 1 + 0.09 * (1 - easeOutCubic(lockK)) : 1;
    wheelRoot.scale.setScalar((0.86 + 0.14 * summon) * lockScale);
    wheelRoot.position.y = 2.35 + Math.sin(t * 1.8) * 0.045 + jolt * 0.02;
    wheelRoot.rotation.y = -0.1 + Math.sin(t * 0.7) * 0.04;

    // Angle where the pointer sits when locked: wheel top (π/2). Mark glow on the winning wedge.
    const winning = t >= LOCK_T;
    const winPulse = 0.5 + Math.sin(t * 8) * 0.5;
    wheelLight.intensity = 22 + blur * 22 + (winning ? 18 + winPulse * 8 : 0);

    // Ball: drops in, hops, settles on the rim then freezes on a wedge
    const dropStart = 2.55;
    if (t < dropStart) {
      ball.visible = false;
    } else if (t < LOCK_T) {
      ball.visible = true;
      const dropU = easeOutCubic(clamp01((t - dropStart) / 0.55));
      const rimBlend = smooth(clamp01((t - 3.08) / 0.5));
      const dropX = 1.35 - dropU * 0.9;
      const dropY =
        4.2 - dropU * 2.05 + Math.abs(Math.sin(dropU * Math.PI * 2)) * 0.35 * (1 - dropU);
      const orbitA = wheelAngle * 0.55 + 0.9;
      const orbitR = 1.42;
      const orbitX = Math.cos(orbitA) * orbitR;
      const orbitY = Math.sin(orbitA) * orbitR;
      const bounce = Math.sin(t * 24) * 0.05 * (1 - clamp01((t - 3.1) / 0.4));
      ball.position.set(
        dropX + (orbitX - dropX) * rimBlend,
        dropY + (orbitY - dropY) * rimBlend + bounce + 0.02,
        0.34
      );
    } else {
      ball.visible = true;
      // Locked position: top-right wedge near pointer with a tiny settle bounce
      const settle = easeOutCubic(lockK);
      const winA = Math.PI / 2 - 0.42;
      const r = 1.48 - settle * 0.1;
      ball.position.set(Math.cos(winA) * r, Math.sin(winA) * r + (1 - settle) * 0.18, 0.36);
    }

    // Shockwave at the lock
    shock.visible = t >= LOCK_T && t < LOCK_T + 0.7;
    if (shock.visible) {
      const k = clamp01((t - LOCK_T) / 0.7);
      const grow = 0.8 + 10 * easeOutCubic(k);
      shock.position.set(0.55, 0.06, 0.2);
      shock.scale.set(grow, grow, 1);
      (shock.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.95;
    }

    floorSeal.group.rotation.z = t * 0.3;
    floorSeal.mats[0].opacity = 0.45 + blur * 0.3 + (winning ? winPulse * 0.2 : 0);
    actorGlow.material.opacity = 0.32 + Math.sin(t * 3.4) * 0.05;
    if (!actor) actorGlow.visible = false;

    // Camera: orbit -> fast orbit -> lock onto wheel -> impact -> hero + wheel hold
    const camPos = v3(0, 1.9, 8);
    const camTarget = v3(0.2, 2.1, -0.2);
    let fov = 38;
    let shake = 0.008;
    let roll = 0;
    let phase = 'summon';
    let shot = 'orbit';
    let step = 0;
    let showTitle = false;
    if (t < 1.5) {
      const ang = -0.58 + t * 0.62;
      const r = 8.6 - t * 0.7;
      camPos.set(0.4 + Math.sin(ang) * r, 1.72 + Math.sin(t * 1.5) * 0.32, Math.cos(ang) * r);
      camTarget.set(0.15, 2.05, -0.15);
      fov = 38;
      roll = -Math.sin(ang) * 0.03;
    } else if (t < DECEL_START) {
      phase = 'spin';
      shot = 'spin';
      step = 1;
      const ang = 0.35 - (t - 1.5) * 0.56;
      const r = 7.55 - (t - 1.5) * 1.25;
      camPos.set(0.4 + Math.sin(ang) * r, 1.95 + Math.sin(t * 2.2) * 0.2, Math.cos(ang) * r);
      camTarget.set(0.25, 2.16, -0.2);
      fov = 38 - (t - 1.5) * 2.2;
      roll = -Math.sin(ang) * 0.045;
      shake = 0.012 + blur * 0.02;
    } else if (t < LOCK_T) {
      phase = 'drop';
      shot = 'ball';
      step = 2;
      const u = smooth(clamp01((t - DECEL_START) / (LOCK_T - DECEL_START)));
      camPos.lerpVectors(v3(-1.0, 2.1, 6.4), v3(-0.65, 2.42, 5.65), u);
      camTarget.lerpVectors(v3(0.4, 2.3, -0.15), v3(0.45, 2.35, -0.1), u);
      fov = 34.5 - u * 3.6;
      shake = 0.015 + (1 - u) * 0.012 + jolt * 0.035;
      roll = 0.018 - u * 0.012;
    } else if (t < LOCK_T + 0.34) {
      phase = 'impact';
      shot = 'slam';
      step = 3;
      const k = clamp01((t - LOCK_T) / 0.34);
      camPos.set(0.65, 2.3, 4.95);
      camTarget.set(0.55, 2.38, -0.1);
      fov = 28.5 + k * 1.6;
      shake = 0.24 * (1 - k * 0.4);
      roll = Math.sin(t * 64) * 0.032 * (1 - k * 0.35);
    } else if (t < 5.6) {
      phase = 'result';
      shot = 'reveal';
      step = 4;
      const u = smooth(clamp01((t - (LOCK_T + 0.34)) / (5.6 - LOCK_T - 0.34)));
      camPos.lerpVectors(v3(0.65, 2.3, 4.95), v3(-1.35, 1.95, 7.15), u);
      camTarget.lerpVectors(v3(0.55, 2.38, -0.1), v3(-0.65, 2.02, -0.15), u);
      fov = 30.1 + u * 5.6;
      shake = 0.02 * (1 - u);
    } else {
      phase = 'hold';
      shot = 'title';
      step = 5;
      showTitle = true;
      const u = smooth(clamp01((t - 5.6) / (DURATION - 5.6)));
      camPos.lerpVectors(v3(-1.35, 1.95, 7.15), v3(-1.2, 1.74, 7.0), u);
      camTarget.set(-0.85, 2.04, -0.15);
      fov = 36.8;
      shake = 0.006;
    }

    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.66;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const pt = t * 47;
    const sx = (Math.sin(pt * 1.9) + Math.sin(pt * 3.3 + 1.7)) * 0.5 * shake;
    const sy = (Math.sin(pt * 2.3 + 0.6) + Math.sin(pt * 4.1 + 2.1)) * 0.5 * shake;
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
      disposeActor(actor);
      wheelTex.dispose();
      disposeToonAssets(assets);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Component + overlay                                                 */
/* ------------------------------------------------------------------ */

const DRAFT_SLOTS = [
  { kanji: '力', en: 'STRENGTH', at: 1 },
  { kanji: '速', en: 'SPEED', at: 2 },
  { kanji: '耐', en: 'DURABILITY', at: 3 },
];

function InvertFrame() {
  return <div className="ph-invert-frame" />;
}

const SWAP_BEAT: Record<PhaseVariant, string> = {
  seal: 'impact',
  draft: 'lock2',
  lottery: 'impact',
};

/** Fires the phase swap exactly when the scene reaches its impact beat. */
function SwapBeat({ active, onSwap }: { active: boolean; onSwap?: () => void }) {
  useEffect(() => {
    if (active && onSwap) onSwap();
  }, [active, onSwap]);
  return null;
}

export default function PhaseTransitionCutscene({
  variant = 'seal',
  kanji,
  eyebrow,
  title,
  subtitle,
  names,
  onSwapBeat,
  onClose,
}: CutsceneProps) {
  const key: PhaseVariant = variant === 'draft' || variant === 'lottery' ? variant : 'seal';
  const preset = PHASE_PRESETS[key];
  const timing = PHASE_TIMINGS[key];
  const overlayKanji = kanji || preset.kanji;
  const overlayEyebrow = eyebrow && eyebrow.includes('//') ? eyebrow : eyebrow || preset.eyebrow;
  const overlayTitle = title || preset.title;
  const overlaySubtitle = subtitle || preset.subtitle;
  const players = [names?.[0] || 'SORCERER ONE', names?.[1] || 'SORCERER TWO'];
  const kanjiLen = overlayKanji.length > 2 ? 'long' : 'short';

  const setup =
    key === 'draft'
      ? (ctx: CutsceneSetupContext) => setupDraft(ctx, preset)
      : key === 'lottery'
        ? (ctx: CutsceneSetupContext) => setupLottery(ctx, preset)
        : (ctx: CutsceneSetupContext) => setupSeal(ctx, preset);

  return (
    <CutsceneStage
      label={`${overlayTitle} transition cutscene`}
      title="PHASE TRANSITION"
      duration={timing.duration}
      onClose={onClose}
      rootClassName={() => `ph-root ph-root-${key}`}
      canvasClassName={(state) => (state.phase === 'impact' && key === 'seal' ? 'cs-invert' : '')}
      createEngine={({ container, callbacks }) =>
        new CutsceneEngine({
          container,
          duration: timing.duration,
          callbacks,
          setup,
        })
      }
      renderOverlay={(state, low) => {
        const { step, phase } = state;
        return (
          <div
            className={`ph-overlay ph-overlay-${key}`}
            data-variant={key}
            data-beat={step}
            data-phase={phase}
            style={
              {
                '--ph-primary': preset.primary,
                '--ph-accent': preset.accent,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            <SwapBeat active={phase === SWAP_BEAT[key]} onSwap={onSwapBeat} />
            {/* ---------------- BARRIER ---------------- */}
            {key === 'seal' && (
              <>
                {step >= 1 && step <= 3 && (
                  <SpeedLines
                    seed={step === 2 ? 44 : 27}
                    count={step === 2 ? 64 : step === 1 ? 40 : 26}
                    accent={preset.primary}
                    className={`ph-speed ${step === 3 ? 'is-fading' : ''}`}
                    inner={step === 2 ? 235 : 300}
                  />
                )}
                {step <= 2 && (
                  <div className="ph-eyebrow">
                    <span className="ph-eyebrow-chip">PHASE SHIFT // 結界</span>
                    <span className="ph-eyebrow-text">{overlayEyebrow}</span>
                  </div>
                )}
                {step >= 1 && (
                  <div className="ph-name-cols">
                    <div className="ph-name-col ph-name-col-left">
                      <span className="ph-name-seal">封</span>
                      <span className="ph-name-text">{players[0]}</span>
                      <span className="ph-name-rule" />
                    </div>
                    <div className="ph-name-col ph-name-col-right">
                      <span className="ph-name-seal">封</span>
                      <span className="ph-name-text">{players[1]}</span>
                      <span className="ph-name-rule" />
                    </div>
                  </div>
                )}
                {step === 2 && (
                  <>
                    <div className="cs-flash-white" />
                    <div
                      className="cs-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 48%, #fff, ${preset.primary} 42%, transparent 74%)`,
                      }}
                    />
                    <InvertFrame />
                    <div className="ph-impact-mark">封</div>
                    <div
                      className="cs-slashbar"
                      style={{ top: '46%', transform: 'rotate(-4deg)' }}
                    />
                    <div
                      className="cs-slashbar cs-slashbar-b"
                      style={{ top: '54%', transform: 'rotate(3deg)' }}
                    />
                  </>
                )}
                {step >= 3 && (
                  <div className={`ph-title-block ${step === 4 ? 'is-settled' : 'is-slam'}`}>
                    <div className="ph-seal-chip">BARRIER SEALED // 結界完成</div>
                    <div className={`ph-kanji is-${kanjiLen}`}>{overlayKanji}</div>
                    <div className="ph-title">{overlayTitle}</div>
                    <div className="ph-rule" />
                    <div className="ph-subtitle">
                      <span className="ph-sub-dot">◆</span>
                      {overlaySubtitle}
                      <span className="ph-sub-dot">◆</span>
                    </div>
                  </div>
                )}
                {step <= 1 && <div className="ph-charge-label">{preset.chargeLabel}</div>}
              </>
            )}

            {/* ---------------- DRAFT ---------------- */}
            {key === 'draft' && (
              <>
                {step >= 1 && step <= 3 && (
                  <SpeedLines
                    key={`draft-speed-${step}`}
                    seed={step === 1 ? 13 : step === 2 ? 29 : 41}
                    count={step === 3 ? 54 : 42}
                    accent={preset.primary}
                    className="ph-speed ph-speed-lock"
                    inner={step === 1 ? 250 : step === 2 ? 265 : 240}
                  />
                )}
                {step <= 1 && (
                  <div className="ph-eyebrow">
                    <span className="ph-eyebrow-chip">PHASE SHIFT // 選定</span>
                    <span className="ph-eyebrow-text">{overlayEyebrow}</span>
                  </div>
                )}
                {step === 0 && <div className="ph-charge-label">{preset.chargeLabel}</div>}
                {[1, 2, 3].includes(step) && (
                  <React.Fragment key={`draft-impact-${step}`}>
                    <div className="cs-flash-white" />
                    <InvertFrame />
                    <div
                      className="cs-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 44%, #fff, ${preset.primary} 40%, transparent 72%)`,
                      }}
                    />
                  </React.Fragment>
                )}
                {step >= 1 && (
                  <div className={`ph-draft-slots ${step >= 4 ? 'is-settled' : ''}`}>
                    {DRAFT_SLOTS.map((slot) => {
                      const locked = step >= slot.at;
                      return (
                        <div
                          key={slot.kanji}
                          className={`ph-draft-slot ${locked ? 'is-locked' : ''} ${
                            step === slot.at ? 'is-locking' : ''
                          }`}
                        >
                          <span className="ph-draft-slot-kanji">{slot.kanji}</span>
                          <span className="ph-draft-slot-en">{slot.en}</span>
                          <span className="ph-draft-slot-stamp">確定</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {step >= 4 && (
                  <div
                    className={`ph-title-block ph-draft-title ${step >= 5 ? 'is-settled' : 'is-slam'}`}
                  >
                    <div className="ph-kanji is-short">{overlayKanji}</div>
                    <div className="ph-title">{overlayTitle}</div>
                    <div className="ph-rule" />
                    <div className="ph-subtitle">
                      <span className="ph-sub-dot">◆</span>
                      {overlaySubtitle}
                      <span className="ph-sub-dot">◆</span>
                    </div>
                  </div>
                )}
                {step >= 2 && step <= 4 && (
                  <div className="ph-draft-ticker">
                    <span>{players[0]}</span>
                    <span className="ph-draft-ticker-vs">VS</span>
                    <span>{players[1]}</span>
                  </div>
                )}
              </>
            )}

            {/* ---------------- LOTTERY ---------------- */}
            {key === 'lottery' && (
              <>
                {step >= 1 && step <= 3 && (
                  <SpeedLines
                    seed={step === 2 ? 57 : 35}
                    count={step === 3 ? 68 : step === 2 ? 40 : 30}
                    accent={preset.accent}
                    className={`ph-speed ${step === 3 ? 'is-fading' : ''}`}
                    inner={step === 3 ? 245 : 295}
                  />
                )}
                {step <= 2 && (
                  <div className="ph-eyebrow">
                    <span className="ph-eyebrow-chip">PHASE SHIFT // 抽選</span>
                    <span className="ph-eyebrow-text">{overlayEyebrow}</span>
                  </div>
                )}
                {step === 1 && <div className="ph-charge-label">SPINNING // 運命回転</div>}
                {step === 2 && <div className="ph-charge-label">BALL DROP // 抽選中</div>}
                {step >= 1 && step <= 3 && (
                  <div className="ph-lottery-ticker">
                    <span className="ph-lottery-ticker-label">FATE DRAWS</span>
                    <span>{players[0]}</span>
                    <span className="ph-lottery-ticker-dot">●</span>
                    <span>{players[1]}</span>
                  </div>
                )}
                {step === 3 && (
                  <>
                    <div className="cs-flash-white" />
                    <div
                      className="cs-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 44%, #fff, ${preset.primary} 40%, ${preset.accent} 62%, transparent 78%)`,
                      }}
                    />
                    <InvertFrame />
                    <div className="ph-impact-mark ph-impact-mark-gold">当</div>
                    <div
                      className="cs-slashbar"
                      style={{ top: '44%', transform: 'rotate(-11deg)' }}
                    />
                    <div
                      className="cs-slashbar cs-slashbar-b"
                      style={{ top: '55%', transform: 'rotate(7deg)' }}
                    />
                  </>
                )}
                {step >= 4 && (
                  <div
                    className={`ph-title-block ph-lottery-title ${step >= 5 ? 'is-settled' : 'is-slam'}`}
                  >
                    <div className="ph-lottery-chip">JACKPOT SEALED // 当選</div>
                    <div className={`ph-kanji is-${kanjiLen}`}>{overlayKanji}</div>
                    <div className="ph-title">{overlayTitle}</div>
                    <div className="ph-rule" />
                    <div className="ph-subtitle">
                      <span className="ph-sub-dot">◆</span>
                      {overlaySubtitle}
                      <span className="ph-sub-dot">◆</span>
                    </div>
                    <div className="ph-lottery-names">
                      <span>{players[0]}</span>
                      <span className="ph-lottery-vs">✦ VS ✦</span>
                      <span>{players[1]}</span>
                    </div>
                  </div>
                )}
                {step === 0 && !low && <div className="ph-charge-label">{preset.chargeLabel}</div>}
              </>
            )}
          </div>
        );
      }}
    />
  );
}
