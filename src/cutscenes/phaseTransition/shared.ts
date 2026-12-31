import * as THREE from 'three';
import type { GlbActor } from '../core/glb';

export type { PhasePreset } from './presets';

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const KANJI_FONT =
  "900 {size}px 'Noto Serif JP', 'Yu Mincho', 'Hiragino Mincho ProN', serif";

/** Shared camera grammar for all three phase openings, impacts and holds. */
export const PHASE_CAMERA = {
  openFov: 41,
  openRoll: -0.035,
  impactFov: 29,
  impactShake: 0.24,
  holdFov: 36,
} as const;

export function canvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function fitKanji(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number
) {
  ctx.font = KANJI_FONT.replace('{size}', String(size));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function pulse(t: number, at: number, dur: number): number {
  if (t < at || t > at + dur) return 0;
  return 1 - (t - at) / dur;
}

export function disposeActor(actor: GlbActor | null | undefined) {
  actor?.dispose();
}

/**
 * Shared camera epilogue for the three phase scenes: narrow-screen pull-back,
 * organic handheld shake and roll, then apply to the camera. `pullK` keeps the
 * per-scene framing the scenes were tuned with.
 */
export function applyCameraEpilogue(
  camera: THREE.PerspectiveCamera,
  camPos: THREE.Vector3,
  camTarget: THREE.Vector3,
  fov: number,
  shake: number,
  roll: number,
  t: number,
  pullK = 0.66
): void {
  const aspect = camera.aspect || 1;
  if (aspect < 1.35) {
    const pull = 1 + (1.35 - aspect) * pullK;
    camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
  }
  const pt = t * 47;
  const sx = (Math.sin(pt * 1.9) + Math.sin(pt * 3.3 + 1.7)) * 0.5 * shake;
  const sy = (Math.sin(pt * 2.3 + 0.6) + Math.sin(pt * 4.1 + 2.1)) * 0.5 * shake;
  camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(camTarget);
  camera.rotation.z += roll;
}
