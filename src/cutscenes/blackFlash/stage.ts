import * as THREE from 'three';
import type { SharedAssets } from './characters';
import { getSoftGlowTexture, getSoftRingTexture } from '../core/fx';

/** Environment, particles and FX meshes for the Black Flash scene. */

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGlowTexture(
  inner = 'rgba(255,255,255,1)',
  outer = 'rgba(255,255,255,0)'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.55)'));
    gradient.addColorStop(1, outer);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function toonMat(shared: SharedAssets, color: string): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: shared.gradientMap });
}

export interface EmberField {
  points: THREE.Points;
  base: Float32Array;
  speeds: Float32Array;
  phases: Float32Array;
  count: number;
}

export interface StageRig {
  group: THREE.Group;
  moonGlow: THREE.Mesh;
  mist: Array<{ mesh: THREE.Mesh; speed: number; phase: number }>;
  embers: EmberField[];
  slashWave: THREE.Group;
  dashTrail: THREE.Mesh;
  shockRing: THREE.Mesh;
  shockRingInner: THREE.Mesh;
  dustRing: THREE.Mesh;
  dustRingInner: THREE.Mesh;
  swapRings: [THREE.Mesh, THREE.Mesh];
  swapCores: [THREE.Mesh, THREE.Mesh];
  lightning: THREE.Group;
  lightningMats: THREE.Material[];
  impactLight: THREE.PointLight;
  slashMats: THREE.Material[];
  updateAmbient: (t: number, low?: boolean) => void;
}

function buildLightning(shared: SharedAssets): {
  group: THREE.Group;
  mats: THREE.Material[];
} {
  const group = new THREE.Group();
  group.visible = false;
  const mats: THREE.Material[] = [];
  const rand = mulberry32(4242);

  const redOuter = new THREE.MeshBasicMaterial({
    color: 0x1c0206,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    fog: false,
  });
  const redBright = new THREE.MeshBasicMaterial({
    color: 0xff3226,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const whiteHot = new THREE.MeshBasicMaterial({
    color: 0xfff0d8,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  mats.push(redOuter, redBright, whiteHot);

  const boltCount = 11;
  for (let b = 0; b < boltCount; b++) {
    const angle = (b / boltCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const length = 1.1 + rand() * 1.25;
    const points: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)];
    let dist = 0.18;
    let lateral = 0;
    while (dist < length) {
      lateral = (rand() - 0.5) * 0.5;
      const px = Math.cos(angle) * dist - Math.sin(angle) * lateral;
      const py = Math.sin(angle) * dist + Math.cos(angle) * lateral;
      const pz = (rand() - 0.5) * 0.22;
      points.push(new THREE.Vector3(px, py, pz));
      dist += 0.24 + rand() * 0.22;
    }
    const curve = new THREE.CatmullRomCurve3(points);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.09, 5, false), redOuter));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.045, 5, false), redBright));
    if (b % 3 === 0) {
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.018, 4, false), whiteHot));
    }
  }

  // Black/red spiky star behind the bolts
  for (let s = 0; s < 8; s++) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.12 + rand() * 0.07, 0.8 + rand() * 0.8, 4),
      s % 2 === 0 ? redOuter : redBright
    );
    const a = (s / 8) * Math.PI * 2 + rand() * 0.4;
    spike.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, (rand() - 0.5) * 0.2);
    spike.rotation.z = a - Math.PI / 2;
    group.add(spike);
  }

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), whiteHot);
  group.add(core);
  const coreGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xff2a1f,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  mats.push(coreGlow.material as THREE.Material);
  group.add(coreGlow);

  return { group, mats };
}

function buildSlashWave(shared: SharedAssets): {
  group: THREE.Group;
  mats: THREE.Material[];
} {
  const group = new THREE.Group();
  group.visible = false;
  const mats: THREE.Material[] = [];
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x3bff8b,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xf2fff0,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  mats.push(outerMat, innerMat);

  const outer = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.06, 6, 32, Math.PI * 1.1), outerMat);
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(1.37, 0.024, 5, 32, Math.PI * 1.1),
    innerMat
  );
  group.add(outer, inner);

  return { group, mats };
}

export function buildStage(shared: SharedAssets, scene: THREE.Scene): StageRig {
  const group = new THREE.Group();
  scene.add(group);
  const rand = mulberry32(20260923);
  const glowTex = makeGlowTexture();

  // ---- Sky / moon ----
  scene.background = new THREE.Color('#050711');
  scene.fog = new THREE.FogExp2(0x080d18, 0.023);

  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 48),
    new THREE.MeshBasicMaterial({ color: 0xf8dc98, fog: false, toneMapped: false })
  );
  moon.position.set(-2.0, 6.35, -18);
  group.add(moon);

  const moonGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 8.6),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffd98c,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  moonGlow.position.set(-2.0, 6.35, -18.2);
  group.add(moonGlow);

  // thin cloud bands over the moon
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0x0b1120,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    fog: false,
  });
  for (const [x, y, w, h] of [
    [-2.5, 6.75, 5.0, 0.28],
    [-0.8, 6.05, 4.2, 0.22],
    [-3.4, 5.55, 3.8, 0.18],
  ] as const) {
    const cloud = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cloudMat);
    cloud.position.set(x, y, -17.8);
    group.add(cloud);
  }

  // Stars
  const starCount = 150;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (rand() - 0.5) * 46;
    starPos[i * 3 + 1] = 2.4 + rand() * 15;
    starPos[i * 3 + 2] = -20 - rand() * 8;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      color: 0xd8d5ff,
      size: 1.7,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      fog: false,
    })
  );
  group.add(stars);

  // ---- Ground ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), toonMat(shared, '#0c1618'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  group.add(ground);

  const clearing = new THREE.Mesh(new THREE.CircleGeometry(9.5, 48), toonMat(shared, '#14231f'));
  clearing.rotation.x = -Math.PI / 2;
  clearing.position.set(0, 0.005, -0.2);
  group.add(clearing);

  // soft moonlit pool on the clearing floor
  const moonPool = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 5.4),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffe2a6,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  moonPool.rotation.x = -Math.PI / 2;
  moonPool.position.set(-0.4, 0.02, 0.2);
  group.add(moonPool);

  // dark forest floor patch
  const path = new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), toonMat(shared, '#1b1a16'));
  path.rotation.x = -Math.PI / 2;
  path.scale.set(2.3, 0.55, 1);
  path.position.set(0.2, 0.012, 0.15);
  group.add(path);

  // Grass tufts + rocks
  const grassMats = [
    toonMat(shared, '#1a3328'),
    toonMat(shared, '#12261f'),
    toonMat(shared, '#263d2c'),
  ];
  for (let i = 0; i < 26; i++) {
    const angle = rand() * Math.PI * 2;
    const r = 4.6 + rand() * 4.2;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r - 0.8;
    if (z > 3.4) continue;
    const h = 0.22 + rand() * 0.3;
    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.09 + rand() * 0.07, h, 4),
      grassMats[i % 3]
    );
    tuft.position.set(x, h / 2, z);
    tuft.rotation.z = (rand() - 0.5) * 0.4;
    group.add(tuft);
  }
  const rockMat = toonMat(shared, '#232b31');
  for (const [x, z, s] of [
    [4.8, 1.6, 0.42],
    [-5.6, 0.9, 0.5],
    [3.6, -2.8, 0.34],
    [-2.4, -3.1, 0.4],
    [6.2, -1.8, 0.55],
  ] as const) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    rock.position.set(x, s * 0.45, z);
    rock.scale.y = 0.65;
    rock.rotation.set(rand(), rand(), rand());
    group.add(rock);
  }

  // ---- Forest trees ----
  const trunkMat = toonMat(shared, '#16141a');
  const trunkMat2 = toonMat(shared, '#1f1b1d');
  const canopyMats = [
    toonMat(shared, '#0c201c'),
    toonMat(shared, '#102b23'),
    toonMat(shared, '#0a1718'),
  ];
  const treeData: Array<[number, number, number, number]> = [];
  let guard = 0;
  while (treeData.length < 30 && guard < 300) {
    guard++;
    const angle = rand() * Math.PI * 2;
    const radius = 7.5 + rand() * 14;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius - 2.2;
    if (z > 1.8) continue;
    if (Math.abs(x) < 2.6 && z > -7) continue;
    // keep a moon window open behind the duel
    if (x > -7.5 && x < 1.3 && z < -1.5) continue;
    const h = 5.2 + rand() * 4.8;
    treeData.push([x, z, h, 0.16 + rand() * 0.24]);
  }
  treeData.forEach(([x, z, h, r], index) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.rotation.z = (rand() - 0.5) * 0.14;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.55, r, h, 6),
      index % 2 === 0 ? trunkMat : trunkMat2
    );
    trunk.position.y = h / 2;
    tree.add(trunk);
    for (let c = 0; c < 3; c++) {
      const size = 1.5 + rand() * 1.7;
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(size, size * 1.5, 6),
        canopyMats[(index + c) % canopyMats.length]
      );
      canopy.position.set((rand() - 0.5) * 0.8, h * 0.72 + c * size * 0.65, (rand() - 0.5) * 0.6);
      canopy.rotation.y = rand() * Math.PI;
      tree.add(canopy);
    }
    // a couple of bare branches
    if (index % 3 === 0) {
      const branch = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.5 + rand(), 5), trunkMat);
      branch.position.set(r * 2.2, h * 0.62, 0);
      branch.rotation.z = -0.9;
      tree.add(branch);
    }
    group.add(tree);
  });

  // ---- Ground mist ----
  const mist: StageRig['mist'] = [];
  const mistMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0x8fa8d8,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  for (const [x, y, z, w, h] of [
    [-4.2, 0.55, -2.8, 7.5, 1.6],
    [3.4, 0.45, -3.4, 8.2, 1.5],
    [0.5, 0.35, 1.2, 6.8, 1.1],
    [-1.4, 0.65, -5.2, 9.5, 2.1],
  ] as const) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mistMat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    mist.push({ mesh, speed: 0.12 + rand() * 0.16, phase: rand() * Math.PI * 2 });
  }

  // ---- Embers ----
  const embers: EmberField[] = [];
  const buildEmbers = (
    count: number,
    colors: number[],
    volume: { x: number; y: number; z: number; cx: number; cy: number; cz: number },
    size: number,
    seed: number
  ) => {
    const er = mulberry32(seed);
    const base = new Float32Array(count * 3);
    const positions = new Float32Array(count * 3);
    const colorArr = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      base[i * 3] = volume.cx + (er() - 0.5) * volume.x;
      base[i * 3 + 1] = volume.cy + er() * volume.y;
      base[i * 3 + 2] = volume.cz + (er() - 0.5) * volume.z;
      positions[i * 3] = base[i * 3];
      positions[i * 3 + 1] = base[i * 3 + 1];
      positions[i * 3 + 2] = base[i * 3 + 2];
      c.setHex(colors[i % colors.length]);
      colorArr[i * 3] = c.r;
      colorArr[i * 3 + 1] = c.g;
      colorArr[i * 3 + 2] = c.b;
      speeds[i] = 0.18 + er() * 0.55;
      phases[i] = er() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));
    const mat = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    group.add(points);
    embers.push({ points, base: base.slice(), speeds, phases, count });
  };

  buildEmbers(
    42,
    [0xff5a36, 0xffb347, 0xff2f2f, 0xf7d27a],
    { x: 13, y: 4.6, z: 6, cx: 0, cy: 0.25, cz: 0.2 },
    0.075,
    11
  );
  buildEmbers(
    26,
    [0x5dff9b, 0x2ad879, 0xc8ff8a],
    { x: 6.4, y: 4.2, z: 3.6, cx: 2.1, cy: 0.4, cz: -0.4 },
    0.085,
    29
  );
  buildEmbers(
    18,
    [0xff6b4a, 0xffd27a],
    { x: 4, y: 2.8, z: 2.6, cx: -2.8, cy: 0.3, cz: 0.7 },
    0.06,
    53
  );

  // ---- FX meshes ----
  const slash = buildSlashWave(shared);
  group.add(slash.group);

  // Dash trail
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xff3b2f,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const dashTrail = new THREE.Mesh(new THREE.BoxGeometry(1, 0.13, 0.06), dashMat);
  dashTrail.visible = false;
  group.add(dashTrail);
  const dashTrailDark = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.3, 0.04),
    new THREE.MeshBasicMaterial({
      color: 0x0a0206,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      fog: false,
    })
  );
  dashTrail.add(dashTrailDark);

  const makeRing = (color: string) => {
    const mat = new THREE.MeshBasicMaterial({
      map: getSoftRingTexture(),
      color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    group.add(mesh);
    return mesh;
  };

  const shockRing = makeRing('#ff4433');
  const shockRingInner = makeRing('#ffe3c2');
  const dustRing = makeRing('#8dffb8');
  const dustRingInner = makeRing('#e9fff0');

  const swapMats = [
    new THREE.MeshBasicMaterial({
      color: 0xff3f4e,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
    new THREE.MeshBasicMaterial({
      color: 0xffe0b0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  ];
  swapMats[0].map = getSoftRingTexture();
  swapMats[0].toneMapped = false;
  swapMats[0].side = THREE.DoubleSide;
  swapMats[1].map = getSoftGlowTexture();
  swapMats[1].toneMapped = false;
  swapMats[1].side = THREE.DoubleSide;
  const swapRingA = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), swapMats[0]);
  swapRingA.visible = false;
  const swapRingB = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), swapMats[0]);
  swapRingB.visible = false;
  const swapCoreA = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), swapMats[1]);
  swapCoreA.visible = false;
  const swapCoreB = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), swapMats[1]);
  swapCoreB.visible = false;
  group.add(swapRingA, swapRingB, swapCoreA, swapCoreB);

  const lightning = buildLightning(shared);
  group.add(lightning.group);

  const impactLight = new THREE.PointLight(0xff3524, 0, 7, 2);
  group.add(impactLight);

  // ---- Lights ----
  const hemi = new THREE.HemisphereLight(0x36457a, 0x090c10, 1.45);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe0aa, 2.35);
  key.position.set(-4, 7, 7);
  scene.add(key);
  const rimRed = new THREE.DirectionalLight(0xff4433, 1.15);
  rimRed.position.set(6, 3, -5);
  scene.add(rimRed);
  const rimCool = new THREE.DirectionalLight(0x5b9dff, 1.0);
  rimCool.position.set(-7, 4, -4);
  scene.add(rimCool);
  // Front fill + back rim for the GLB cast: keeps faces readable without
  // blowing out highlights, and traces a clean edge against the night sky.
  const faceFill = new THREE.DirectionalLight(0xffe4c8, 1.25);
  faceFill.position.set(0, 3.2, 9);
  scene.add(faceFill);
  const rimBack = new THREE.DirectionalLight(0x9fb8ff, 0.95);
  rimBack.position.set(0, 4.5, -8);
  scene.add(rimBack);

  const updateAmbient = (t: number, low = false) => {
    // Low quality (device tier or frame-guard drop): drop moon glow, mist and
    // half the ambient embers to cut additive fill-rate on slow GPUs.
    moonGlow.visible = !low;
    moonGlow.scale.setScalar(1 + Math.sin(t * 0.7) * 0.035);
    for (const m of mist) {
      m.mesh.visible = !low;
      if (!low) {
        m.mesh.position.x += Math.sin(t * 0.25 + m.phase) * 0.0012 * m.speed * 18;
        (m.mesh.material as THREE.MeshBasicMaterial).opacity =
          0.11 + Math.sin(t * 0.5 + m.phase) * 0.035;
      }
    }
    for (const field of embers) {
      field.points.geometry.setDrawRange(0, low ? Math.ceil(field.count / 2) : field.count);
      const attr = field.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < field.count; i++) {
        const baseY = field.base[i * 3 + 1];
        const rise = (t * field.speeds[i]) % 5.2;
        arr[i * 3] = field.base[i * 3] + Math.sin(t * 0.8 + field.phases[i]) * 0.45;
        arr[i * 3 + 1] = ((baseY + rise) % 5.4) + 0.1;
        arr[i * 3 + 2] = field.base[i * 3 + 2] + Math.cos(t * 0.6 + field.phases[i]) * 0.3;
      }
      attr.needsUpdate = true;
    }
  };

  return {
    group,
    moonGlow,
    mist,
    embers,
    slashWave: slash.group,
    dashTrail,
    shockRing,
    shockRingInner,
    dustRing,
    dustRingInner,
    swapRings: [swapRingA, swapRingB],
    swapCores: [swapCoreA, swapCoreB],
    lightning: lightning.group,
    lightningMats: lightning.mats,
    impactLight,
    slashMats: slash.mats,
    updateAmbient,
  };
}
