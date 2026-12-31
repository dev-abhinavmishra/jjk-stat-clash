// Debris module for the arena: ambient haze motes and the dynamic thrown chunks.
import * as THREE from 'three';
import { CHUNKS } from '../fxEvents';
import { hash } from './street';

export interface Debris {
  update(T: number, time: number, dk: number): void;
  extraTextures: THREE.Texture[];
}

export function createDebris(group: THREE.Group): Debris {
  // dynamic thrown chunks use the same unit-box look as the static debris
  const chunkGeo = new THREE.BoxGeometry(1, 1, 1);
  const chunkMat = new THREE.MeshBasicMaterial({ color: 0x2c2b38 });
  // scratch transform reused by the chunk update every frame
  const dummy = new THREE.Object3D();

  // ---- dust particles floating in the air (ambient haze motes)
  const moteGeo = new THREE.BufferGeometry();
  const MOTE_N = 110;
  const motePos = new Float32Array(MOTE_N * 3);
  const moteSeed = new Float32Array(MOTE_N);
  for (let i = 0; i < MOTE_N; i++) {
    motePos[i * 3] = -16 + hash(i * 1.3) * 32;
    motePos[i * 3 + 1] = 0.3 + hash(i * 2.7) * 6.5;
    motePos[i * 3 + 2] = -7 + hash(i * 4.1) * 9;
    moteSeed[i] = hash(i * 6.3) * 10;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xbdb4e6,
    size: 0.09,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  // dynamic thrown chunks (instanced, reused from CHUNKS table)
  const dynN = 64;
  const dynDebris = new THREE.InstancedMesh(chunkGeo, chunkMat, dynN);
  dynDebris.frustumCulled = false;
  group.add(dynDebris);

  // ------------------------------------------------------------------ update
  function update(T: number, time: number, dk: number) {
    // floating motes
    const mp = moteGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < MOTE_N; i++) {
      const sd = moteSeed[i];
      mp.setY(i, 0.3 + ((hash(i * 2.7) * 6.5 + time * (0.1 + (i % 5) * 0.03)) % 6.8));
      mp.setX(i, -16 + ((((hash(i * 1.3) * 32 + time * 0.22 * Math.sin(sd)) % 32) + 32) % 32));
    }
    mp.needsUpdate = true;
    moteMat.color.setRGB(0.74 - 0.6 * dk, 0.7 - 0.55 * dk, 0.9 - 0.62 * dk);
    moteMat.opacity = 0.5 + 0.2 * dk;

    // dynamic debris chunks
    let di = 0;
    for (const c of CHUNKS) {
      if (di >= dynN) break;
      const k = T - c.t;
      if (k < 0 || k > c.life) continue;
      const u = k;
      const y = c.pos[1] + c.vel[1] * u - 0.5 * 12.5 * u * u * 0.5;
      if (y < 0.05) continue;
      dummy.position.set(c.pos[0] + c.vel[0] * u, y, c.pos[2] + c.vel[2] * u);
      dummy.rotation.set(c.spin * u, c.spin * 0.7 * u, c.spin * 0.4 * u);
      const sc = c.size * (1 - Math.max(0, (u - c.life * 0.8) / (c.life * 0.2)));
      dummy.scale.setScalar(Math.max(0.001, sc));
      dummy.updateMatrix();
      dynDebris.setMatrixAt(di++, dummy.matrix);
    }
    for (let i = di; i < dynN; i++) {
      dummy.position.set(0, -50, 0);
      dummy.scale.setScalar(0.001);
      dummy.updateMatrix();
      dynDebris.setMatrixAt(i, dummy.matrix);
    }
    dynDebris.instanceMatrix.needsUpdate = true;
  }

  return { update, extraTextures: [] };
}
