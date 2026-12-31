// Domain half of the arena: Malevolent Shrine, ground seal, Gojo's barrier hex shield
// and the Domain interior (rib tunnel, skull/bone field, blood water, sun, mist).
import * as THREE from 'three';
import { EVENTS } from '../timeline';
import { canvasTex, hash, smooth, makeGlowTexture } from './shared';

function makeToonRamp(): THREE.DataTexture {
  // 3-step toon ramp (shadow / half-tone / lit) for the bone field.
  const steps = new Uint8Array([72, 72, 72, 160, 160, 255, 255, 255]);
  const tex = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

// Ink outline material for instanced meshes: pushes vertices out along their normal.
function makeInkOutlineMat(thick: number, color: number): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const uThick = { value: thick };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInkThick = uThick;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uInkThick;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = vec3( position ) + normal * uInkThick;'
      );
  };
  mat.customProgramCacheKey = () => 'clash-duel-arena-ink';
  return mat;
}

// Merge simple convex parts (position + normal only) into one non-indexed buffer geometry.
function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  for (const g of parts) {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    const p = ng.attributes.position;
    const n = ng.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    if (ng !== g) ng.dispose();
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

// Stylised human skull (cranium, brow, cheekbones, maxilla, mandible, teeth) facing +Z.
// Round 5: 192 tris (was 304) - the same silhouette and teeth count with fewer sphere and
// cone segments - so the instanced field draws about a third of the old triangles.
function makeSkullGeometry(): { skull: THREE.BufferGeometry; sockets: THREE.BufferGeometry } {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(
    new THREE.SphereGeometry(0.185, 8, 4).scale(1.0, 1.02, 1.12).translate(0, 0.09, -0.03)
  );
  parts.push(new THREE.BoxGeometry(0.27, 0.05, 0.09).translate(0, 0.052, 0.125));
  for (const s of [-1, 1]) {
    parts.push(new THREE.BoxGeometry(0.055, 0.055, 0.14).translate(s * 0.108, -0.012, 0.075));
    parts.push(new THREE.BoxGeometry(0.045, 0.12, 0.06).translate(s * 0.118, -0.1, 0.03));
  }
  parts.push(new THREE.BoxGeometry(0.15, 0.11, 0.11).translate(0, -0.075, 0.115));
  for (let i = -2; i <= 2; i++) {
    parts.push(
      new THREE.ConeGeometry(0.021, 0.07, 3).rotateX(Math.PI).translate(i * 0.033, -0.158, 0.15)
    );
  }
  parts.push(new THREE.BoxGeometry(0.19, 0.085, 0.12).translate(0, -0.235, 0.06));
  for (let i = -2; i <= 2; i++) {
    parts.push(new THREE.ConeGeometry(0.018, 0.055, 3).translate(i * 0.03, -0.185, 0.132));
  }
  const skull = mergeParts(parts);
  const sock: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    sock.push(
      new THREE.SphereGeometry(0.068, 6, 3).scale(1.05, 0.95, 0.6).translate(s * 0.084, 0.014, 0.15)
    );
  }
  sock.push(new THREE.ConeGeometry(0.034, 0.085, 3).rotateX(Math.PI).translate(0, -0.07, 0.172));
  return { skull, sockets: mergeParts(sock) };
}

// Long bone with knuckled ends, lying along its local X axis (32 tris, was 208): a 4-sided
// shaft and two faceted end knobs, which read the same at water level.
function makeBoneGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(new THREE.CylinderGeometry(0.03, 0.036, 0.44, 4).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    parts.push(
      new THREE.SphereGeometry(0.056, 4, 2).scale(1.25, 0.95, 1.0).translate(s * 0.225, 0, 0)
    );
  }
  return mergeParts(parts);
}

function makeShrine(): { group: THREE.Group; glowParts: THREE.Mesh[] } {
  const g = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x160a10 });
  const darker = new THREE.MeshBasicMaterial({ color: 0x0a0508 });
  const crimson = new THREE.MeshBasicMaterial({ color: 0x8f0d24 });
  const bone = new THREE.MeshBasicMaterial({ color: 0xd9cdbf });
  const boneShade = new THREE.MeshBasicMaterial({ color: 0x8f8378 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  const glowParts: THREE.Mesh[] = [];

  // Round 5: every static shrine part is baked into one merged mesh per material: 6 merged
  // meshes instead of 47 separate ones. Only the two eye-glow sprites and the halo stay separate.
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _s = new THREE.Vector3();
  const _e = new THREE.Euler();
  const _m = new THREE.Matrix4();
  const add = (
    mat: THREE.Material,
    geo: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ) => {
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    geo.applyMatrix4(_m);
    let list = parts.get(mat);
    if (!list) {
      list = [];
      parts.set(mat, list);
    }
    list.push(geo);
  };

  // platform
  add(dark, new THREE.BoxGeometry(11, 1.2, 7), 0, 0.6, 0);
  add(darker, new THREE.BoxGeometry(5, 0.6, 1.6), 0, 0.3, 4.1);

  // pillars
  for (const [px, pz, ph] of [
    [-4.6, 2.6, 6.2],
    [4.6, 2.6, 6.2],
    [-4.6, -2.4, 7.4],
    [4.6, -2.4, 7.4],
    [-2.4, 2.9, 5.6],
    [2.4, 2.9, 5.6],
  ]) {
    add(crimson, new THREE.CylinderGeometry(0.34, 0.42, ph, 8), px, 1.2 + ph / 2, pz);
  }

  // tiered pagoda-style roof (three shrinking curved-ish slabs)
  const roofTiers: [number, number, number, number][] = [
    [12.4, 0.7, 7.6, 6.9],
    [8.6, 0.65, 5.8, 8.6],
    [5.4, 0.6, 4.2, 10.1],
  ];
  for (const [rw, rh, rd, ry] of roofTiers) {
    add(darker, new THREE.BoxGeometry(rw, rh, rd), 0, ry, -0.2);
    add(crimson, new THREE.BoxGeometry(rw * 0.94, 0.14, rd * 0.94), 0, ry - rh / 2 - 0.07, -0.2);
    // upturned eave tips
    for (const s of [-1, 1]) {
      add(
        darker,
        new THREE.BoxGeometry(1.5, 0.22, 1.0),
        s * (rw / 2 + 0.5),
        ry + 0.22,
        0.9,
        0,
        0,
        s * 0.42
      );
      add(
        darker,
        new THREE.BoxGeometry(1.5, 0.22, 1.0),
        s * (rw / 2 + 0.5),
        ry + 0.22,
        -1.3,
        0,
        0,
        s * 0.42
      );
    }
  }
  // spire
  add(crimson, new THREE.CylinderGeometry(0.12, 0.3, 2.6, 6), 0, 12.2, -0.2);

  // giant horned skull facade (skull group sits at 0, 3.9, 2.55)
  const skx = 0;
  const sky = 3.9;
  const skz = 2.55;
  add(bone, new THREE.SphereGeometry(2.35, 18, 14), skx, sky, skz, 0, 0, 0, 1, 1.05, 0.82);
  add(bone, new THREE.BoxGeometry(4.6, 0.7, 1.2), skx, sky + 0.55, skz + 1.55, 0.18, 0, 0);
  add(boneShade, new THREE.BoxGeometry(2.7, 1.25, 1.6), skx, sky - 1.85, skz + 0.9);
  // teeth
  for (let i = -4; i <= 4; i++) {
    add(
      bone,
      new THREE.ConeGeometry(0.17, 0.62, 4),
      skx + i * 0.3,
      sky - 1.12 + (i % 2) * 0.04,
      skz + 1.62 + (i % 2) * 0.05,
      Math.PI,
      0,
      0
    );
    add(boneShade, new THREE.ConeGeometry(0.16, 0.46, 4), skx + i * 0.3, sky - 1.42, skz + 1.66);
  }
  // eye sockets + burning pupils
  const glowTex = makeGlowTexture('rgba(255,240,220,1)', 'rgba(255,80,60,0.5)');
  for (const s of [-1, 1]) {
    add(
      darker,
      new THREE.SphereGeometry(0.62, 12, 10),
      skx + s * 0.95,
      sky + 0.22,
      skz + 1.82,
      0,
      0,
      0,
      1.05,
      0.8,
      0.55
    );
    add(pupilMat, new THREE.SphereGeometry(0.21, 10, 8), skx + s * 0.95, sky + 0.22, skz + 2.12);
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff4a30,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.9,
      })
    );
    spr.position.set(skx + s * 0.95, sky + 0.22, skz + 2.2);
    spr.scale.set(1.7, 1.7, 1);
    g.add(spr);
  }
  // nose hollow
  add(darker, new THREE.ConeGeometry(0.36, 0.66, 3), skx, sky - 0.42, skz + 2.16, Math.PI, 0, 0);
  // horns
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      add(
        crimson,
        new THREE.ConeGeometry(0.42 - k * 0.08, 1.5, 6),
        skx + s * (2.0 + k * 0.35),
        sky + 1.9 + k * 0.72,
        skz + 0.2 - k * 0.1,
        0,
        0,
        s * (-0.5 - k * 0.22)
      );
    }
  }
  // bake one merged mesh per material
  for (const [mat, list] of parts) {
    const mesh = new THREE.Mesh(mergeParts(list), mat);
    mesh.frustumCulled = false;
    g.add(mesh);
    if (mat === pupilMat) glowParts.push(mesh);
  }

  // crimson halo behind the shrine
  const haloTex = makeGlowTexture('rgba(255,70,50,0.85)', 'rgba(160,10,30,0.45)');
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xff3b2a,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.75,
    })
  );
  halo.position.set(0, 5.5, -2.2);
  halo.scale.set(26, 20, 1);
  g.add(halo);
  g.userData.halo = halo;
  return { group: g, glowParts };
}

export interface Domain {
  update(T: number, time: number, dk: number): void;
}

export function createDomain(group: THREE.Group): Domain {
  // ---- Malevolent Shrine
  const shrine = makeShrine();
  shrine.group.position.set(EVENTS.shrinePos[0], EVENTS.shrinePos[1], EVENTS.shrinePos[2]);
  shrine.group.visible = false;
  group.add(shrine.group);
  // domain ground seal (dark crimson energy pool + ring)
  const sealTex = canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(70,4,14,0.85)');
    g.addColorStop(0.55, 'rgba(40,2,10,0.6)');
    g.addColorStop(0.8, 'rgba(120,10,26,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,60,60,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  });
  const sealMat = new THREE.MeshBasicMaterial({
    map: sealTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0,
  });
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), sealMat);
  seal.rotation.x = -Math.PI / 2;
  seal.position.set(-5.4, 0.05, -0.6);
  group.add(seal);

  // ---- Gojo's barrier (hex shield tint): holds during the domain barrage (23.04 - 24.5)
  const barrierMat = new THREE.MeshBasicMaterial({
    color: 0x49a6ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const barrier = new THREE.Mesh(new THREE.CircleGeometry(1.25, 6), barrierMat);
  barrier.rotation.y = Math.PI / 2;
  barrier.position.set(0.86, 1.28, 0.56);
  group.add(barrier);
  const barrierRingMat = new THREE.MeshBasicMaterial({
    color: 0xbfe6ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const barrierRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.32, 24), barrierRingMat);
  barrierRing.rotation.y = Math.PI / 2;
  barrierRing.position.set(0.84, 1.28, 0.56);
  group.add(barrierRing);

  // ---- Domain interior: rib-arch tunnel, skull + bone field, blood water, red sun, mist
  const interior = new THREE.Group();
  interior.visible = false;
  group.add(interior);
  const boneMat = new THREE.MeshBasicMaterial({ color: 0x94796c });
  const boneDark = new THREE.MeshBasicMaterial({ color: 0x5e4a44 });
  const ribSeed = (() => {
    let s = 987654321;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();
  let tunnel: THREE.Group | null = null;
  {
    // rib tunnel: P0 (behind the dolly start) → P1 (overlooking the bone field and shrine)
    const p0 = new THREE.Vector3(1.8, 0, 9.0);
    const p1 = new THREE.Vector3(-2.6, 0, 4.4);
    const dir = p1.clone().sub(p0);
    const len = dir.length();
    dir.normalize();
    tunnel = new THREE.Group();
    tunnel.position.copy(p0);
    tunnel.rotation.y = Math.atan2(dir.x, dir.z);
    const archSegs = 9;
    const archCount = 5;
    const ribsMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.2, 1, 6),
      boneMat,
      archSegs * archCount
    );
    ribsMesh.frustumCulled = false;
    const spikesMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.02, 0.21, 1.4, 5),
      boneDark,
      archCount * 2
    );
    spikesMesh.frustumCulled = false;
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const archZ = (a: number) => 0.9 + (a * 3.4) / (archCount - 1);
    const archH = (a: number) => 4.25 + (a % 2) * 0.4;
    let idx = 0;
    for (let a = 0; a < archCount; a++) {
      const z = archZ(a);
      const ah = archH(a);
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= archSegs; s++) {
        const th = (s / archSegs) * Math.PI;
        pts.push(new THREE.Vector3(-Math.cos(th) * 2.2, Math.sin(th) * ah + 0.12, z));
      }
      for (let s = 0; s < archSegs; s++) {
        const pA = pts[s];
        const pB = pts[s + 1];
        const mid = pA.clone().add(pB).multiplyScalar(0.5);
        const seg = pB.clone().sub(pA);
        const L = seg.length();
        q.setFromUnitVectors(up, seg.clone().normalize());
        m4.compose(mid, q, new THREE.Vector3(1, L * 1.04, 1));
        ribsMesh.setMatrixAt(idx++, m4);
      }
      for (let sgn = -1; sgn <= 1; sgn += 2) {
        q.setFromUnitVectors(up, new THREE.Vector3(sgn * 0.85, 0.55, 0).normalize());
        m4.compose(new THREE.Vector3(sgn * 2.2, ah * 0.74, z), q, new THREE.Vector3(1, 1.1, 1));
        spikesMesh.setMatrixAt(a * 2 + (sgn < 0 ? 0 : 1), m4);
      }
    }
    ribsMesh.instanceMatrix.needsUpdate = true;
    spikesMesh.instanceMatrix.needsUpdate = true;
    tunnel.add(ribsMesh, spikesMesh);
    interior.add(tunnel);
  }
  const riseSkulls: THREE.Object3D[] = [];
  {
    // skull field + long bones: instanced, toon-shaded, inked, varied in size and tilt.
    // Five instanced draws cover the whole field (skull, sockets, skull ink, bone, bone ink).
    const ramp = makeToonRamp();
    const skullToon = new THREE.MeshToonMaterial({
      color: 0xcdb8a4,
      gradientMap: ramp,
      emissive: 0x1c0607,
    });
    const boneToon = new THREE.MeshToonMaterial({
      color: 0xc0a892,
      gradientMap: ramp,
      emissive: 0x160607,
    });
    const sockMat = new THREE.MeshBasicMaterial({ color: 0x120406 });
    const skullInk = makeInkOutlineMat(0.013, 0x140609);
    const boneInk = makeInkOutlineMat(0.009, 0x140609);
    const { skull: skullGeo, sockets: sockGeo } = makeSkullGeometry();
    const boneGeo = makeBoneGeometry();
    const N = 31;
    const skullMesh = new THREE.InstancedMesh(skullGeo, skullToon, N);
    const sockMesh = new THREE.InstancedMesh(sockGeo, sockMat, N);
    const skullInkMesh = new THREE.InstancedMesh(skullGeo, skullInk, N);
    skullMesh.frustumCulled = sockMesh.frustumCulled = skullInkMesh.frustumCulled = false;
    skullInkMesh.renderOrder = -1;
    const d = new THREE.Object3D();
    const placeSkull = (
      i: number,
      x: number,
      z: number,
      sc: number,
      yaw: number,
      tiltX: number,
      tiltZ: number
    ) => {
      const y = (0.19 + Math.abs(Math.sin(tiltZ)) * 0.12) * sc + 0.03;
      d.position.set(x, y, z);
      d.rotation.set(tiltX, yaw, tiltZ, 'YXZ');
      d.scale.set(sc, sc * (0.92 + ribSeed() * 0.16), sc * (0.86 + ribSeed() * 0.24));
      d.updateMatrix();
      skullMesh.setMatrixAt(i, d.matrix);
      sockMesh.setMatrixAt(i, d.matrix);
      skullInkMesh.setMatrixAt(i, d.matrix);
    };
    // hero skulls: a legible row on the right foreground bank facing the tunnel dolly and two
    // on the far-left bank; the centre stays open water so reflection, ripples and foam read
    const heroX = [-2.9, -2.0, -1.1, -0.2, 0.7, -10.1, -9.4];
    for (let i = 0; i < 7; i++) {
      const right = i < 5;
      const x = heroX[i] + (ribSeed() - 0.5) * 0.18;
      const z = (right ? 3.35 : 2.75) + ribSeed() * 0.55;
      const sc = 1.04 + ribSeed() * 0.34;
      placeSkull(
        i,
        x,
        z,
        sc,
        (ribSeed() - 0.5) * 0.9 + (right ? 0 : 0.5),
        (ribSeed() - 0.5) * 0.2,
        (ribSeed() - 0.5) * 0.45
      );
    }
    for (let i = 7; i < N; i++) {
      const x = -10.1 + ribSeed() * 10.6;
      const z = 1.5 + ribSeed() * 1.25;
      const sc = 0.6 + ribSeed() * 0.5;
      placeSkull(
        i,
        x,
        z,
        sc,
        ribSeed() * Math.PI * 2,
        (ribSeed() - 0.5) * 0.6,
        (ribSeed() - 0.5) * 1.0
      );
    }
    skullMesh.instanceMatrix.needsUpdate = true;
    sockMesh.instanceMatrix.needsUpdate = true;
    skullInkMesh.instanceMatrix.needsUpdate = true;
    interior.add(skullInkMesh, skullMesh, sockMesh);
    riseSkulls.push(skullInkMesh, skullMesh, sockMesh);

    const NB = 84;
    const bonesMesh = new THREE.InstancedMesh(boneGeo, boneToon, NB);
    const bonesInkMesh = new THREE.InstancedMesh(boneGeo, boneInk, NB);
    bonesMesh.frustumCulled = bonesInkMesh.frustumCulled = false;
    bonesInkMesh.renderOrder = -1;
    for (let i = 0; i < NB; i++) {
      const x = -10.4 + ribSeed() * 11.0;
      const z = 1.45 + ribSeed() * 2.9;
      const sc = 0.72 + ribSeed() * 0.95;
      d.position.set(x, 0.035 + ribSeed() * 0.055 + Math.abs(Math.sin(i * 4.3)) * 0.07, z);
      d.rotation.set((ribSeed() - 0.5) * 0.5, ribSeed() * Math.PI * 2, (ribSeed() - 0.5) * 0.45);
      d.scale.set(sc * (0.85 + ribSeed() * 0.35), sc, sc);
      d.updateMatrix();
      bonesMesh.setMatrixAt(i, d.matrix);
      bonesInkMesh.setMatrixAt(i, d.matrix);
    }
    bonesMesh.instanceMatrix.needsUpdate = true;
    bonesInkMesh.instanceMatrix.needsUpdate = true;
    interior.add(bonesInkMesh, bonesMesh);
  }
  // dark crimson water: depth-graded base, sun reflection strips, two scrolling ripple-line
  // layers and foam strips lapping at the shrine base. All static canvas textures; per-frame
  // work is only UV offsets and opacities.
  const waterTex = canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a060e');
    g.addColorStop(0.3, '#24050b');
    g.addColorStop(0.62, '#180409');
    g.addColorStop(1, '#070104');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // broad wave bands (value variation reads as slow swell)
    for (let i = 0; i < 22; i++) {
      const y = (i / 22) * h + (hash(i * 2.1) - 0.5) * 14;
      ctx.fillStyle = `rgba(${90 + Math.floor(hash(i) * 70)},${12 + Math.floor(hash(i + 1) * 20)},${22 + Math.floor(hash(i + 2) * 18)},${0.07 + hash(i + 3) * 0.09})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.03 + i * 1.7) * 5);
      }
      ctx.lineTo(w, y + 9);
      ctx.lineTo(0, y + 9);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const cx = hash(i * 3.7) * w;
      const cy = hash(i * 5.3 + 1) * h;
      for (let r = 0; r < 3; r++) {
        ctx.strokeStyle = `rgba(${180 + Math.floor(hash(i + r) * 60)},${40 + Math.floor(hash(i * 2 + r) * 40)},${44 + Math.floor(hash(i * 3 + r) * 30)},${0.16 - r * 0.04})`;
        ctx.lineWidth = 2.0 - r * 0.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 14 + r * 16, 6 + r * 7, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = `rgba(255,${120 + Math.floor(hash(i) * 60)},${100 + Math.floor(hash(i + 1) * 50)},${0.06 + hash(i + 2) * 0.1})`;
      ctx.lineWidth = 1.5 + hash(i + 3) * 2.4;
      const y = hash(i * 7.1) * h;
      const x0 = hash(i * 2.3) * w;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo(x0 + 24, y - 6, x0 + 30 + hash(i) * 60, y);
      ctx.stroke();
    }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(1.5, 1.15);
  const waterMat = new THREE.MeshBasicMaterial({
    map: waterTex,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  // extended toward the shrine so the water stays in the bottom of frame through the hero push-in
  const water = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 8.8), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(-7.1, 0.045, 2.3);
  water.renderOrder = 1;
  interior.add(water);

  // sun / shrine reflection strip: a broken shimmering column on the water surface
  const reflectTex = canvasTex(128, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // soft glow column underneath the streaks
    for (let i = 0; i < 26; i++) {
      const y = (i / 26) * h + 4;
      const t = y / h;
      const half = w * (0.2 + 0.16 * Math.sin(t * Math.PI)) * (0.8 + 0.2 * hash(i * 1.3));
      ctx.fillStyle = `rgba(255,110,70,${0.13 + 0.1 * (1 - t)})`;
      ctx.fillRect(w / 2 - half, y - 4, half * 2, 8);
    }
    for (let i = 0; i < 44; i++) {
      const t = hash(i * 3.7);
      const y = t * h;
      const spread = 0.18 + 0.3 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
      const half = w * spread * (0.35 + 0.65 * hash(i * 1.9));
      const cx = w * 0.5 + (hash(i * 2.3) - 0.5) * w * 0.16;
      ctx.strokeStyle = `rgba(255,${170 + Math.floor(hash(i) * 60)},${110 + Math.floor(hash(i + 2) * 60)},${0.4 + 0.55 * (1 - t) * (0.5 + 0.5 * hash(i + 4))})`;
      ctx.lineWidth = 3 + hash(i * 4.9) * 7;
      ctx.beginPath();
      ctx.moveTo(cx - half, y);
      ctx.lineTo(cx + half, y + (hash(i + 5) - 0.5) * 4);
      ctx.stroke();
    }
  });
  reflectTex.wrapS = reflectTex.wrapT = THREE.RepeatWrapping;
  const reflectMatA = new THREE.MeshBasicMaterial({
    map: reflectTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const reflectA = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.8), reflectMatA);
  reflectA.rotation.set(-Math.PI / 2, 0, 0.04);
  reflectA.position.set(-8.4, 0.056, 2.0);
  reflectA.renderOrder = 3;
  interior.add(reflectA);
  const reflectTexB = reflectTex.clone();
  reflectTexB.needsUpdate = true;
  const reflectMatB = new THREE.MeshBasicMaterial({
    map: reflectTexB,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const reflectB = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 4.0), reflectMatB);
  reflectB.rotation.set(-Math.PI / 2, 0, 0.09);
  reflectB.position.set(-10.5, 0.058, 1.75);
  reflectB.renderOrder = 3;
  interior.add(reflectB);

  // scrolling ripple-line layers (bold arcs so they read at camera distance)
  const rippleTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const cx = ((i % 3) * 0.34 + 0.14 + hash(i * 2.3) * 0.12) * w;
      const cy = (Math.floor(i / 3) * 0.33 + 0.12 + hash(i * 4.1 + 1) * 0.14) * h;
      const rx = 26 + hash(i * 1.7) * 22;
      const ry = rx * (0.34 + hash(i * 3.3) * 0.2);
      const start = hash(i * 5.9) * Math.PI * 2;
      for (let k = 0; k < 2; k++) {
        ctx.strokeStyle = `rgba(255,${168 + Math.floor(hash(i + k) * 60)},${120 + Math.floor(hash(i * 2 + k) * 60)},${k === 0 ? 0.72 : 0.42})`;
        ctx.lineWidth = k === 0 ? 5 : 3;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          rx + k * 12,
          ry + k * 6,
          0.15,
          start,
          start + Math.PI * (0.65 + 0.3 * hash(i + k))
        );
        ctx.stroke();
      }
    }
    for (let i = 0; i < 12; i++) {
      const y = hash(i * 6.7) * h;
      const x0 = hash(i * 2.9) * w;
      ctx.strokeStyle = `rgba(255,206,170,${0.24 + hash(i + 3) * 0.28})`;
      ctx.lineWidth = 3 + hash(i + 1) * 3;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + 18, y - 8, x0 + 36, y + 8, x0 + 56, y);
      ctx.stroke();
    }
  });
  rippleTex.wrapS = rippleTex.wrapT = THREE.RepeatWrapping;
  rippleTex.repeat.set(2.6, 2.0);
  const rippleMatA = new THREE.MeshBasicMaterial({
    map: rippleTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rippleA = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 8.8), rippleMatA);
  rippleA.rotation.x = -Math.PI / 2;
  rippleA.position.set(-7.1, 0.06, 2.3);
  rippleA.renderOrder = 4;
  interior.add(rippleA);
  const rippleTexB = rippleTex.clone();
  rippleTexB.needsUpdate = true;
  rippleTexB.repeat.set(4.0, 2.6);
  const rippleMatB = new THREE.MeshBasicMaterial({
    map: rippleTexB,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rippleB = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 8.8), rippleMatB);
  rippleB.rotation.x = -Math.PI / 2;
  rippleB.position.set(-7.1, 0.063, 2.3);
  rippleB.renderOrder = 4;
  interior.add(rippleB);

  // foam lapping at the shrine base (two strips, scrolling opposite ways)
  const foamTex = canvasTex(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      const x = (i / 48) * w + (hash(i * 1.7) - 0.5) * 12;
      const r = 10 + hash(i * 2.9) * 21;
      const y = h * 0.56 + (hash(i * 4.3) - 0.5) * 22;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,236,226,0.86)');
      g.addColorStop(0.55, 'rgba(255,172,152,0.42)');
      g.addColorStop(1, 'rgba(255,120,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = `rgba(255,226,216,${0.24 + hash(i * 3.1) * 0.5})`;
      const x = hash(i * 5.3) * w;
      const y = h * (0.24 + hash(i * 2.1) * 0.62);
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + hash(i + 1) * 12, 1.4 + hash(i + 2) * 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  foamTex.wrapS = THREE.RepeatWrapping;
  foamTex.wrapT = THREE.ClampToEdgeWrapping;
  const foamMatA = new THREE.MeshBasicMaterial({
    map: foamTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const foamA = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 0.8), foamMatA);
  foamA.rotation.x = -Math.PI / 2;
  foamA.position.set(EVENTS.shrinePos[0] + 0.8, 0.066, 2.1);
  foamA.renderOrder = 5;
  interior.add(foamA);
  const foamTexB = foamTex.clone();
  foamTexB.needsUpdate = true;
  foamTexB.wrapS = THREE.RepeatWrapping;
  foamTexB.repeat.set(1.75, 1);
  const foamMatB = new THREE.MeshBasicMaterial({
    map: foamTexB,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const foamB = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 0.55), foamMatB);
  foamB.rotation.x = -Math.PI / 2;
  foamB.position.set(EVENTS.shrinePos[0] + 0.5, 0.07, 2.72);
  foamB.renderOrder = 5;
  interior.add(foamB);
  // red sun disc + halo low behind the shrine
  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xff5a3a,
    fog: false,
    transparent: true,
    opacity: 0,
  });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(3.6, 30), sunMat);
  sun.position.set(-14.5, 7.0, -4.2);
  sun.lookAt(-4.4, 1.6, 4.4);
  interior.add(sun);
  const sunHaloMat = new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(255,120,80,0.85)', 'rgba(190,24,30,0.4)'),
    color: 0xff4a30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.position.set(-14.5, 7.0, -4.3);
  sunHalo.scale.set(30, 26, 1);
  interior.add(sunHalo);
  // drifting red mist banks over the water
  const mistMat = new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(230,70,60,0.5)', 'rgba(150,20,30,0.22)'),
    color: 0xc4122c,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  });
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(mistMat);
    const bx = -11 + hash(i * 3.1) * 8.5;
    sp.position.set(bx, 0.5 + hash(i * 4.7) * 1.1, 0.2 + hash(i * 6.3 + 1) * 4.8);
    const sc = 4.5 + hash(i * 2.2) * 4.5;
    sp.scale.set(sc * 1.6, sc * 0.6, 1);
    sp.userData.baseX = bx;
    sp.userData.phase = hash(i * 9.1) * 6.28;
    mists.push(sp);
    interior.add(sp);
  }
  // crimson haze wall that hides the night street while the camera is inside the domain
  const backdropTex = canvasTex(512, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a060d');
    g.addColorStop(0.28, '#7c1019');
    g.addColorStop(0.52, '#c0281d');
    g.addColorStop(0.66, '#6a0b14');
    g.addColorStop(1, '#1c0307');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const y = hash(i * 2.9) * h * 0.72;
      const bw = 60 + hash(i * 1.7) * 190;
      const bx0 = hash(i * 4.3) * (w + 80) - 80;
      const bh = 5 + hash(i * 3.7) * 16;
      const grd = ctx.createLinearGradient(0, y - bh, 0, y + bh);
      grd.addColorStop(0, 'rgba(20,2,6,0)');
      grd.addColorStop(
        0.5,
        `rgba(${hash(i) > 0.5 ? '255,120,70' : '30,3,8'},${0.1 + hash(i + 2) * 0.16})`
      );
      grd.addColorStop(1, 'rgba(20,2,6,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.ellipse(bx0 + bw / 2, y, bw, bh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const backdropMat = new THREE.MeshBasicMaterial({
    map: backdropTex,
    fog: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), backdropMat);
  backdrop.position.set(-8, 12, -7.6);
  backdrop.lookAt(-1.6, 1.6, 5.2);
  interior.add(backdrop);

  // Round 6: named interior children for the reveal / barrier slices, so a later
  // reorder of interior.add() calls cannot hide the wrong mesh.
  const revealKids = new Set<THREE.Object3D>([sun]);
  const barrierKids = new Set<THREE.Object3D>([water, rippleA, rippleB, backdrop]);
  // Round 7: after the barrier ends (Gojo's rise, 24.46 - 26.3) the camera only sees the water,
  // both ripples, the sun halo, the backdrop and (from EVENTS.skullRiseStart on, 24.9)
  // the three skull instanced meshes; bones, reflections, foam, sun disc and mist contribute no
  // pixels there (checked child by child at 24.461 - 26.25). Before the skulls appear the early
  // set hides them too, which keeps every rise frame under 90 calls with 0.000% pixel diff.
  const riseEarlyKids = new Set<THREE.Object3D>([water, rippleA, rippleB, sunHalo, backdrop]);
  const riseKids = new Set<THREE.Object3D>([
    ...riseSkulls,
    water,
    rippleA,
    rippleB,
    sunHalo,
    backdrop,
  ]);

  // ------------------------------------------------------------------ update
  function update(T: number, time: number, dk: number) {
    // shrine rise / shatter
    const rise = smooth(EVENTS.shrineRise[0], EVENTS.shrineRise[1], T);
    const shatter = smooth(EVENTS.shrineShatter[0], EVENTS.shrineShatter[1], T);
    const shrineVisible = T > EVENTS.domainCast && T < EVENTS.shrineEnd;
    shrine.group.visible = shrineVisible;
    if (shrineVisible) {
      const riseEase = 1 - Math.pow(1 - rise, 3);
      const y = -14 + 14.15 * riseEase + Math.sin(time * 0.8) * 0.08 * rise;
      shrine.group.position.y = y - shatter * 2.4;
      shrine.group.scale.setScalar(1 - shatter * 0.55);
      shrine.group.rotation.y = (1 - rise) * 0.5 + shatter * 0.35;
      shrine.group.rotation.z =
        Math.sin(time * 16) * 0.03 * shatter + Math.sin(time * 1.1) * 0.012 * rise;
      const halo = shrine.group.userData.halo as THREE.Sprite;
      halo.material.opacity = 0.72 * rise * (1 - shatter);
      for (const g of shrine.glowParts) {
        const m = g.material as THREE.MeshBasicMaterial;
        m.color.setRGB(1, 0.23 + 0.18 * Math.sin(time * 9), 0.16);
      }
    }
    // domain interior: rib tunnel, skull field, blood water, red sun, mist
    // hard cut back to the street: the interior never lingers in the street shots
    const interiorVisible = T > EVENTS.domainCast && T < EVENTS.interiorEnd;
    interior.visible = interiorVisible;
    // Round 5: the rib tunnel only reads during the tunnel dolly; cut it once shot 30
    // looks at the shrine (EVENTS.domainTunnelEnd), it is behind the camera from there on.
    // Round 6: it also only reads from the cut (EVENTS.domainCut) on, not in the street reveal.
    if (tunnel) tunnel.visible = T > EVENTS.domainCut && T < EVENTS.domainTunnelEnd;
    // Round 6/7: sub-visibility inside the interior. In the street reveal only the sun disc
    // peeks past the shrine; in the barrier shots only the water base, two ripple layers and
    // the red backdrop show; after the barrier only the water/ripples, the sun halo, the
    // backdrop and (from EVENTS.skullRiseStart on) the skulls show (pixel-diff checked per
    // child at 20.3, 23.4, 24.461 - 26.25). The rest is hidden there, which saves about 20 draws
    // in the reveal, 13 in the barrier shots and 15 during Gojo's rise with no visible change.
    // Both shot boundaries are inclusive in camera.ts: at exactly 23.2 the hero shot (t1 = 23.2)
    // still wins, so the full interior stays on; at exactly 24.46 the barrier shot (t1 = 24.46)
    // is still active, so the barrier slice stays on.
    const revealStage = T <= EVENTS.domainCut;
    const barrierStage = T > EVENTS.domainStreetHide[1] && T <= EVENTS.shots.barrierEnd;
    const riseEarlyStage = T > EVENTS.shots.barrierEnd && T < EVENTS.skullRiseStart;
    const riseStage = T >= EVENTS.skullRiseStart && T < EVENTS.interiorEnd;
    if (interiorVisible && (revealStage || barrierStage || riseEarlyStage || riseStage)) {
      let show = riseKids;
      if (revealStage) show = revealKids;
      else if (barrierStage) show = barrierKids;
      else if (riseEarlyStage) show = riseEarlyKids;
      for (let i = 0; i < interior.children.length; i++) {
        const c = interior.children[i];
        if (c === tunnel) continue;
        c.visible = show.has(c);
      }
    } else if (interiorVisible) {
      // Never override the tunnel here: its visibility is timing-driven above.
      for (let i = 0; i < interior.children.length; i++) {
        if (interior.children[i] !== tunnel) interior.children[i].visible = true;
      }
    }
    if (interiorVisible) {
      const iRise = 1 - Math.pow(1 - smooth(EVENTS.interiorRise[0], EVENTS.interiorRise[1], T), 3);
      const iSink = smooth(EVENTS.interiorSink[0], EVENTS.interiorSink[1], T);
      interior.position.y = -6 + 6 * iRise - 3.2 * iSink;
      const iIn = Math.min(1, smooth(EVENTS.interiorIn[0], EVENTS.interiorIn[1], T));
      const iOut = 1 - iSink;
      const wet = iIn * iOut;
      waterMat.opacity = 0.94 * wet;
      waterTex.offset.set(T * 0.05, T * 0.032 + Math.sin(T * 0.7) * 0.02);
      // moving ripple lines (two layers scrolling across each other)
      rippleTex.offset.set(T * 0.042, T * 0.13 + Math.sin(T * 0.6) * 0.015);
      rippleTexB.offset.set(-T * 0.05, T * 0.19 + Math.cos(T * 0.5) * 0.02);
      rippleMatA.opacity = 0.8 * wet * (0.82 + 0.18 * Math.sin(T * 1.3));
      rippleMatB.opacity = 0.52 * wet * (0.78 + 0.22 * Math.sin(T * 1.7 + 1.0));
      // reflection strips: broken column of sun/shrine light shimmering toward the camera
      reflectTex.offset.set(Math.sin(T * 1.1) * 0.02, T * 0.24);
      reflectTexB.offset.set(Math.cos(T * 0.9) * 0.03, T * 0.31 + 0.2);
      reflectMatA.opacity = 1.0 * wet * (0.85 + 0.15 * Math.sin(T * 2.6));
      reflectMatB.opacity = 0.62 * wet * (0.8 + 0.2 * Math.sin(T * 3.1 + 1.4));
      reflectA.scale.x = 1 + 0.1 * Math.sin(T * 1.9);
      reflectB.scale.x = 1 + 0.14 * Math.sin(T * 2.3 + 0.7);
      // foam lapping at the shrine base
      foamTex.offset.x = T * 0.032;
      foamTexB.offset.x = -T * 0.052 + 0.3;
      foamMatA.opacity = 0.96 * wet * (0.78 + 0.22 * Math.sin(T * 1.6));
      foamMatB.opacity = 0.72 * wet * (0.7 + 0.3 * Math.sin(T * 2.2 + 1.1));
      foamA.position.z = 2.1 + 0.05 * Math.sin(T * 1.6 + 0.4);
      foamA.scale.y = 1 + 0.16 * Math.sin(T * 1.6 + 0.4);
      foamB.position.z = 2.72 + 0.07 * Math.sin(T * 2.2);
      foamB.scale.y = 1 + 0.2 * Math.sin(T * 2.2 + 0.9);
      sunMat.opacity = 0.92 * iIn * iOut;
      sunHaloMat.opacity = 0.62 * iIn * iOut;
      mistMat.opacity = 0.3 * iIn * iOut * (0.75 + 0.25 * Math.sin(T * 0.9));
      backdropMat.opacity = 0.96 * iIn * iOut;
      for (let i = 0; i < mists.length; i++) {
        const sp = mists[i];
        sp.position.x =
          (sp.userData.baseX as number) + Math.sin(T * 0.45 + (sp.userData.phase as number)) * 0.9;
      }
    }

    sealMat.opacity = 0.95 * dk;
    seal.rotation.z = time * 0.12;

    // barrier: on/off windows and every block pulse come from the shared EVENTS table
    const bo =
      smooth(EVENTS.barrierOn[0], EVENTS.barrierOn[1], T) *
      (1 - smooth(EVENTS.barrierOff[0], EVENTS.barrierOff[1], T));
    let hitPulse = 0;
    for (const ht of EVENTS.barrierHits) {
      const k = T - ht;
      if (k >= 0 && k < 0.22) hitPulse = Math.max(hitPulse, Math.exp(-k * 14));
    }
    const bDrop = smooth(EVENTS.barrierOff[0], EVENTS.barrierOff[1], T);
    barrierMat.opacity = Math.min(1, (0.28 + 0.3 * hitPulse) * bo);
    barrierRingMat.opacity = Math.min(1, (0.75 + 0.25 * hitPulse) * bo);
    barrier.visible = barrierRing.visible = bo > 0.01;
    barrier.scale.setScalar(0.9 + 0.12 * hitPulse + 0.2 * bDrop);
    barrierRing.scale.setScalar(0.95 + 0.18 * hitPulse + 0.35 * bDrop);
  }

  return { update };
}
