import * as THREE from 'three';
import { flat, toon, type ToonAssets } from './assets';

/** Pooled environment + effect builders shared by the cutscene scenes. */

let softGlowTex: THREE.CanvasTexture | null = null;
let softRingTex: THREE.CanvasTexture | null = null;

/** Soft radial glow blob (white alpha texture, tinted by material color). */
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (softGlowTex) return softGlowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.24)');
    g.addColorStop(0.78, 'rgba(255,255,255,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  softGlowTex = new THREE.CanvasTexture(canvas);
  softGlowTex.colorSpace = THREE.SRGBColorSpace;
  return softGlowTex;
}

/** Soft feathered halo/ring (transparent centre, feathered edge). */
export function getSoftRingTexture(): THREE.CanvasTexture {
  if (softRingTex) return softRingTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.46, 'rgba(255,255,255,0)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.28)');
    g.addColorStop(0.76, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.86, 'rgba(255,255,255,0.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  softRingTex = new THREE.CanvasTexture(canvas);
  softRingTex.colorSpace = THREE.SRGBColorSpace;
  return softRingTex;
}

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface EmberField {
  points: THREE.Points;
  base: Float32Array;
  speeds: Float32Array;
  phases: Float32Array;
  count: number;
  height: number;
}

export interface EmberOptions {
  count: number;
  colors: number[];
  volume: { x: number; y: number; z: number; cx: number; cy: number; cz: number };
  size: number;
  seed?: number;
  height?: number;
  opacity?: number;
}

export function buildEmbers(assets: ToonAssets, options: EmberOptions): EmberField {
  const { count, colors, volume, size } = options;
  const rand = mulberry32(options.seed ?? 1337);
  const positions = new Float32Array(count * 3);
  const colorArr = new Float32Array(count * 3);
  const base = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const c = new THREE.Color();

  for (let i = 0; i < count; i++) {
    base[i * 3] = volume.cx + (rand() - 0.5) * volume.x;
    base[i * 3 + 1] = volume.cy + rand() * volume.y;
    base[i * 3 + 2] = volume.cz + (rand() - 0.5) * volume.z;
    positions[i * 3] = base[i * 3];
    positions[i * 3 + 1] = base[i * 3 + 1];
    positions[i * 3 + 2] = base[i * 3 + 2];
    c.setHex(colors[i % colors.length]);
    colorArr[i * 3] = c.r;
    colorArr[i * 3 + 1] = c.g;
    colorArr[i * 3 + 2] = c.b;
    speeds[i] = 0.2 + rand() * 0.65;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));
  const mat = new THREE.PointsMaterial({
    size,
    map: assets.glowTex,
    vertexColors: true,
    transparent: true,
    opacity: options.opacity ?? 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, base, speeds, phases, count, height: options.height ?? 5.2 };
}

export function updateEmbers(field: EmberField, t: number, speedScale = 1): void {
  const attr = field.points.geometry.getAttribute('position') as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  for (let i = 0; i < field.count; i++) {
    const baseY = field.base[i * 3 + 1];
    const rise = (t * field.speeds[i] * speedScale) % field.height;
    arr[i * 3] = field.base[i * 3] + Math.sin(t * 0.85 + field.phases[i]) * 0.35;
    arr[i * 3 + 1] = ((baseY + rise) % field.height) + 0.08;
    arr[i * 3 + 2] = field.base[i * 3 + 2] + Math.cos(t * 0.65 + field.phases[i]) * 0.25;
  }
  attr.needsUpdate = true;
}

export interface MoonRig {
  moon: THREE.Mesh;
  glow: THREE.Mesh;
}

export function addMoon(
  parent: THREE.Object3D,
  assets: ToonAssets,
  options: { x: number; y: number; z: number; radius: number; color: string; glowColor?: string }
): MoonRig {
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(options.radius, 44),
    new THREE.MeshBasicMaterial({ color: options.color, fog: false, toneMapped: false })
  );
  moon.position.set(options.x, options.y, options.z);
  parent.add(moon);

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(options.radius * 7.5, options.radius * 7.5),
    new THREE.MeshBasicMaterial({
      map: assets.glowTex,
      color: options.glowColor ?? options.color,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
  );
  glow.position.set(options.x, options.y, options.z - 0.2);
  parent.add(glow);
  return { moon, glow };
}

export function addStars(
  parent: THREE.Object3D,
  options: {
    count: number;
    seed?: number;
    spreadX?: number;
    spreadY?: number;
    z?: number;
    y?: number;
    color?: string;
    size?: number;
  }
): THREE.Points {
  const rand = mulberry32(options.seed ?? 77);
  const count = options.count;
  const spreadX = options.spreadX ?? 34;
  const spreadY = options.spreadY ?? 15;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * spreadX;
    positions[i * 3 + 1] = (options.y ?? 1.5) + rand() * spreadY;
    positions[i * 3 + 2] = (options.z ?? -16) - rand() * 8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: options.color ?? 0xfff1e0,
      size: options.size ?? 0.085,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  points.frustumCulled = false;
  parent.add(points);
  return points;
}

export function addGround(
  parent: THREE.Object3D,
  assets: ToonAssets,
  options: {
    radius?: number;
    color: string;
    y?: number;
    z?: number;
    poolColor?: string;
    poolOpacity?: number;
  }
): THREE.Mesh {
  const radius = options.radius ?? 14;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(radius, 44), toon(assets, options.color));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, options.y ?? 0, options.z ?? 0);
  parent.add(ground);

  if (options.poolColor) {
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 1.15, radius * 0.62),
      new THREE.MeshBasicMaterial({
        map: assets.glowTex,
        color: options.poolColor,
        transparent: true,
        opacity: options.poolOpacity ?? 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, (options.y ?? 0) + 0.02, (options.z ?? 0) + 0.4);
    parent.add(pool);
  }
  return ground;
}

export interface SealRing {
  group: THREE.Group;
  mats: THREE.MeshBasicMaterial[];
}

/** Vertical rotating barrier seal: concentric rings + tick marks in the XY plane. */
export function addSealRing(
  parent: THREE.Object3D,
  assets: ToonAssets,
  options: {
    radius: number;
    color: string;
    accent?: string;
    ticks?: number;
    thickness?: number;
    opacity?: number;
    x?: number;
    y?: number;
    z?: number;
  }
): SealRing {
  const group = new THREE.Group();
  group.position.set(options.x ?? 0, options.y ?? 1.6, options.z ?? 0);
  const mats: THREE.MeshBasicMaterial[] = [];
  const accent = options.accent ?? options.color;

  const ringMat = new THREE.MeshBasicMaterial({
    color: options.color,
    transparent: true,
    opacity: options.opacity ?? 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const accentMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: (options.opacity ?? 0.85) * 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  mats.push(ringMat, accentMat);

  const thickness = options.thickness ?? 0.045;
  const r = options.radius;
  group.add(new THREE.Mesh(new THREE.TorusGeometry(r, thickness, 6, 56), ringMat));
  group.add(new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, thickness * 0.55, 5, 48), accentMat));
  group.add(new THREE.Mesh(new THREE.TorusGeometry(r * 1.14, thickness * 0.4, 5, 48), accentMat));
  const inner = new THREE.Mesh(new THREE.RingGeometry(r * 0.42, r * 0.435, 40), accentMat);
  group.add(inner);

  const ticks = options.ticks ?? 16;
  const tickGeo = new THREE.BoxGeometry(0.035, r * 0.14, 0.035);
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, i % 2 === 0 ? ringMat : accentMat);
    tick.position.set(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, 0);
    tick.rotation.z = a + Math.PI / 2;
    group.add(tick);
  }
  parent.add(group);
  return { group, mats };
}

/** Horizontal ground shockwave ring (hidden until scaled/opacity animated). */
export function addShockRing(
  parent: THREE.Object3D,
  color: string,
  opacity = 1
): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const mat = new THREE.MeshBasicMaterial({
    map: getSoftRingTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  parent.add(ring);
  return ring;
}

export interface SlashArcRig {
  group: THREE.Group;
  mats: THREE.MeshBasicMaterial[];
}

/** Crescent slash / smear arc in the XY plane facing the camera. */
export function addSlashArc(
  parent: THREE.Object3D,
  color: string,
  options: { radius?: number; thickness?: number; arc?: number; coreColor?: string } = {}
): SlashArcRig {
  const group = new THREE.Group();
  group.visible = false;
  const mats: THREE.MeshBasicMaterial[] = [];
  const radius = options.radius ?? 1.4;
  const thickness = options.thickness ?? 0.075;
  const arc = options.arc ?? Math.PI * 1.15;
  const outerMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: options.coreColor ?? 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  mats.push(outerMat, coreMat);
  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.16 * thickness * 6, 6, 40, arc),
    outerMat
  );
  const core = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.03, 0.36 * thickness * 6, 5, 40, arc),
    coreMat
  );
  group.add(outer, core);
  parent.add(group);
  return { group, mats };
}

export interface ToriiRig {
  group: THREE.Group;
  mats: THREE.Material[];
}

/** Stylised shrine gate built from primitives (pillars, lintel, tie beam, tablet). */
export function addTorii(
  parent: THREE.Object3D,
  assets: ToonAssets,
  options: {
    color: string;
    accent: string;
    dark?: string;
    scale?: number;
    x?: number;
    y?: number;
    z?: number;
    outline?: boolean;
  }
): ToriiRig {
  const group = new THREE.Group();
  group.position.set(options.x ?? 0, options.y ?? 0, options.z ?? 0);
  const s = options.scale ?? 1;
  group.scale.setScalar(s);
  const useOutline = options.outline !== false;
  const red = toon(assets, options.color);
  const accent = toon(assets, options.accent);
  const dark = toon(assets, options.dark ?? '#16070b');
  const mats: THREE.Material[] = [red, accent, dark];
  const outline = useOutline ? 1.055 : 0;

  // Pillars + stone bases
  for (const side of [-1, 1]) {
    partDirect(
      group,
      assets,
      new THREE.CylinderGeometry(0.15, 0.2, 3.55, 8),
      red,
      [side * 1.35, 1.78, 0],
      [0, 0, side * 0.028],
      outline
    );
    partDirect(
      group,
      assets,
      new THREE.CylinderGeometry(0.25, 0.32, 0.34, 8),
      dark,
      [side * 1.35, 0.17, 0],
      [0, 0, 0],
      outline
    );
    // supporting struts under the tie beam
    partDirect(
      group,
      assets,
      new THREE.BoxGeometry(0.34, 0.16, 0.22),
      red,
      [side * 1.02, 2.82, 0],
      [0, 0, 0],
      outline
    );
  }

  // Top lintel with upturned ends
  partDirect(
    group,
    assets,
    new THREE.BoxGeometry(3.9, 0.28, 0.38),
    red,
    [0, 3.62, 0],
    [0, 0, 0],
    outline
  );
  partDirect(
    group,
    assets,
    new THREE.BoxGeometry(4.25, 0.13, 0.48),
    dark,
    [0, 3.82, 0],
    [0, 0, 0],
    outline
  );
  for (const side of [-1, 1]) {
    partDirect(
      group,
      assets,
      new THREE.BoxGeometry(0.78, 0.24, 0.4),
      red,
      [side * 2.14, 3.72, 0],
      [0, 0, side * 0.28],
      outline
    );
  }

  // Tie beam + center tablet
  partDirect(
    group,
    assets,
    new THREE.BoxGeometry(3.2, 0.2, 0.26),
    red,
    [0, 2.98, 0],
    [0, 0, 0],
    outline
  );
  partDirect(
    group,
    assets,
    new THREE.BoxGeometry(0.46, 0.62, 0.18),
    accent,
    [0, 3.27, 0.12],
    [0, 0, 0],
    outline
  );
  partDirect(
    group,
    assets,
    new THREE.BoxGeometry(0.3, 0.42, 0.06),
    dark,
    [0, 3.27, 0.23],
    [0, 0, 0],
    0
  );

  parent.add(group);
  return { group, mats };
}

function partDirect(
  parent: THREE.Object3D,
  assets: ToonAssets,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  pos: [number, number, number],
  rot: [number, number, number],
  outline: number
): void {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  parent.add(mesh);
  if (outline > 0) {
    const ink = new THREE.Mesh(geometry, assets.outline);
    ink.position.copy(mesh.position);
    ink.rotation.copy(mesh.rotation);
    ink.scale.setScalar(outline);
    parent.add(ink);
  }
}

/** A soft additive glow plane (billboard-free; faces +Z). */
export function addGlowSprite(
  parent: THREE.Object3D,
  assets: ToonAssets,
  options: { color: string; x: number; y: number; z: number; size: number; opacity?: number }
): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(options.size, options.size),
    new THREE.MeshBasicMaterial({
      map: assets.glowTex,
      color: options.color,
      transparent: true,
      opacity: options.opacity ?? 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
  );
  mesh.position.set(options.x, options.y, options.z);
  parent.add(mesh);
  return mesh;
}

/** Pooled floating rock debris (instanced low-poly chunks). */
export function addDebrisField(
  parent: THREE.Object3D,
  assets: ToonAssets,
  options: {
    count: number;
    color: string;
    radius: number;
    yMin: number;
    yMax: number;
    seed?: number;
    size?: number;
    colors?: string[];
  }
): {
  mesh: THREE.InstancedMesh;
  seeds: Array<{ x: number; y: number; z: number; s: number; phase: number; spin: number }>;
} {
  const rand = mulberry32(options.seed ?? 501);
  const geo = new THREE.DodecahedronGeometry(options.size ?? 0.14, 0);
  const mat = toon(assets, options.color);
  const mesh = new THREE.InstancedMesh(geo, mat, options.count);
  const seeds: Array<{ x: number; y: number; z: number; s: number; phase: number; spin: number }> =
    [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < options.count; i++) {
    const angle = rand() * Math.PI * 2;
    const r = options.radius * (0.35 + rand() * 0.65);
    const seed = {
      x: Math.cos(angle) * r,
      y: options.yMin + rand() * (options.yMax - options.yMin),
      z: Math.sin(angle) * r * 0.55 - 1.2,
      s: 0.5 + rand() * 1.3,
      phase: rand() * Math.PI * 2,
      spin: 0.4 + rand() * 1.1,
    };
    seeds.push(seed);
    dummy.position.set(seed.x, seed.y, seed.z);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.setScalar(seed.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  parent.add(mesh);
  return { mesh, seeds };
}

export function updateDebrisField(
  field: ReturnType<typeof addDebrisField>,
  t: number,
  lift = 0.22
): void {
  const dummy = new THREE.Object3D();
  field.seeds.forEach((seed, i) => {
    dummy.position.set(
      seed.x + Math.sin(t * 0.5 + seed.phase) * 0.14,
      seed.y + Math.sin(t * 0.7 + seed.phase) * lift,
      seed.z + Math.cos(t * 0.4 + seed.phase) * 0.1
    );
    dummy.rotation.set(t * seed.spin + seed.phase, t * seed.spin * 0.7, seed.phase);
    dummy.scale.setScalar(seed.s);
    dummy.updateMatrix();
    field.mesh.setMatrixAt(i, dummy.matrix);
  });
  field.mesh.instanceMatrix.needsUpdate = true;
}

export function makeSparkRing(
  parent: THREE.Object3D,
  color: string
): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const mat = new THREE.MeshBasicMaterial({
    map: getSoftRingTexture(),
    color,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), mat);
  mesh.visible = false;
  parent.add(mesh);
  return mesh;
}
