import * as THREE from 'three';
import type { CutsceneSetupContext } from '../core/engine';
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
import { PHASE_BEATS, PHASE_DURATIONS, beatAt, beatTime } from './beats';
import {
  PHASE_CAMERA,
  applyCameraEpilogue,
  canvasTexture,
  disposeActor,
  fitKanji,
  v3,
  type PhasePreset,
} from './shared';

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

export function setupSeal(ctx: CutsceneSetupContext, preset: PhasePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets = createToonAssets();
  const DURATION = PHASE_DURATIONS.seal;
  const T_CURTAIN = beatTime('seal', 'curtain');
  const T_IMPACT = beatTime('seal', 'impact');
  const T_BURN = beatTime('seal', 'burn');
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
  // Soft front fill so the caster's face reads before the veil closes.
  const actorFill = new THREE.PointLight(0xffe8d0, 9, 8, 2);
  actorFill.position.set(1.1, 2.3, 1.7);
  scene.add(actorFill);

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
  let actorSeenAt: number | null = null;
  let cancelled = false;
  const actorGlow = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: 0.1,
    y: 1.5,
    z: -2.15,
    size: 5.8,
    opacity: 0.4,
  });
  createGlbActor('todo', { lit: true, glow: 0.3 })
    .then((a) => {
      if (cancelled) {
        a.dispose();
        return;
      }
      actor = a;
      a.root.visible = false;
      a.setOpacity(0);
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
  const chargeRing = addShockRing(sceneRoot, preset.primary, 0.75);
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
    if (!low) updateEmbers(embers, t, t > T_IMPACT - 0.02 ? 2.0 : 1.0);
    actor?.update(dt);
    let actorFade = 0;
    if (actor) {
      if (actorSeenAt === null) actorSeenAt = t;
      actorFade = smooth(clamp01((t - actorSeenAt) / 0.45));
      actor.root.visible = actorFade > 0.002;
      actor.setOpacity(actorFade);
      if (t < T_IMPACT - 0.07) actor.play('spell_idle', { loop: true, fade: 0.14, timeScale: 1.1 });
      else if (t < T_BURN - 0.02)
        actor.play('power_up', { loop: false, fade: 0.08, timeScale: 1.2 });
      else actor.play('idle_fold_arms', { loop: true, fade: 0.2 });
    }

    sealA.group.rotation.z = t * 0.42;
    sealB.group.rotation.z = -t * 0.6;
    const chargeIn = smooth(clamp01(t / 0.9));
    const sealPop =
      t > T_IMPACT - 0.02
        ? 1 + 0.18 * (1 - easeOutCubic(clamp01((t - (T_IMPACT - 0.02)) / 0.5)))
        : 0.82 + 0.18 * chargeIn + Math.sin(t * 6) * 0.015 * (1 - chargeIn);
    sealA.group.scale.setScalar(sealPop);
    sealB.group.scale.setScalar(sealPop * 0.98);
    sealA.mats[0].opacity = 0.45 + 0.15 * chargeIn + Math.sin(t * 5) * 0.08;

    // Curtain motion: hover -> accelerate -> slam -> settled
    let cx = 0;
    let cy = 2.72;
    let tilt = 0.16;
    let blur = 0;
    const hoverStart = T_CURTAIN - 0.2;
    if (t < hoverStart) {
      const u = smooth(t / hoverStart);
      cx = 4.55 + (1 - u) * 1.75;
      cy = 1.0 + u * 1.72 + Math.sin(t * 2.2) * 0.05;
      tilt = 0.16 - u * 0.08;
    } else if (t < T_IMPACT) {
      const u = clamp01((t - hoverStart) / (T_IMPACT - hoverStart));
      const e = easeInCubic(u);
      cx = 4.55 - (4.55 - closedX) * e;
      cy = 2.72 + Math.sin(t * 26) * 0.02 * e;
      tilt = 0.08 * (1 - e);
      blur = u * u;
    } else {
      const k = clamp01((t - T_IMPACT) / 0.3);
      const bounce = t < T_IMPACT + 0.88 ? Math.sin((t - T_IMPACT) * 32) * 0.035 * (1 - k) : 0;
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

    const burn = smooth(clamp01((t - (T_IMPACT + 0.03)) / 0.9));
    const burnPulse = 0.5 + Math.sin(t * 9) * 0.5;
    left.glowMat.opacity = 0.2 + blur * 0.55 + burn * (0.28 + burnPulse * 0.25);
    right.glowMat.opacity = left.glowMat.opacity;
    left.edgeMat.opacity = 0.45 + burn * 0.5 + burnPulse * 0.2;
    right.edgeMat.opacity = left.edgeMat.opacity;

    // Summon pulse: a ground ring expands under the forming barrier.
    const chargeK = clamp01(t / 0.95);
    chargeRing.visible = t < 0.98;
    if (chargeRing.visible) {
      const grow = 0.7 + 6.8 * easeOutCubic(chargeK);
      chargeRing.position.set(0, 0.05, 0.55);
      chargeRing.scale.set(grow, grow, 1);
      (chargeRing.material as THREE.MeshBasicMaterial).opacity = (1 - chargeK) * 0.75;
    }

    // Slam shockwave + seam flash
    const slamK = clamp01((t - T_IMPACT) / 0.62);
    shock.visible = t >= T_IMPACT && t < T_IMPACT + 0.68;
    if (shock.visible) {
      const grow = 0.7 + 9.5 * easeOutCubic(slamK);
      shock.position.set(0, 0.05, 0.95);
      shock.scale.set(grow, grow, 1);
      (shock.material as THREE.MeshBasicMaterial).opacity = (1 - slamK) * 0.95;
    }
    const seamIn =
      t >= T_IMPACT - 0.04 ? Math.max(0, 1 - Math.abs(t - (T_IMPACT + 0.06)) / 0.4) : 0;
    seam.visible = seamIn > 0.01 || t > T_IMPACT + 0.03;
    seamMat.opacity = seamIn * 1.0 + (t > T_IMPACT + 0.04 ? 0.18 + burnPulse * 0.1 : 0);
    seam.scale.set(1 + seamIn * 1.4, 1, 1);
    seamGlow.visible = t > T_IMPACT - 0.02;
    seamGlowMat.opacity = (t > T_IMPACT - 0.02 ? 0.14 + burnPulse * 0.12 : 0) + seamIn * 0.5;
    seamGlow.scale.set(0.7 + burn * 0.5, 1, 1);
    centerLight.intensity =
      12 + blur * 26 + seamIn * 26 + (t > T_IMPACT - 0.02 ? 6 + burnPulse * 6 : 0);
    actorGlow.material.opacity =
      (0.34 + Math.sin(t * 4) * 0.05) *
      actorFade *
      (1 - smooth(clamp01((t - (T_IMPACT - 0.22)) / 0.4)) * 0.8);
    actorGlow.visible = !!actor && actorFade > 0.01;

    // Camera
    const camPos = v3(0, 1.6, 8);
    const camTarget = v3(0, 1.65, -0.2);
    let fov = 37;
    let shake = 0.008;
    let roll = 0;
    const beat = beatAt('seal', t);
    const beatIndex = PHASE_BEATS.seal.indexOf(beat);
    const nextAt =
      beatIndex + 1 < PHASE_BEATS.seal.length ? PHASE_BEATS.seal[beatIndex + 1].at : DURATION;
    const raw = clamp01((t - beat.at) / Math.max(0.0001, nextAt - beat.at));
    if (beat.id === 'charge') {
      const u = smooth(raw);
      camPos.lerpVectors(v3(-3.1, 0.72, 11.0), v3(-0.6, 1.75, 8.35), u);
      camTarget.lerpVectors(v3(0.1, 1.85, -0.6), v3(0, 1.62, -0.2), u);
      fov = PHASE_CAMERA.openFov - u * 5.4;
      shake = 0.014 * (1 - u) + 0.006;
      roll = PHASE_CAMERA.openRoll * (1 - u);
    } else if (beat.id === 'curtain') {
      const u = raw;
      camPos.lerpVectors(v3(-0.6, 1.75, 8.35), v3(0.32, 1.5, 5.55), easeInCubic(u) * 0.6 + u * 0.4);
      camTarget.lerpVectors(v3(0, 1.62, -0.2), v3(0, 1.68, 0.6), u);
      fov = 35.6 - u * 3.4;
      shake = 0.01 + u * u * 0.055;
      roll = u * 0.02;
    } else if (beat.id === 'impact') {
      const k = raw;
      camPos.set(0.16, 1.52, 4.95);
      camTarget.set(0, 1.7, 0.75);
      fov = PHASE_CAMERA.impactFov + 0.5 + k * 1.6;
      shake = PHASE_CAMERA.impactShake * (1 - k * 0.45);
      roll = Math.sin(t * 62) * 0.03 * (1 - k * 0.4);
    } else if (beat.id === 'burn') {
      const u = smooth(raw);
      camPos.lerpVectors(v3(0.16, 1.52, 4.95), v3(-0.7, 2.0, 7.35), easeOutCubic(u));
      camTarget.lerpVectors(v3(0, 1.7, 0.75), v3(0, 1.82, 0.55), u);
      fov = 31 + u * (PHASE_CAMERA.holdFov - 31);
      shake = PHASE_CAMERA.impactShake * 0.55 * (1 - u);
      roll = Math.sin(t * 62) * 0.018 * (1 - u);
    } else {
      const u = smooth(raw);
      camPos.lerpVectors(v3(-0.7, 2.0, 7.35), v3(0.05, 1.62, 6.2), u);
      camTarget.lerpVectors(v3(0, 1.82, 0.55), v3(0, 1.86, 0.5), u);
      fov = PHASE_CAMERA.holdFov;
      shake = 0.007 * smooth(clamp01(raw * 8));
    }

    applyCameraEpilogue(camera, camPos, camTarget, fov, shake, roll, t, 0.68);
    ctx.emit(beat.id, beat.shot, beat.step, !!beat.showTitle);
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
