import * as THREE from 'three';
import type { CutsceneSetupContext } from '../core/engine';
import {
  createToonAssets,
  disposeToonAssets,
  toon,
  updateToonTime,
  type ToonAssets,
} from '../core/assets';
import { clamp01, easeOutCubic, smooth } from '../core/motion';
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

export function setupLottery(ctx: CutsceneSetupContext, preset: PhasePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets = createToonAssets();
  const DURATION = PHASE_DURATIONS.lottery;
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
  // Dedicated key + rim for Todo so his face and shoulders read beside the wheel.
  const actorKey = new THREE.PointLight(0xffe8cc, 14, 8, 2);
  actorKey.position.set(-1.35, 2.55, 2.1);
  scene.add(actorKey);
  const actorRim = new THREE.PointLight(new THREE.Color(preset.accent), 11, 7, 2);
  actorRim.position.set(-4.2, 2.4, -2.3);
  scene.add(actorRim);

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
  let actorSeenAt: number | null = null;
  let cancelled = false;
  const actorGlow = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: -2.25,
    y: 1.35,
    z: -1.5,
    size: 5.2,
    opacity: 0.36,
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
  const summonRing = addShockRing(sceneRoot, preset.primary, 0.85);
  const SPIN_START = beatTime('lottery', 'spin');
  const DECEL_START = beatTime('lottery', 'drop');
  const LOCK_T = beatTime('lottery', 'impact');
  const RESULT_T = beatTime('lottery', 'result');
  const HOLD_T = beatTime('lottery', 'hold');

  // Evaluate the spin analytically so a deferred 3D attach at any time matches
  // the timeline from 0 with no wheel jump.
  const wheelAngleAt = (t: number) => {
    let angle = 0.4 + 0.5 * Math.min(t, SPIN_START);
    if (t > SPIN_START) {
      const span = DECEL_START - SPIN_START;
      const u = clamp01((t - SPIN_START) / span);
      angle += span * (3 * u + 29 * (u ** 3 - 0.5 * u ** 4));
    }
    if (t > DECEL_START) {
      const span = LOCK_T - DECEL_START;
      const k = clamp01((t - DECEL_START) / span);
      angle += span * (32 / 3.3) * (1 - Math.pow(1 - k, 3.3));
    }
    return angle;
  };

  const update = (t: number, dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, 1.25);
    actor?.update(dt);
    let actorFade = 0;
    if (actor) {
      if (actorSeenAt === null) actorSeenAt = t;
      actorFade = smooth(clamp01((t - actorSeenAt) / 0.45));
      actor.root.visible = actorFade > 0.002;
      actor.setOpacity(actorFade);
      actor.play('idle_fold_arms', { loop: true, fade: 0.2 });
    }

    // Angular velocity profile (rad/s) with real weight.
    const wheelAngle = wheelAngleAt(t);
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
    const summon = smooth(clamp01(t / (SPIN_START - 0.25)));
    const lockK = clamp01((t - LOCK_T) / 0.34);
    const lockScale = t >= LOCK_T ? 1 + 0.09 * (1 - easeOutCubic(lockK)) : 1;
    const summonScale = 0.58 + 0.42 * summon + 0.035 * Math.sin(summon * Math.PI);
    wheelRoot.scale.setScalar(summonScale * lockScale);
    wheelRoot.position.y = 2.35 + Math.sin(t * 1.8) * 0.045 + jolt * 0.02;
    wheelRoot.rotation.y = -0.1 + Math.sin(t * 0.7) * 0.04;

    // Angle where the pointer sits when locked: wheel top (π/2). Mark glow on the winning wedge.
    const winning = t >= LOCK_T;
    const winPulse = 0.5 + Math.sin(t * 8) * 0.5;
    wheelLight.intensity = 14 + 8 * summon + blur * 22 + (winning ? 18 + winPulse * 8 : 0);

    // Ball: drops in, hops, settles on the rim then freezes on a wedge
    const dropStart = DECEL_START - 0.3;
    if (t < dropStart) {
      ball.visible = false;
    } else if (t < LOCK_T) {
      ball.visible = true;
      const dropU = easeOutCubic(clamp01((t - dropStart) / 0.55));
      const rimBlend = smooth(clamp01((t - (DECEL_START + 0.23)) / 0.5));
      const dropX = 1.35 - dropU * 0.9;
      const dropY =
        4.2 - dropU * 2.05 + Math.abs(Math.sin(dropU * Math.PI * 2)) * 0.35 * (1 - dropU);
      const orbitA = wheelAngle * 0.55 + 0.9;
      const orbitR = 1.42;
      const orbitX = Math.cos(orbitA) * orbitR;
      const orbitY = Math.sin(orbitA) * orbitR;
      const bounce = Math.sin(t * 24) * 0.05 * (1 - clamp01((t - (DECEL_START + 0.25)) / 0.4));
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

    // Summon pulse: a ground ring expands under the rising wheel.
    const summonK = clamp01(t / SPIN_START);
    summonRing.visible = t < SPIN_START + 0.04;
    if (summonRing.visible) {
      const grow = 0.7 + 7.4 * easeOutCubic(summonK);
      summonRing.position.set(0.55, 0.06, 0.2);
      summonRing.scale.set(grow, grow, 1);
      (summonRing.material as THREE.MeshBasicMaterial).opacity = (1 - summonK) * 0.8;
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
    floorSeal.group.scale.setScalar(0.55 + 0.45 * smooth(clamp01(t / SPIN_START)));
    floorSeal.mats[0].opacity = 0.45 + blur * 0.3 + (winning ? winPulse * 0.2 : 0);
    actorGlow.material.opacity = (0.32 + Math.sin(t * 3.4) * 0.05) * actorFade;
    actorGlow.visible = !!actor && actorFade > 0.01;

    // Camera: orbit -> fast orbit -> lock onto wheel -> impact -> hero + wheel hold
    const camPos = v3(0, 1.9, 8);
    const camTarget = v3(0.2, 2.1, -0.2);
    let fov = 38;
    let shake = 0.008;
    let roll = 0;
    let pullK = 0.66;
    // Portrait / narrow framing (aspect < 0.8: phones and portrait tablets): the
    // result cuts straight to a wide tableau that holds Todo and the whole wheel,
    // then drifts in slightly. No pull-back and no Todo sliding in from the left.
    const aspect = camera.aspect || 1;
    const phonePortrait = aspect < 0.8;
    const beat = beatAt('lottery', t);
    const beatIndex = PHASE_BEATS.lottery.indexOf(beat);
    const nextAt =
      beatIndex + 1 < PHASE_BEATS.lottery.length ? PHASE_BEATS.lottery[beatIndex + 1].at : DURATION;
    const raw = clamp01((t - beat.at) / Math.max(0.0001, nextAt - beat.at));
    if (beat.id === 'summon') {
      // Low sweeping rise that lands exactly on the spin orbit (no camera pop).
      const u = smooth(clamp01(t / SPIN_START));
      const ang = -0.58 + (t / SPIN_START) * 0.93;
      const r = 7.55 + (1 - u) * 2.3;
      const spinY = 1.95 + Math.sin(t * 2.2) * 0.2;
      camPos.set(
        0.4 + Math.sin(ang) * r,
        spinY - (1 - u) * 0.95 + Math.sin(t * 1.5) * 0.28 * (1 - u),
        Math.cos(ang) * r
      );
      camTarget.set(0.25 - (1 - u) * 0.15, 2.16 - (1 - u) * 0.7, -0.2 + (1 - u) * 0.05);
      fov = 38 + (1 - u) * (PHASE_CAMERA.openFov - 38);
      shake = 0.012 * (1 - u) + 0.008;
      roll = PHASE_CAMERA.openRoll * (1 - u) - Math.sin(ang) * 0.045 * u;
    } else if (beat.id === 'spin') {
      const elapsed = t - SPIN_START;
      const ang = 0.35 - elapsed * 0.56;
      const r = 7.55 - elapsed * 1.25;
      camPos.set(0.4 + Math.sin(ang) * r, 1.95 + Math.sin(t * 2.2) * 0.2, Math.cos(ang) * r);
      camTarget.set(0.25, 2.16, -0.2);
      fov = 38 - elapsed * 2.2;
      roll = -Math.sin(ang) * 0.045;
      shake = 0.012 + blur * 0.02;
    } else if (beat.id === 'drop') {
      const u = smooth(raw);
      // Continue from the spin orbit instead of cutting the wheel sideways.
      const spinElapsed = DECEL_START - SPIN_START;
      const spinAng = 0.35 - spinElapsed * 0.56;
      const spinR = 7.55 - spinElapsed * 1.25;
      const spinEnd = v3(
        0.4 + Math.sin(spinAng) * spinR,
        1.95 + Math.sin(DECEL_START * 2.2) * 0.2,
        Math.cos(spinAng) * spinR
      );
      camPos.lerpVectors(spinEnd, v3(-0.65, 2.42, 5.65), u);
      camTarget.lerpVectors(v3(0.25, 2.16, -0.2), v3(0.45, 2.35, -0.1), u);
      const spinFov = 38 - spinElapsed * 2.2;
      fov = spinFov - u * (spinFov - 30.9);
      shake = 0.015 + (1 - u) * 0.017 + jolt * 0.035;
      roll = 0.018 - u * 0.012;
    } else if (beat.id === 'impact') {
      const k = clamp01((t - LOCK_T) / 0.34);
      camPos.set(0.65, 2.3, 4.95);
      camTarget.set(0.55, 2.38, -0.1);
      fov = PHASE_CAMERA.impactFov - 0.5 + k * 1.6;
      shake = PHASE_CAMERA.impactShake * (1 - k * 0.4);
      roll = Math.sin(t * 64) * 0.032 * (1 - k * 0.35);
    } else if (beat.id === 'result') {
      const u = smooth(clamp01((t - RESULT_T) / (HOLD_T - RESULT_T)));
      if (phonePortrait) {
        // Hard cut from the impact close-up to the full tableau: Todo and the
        // whole wheel are on screen from the first result frame.
        camPos.lerpVectors(v3(0.3, 1.84, 20.9), v3(0.28, 1.8, 20.55), u);
        camTarget.lerpVectors(v3(0.28, 2.27, -0.15), v3(0.28, 2.24, -0.15), u);
        fov = PHASE_CAMERA.holdFov;
        shake = PHASE_CAMERA.impactShake * 0.6 * (1 - u);
        roll = Math.sin(t * 64) * 0.0208 * (1 - u);
        pullK = 0;
      } else {
        camPos.lerpVectors(v3(0.65, 2.3, 4.95), v3(-1.35, 1.95, 7.15), u);
        camTarget.lerpVectors(v3(0.55, 2.38, -0.1), v3(-0.65, 2.02, -0.15), u);
        fov = 30.1 + u * (PHASE_CAMERA.holdFov - 30.1);
        shake = PHASE_CAMERA.impactShake * 0.6 * (1 - u);
        roll = Math.sin(t * 64) * 0.0208 * (1 - u);
      }
    } else {
      const u = smooth(clamp01((t - HOLD_T) / (DURATION - HOLD_T)));
      if (phonePortrait) {
        camPos.lerpVectors(v3(0.28, 1.8, 20.55), v3(0.26, 1.78, 20.25), u);
        camTarget.lerpVectors(v3(0.28, 2.24, -0.15), v3(0.28, 2.22, -0.15), u);
        fov = PHASE_CAMERA.holdFov;
        shake = 0.006 * smooth(clamp01((t - HOLD_T) / 0.3));
        pullK = 0;
      } else {
        camPos.lerpVectors(v3(-1.35, 1.95, 7.15), v3(-1.2, 1.74, 7.0), u);
        camTarget.lerpVectors(v3(-0.65, 2.02, -0.15), v3(-0.85, 2.04, -0.15), u);
        fov = PHASE_CAMERA.holdFov;
        shake = 0.006 * smooth(clamp01((t - HOLD_T) / 0.3));
      }
    }

    applyCameraEpilogue(camera, camPos, camTarget, fov, shake, roll, t, pullK);
    ctx.emit(beat.id, beat.shot, beat.step, !!beat.showTitle);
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
