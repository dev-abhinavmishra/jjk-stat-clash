import * as THREE from 'three';

/**
 * Toon assets shared by the code-built cutscene characters and stages.
 * The ink outline is a back-face hull whose thickness wobbles in the vertex
 * shader, which gives the ink a hand-drawn, breathing line.
 */

export interface ToonAssets {
  gradientMap: THREE.DataTexture;
  outline: THREE.ShaderMaterial;
  glowTex: THREE.CanvasTexture;
}

export function createToonAssets(): ToonAssets {
  const steps = new Uint8Array([64, 122, 188, 255]);
  const gradientMap = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.generateMipmaps = false;
  gradientMap.needsUpdate = true;

  const outline = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uTime: { value: 0 },
      uWobble: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWobble;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        float wobble =
          sin(world.x * 9.0 + world.y * 7.0 + uTime * 11.0) *
          sin(world.z * 8.0 - world.y * 6.0 + uTime * 8.5);
        vec3 displaced = position + normal * (0.013 * uWobble * wobble);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      void main() {
        gl_FragColor = vec4(0.028, 0.014, 0.04, 1.0);
      }
    `,
  });

  const glowTex = makeGlowTexture();
  return { gradientMap, outline, glowTex };
}

export function updateToonTime(assets: ToonAssets, t: number, low: boolean): void {
  assets.outline.uniforms.uTime.value = t;
  assets.outline.uniforms.uWobble.value = low ? 0.45 : 1;
}

export function disposeToonAssets(assets: ToonAssets): void {
  assets.gradientMap.dispose();
  assets.outline.dispose();
  assets.glowTex.dispose();
}

export function makeGlowTexture(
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
    gradient.addColorStop(0.32, inner.replace(/[\d.]+\)$/, '0.55)'));
    gradient.addColorStop(0.7, inner.replace(/[\d.]+\)$/, '0.14)'));
    gradient.addColorStop(1, outer);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function toon(
  assets: ToonAssets,
  color: string,
  options: THREE.MeshToonMaterialParameters = {}
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: assets.gradientMap, ...options });
}

export function flat(
  color: string,
  options: THREE.MeshBasicMaterialParameters = {}
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, ...options });
}

export interface PartOptions {
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number] | number;
  /** Outline envelope scale; 0 disables the ink hull. Default 1.06. */
  outline?: number;
}

export function part(
  parent: THREE.Object3D,
  assets: ToonAssets,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  options: PartOptions = {}
): THREE.Group {
  const group = new THREE.Group();
  if (options.pos) group.position.set(...options.pos);
  if (options.rot) group.rotation.set(...options.rot);
  if (typeof options.scale === 'number') group.scale.setScalar(options.scale);
  else if (options.scale) group.scale.set(...options.scale);

  group.add(new THREE.Mesh(geometry, material));
  const outlineScale = options.outline === undefined ? 1.06 : options.outline;
  if (outlineScale > 0) {
    const ink = new THREE.Mesh(geometry, assets.outline);
    ink.scale.setScalar(outlineScale);
    group.add(ink);
  }
  parent.add(group);
  return group;
}

export function limbGeometry(
  radius: number,
  length: number,
  radialSegments = 7
): THREE.CapsuleGeometry {
  return new THREE.CapsuleGeometry(radius, Math.max(0.02, length - radius * 2), 3, radialSegments);
}
