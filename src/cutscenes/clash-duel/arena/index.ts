// Arena entry: composes the street, Domain and debris modules, owns mood grading,
// the pooled ground light and disposal.
import * as THREE from 'three';
import { EVENTS } from '../timeline';
import { smooth, createStreet } from './street';
import { createDomain } from './domain';
import { createDebris } from './debris';

export interface Arena {
  group: THREE.Group;
  update(T: number, time: number): void;
  dispose(): void;
  mood: { domain: number; red: number; purple: number };
}

export function createArena(): Arena {
  const group = new THREE.Group();
  const street = createStreet(group);
  const domain = createDomain(group);
  const debris = createDebris(group);

  // glow sprite for red / purple pooled light on the street
  const lightPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lightPool = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), lightPoolMat);
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(-2.5, 0.04, -0.3);
  group.add(lightPool);

  const mood = { domain: 0, red: 0, purple: 0 };
  const extraTextures = [...street.extraTextures, ...domain.extraTextures, ...debris.extraTextures];

  // ------------------------------------------------------------------ update
  function update(T: number, time: number) {
    // domain grade (0..1): rises, holds, falls; the street hides while inside the Domain
    const dk = Math.min(
      smooth(EVENTS.domainGrade[0], EVENTS.domainGrade[1], T),
      1 - smooth(EVENTS.domainGradeOut[0], EVENTS.domainGradeOut[1], T)
    );
    street.update(T, time, dk);
    domain.update(T, time, dk);
    debris.update(T, time, dk);
    // pooled ground light: domain glow, Red blast, Purple burst, final Blue blow
    const rg = EVENTS.redGlow;
    const pg = EVENTS.purpleGlow;
    const bf = EVENTS.blueFinal;
    const red = smooth(rg[0], rg[1], T) * (1 - smooth(rg[2], rg[3], T));
    const purple = Math.min(smooth(pg[0], pg[1], T), 1 - smooth(pg[2], pg[3], T));
    const blueFin = Math.min(smooth(bf[0], bf[1], T), 1 - smooth(bf[2], bf[3], T));
    if (dk > 0.01) {
      lightPoolMat.color.setRGB(1, 0.1, 0.12);
      lightPoolMat.opacity = 0.16 * dk;
      lightPool.position.set(-5.4, 0.04, -0.8);
    } else if (purple > 0.001) {
      lightPoolMat.color.setRGB(0.62, 0.24, 1.0);
      lightPoolMat.opacity = 0.4 * purple;
      lightPool.position.set(-2.4, 0.04, -0.4);
    } else if (blueFin > 0.001) {
      lightPoolMat.color.setRGB(0.35, 0.62, 1.0);
      lightPoolMat.opacity = 0.42 * blueFin;
      lightPool.position.set(-5.0, 0.04, -0.1);
    } else if (red > 0.001) {
      lightPoolMat.color.setRGB(1, 0.18, 0.12);
      lightPoolMat.opacity = 0.34 * red;
      lightPool.position.set(-1.8, 0.04, -0.2);
    } else {
      lightPoolMat.opacity = 0;
    }
    mood.domain = dk;
    const rm = EVENTS.redMood;
    const pm = EVENTS.purpleMood;
    mood.red = smooth(rm[0], rm[1], T) * (1 - smooth(rm[2], rm[3], T));
    mood.purple = Math.min(smooth(pm[0], pm[1], T), 1 - smooth(pm[2], pm[3], T));
  }

  return {
    group,
    update,
    mood,
    dispose() {
      const texKeys = ['map', 'alphaMap', 'emissiveMap', 'gradientMap'] as const;
      const texDone = new Set<THREE.Texture>();
      const freeTex = (x: unknown) => {
        const tx = x as THREE.Texture | null | undefined;
        if (tx && tx.isTexture && !texDone.has(tx)) {
          texDone.add(tx);
          tx.dispose();
        }
      };
      group.traverse((o) => {
        const anyO = o as THREE.Mesh;
        if (anyO.geometry) anyO.geometry.dispose?.();
        const m = anyO.material as THREE.Material | THREE.Material[] | undefined;
        const mats = Array.isArray(m) ? m : m ? [m] : [];
        for (const x of mats) {
          for (const k of texKeys) freeTex((x as unknown as Record<string, unknown>)[k]);
          x.dispose();
        }
      });
      for (const t of extraTextures) freeTex(t);
    },
  };
}
