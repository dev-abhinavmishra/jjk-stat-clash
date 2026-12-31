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
  addStars,
  addTorii,
  addShockRing,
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
  pulse,
  v3,
  type PhasePreset,
} from './shared';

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

export function setupDraft(ctx: CutsceneSetupContext, preset: PhasePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets = createToonAssets();
  const DURATION = PHASE_DURATIONS.draft;
  const T_LOCK1 = beatTime('draft', 'lock1');
  const T_LOCK2 = beatTime('draft', 'lock2');
  const T_LOCK3 = beatTime('draft', 'lock3');
  const T_WALK = beatTime('draft', 'walk');
  const T_HOLD = beatTime('draft', 'hold');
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
  // Warm key for Yuji so his face stays readable against the dark floor.
  const heroFill = new THREE.PointLight(0xffe8d0, 10, 7, 2);
  heroFill.position.set(1.9, 2.2, 2.4);
  scene.add(heroFill);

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
  const lockTimes = [T_LOCK1, T_LOCK2, T_LOCK3];
  const slotShock = addShockRing(sceneRoot, preset.accent, 0.9);

  // Hero enters as the slots lock (real GLB Yuji)
  let actor: GlbActor | null = null;
  let cancelled = false;
  createGlbActor('yuji', { lit: true, glow: 0.26 })
    .then((a) => {
      if (cancelled) {
        a.dispose();
        return;
      }
      actor = a;
      a.root.visible = false;
      a.setOpacity(0);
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
    const scatter = smooth(clamp01((t - (T_LOCK3 + 0.45)) / 0.85));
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

    // Slot frames drop in, wobble, then slam on their lock beat. Once the hero
    // lands they clear out so the title hold keeps a clean silhouette.
    const slotsOut = smooth(clamp01((t - (T_WALK + 0.05)) / 0.5));
    slots.forEach((slot, i) => {
      const lt = lockTimes[i];
      const appear = smooth(clamp01((t - (T_LOCK1 - 0.85 + i * 0.12)) / 0.5));
      const locked = t >= lt;
      const f = fresh[i];
      const k = locked ? easeOutCubic(clamp01((t - lt) / 0.42)) : 0;
      slot.group.visible = appear > 0.01 && slotsOut < 0.97;
      const baseY = 2.95 + (1 - appear) * 1.3 + slotsOut * 0.6;
      slot.group.position.y = baseY + (locked ? 0.05 * (1 - k) : Math.sin(t * 2.4 + i) * 0.04);
      slot.group.rotation.z = locked
        ? Math.sin((t - lt) * 42) * 0.05 * (1 - k)
        : Math.sin(t * 1.6 + i * 1.7) * 0.05;
      const scale =
        0.72 * (0.86 + 0.14 * appear) * (locked ? 1 + 0.32 * (1 - k) : 1) * (1 - slotsOut * 0.3);
      slot.group.scale.setScalar(scale);
      slot.ringMat.opacity = f * 0.95;
      slot.ring.scale.setScalar(0.7 + (1 - f) * 1.7);
      slot.ring.rotation.z = Math.PI / 4 + (t - lt) * 3;
      slot.beamMat.opacity = (locked ? 0.2 + Math.sin(t * 7 + i) * 0.06 : 0.06) * (1 - slotsOut);
      slot.innerMat.color.set(locked ? '#0c1530' : '#050914');
      slot.glow.material.opacity = (locked ? 0.26 + f * 0.3 : 0.08) * (1 - slotsOut);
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
      const present = t > T_LOCK1 + 0.15;
      a.root.visible = present;
      if (present) {
        // Fade in as he enters from the right edge so the GLB never pops.
        a.setOpacity(smooth(clamp01((t - (T_LOCK1 + 0.15)) / 0.45)));
        const walkStart = T_LOCK1 + 0.3;
        const walkU = smooth(clamp01((t - walkStart) / (T_HOLD - 0.5 - walkStart)));
        const x = 4.7 - 3.15 * walkU;
        const z = 0.2 + 0.62 * walkU;
        const bob = t < T_WALK + 0.15 ? Math.abs(Math.sin(t * 6.4)) * 0.035 : 0;
        a.root.position.set(x, bob, z);
        a.root.rotation.y = -0.6 + walkU * 0.32;
        a.root.scale.setScalar(1.06);
        if (t < T_WALK + 0.1) a.play('walk', { loop: true, fade: 0.16, timeScale: 1.05 });
        else if (t < T_HOLD - 0.1) a.play('power_up', { loop: false, fade: 0.08, timeScale: 1.15 });
        else a.play('victory', { loop: false, fade: 0.1, timeScale: 0.85 });
      }
    }

    // Camera language: orbit -> snap focus per slot -> hero settle
    const camPos = v3(0, 1.8, 8);
    const camTarget = v3(0, 1.9, 0.2);
    let fov = 40;
    let shake = 0.008;
    let roll = 0;
    const beat = beatAt('draft', t);
    const beatIndex = PHASE_BEATS.draft.indexOf(beat);
    const nextAt =
      beatIndex + 1 < PHASE_BEATS.draft.length ? PHASE_BEATS.draft[beatIndex + 1].at : DURATION;
    const raw = clamp01((t - beat.at) / Math.max(0.0001, nextAt - beat.at));
    if (beat.id === 'shuffle') {
      // Low sweeping rise that lands exactly on the lock1 camera (no pop).
      const u = smooth(clamp01(t / T_LOCK1));
      const ang = -0.52 + (0.029 + 0.52) * u;
      const r = 9.7 - (9.7 - 6.9) * u;
      const y = 1.05 + 0.77 * u + Math.sin(t * 1.6) * 0.18 * Math.sin(Math.PI * u);
      camPos.set(Math.sin(ang) * r, y, Math.cos(ang) * r);
      camTarget.lerpVectors(v3(0, 1.85, 0.1), v3(0, 1.85, 0.2), u);
      fov = PHASE_CAMERA.openFov - u * (PHASE_CAMERA.openFov - 38.5);
      shake = 0.014 * (1 - u) + 0.006;
      roll = PHASE_CAMERA.openRoll * (1 - u) + (-0.025 + Math.sin(ang) * 0.008) * u;
    } else if (beat.id === 'lock1') {
      const u = easeOutCubic(clamp01((t - T_LOCK1) / 0.34));
      camPos.lerpVectors(v3(0.2, 1.82, 6.9), v3(-1.05, 1.95, 5.5), u);
      camTarget.lerpVectors(v3(0, 1.85, 0.2), v3(-1.3, 2.28, 0.1), u);
      fov = 38.5 - u * 1.3;
      shake = 0.012 + fresh[0] * 0.11;
      roll = -0.025 + Math.sin((t - T_LOCK1) * 48) * 0.006 * fresh[0];
    } else if (beat.id === 'lock2') {
      const u = easeOutCubic(clamp01((t - T_LOCK2) / 0.32));
      camPos.lerpVectors(
        v3(-1.05, 1.95, 5.5),
        v3(0.35, 1.98, 5.25),
        smooth(clamp01((t - T_LOCK2) / 0.85))
      );
      camTarget.lerpVectors(v3(-1.3, 2.28, 0.1), v3(0, 2.32, 0.1), 1 - Math.pow(1 - u, 2));
      fov = 37.2;
      shake = 0.01 + fresh[1] * 0.11 + fresh[0] * 0.04;
      const rollU = smooth(clamp01((t - T_LOCK2) / 0.6));
      roll = -0.025 + rollU * 0.043 + Math.sin((t - T_LOCK2) * 48) * 0.006 * fresh[1];
    } else if (beat.id === 'lock3') {
      // Same close-lens impact as Barrier and Lottery, eased in so it does not pop.
      const u = smooth(clamp01((t - T_LOCK3) / 1.05));
      const punch = 1 - smooth(clamp01((t - T_LOCK3) / 0.5));
      const lensIn = smooth(clamp01((t - T_LOCK3) / 0.22));
      camPos.lerpVectors(v3(0.35, 1.98, 5.25), v3(1.25, 1.86, 6.9), u);
      camTarget.lerpVectors(v3(0, 2.32, 0.1), v3(0.15, 2.1, 0.25), u);
      fov = 37.2 - lensIn * (37.2 - PHASE_CAMERA.impactFov) + u * 10.8;
      shake = 0.008 + fresh[2] * 0.12 * smooth(clamp01((T_WALK - t) / 0.35)) + punch * 0.18;
      roll = 0.018 * (1 - u) + Math.sin((t - T_LOCK3) * 60) * 0.018 * punch;
    } else if (beat.id === 'walk') {
      const u = smooth(clamp01((t - T_WALK) / 0.8));
      camPos.lerpVectors(v3(1.25, 1.86, 6.9), v3(-0.1, 1.74, 7.9), u);
      camTarget.lerpVectors(v3(0.15, 2.1, 0.25), v3(0.45, 1.88, 0.3), u);
      fov = 39.8 - u * 1.0;
      shake = 0.008 + pulse(t, T_HOLD - 0.1, 0.3) * 0.05;
    } else {
      const u = smooth(clamp01((t - T_HOLD) / (DURATION - T_HOLD)));
      camPos.lerpVectors(v3(-0.1, 1.74, 7.9), v3(-0.25, 1.6, 7.25), u);
      camTarget.lerpVectors(v3(0.45, 1.88, 0.3), v3(0.45, 1.9, 0.3), u);
      fov = 38.8 - u * (38.8 - PHASE_CAMERA.holdFov);
      shake = 0.008 - u * 0.002 + pulse(t, T_HOLD - 0.1, 0.3) * 0.05;
    }

    applyCameraEpilogue(camera, camPos, camTarget, fov, shake, roll, t, 0.66);
    ctx.emit(beat.id, beat.shot, beat.step, !!beat.showTitle);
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
