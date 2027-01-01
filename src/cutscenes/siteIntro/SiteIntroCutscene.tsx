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
  POSE_HERO,
  POSE_IDLE,
  POSE_POWER,
  applyPose,
  clamp01,
  clamped,
  easeOutCubic,
  lerpPose,
  smooth,
} from '../core/motion';
import { buildFighter, FIGHTER_PRESETS, type FighterOptions } from '../core/fighter';
import {
  addGlowSprite,
  addGround,
  addMoon,
  addShockRing,
  addSlashArc,
  addStars,
  addTorii,
  buildEmbers,
  mulberry32,
  updateEmbers,
} from '../core/fx';
import './siteIntro.css';

const DURATION = 3.55;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface SitePreset {
  kanji: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  primary: string;
  accent: string;
  bg: string;
  ground: string;
  moon: string;
  torii: string;
  toriiAccent: string;
  fighter: FighterOptions;
  emberColors: number[];
}

export const SITE_PRESETS: Record<string, SitePreset> = {
  enter: {
    kanji: '開戦',
    eyebrow: 'SITE ENTRY // サイト起動',
    title: 'ENTER THE CLASH',
    subtitle: 'READY // 入場準備完了',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#07040c',
    ground: '#120d18',
    moon: '#f8dc98',
    torii: '#8f1a22',
    toriiAccent: '#f5c451',
    fighter: FIGHTER_PRESETS.yuji,
    emberColors: [0xef3340, 0xf5c451, 0xffe9c8],
  },
  draft: {
    kanji: '選定',
    eyebrow: 'SITE ENTRY // サイト起動',
    title: 'BUILD YOUR SORCERER',
    subtitle: 'DRAFT AWAITS // 選定開始',
    primary: '#6366f1',
    accent: '#a5b4fc',
    bg: '#03040e',
    ground: '#0a0d1e',
    moon: '#c7d2fe',
    torii: '#2a2c6e',
    toriiAccent: '#a5b4fc',
    fighter: FIGHTER_PRESETS.megumi,
    emberColors: [0x818cf8, 0xc7d2fe, 0xffffff],
  },
  clash: {
    kanji: '決闘',
    eyebrow: 'SITE ENTRY // サイト起動',
    title: 'THE CLASH AWAITS',
    subtitle: 'THE CULLING GAMES // 決闘',
    primary: '#f5c451',
    accent: '#ff5a3c',
    bg: '#09050a',
    ground: '#16100c',
    moon: '#ffe0a8',
    torii: '#9a3a16',
    toriiAccent: '#ffd36a',
    fighter: FIGHTER_PRESETS.todo,
    emberColors: [0xf5c451, 0xff5a3c, 0xfff0d0],
  },
};

function setupSite(ctx: CutsceneSetupContext, preset: SitePreset) {
  const { scene, camera, sceneRoot } = ctx;
  const lowAtStart = ctx.isLow();
  const assets: ToonAssets = createToonAssets();
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.Fog(new THREE.Color(preset.bg), 9, 38);

  // ---- Sky + ground ----
  addMoon(sceneRoot, assets, {
    x: 0,
    y: 4.55,
    z: -16.5,
    radius: 3.35,
    color: preset.moon,
    glowColor: preset.primary,
  });
  addStars(sceneRoot, {
    count: lowAtStart ? 45 : 110,
    seed: 41,
    spreadX: 40,
    spreadY: 18,
    y: 1.2,
    z: -17,
  });
  addGround(sceneRoot, assets, {
    radius: 30,
    color: preset.ground,
    poolColor: preset.primary,
    poolOpacity: 0.16,
  });

  // Processional stone path + glowing center strip
  const path = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.06, 32),
    new THREE.MeshToonMaterial({ color: '#1b1624', gradientMap: assets.gradientMap })
  );
  path.position.set(0, 0.02, 3);
  sceneRoot.add(path);
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 32),
    new THREE.MeshBasicMaterial({
      color: preset.accent,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.06, 3);
  sceneRoot.add(strip);

  // Soft horizon mist glow
  addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: 0,
    y: 2.1,
    z: -10,
    size: 15,
    opacity: 0.22,
  });

  // ---- Torii tunnel ----
  addTorii(sceneRoot, assets, {
    color: preset.torii,
    accent: preset.toriiAccent,
    dark: '#190a0d',
    scale: 2.0,
    x: 0,
    y: 0,
    z: 10.4,
  });
  addTorii(sceneRoot, assets, {
    color: preset.torii,
    accent: preset.toriiAccent,
    dark: '#190a0d',
    scale: 2.15,
    x: 0,
    y: 0,
    z: 5.8,
  });
  addTorii(sceneRoot, assets, {
    color: preset.torii,
    accent: preset.toriiAccent,
    dark: '#18090d',
    scale: 1.95,
    x: 0,
    y: 0,
    z: -1.6,
  });
  addTorii(sceneRoot, assets, {
    color: '#100c1c',
    accent: '#201a30',
    dark: '#07050d',
    scale: 3.1,
    x: 0,
    y: 0,
    z: -8.2,
    outline: false,
  });

  // ---- Lantern posts along the path ----
  const postMat = new THREE.MeshToonMaterial({ color: '#231c2e', gradientMap: assets.gradientMap });
  const lampMat = new THREE.MeshBasicMaterial({
    color: preset.accent,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  for (const z of [11.6, 8.6, 4.2, 1.0, -2.2, -5.4]) {
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.35, 6), postMat);
      post.position.set(side * 2.75, 0.68, z);
      sceneRoot.add(post);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), postMat);
      cap.position.set(side * 2.75, 1.42, z);
      sceneRoot.add(cap);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), lampMat);
      lamp.position.set(side * 2.75, 1.25, z);
      sceneRoot.add(lamp);
      if (!lowAtStart) {
        addGlowSprite(sceneRoot, assets, {
          color: preset.accent,
          x: side * 2.75,
          y: 1.25,
          z,
          size: 1.25,
          opacity: 0.55,
        });
      }
    }
  }

  // ---- Hero ----
  const heroX = 0;
  const heroZ = 0.85;
  const hero = buildFighter(assets, preset.fighter);
  hero.root.position.set(heroX, 0, heroZ);
  hero.root.rotation.y = 0.1;
  sceneRoot.add(hero.root);

  const aura = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: heroX,
    y: 1.25,
    z: heroZ - 0.5,
    size: 3.8,
    opacity: 0.3,
  });
  const pool = addGlowSprite(sceneRoot, assets, {
    color: preset.primary,
    x: heroX,
    y: 0.07,
    z: heroZ + 0.15,
    size: 3.8,
    opacity: 0.28,
  });
  pool.rotation.x = -Math.PI / 2;

  const heroRingMat = new THREE.MeshBasicMaterial({
    color: preset.accent,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  const heroRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 5, 48), heroRingMat);
  heroRing.rotation.x = Math.PI / 2;
  heroRing.position.set(heroX, 0.08, heroZ + 0.1);
  sceneRoot.add(heroRing);

  // ---- Lights ----
  scene.add(new THREE.HemisphereLight(0x4a4170, 0x08060c, 1.15));
  const key = new THREE.DirectionalLight(0xffe8c8, 1.7);
  key.position.set(-2, 7, 8);
  scene.add(key);
  const rimA = new THREE.DirectionalLight(new THREE.Color(preset.primary), 2.5);
  rimA.position.set(-6.5, 4, -1.5);
  scene.add(rimA);
  const rimB = new THREE.DirectionalLight(new THREE.Color(preset.accent), 2.2);
  rimB.position.set(6.5, 3.4, -1.2);
  scene.add(rimB);
  const heroLight = new THREE.PointLight(new THREE.Color(preset.primary), 16, 9, 2);
  heroLight.position.set(0, 1.5, 2.4);
  scene.add(heroLight);

  // ---- Cursed energy streak trails (pooled meshes) ----
  const trailCount = lowAtStart ? 0 : 12;
  const trailSeeds: Array<{ x: number; y: number; phase: number; speed: number; len: number }> = [];
  const rand = mulberry32(1212);
  for (let i = 0; i < trailCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    trailSeeds.push({
      x: side * (1.35 + rand() * 2.3),
      y: 0.5 + rand() * 2.7,
      phase: rand() * 18,
      speed: 16 + rand() * 8,
      len: 3.2 + rand() * 3.4,
    });
  }
  const trailGeo = new THREE.BoxGeometry(0.05, 0.05, 1);
  const trailMatDark = new THREE.MeshBasicMaterial({
    color: '#34040c',
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const trailMatHot = new THREE.MeshBasicMaterial({
    color: preset.primary,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const trails: THREE.Mesh[] = [];
  for (let i = 0; i < trailCount; i++) {
    const dark = new THREE.Mesh(trailGeo, trailMatDark);
    const hot = new THREE.Mesh(trailGeo, trailMatHot);
    sceneRoot.add(dark, hot);
    trails.push(dark, hot);
  }

  const slash = addSlashArc(sceneRoot, preset.accent, {
    radius: 1.5,
    thickness: 0.085,
    coreColor: preset.primary,
  });
  const shock = addShockRing(sceneRoot, preset.accent, 0.95);

  // ---- Embers ----
  const embers = buildEmbers(assets, {
    count: lowAtStart ? 16 : 40,
    colors: preset.emberColors,
    volume: { x: 8, y: 4.8, z: 9, cx: 0, cy: 0.2, cz: 2.6 },
    size: 0.075,
    seed: 88,
  });
  sceneRoot.add(embers.points);

  const update = (t: number, _dt: number, low: boolean) => {
    updateToonTime(assets, t, low);
    updateEmbers(embers, t, 1.9);

    const camPos = v3(0, 2.1, 12.8);
    const camTarget = v3(0, 2.1, 0);
    let fov = 44;
    let shake = 0.012;
    let roll = 0;
    let phase = 'intro';
    let shot = 'flight';
    let step = 0;
    let showTitle = false;
    let auraO = 0.28;
    let flight = 0;
    let arrivalK = 0;

    slash.group.visible = false;
    shock.visible = false;

    const idle = clamped(POSE_IDLE, t, 0.8);
    const power = clamped(POSE_POWER, t, 0.9);
    const heroPose = clamped(POSE_HERO, t, 0.85);

    if (t < 0.75 || (t >= 0.75 && t < 1.95)) {
      // Flight through the torii tunnel toward the shrine.
      step = t < 0.75 ? 0 : 1;
      phase = t < 0.75 ? 'intro' : 'approach';
      shot = 'flight';
      const u = clamp01(t / 2.05);
      const k = easeOutCubic(u);
      flight = k;
      const camX = -0.85 + 1.4 * k;
      const camY = 2.3 - 0.86 * k;
      const camZ = 12.8 - 8.42 * k;
      camPos.set(camX, camY, camZ);
      camTarget.set(0, 2.25 - 0.76 * easeOutCubic(clamp01(t / 2.05)), 0.85 * k);
      fov = 45 - 7.5 * k;
      shake = 0.012 + smooth(clamp01((t - 0.6) / 1.2)) * 0.014;
      roll = -0.03 * Math.sin(k * Math.PI) + Math.sin(t * 2.4) * 0.008;
      applyPose(hero, lerpPose(idle, power, smooth(clamp01((t - 1.78) / 0.16))));
      auraO = 0.28 + smooth(clamp01((t - 1.5) / 0.45)) * 0.34;
      heroLight.intensity = 16 + smooth(clamp01((t - 1.5) / 0.45)) * 16;
    } else if (t < 2.5) {
      // Arrival: hero flares cursed energy as the camera lands.
      phase = 'arrival';
      shot = 'hero';
      step = 2;
      showTitle = true;
      const u = clamp01((t - 1.95) / 0.55);
      const k = easeOutCubic(u);
      arrivalK = k;
      const startCam = v3(0.55, 1.44, 4.38);
      camPos.lerpVectors(startCam, v3(0.5, 1.4, 4.12), k);
      camTarget.set(0, 1.49 + 0.01 * k, 0.85);
      fov = 37.5 - k * 1.1;
      shake = 0.11 - u * 0.09;
      const flightRoll = Math.sin(1.95 * 2.4) * 0.008;
      roll = flightRoll + (0.01 - flightRoll) * smooth(u);
      applyPose(hero, power);
      auraO = 0.9;
      heroLight.intensity = 48;

      slash.group.visible = true;
      slash.group.position.set(heroX, 1.46, heroZ + 0.55);
      slash.group.rotation.set(0, 0, 0.55 - k * 0.85);
      const ss = 0.6 + k * 1.35;
      slash.group.scale.set(ss, ss, 1);
      slash.mats[0].opacity = Math.max(0, 0.95 - k * 1.05);
      slash.mats[1].opacity = Math.max(0, 0.95 - k * 1.05);

      shock.visible = true;
      shock.position.set(heroX, 0.075, heroZ + 0.1);
      const g = 0.6 + 6.5 * k;
      shock.scale.set(g, g, 1);
      (shock.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.95;
    } else {
      // Hold: settle into the hero stance with the title lockup.
      phase = 'hold';
      shot = 'hero';
      step = 3;
      showTitle = true;
      arrivalK = 1;
      const u = smooth((t - 2.5) / (DURATION - 2.5));
      camPos.lerpVectors(v3(0.5, 1.4, 4.12), v3(0.32, 1.35, 3.88), u);
      camTarget.set(0, 1.5, 0.85);
      fov = 36.4 - u * 0.4;
      shake = 0.02 - u * 0.014;
      roll = 0.01 * (1 - u);
      applyPose(hero, lerpPose(power, heroPose, smooth(clamp01((t - 2.5) / 0.38))));
      auraO = 0.68 + Math.sin(t * 3.8) * 0.05;
      heroLight.intensity = 34;
    }
    void flight;
    void arrivalK;

    // Hero aura + ground ring
    aura.material.opacity = auraO;
    const as = 1 + Math.sin(t * 5.0) * 0.05;
    aura.scale.set(as, as, 1);
    const ringS = 1 + Math.sin(t * 3.2) * 0.045;
    heroRing.scale.set(ringS, ringS, 1);
    heroRingMat.opacity = 0.42 + auraO * 0.36;
    heroRing.rotation.z = t * 0.3;

    // Energy streaks racing past the camera
    for (let i = 0; i < trailCount; i++) {
      const s = trailSeeds[i];
      const z = 12.5 - ((t * s.speed + s.phase) % 18);
      const dark = trails[i * 2];
      const hot = trails[i * 2 + 1];
      const visible = !low && z > -3.5;
      dark.visible = visible;
      hot.visible = visible;
      if (!visible) continue;
      dark.position.set(s.x + 0.18, s.y - 0.08, z - s.len / 2);
      dark.scale.set(1, 1, s.len);
      hot.position.set(s.x, s.y, z - s.len / 2);
      hot.scale.set(0.8, 0.8, s.len * 0.82);
    }

    // Camera
    const aspect = camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.58;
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
    dispose: () => disposeToonAssets(assets),
  };
}

export default function SiteIntroCutscene({
  variant = 'enter',
  kanji,
  title,
  subtitle,
  eyebrow,
  onClose,
}: CutsceneProps) {
  const key = SITE_PRESETS[variant] ? variant : 'enter';
  const preset = SITE_PRESETS[key];
  const overlayKanji = kanji || preset.kanji;
  const overlayTitle = title || preset.title;
  const overlaySubtitle = subtitle || preset.subtitle;
  const overlayEyebrow = eyebrow || preset.eyebrow;

  return (
    <CutsceneStage
      label={`Site intro cutscene: ${overlayTitle}`}
      title="SITE INTRO"
      duration={DURATION}
      onClose={onClose}
      rootClassName={() => 'si-root'}
      legacy
      canvasClassName={(state) => (state.phase === 'arrival' ? 'cs-invert' : '')}
      createEngine={({ container, callbacks }) =>
        new CutsceneEngine({
          container,
          duration: DURATION,
          callbacks,
          setup: (ctx) => setupSite(ctx, preset),
        })
      }
      renderOverlay={(state) => {
        const { step } = state;
        return (
          <div
            className="si-overlay"
            style={
              {
                '--si-primary': preset.primary,
                '--si-accent': preset.accent,
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            {step < 2 && (
              <SpeedLines
                seed={step === 0 ? 11 : 29}
                count={step === 0 ? 34 : 62}
                color="#fff6e8"
                accent={preset.primary}
                className={`si-speed ${step === 0 ? 'is-soft' : ''}`}
                inner={step === 0 ? 285 : 250}
              />
            )}
            {step === 2 && (
              <SpeedLines
                seed={31}
                count={66}
                color="#fff6e8"
                accent={preset.accent}
                className="si-speed"
                inner={235}
              />
            )}
            {step === 3 && (
              <SpeedLines
                seed={31}
                count={20}
                color="#fff6e8"
                accent={preset.accent}
                className="si-speed is-fading"
                inner={320}
              />
            )}

            {step < 2 && (
              <>
                <div className="si-eyebrow">
                  <span className="si-chip">SITE ENTRY</span>
                  <span className="si-eyebrow-text">サイト起動</span>
                </div>
                {step === 1 && <div className="si-flight-label">APPROACHING THE CLASH // 突入</div>}
              </>
            )}

            {step === 2 && (
              <>
                <div className="cs-flash-white" />
                <div
                  className="cs-flash"
                  style={{
                    background: `radial-gradient(circle at 50% 48%, #fff, ${preset.accent} 30%, ${preset.primary} 58%, transparent 78%)`,
                  }}
                />
                <div className="cs-slashbar" style={{ top: '42%', transform: 'rotate(-13deg)' }} />
                <div
                  className="cs-slashbar cs-slashbar-b"
                  style={{ top: '55%', transform: 'rotate(8deg)' }}
                />
                <div className="si-slam">
                  <div className="si-slam-kanji">{overlayKanji}</div>
                  <div className="si-slam-title">{overlayTitle}</div>
                  <div className="si-slam-sub">{overlaySubtitle}</div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="si-ribbon">
                  <span>{overlayEyebrow}</span>
                </div>
                <div className="si-lockup">
                  <div className="si-lockup-kanji">{overlayKanji}</div>
                  <div className="si-lockup-body">
                    <div className="si-lockup-kicker">JJK STAT CLASH</div>
                    <div className="si-lockup-title">{overlayTitle}</div>
                    <div className="si-lockup-sub">{overlaySubtitle}</div>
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
