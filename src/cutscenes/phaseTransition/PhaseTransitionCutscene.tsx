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
import { clamp01, easeOutCubic, smooth } from '../core/motion';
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
  mulberry32,
  updateEmbers,
} from '../core/fx';
import './phaseTransition.css';

const DURATION = 2.95;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface PhasePreset {
  kanji: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  chargeLabel: string;
  primary: string;
  accent: string;
  bg: string;
  ink: string;
  torii: string;
}

export const PHASE_PRESETS: Record<string, PhasePreset> = {
  seal: {
    kanji: '結界',
    title: 'BARRIER PHASE',
    subtitle: 'THE VEIL DESCENDS',
    eyebrow: 'PHASE SHIFT // 結界',
    chargeLabel: 'BARRIER FORMING // 結界形成',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#05040c',
    ink: '#1a0b14',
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
    ink: '#0d1226',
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
    ink: '#1e1210',
    torii: '#4a2a16',
  },
};

interface ShardSeed {
  angle: number;
  radius: number;
  y: number;
  size: number;
  phase: number;
  spin: number;
}

function setupPhase(ctx: CutsceneSetupContext, preset: PhasePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets: ToonAssets = createToonAssets();
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 7, 30);

  // ---- Backdrop ----
  addMoon(sceneRoot, assets, {
    x: 0.4,
    y: 4.1,
    z: -14,
    radius: 2.1,
    color: preset.accent,
    glowColor: preset.primary,
  });
  addStars(sceneRoot, {
    count: lowAtStart ? 40 : 95,
    seed: 12,
    spreadX: 32,
    spreadY: 15,
    y: 1.4,
    z: -14,
  });
  addGround(sceneRoot, assets, {
    radius: 15,
    color: '#0b0c16',
    poolColor: preset.primary,
    poolOpacity: 0.18,
  });
  addTorii(sceneRoot, assets, {
    color: preset.torii,
    accent: preset.primary,
    dark: '#0c0710',
    scale: 1.25,
    z: -4.6,
    outline: false,
  });
  addTorii(sceneRoot, assets, {
    color: '#0c0a16',
    accent: '#1c1526',
    dark: '#07050c',
    scale: 2.3,
    z: -9.5,
    x: 0.5,
    outline: false,
  });

  scene.add(new THREE.HemisphereLight(0x36406e, 0x08060c, 1.15));
  const key = new THREE.DirectionalLight(0xffe8c8, 1.6);
  key.position.set(2, 6, 7);
  scene.add(key);
  const rim = new THREE.PointLight(new THREE.Color(preset.primary), 26, 14, 2);
  rim.position.set(0, 2.1, 1.6);
  scene.add(rim);

  // ---- Central seal rings ----
  const seal = addSealRing(sceneRoot, assets, {
    radius: 1.3,
    color: preset.accent,
    accent: preset.primary,
    ticks: 20,
    thickness: 0.04,
    opacity: 0.95,
    x: 0,
    y: 1.85,
    z: 0,
  });
  const sealOuter = addSealRing(sceneRoot, assets, {
    radius: 1.78,
    color: preset.primary,
    accent: preset.accent,
    ticks: 28,
    thickness: 0.028,
    opacity: 0.42,
    x: 0,
    y: 1.85,
    z: -0.2,
  });
  const coreGlow = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: 0,
    y: 1.85,
    z: -0.6,
    size: 5.6,
    opacity: 0.32,
  });
  const coreLight = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 28),
    new THREE.MeshBasicMaterial({
      color: '#fff4e2',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
  );
  coreLight.position.set(0, 1.85, -0.1);
  sceneRoot.add(coreLight);

  // ---- Orbiting ink shards (instanced) ----
  const shardCount = lowAtStart ? 12 : 20;
  const rand = mulberry32(303);
  const shardGeo = new THREE.ConeGeometry(0.13, 0.9, 4);
  const shardMat = new THREE.MeshToonMaterial({
    color: '#ffffff',
    gradientMap: assets.gradientMap,
  });
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const shardSeeds: ShardSeed[] = [];
  const inkColor = new THREE.Color(preset.ink);
  const primaryColor = new THREE.Color(preset.primary);
  const accentColor = new THREE.Color(preset.accent);
  for (let i = 0; i < shardCount; i++) {
    shardSeeds.push({
      angle: (i / shardCount) * Math.PI * 2 + (rand() - 0.5) * 0.3,
      radius: 2.0 + rand() * 1.1,
      y: 0.7 + rand() * 2.5,
      size: 0.55 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      spin: 0.6 + rand() * 1.4,
    });
    const c = i % 7 === 0 ? primaryColor : i % 11 === 0 ? accentColor : inkColor;
    shards.setColorAt(i, c);
  }
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  sceneRoot.add(shards);

  const slash = addSlashArc(sceneRoot, '#fff2de', {
    radius: 1.5,
    thickness: 0.09,
    coreColor: preset.primary,
  });
  const shock = addShockRing(sceneRoot, preset.accent, 0.95);

  // ---- Embers ----
  const embers = buildEmbers(assets, {
    count: lowAtStart ? 16 : 34,
    colors: [primaryColor.getHex(), accentColor.getHex(), 0xfff0dc],
    volume: { x: 5.2, y: 4.0, z: 2.4, cx: 0, cy: 0.1, cz: 0.4 },
    size: 0.075,
    seed: 55,
  });
  sceneRoot.add(embers.points);

  const dummy = new THREE.Object3D();

  const update = (t: number, _dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    embers.points.visible = !low;
    if (!low) updateEmbers(embers, t, t > 1.25 ? 1.9 : 1.0);

    const camPos = v3(0.5, 1.68, 5.6);
    const camTarget = v3(0, 1.82, 0);
    let fov = 36;
    let shake = 0.008;
    let roll = 0;
    let phase = 'intro';
    let shot = 'rings';
    let step = 0;
    let showTitle = false;
    let sealScale = 0.25;
    let burst = 0;
    let ringSpin = t * 1.0;
    let outerSpin = -t * 0.65;
    let glowO = 0.3;

    slash.group.visible = false;
    shock.visible = false;

    if (t < 0.78) {
      phase = 'intro';
      shot = 'rings';
      step = 0;
      const u = smooth(t / 0.78);
      camPos.lerpVectors(v3(0.95, 1.5, 6.2), v3(0.55, 1.66, 5.3), u);
      camTarget.set(0, 1.78, 0);
      fov = 37 - u * 1.5;
      sealScale = 0.2 + 0.8 * easeOutCubic(clamp01(t / 0.78));
      glowO = 0.24 + u * 0.2;
    } else if (t < 1.3) {
      phase = 'charge';
      shot = 'rings';
      step = 1;
      const u = clamp01((t - 0.78) / 0.52);
      const pulse = 1 + Math.sin(t * 46) * 0.022 * u;
      camPos.lerpVectors(v3(0.55, 1.66, 5.3), v3(0.32, 1.74, 4.55), smooth(u));
      camTarget.set(0, 1.8, 0);
      fov = 35.5 - u * 1.2;
      sealScale = (1.0 + u * 0.1) * pulse;
      ringSpin = t * (1.0 + u * 3.4);
      outerSpin = -t * (0.65 + u * 2.4);
      shake = 0.01 + u * 0.03;
      glowO = 0.44 + u * 0.36 + Math.sin(t * 40) * 0.05;
    } else if (t < 1.86) {
      phase = 'impact';
      shot = 'impact';
      step = 2;
      showTitle = true;
      const u = clamp01((t - 1.3) / 0.56);
      const kick = easeOutCubic(u);
      camPos.set(0.18 - kick * 0.1, 1.7, 4.55 - kick * 0.8);
      camTarget.set(0, 1.84, 0);
      fov = 34;
      sealScale = 1.1 + kick * 0.14;
      ringSpin = t * 4.4;
      outerSpin = -t * 3.0;
      burst = kick;
      shake = 0.14 * (1 - u * 0.45);
      roll = 0.035 * (1 - u * 0.5);
      glowO = 0.9;

      slash.group.visible = true;
      slash.group.position.set(0, 1.86, 0.35);
      slash.group.rotation.set(0, 0, -1.05 - kick * 0.5);
      const ss = 0.55 + kick * 1.15;
      slash.group.scale.set(ss, ss, 1);
      slash.mats[0].opacity = Math.max(0, 1 - kick * 1.05);
      slash.mats[1].opacity = Math.max(0, 1 - kick * 1.05);

      if (u > 0.04) {
        const k = clamp01((u - 0.04) / 0.96);
        const grow = 0.8 + 6.8 * easeOutCubic(k);
        shock.visible = true;
        shock.position.set(0, 0.04, 0.2);
        shock.scale.set(grow, grow, 1);
        (shock.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9;
      }
    } else {
      phase = 'resolve';
      shot = 'title';
      step = 3;
      showTitle = true;
      const u = smooth((t - 1.86) / (DURATION - 1.86));
      camPos.lerpVectors(v3(0.25, 1.72, 4.2), v3(0.05, 1.78, 4.75), u);
      camTarget.set(0, 1.86, 0);
      fov = 35;
      sealScale = 1.24 - u * 0.05;
      ringSpin = t * (4.4 - u * 2.8);
      outerSpin = -t * (3.0 - u * 1.8);
      burst = 1 + u * 0.35;
      shake = 0.014 * (1 - u * 0.6);
      glowO = 0.62 - u * 0.18;
    }

    // Seal rings
    seal.group.rotation.z = ringSpin;
    seal.group.scale.setScalar(sealScale);
    seal.mats[0].opacity = Math.min(1, 0.95 * sealScale);
    sealOuter.group.position.z = -0.2 - burst * 0.4;
    sealOuter.group.rotation.z = outerSpin;
    sealOuter.group.scale.setScalar(sealScale * (1 + burst * 0.08));
    sealOuter.group.visible = !low;
    sealOuter.mats.forEach((m) => {
      m.opacity = 0.42 * Math.min(1, sealScale);
    });
    coreGlow.material.opacity = glowO;
    coreGlow.visible = !low;
    const cg = 1 + Math.sin(t * 13) * 0.05 + burst * 0.25;
    coreGlow.scale.set(cg, cg, 1);
    coreLight.scale.setScalar(0.7 + burst * 0.9 + Math.sin(t * 22) * 0.06);
    coreLight.position.z = -0.1 - burst * 0.25;
    rim.intensity = 22 + glowO * 26 + burst * 22;

    // Shards: converge during intro, hover during charge, burst outward on impact.
    const converge = burst > 0 ? 1 : t < 1.3 ? 1 - smooth(t / 1.3) * 0.35 : 0.65;
    shards.count = low ? Math.min(shardCount, 10) : shardCount;
    for (let i = 0; i < shardCount; i++) {
      const s = shardSeeds[i];
      const a = s.angle + t * 0.34 * (burst > 0 ? 2.2 : 1);
      const r = s.radius * (converge + burst * 1.9) + Math.sin(t * 2.2 + s.phase) * 0.08;
      dummy.position.set(
        Math.cos(a) * r * 0.8,
        s.y + Math.sin(t * 1.7 + s.phase) * 0.16 + burst * 0.4,
        Math.sin(a) * r * 0.55 - 0.4
      );
      dummy.rotation.set(t * s.spin + s.phase, t * s.spin * 0.8 + a, s.phase);
      dummy.scale.setScalar(s.size * (1 - clamp01(burst) * 0.25));
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;

    // Camera
    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.7;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const pt = t * 53;
    const sx = (Math.sin(pt * 1.9) + Math.sin(pt * 3.2 + 1.3)) * 0.5 * shake;
    const sy = (Math.sin(pt * 2.2 + 0.4) + Math.sin(pt * 4.0 + 2.0)) * 0.5 * shake;
    camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(camTarget);
    camera.rotation.z += roll;

    ctx.emit(phase, shot, step, showTitle);
  };

  return {
    update,
    dispose: () => disposeToonAssets(assets),
  };
}

export default function PhaseTransitionCutscene({
  variant = 'seal',
  kanji,
  title,
  subtitle,
  eyebrow,
  onClose,
}: CutsceneProps) {
  const preset = PHASE_PRESETS[variant] || PHASE_PRESETS.seal;
  const overlayKanji = kanji || preset.kanji;
  const overlayTitle = title || preset.title;
  const overlaySubtitle = subtitle || preset.subtitle;
  const overlayEyebrow = eyebrow || preset.eyebrow;

  return (
    <CutsceneStage
      label={`Phase transition cutscene: ${overlayTitle}`}
      title="PHASE TRANSITION"
      duration={DURATION}
      onClose={onClose}
      rootClassName={() => 'ph-root'}
      canvasClassName={(state) => (state.phase === 'impact' ? 'cs-invert' : '')}
      createEngine={({ container, callbacks }) =>
        new CutsceneEngine({
          container,
          duration: DURATION,
          callbacks,
          setup: (ctx) => setupPhase(ctx, preset),
        })
      }
      renderOverlay={(state) => {
        const { step } = state;
        return (
          <div
            className="ph-overlay"
            style={
              {
                '--ph-primary': preset.primary,
                '--ph-accent': preset.accent,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            {step >= 1 && (
              <SpeedLines
                seed={step === 2 ? 44 : 27}
                count={step === 2 ? 58 : step === 1 ? 36 : 24}
                accent={preset.primary}
                className={`ph-speed ${step === 3 ? 'is-fading' : ''}`}
                inner={step === 2 ? 240 : 300}
              />
            )}

            {(step === 0 || step === 1) && (
              <div className="ph-eyebrow">
                <span className="ph-eyebrow-chip">PHASE SHIFT</span>
                <span className="ph-eyebrow-text">{overlayEyebrow}</span>
              </div>
            )}

            {step >= 2 && (
              <>
                {step === 2 && (
                  <>
                    <div className="cs-flash-white" />
                    <div
                      className="cs-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 48%, #fff, ${preset.primary} 42%, transparent 74%)`,
                      }}
                    />
                    <div
                      className="cs-slashbar"
                      style={{ top: '43%', transform: 'rotate(-14deg)' }}
                    />
                    <div
                      className="cs-slashbar cs-slashbar-b"
                      style={{ top: '55%', transform: 'rotate(9deg)' }}
                    />
                  </>
                )}
                <div className={`ph-title-block ${step === 3 ? 'is-settled' : 'is-slam'}`}>
                  <div className="ph-kanji">{overlayKanji}</div>
                  <div className="ph-title">{overlayTitle}</div>
                  <div className="ph-rule" />
                  <div className="ph-subtitle">
                    <span className="ph-sub-dot">◆</span>
                    {overlaySubtitle}
                  </div>
                </div>
              </>
            )}

            {step === 1 && <div className="ph-charge-label">{preset.chargeLabel}</div>}
          </div>
        );
      }}
    />
  );
}
