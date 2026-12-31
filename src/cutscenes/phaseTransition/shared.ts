import * as THREE from 'three';
import type { GlbActor } from '../core/glb';
import type { PhaseVariant } from './beats';

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const KANJI_FONT =
  "900 {size}px 'Noto Serif JP', 'Yu Mincho', 'Hiragino Mincho ProN', serif";

export interface PhasePreset {
  kanji: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  chargeLabel: string;
  primary: string;
  accent: string;
  bg: string;
  torii: string;
}

export const PHASE_PRESETS: Record<PhaseVariant, PhasePreset> = {
  seal: {
    kanji: '結界',
    title: 'BARRIER PHASE',
    subtitle: 'THE VEIL DESCENDS',
    eyebrow: 'PHASE SHIFT // 結界',
    chargeLabel: 'BARRIER FORMING // 結界形成',
    primary: '#ef3340',
    accent: '#f5c451',
    bg: '#05040c',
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
    torii: '#4a2a16',
  },
};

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
