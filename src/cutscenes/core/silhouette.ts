import * as THREE from 'three';
import { getSoftGlowTexture } from './fx';

/**
 * Generic dark rim-lit fighter silhouette used whenever a cutscene names a
 * character that has no authored model yet. Never borrows another character's
 * GLB, so the cast on screen always matches the name in the type.
 */
export function buildSilhouette(accent: string, height = 1.9): THREE.Group {
  const root = new THREE.Group();
  root.name = 'cutscene-silhouette';

  const body = new THREE.MeshStandardMaterial({
    color: '#0a0c16',
    roughness: 0.95,
    metalness: 0,
    emissive: new THREE.Color(accent),
    emissiveIntensity: 0.06,
  });
  const rim = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });

  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z = 0,
    scale?: [number, number, number]
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (scale) mesh.scale.set(...scale);
    root.add(mesh);
    return mesh;
  };

  // Legs
  add(new THREE.CylinderGeometry(0.105, 0.13, 0.86, 10), body, -0.14, 0.45);
  add(new THREE.CylinderGeometry(0.105, 0.13, 0.86, 10), body, 0.14, 0.45);
  // Hips + torso (broad shoulders, tapered waist)
  add(new THREE.CylinderGeometry(0.24, 0.19, 0.68, 12), body, 0, 1.15, 0, [1, 1, 0.68]);
  add(new THREE.CylinderGeometry(0.31, 0.25, 0.24, 12), body, 0, 1.46, 0, [1, 1, 0.64]);
  // Arms
  const armL = add(new THREE.CylinderGeometry(0.075, 0.06, 0.78, 8), body, -0.38, 1.2, 0);
  armL.rotation.z = 0.12;
  armL.rotation.x = -0.22;
  const armR = add(new THREE.CylinderGeometry(0.075, 0.06, 0.78, 8), body, 0.38, 1.2, 0);
  armR.rotation.z = -0.12;
  armR.rotation.x = -0.22;
  // Neck + head
  add(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 8), body, 0, 1.6);
  add(new THREE.SphereGeometry(0.17, 14, 12), body, 0, 1.76);

  // Soft accent rim glow behind the silhouette (keeps it readable on night stages)
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.6),
    new THREE.MeshBasicMaterial({
      map: getSoftGlowTexture(),
      color: accent,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
  );
  glow.position.set(0, 1.05, -0.4);
  root.add(glow);

  // Subtle accent rim highlight along the shoulders
  const rimLine = add(
    new THREE.CapsuleGeometry(0.055, 0.56, 4, 8),
    rim,
    0,
    1.52,
    -0.02,
    [1, 0.55, 1]
  );
  rimLine.rotation.z = Math.PI / 2;

  if (height !== 1.9) root.scale.setScalar(height / 1.9);
  return root;
}
