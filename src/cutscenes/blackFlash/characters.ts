import * as THREE from 'three';

/**
 * Code-built stylized cel-shaded characters for the Black Flash cutscene.
 * No external models or textures: every part is primitives + toon materials
 * with inverted-hull ink outlines.
 */

export interface SharedAssets {
  gradientMap: THREE.DataTexture;
  outline: THREE.ShaderMaterial;
}

export interface CharacterRig {
  root: THREE.Group;
  rig: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  foreL: THREE.Group;
  foreR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
  fistR: THREE.Object3D;
}

export function createSharedAssets(): SharedAssets {
  const steps = new Uint8Array([70, 128, 194, 255]);
  const gradientMap = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.generateMipmaps = false;
  gradientMap.needsUpdate = true;

  // Rough hand-drawn ink hull: thickness wobbles per-vertex over time.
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
          sin(world.x * 9.5 + world.y * 7.5 + uTime * 11.0) *
          sin(world.z * 8.5 - world.y * 6.5 + uTime * 8.5);
        vec3 displaced = position + normal * (0.015 * uWobble * wobble);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      void main() {
        gl_FragColor = vec4(0.016, 0.008, 0.027, 1.0);
      }
    `,
  });

  return { gradientMap, outline };
}

export function updateSharedTime(shared: SharedAssets, t: number, low: boolean): void {
  shared.outline.uniforms.uTime.value = t;
  shared.outline.uniforms.uWobble.value = low ? 0.4 : 1;
}

export function disposeSharedAssets(shared: SharedAssets): void {
  shared.gradientMap.dispose();
  shared.outline.dispose();
}

function toon(
  shared: SharedAssets,
  color: string,
  options: THREE.MeshToonMaterialParameters = {}
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: shared.gradientMap, ...options });
}

function flat(
  color: string,
  options: THREE.MeshBasicMaterialParameters = {}
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, ...options });
}

interface PartOptions {
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number] | number;
  /** Outline scale; 0 disables the ink outline. Default 1.06. */
  outline?: number;
}

function part(
  parent: THREE.Object3D,
  shared: SharedAssets,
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
    const ink = new THREE.Mesh(geometry, shared.outline);
    ink.scale.setScalar(outlineScale);
    group.add(ink);
  }
  parent.add(group);
  return group;
}

function limbGeometry(radius: number, length: number, radialSegments = 8): THREE.CapsuleGeometry {
  return new THREE.CapsuleGeometry(radius, Math.max(0.02, length - radius * 2), 4, radialSegments);
}

interface FrameParams {
  hipHeight: number;
  shoulderX: number;
  shoulderY: number;
  upperArm: number;
  forearm: number;
  legX: number;
  thigh: number;
  shin: number;
  neckY: number;
}

function buildFrame(params: FrameParams): CharacterRig {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const hips = new THREE.Group();
  hips.position.y = params.hipHeight;
  rig.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  const armL = new THREE.Group();
  armL.position.set(params.shoulderX, params.shoulderY, 0);
  torso.add(armL);
  const armR = new THREE.Group();
  armR.position.set(-params.shoulderX, params.shoulderY, 0);
  torso.add(armR);

  const foreL = new THREE.Group();
  foreL.position.set(0, -params.upperArm, 0);
  armL.add(foreL);
  const foreR = new THREE.Group();
  foreR.position.set(0, -params.upperArm, 0);
  armR.add(foreR);

  const legL = new THREE.Group();
  legL.position.set(params.legX, -0.03, 0);
  hips.add(legL);
  const legR = new THREE.Group();
  legR.position.set(-params.legX, -0.03, 0);
  hips.add(legR);

  const shinL = new THREE.Group();
  shinL.position.set(0, -params.thigh, 0);
  legL.add(shinL);
  const shinR = new THREE.Group();
  shinR.position.set(0, -params.thigh, 0);
  legR.add(shinR);

  const head = new THREE.Group();
  head.position.set(0, params.neckY, 0);
  torso.add(head);

  const fistR = new THREE.Object3D();
  fistR.position.set(0, -params.forearm - 0.02, 0);
  foreR.add(fistR);

  return {
    root,
    rig,
    hips,
    torso,
    head,
    armL,
    armR,
    foreL,
    foreR,
    legL,
    legR,
    shinL,
    shinR,
    fistR,
  };
}

function addFace(
  shared: SharedAssets,
  head: THREE.Group,
  options: {
    eyeY: number;
    eyeX: number;
    eyeZ: number;
    eyeColor?: string;
    browColor: string;
    browAngle: number;
    mouthY: number;
    mouthColor?: string;
  }
): void {
  const eyeWhite = flat(options.eyeColor || '#f8f0e2');
  const dark = flat('#140b12');
  const brow = flat(options.browColor);
  const mouth = flat(options.mouthColor || '#6f2a34');
  const glint = flat('#ffffff');

  for (const side of [-1, 1]) {
    // Narrow slanted sclera, piercing pupil, top lash, fierce angled brow.
    part(head, shared, new THREE.BoxGeometry(0.07, 0.027, 0.018), eyeWhite, {
      pos: [side * options.eyeX, options.eyeY, options.eyeZ],
      rot: [0, 0, side * 0.16],
      outline: 0,
    });
    part(head, shared, new THREE.BoxGeometry(0.032, 0.031, 0.02), dark, {
      pos: [side * (options.eyeX - 0.002), options.eyeY, options.eyeZ + 0.007],
      outline: 0,
    });
    part(head, shared, new THREE.BoxGeometry(0.01, 0.012, 0.016), glint, {
      pos: [side * (options.eyeX - 0.012), options.eyeY + 0.008, options.eyeZ + 0.016],
      outline: 0,
    });
    part(head, shared, new THREE.BoxGeometry(0.082, 0.013, 0.018), dark, {
      pos: [side * options.eyeX, options.eyeY + 0.024, options.eyeZ + 0.006],
      rot: [0, 0, side * 0.2],
      outline: 0,
    });
    part(head, shared, new THREE.BoxGeometry(0.078, 0.02, 0.016), brow, {
      pos: [side * options.eyeX, options.eyeY + 0.058, options.eyeZ + 0.006],
      rot: [0, 0, side * options.browAngle],
      outline: 0,
    });
  }

  part(head, shared, new THREE.BoxGeometry(0.062, 0.012, 0.016), mouth, {
    pos: [0, options.mouthY, options.eyeZ + 0.002],
    outline: 0,
  });
}

function addSpikes(
  shared: SharedAssets,
  head: THREE.Group,
  materials: THREE.Material[],
  spikes: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    scale: number;
  }>
): void {
  spikes.forEach((spike, index) => {
    const geo = new THREE.ConeGeometry(0.07, 0.21, 5);
    part(head, shared, geo, materials[index % materials.length], {
      pos: spike.pos,
      rot: spike.rot,
      scale: [spike.scale, spike.scale * 1.08, spike.scale],
      outline: 1.1,
    });
  });
}

/** Yuji Itadori: pink spiky hair, black Jujutsu High uniform, red hood/collar. */
export function buildYuji(shared: SharedAssets): CharacterRig {
  const rig = buildFrame({
    hipHeight: 0.94,
    shoulderX: 0.31,
    shoulderY: 0.52,
    upperArm: 0.3,
    forearm: 0.28,
    legX: 0.135,
    thigh: 0.44,
    shin: 0.44,
    neckY: 0.67,
  });

  const { hips, torso, head, armL, armR, foreL, foreR, legL, legR, shinL, shinR } = rig;

  const skin = toon(shared, '#f2c6a0');
  const skinShade = toon(shared, '#d79977');
  const uniform = toon(shared, '#141827');
  const uniformDark = toon(shared, '#0a0c15');
  const red = toon(shared, '#d7262e');
  const redDark = toon(shared, '#8e1720');
  const gold = toon(shared, '#f4b63c');
  const pink = toon(shared, '#ff65ad');
  const pinkDark = toon(shared, '#d63e85');
  const shoe = toon(shared, '#232637');
  const ink = toon(shared, '#2a1b2c');

  // Hips / trousers
  part(hips, shared, new THREE.CylinderGeometry(0.21, 0.235, 0.22, 6), uniformDark, {
    pos: [0, -0.02, 0],
    scale: [1, 1, 0.82],
  });

  // Jacket torso + shoulders
  part(torso, shared, new THREE.CylinderGeometry(0.295, 0.225, 0.56, 6), uniform, {
    pos: [0, 0.28, 0],
    scale: [1, 1, 0.76],
    outline: 1.055,
  });
  part(torso, shared, new THREE.SphereGeometry(0.29, 10, 8), uniform, {
    pos: [0, 0.47, 0],
    scale: [1.04, 0.7, 0.8],
  });

  // Gold zipper + buttons
  part(torso, shared, new THREE.BoxGeometry(0.026, 0.4, 0.02), gold, {
    pos: [0, 0.27, 0.215],
    outline: 0,
  });
  for (const y of [0.42, 0.3, 0.18]) {
    part(torso, shared, new THREE.SphereGeometry(0.018, 6, 5), gold, {
      pos: [0.13, y, 0.2],
      outline: 0,
    });
  }

  // Red collar + hood
  part(torso, shared, new THREE.TorusGeometry(0.165, 0.058, 8, 18), red, {
    pos: [0, 0.62, 0],
    rot: [Math.PI / 2, 0, 0],
    scale: [1, 1, 0.82],
    outline: 1.08,
  });
  part(torso, shared, new THREE.SphereGeometry(0.2, 12, 8), red, {
    pos: [0, 0.49, -0.2],
    scale: [1.05, 1.0, 0.62],
  });
  for (const side of [-1, 1]) {
    part(torso, shared, new THREE.BoxGeometry(0.075, 0.17, 0.045), redDark, {
      pos: [side * 0.15, 0.54, 0.12],
      rot: [0.2, 0, side * -0.35],
      outline: 1.07,
    });
  }

  // Neck
  part(torso, shared, new THREE.CylinderGeometry(0.078, 0.085, 0.1, 8), skinShade, {
    pos: [0, 0.65, 0],
  });

  // Arms: sleeves + red cuffs + fists
  for (const [arm, fore] of [
    [armL, foreL],
    [armR, foreR],
  ] as const) {
    part(arm, shared, new THREE.SphereGeometry(0.105, 8, 7), uniform, { outline: 1.08 });
    part(arm, shared, limbGeometry(0.078, 0.3), uniform, { pos: [0, -0.15, 0] });
    part(fore, shared, limbGeometry(0.07, 0.28), uniform, { pos: [0, -0.14, 0] });
    part(fore, shared, new THREE.TorusGeometry(0.074, 0.022, 6, 14), red, {
      pos: [0, -0.25, 0],
      rot: [Math.PI / 2, 0, 0],
      outline: 1.07,
    });
    part(fore, shared, new THREE.SphereGeometry(0.095, 10, 8), skin, {
      pos: [0, -0.31, 0],
      scale: [0.95, 1.05, 1.0],
      outline: 1.09,
    });
  }

  // Legs + shoes
  for (const [leg, shin] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    part(leg, shared, new THREE.SphereGeometry(0.115, 8, 6), uniformDark, { outline: 1.06 });
    part(leg, shared, limbGeometry(0.102, 0.44), uniformDark, { pos: [0, -0.22, 0] });
    part(shin, shared, limbGeometry(0.09, 0.44), uniformDark, { pos: [0, -0.22, 0] });
    part(shin, shared, new THREE.SphereGeometry(0.1, 8, 6), shoe, {
      pos: [0, -0.455, 0.055],
      scale: [1.0, 0.62, 1.65],
      outline: 1.08,
    });
  }

  // Head
  part(head, shared, new THREE.SphereGeometry(0.175, 16, 12), skin, {
    pos: [0, 0.16, 0],
    scale: [0.95, 1.05, 0.94],
    outline: 1.075,
  });
  for (const side of [-1, 1]) {
    part(head, shared, new THREE.SphereGeometry(0.045, 7, 6), skinShade, {
      pos: [side * 0.162, 0.155, -0.01],
      scale: [0.6, 1.0, 0.8],
      outline: 0,
    });
    // Dark undercut
    part(head, shared, new THREE.SphereGeometry(0.075, 8, 6), ink, {
      pos: [side * 0.145, 0.22, -0.035],
      scale: [0.42, 0.92, 0.95],
      outline: 0,
    });
  }

  // Pink hair cap
  part(
    head,
    shared,
    new THREE.SphereGeometry(0.192, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    pink,
    { pos: [0, 0.19, -0.02], rot: [-0.14, 0, 0], scale: [1.02, 1.0, 1.0], outline: 1.075 }
  );
  part(head, shared, new THREE.SphereGeometry(0.17, 10, 8), pinkDark, {
    pos: [0, 0.15, -0.11],
    scale: [1.0, 0.75, 0.75],
    outline: 1.06,
  });

  addSpikes(
    shared,
    head,
    [pink, pinkDark],
    [
      { pos: [0, 0.365, 0.015], rot: [-0.26, 0, 0], scale: 1.15 },
      { pos: [0.105, 0.35, -0.01], rot: [-0.2, 0, -0.55], scale: 1.02 },
      { pos: [-0.105, 0.35, -0.01], rot: [-0.2, 0, 0.55], scale: 1.02 },
      { pos: [0.16, 0.3, -0.04], rot: [-0.12, 0, -0.98], scale: 0.86 },
      { pos: [-0.16, 0.3, -0.04], rot: [-0.12, 0, 0.98], scale: 0.86 },
      { pos: [0.07, 0.34, -0.12], rot: [-0.78, 0, -0.35], scale: 0.9 },
      { pos: [-0.07, 0.34, -0.12], rot: [-0.78, 0, 0.35], scale: 0.9 },
      { pos: [0.06, 0.32, 0.09], rot: [0.55, 0, -0.3], scale: 0.76 },
      { pos: [-0.06, 0.32, 0.09], rot: [0.55, 0, 0.3], scale: 0.76 },
    ]
  );

  addFace(shared, head, {
    eyeY: 0.165,
    eyeX: 0.066,
    eyeZ: 0.158,
    browColor: '#4a2738',
    browAngle: 0.18,
    mouthY: 0.075,
  });

  return rig;
}

/** Aoi Todo: huge frame, black topknot, scar on the left side of his face. */
export function buildTodo(shared: SharedAssets): CharacterRig {
  const rig = buildFrame({
    hipHeight: 1.02,
    shoulderX: 0.44,
    shoulderY: 0.6,
    upperArm: 0.35,
    forearm: 0.33,
    legX: 0.2,
    thigh: 0.49,
    shin: 0.47,
    neckY: 0.77,
  });

  const { hips, torso, head, armL, armR, foreL, foreR, legL, legR, shinL, shinR } = rig;

  const skin = toon(shared, '#eab68f');
  const skinShade = toon(shared, '#cf916a');
  const uniform = toon(shared, '#111521');
  const uniformDark = toon(shared, '#090b12');
  const gold = toon(shared, '#f4b63c');
  const hair = toon(shared, '#17141f');
  const hairDark = toon(shared, '#0c0a12');
  const shoe = toon(shared, '#222637');

  part(hips, shared, new THREE.CylinderGeometry(0.3, 0.32, 0.26, 6), uniformDark, {
    pos: [0, -0.02, 0],
    scale: [1, 1, 0.8],
  });
  // gold belt
  part(hips, shared, new THREE.TorusGeometry(0.3, 0.03, 6, 16), gold, {
    pos: [0, 0.08, 0],
    rot: [Math.PI / 2, 0, 0],
    scale: [1, 1, 0.8],
    outline: 0,
  });

  part(torso, shared, new THREE.CylinderGeometry(0.41, 0.31, 0.64, 6), uniform, {
    pos: [0, 0.32, 0],
    scale: [1, 1, 0.74],
    outline: 1.055,
  });
  part(torso, shared, new THREE.SphereGeometry(0.42, 10, 8), uniform, {
    pos: [0, 0.55, 0],
    scale: [1.08, 0.66, 0.78],
  });
  // broad trapezius / neck base
  part(torso, shared, new THREE.SphereGeometry(0.24, 10, 8), uniform, {
    pos: [0, 0.68, -0.02],
    scale: [1.35, 0.55, 0.85],
  });

  // gold buttons + trim
  for (const y of [0.52, 0.4, 0.28]) {
    part(torso, shared, new THREE.SphereGeometry(0.022, 6, 5), gold, {
      pos: [0.16, y, 0.26],
      outline: 0,
    });
  }
  part(torso, shared, new THREE.TorusGeometry(0.19, 0.06, 8, 18), uniformDark, {
    pos: [0, 0.72, 0],
    rot: [Math.PI / 2, 0, 0],
    scale: [1.05, 1, 0.85],
    outline: 1.08,
  });
  part(torso, shared, new THREE.CylinderGeometry(0.095, 0.11, 0.12, 8), skinShade, {
    pos: [0, 0.76, 0],
  });

  // Massive arms
  for (const [arm, fore] of [
    [armL, foreL],
    [armR, foreR],
  ] as const) {
    part(arm, shared, new THREE.SphereGeometry(0.165, 10, 8), uniform, {
      scale: [1.05, 0.95, 0.95],
      outline: 1.07,
    });
    part(arm, shared, limbGeometry(0.115, 0.35), uniform, { pos: [0, -0.175, 0] });
    part(fore, shared, limbGeometry(0.105, 0.33), uniform, { pos: [0, -0.165, 0] });
    part(fore, shared, new THREE.TorusGeometry(0.105, 0.024, 6, 14), gold, {
      pos: [0, -0.29, 0],
      rot: [Math.PI / 2, 0, 0],
      outline: 1.07,
    });
    part(fore, shared, new THREE.SphereGeometry(0.135, 10, 8), skin, {
      pos: [0, -0.36, 0],
      scale: [0.95, 1.05, 1.0],
      outline: 1.09,
    });
  }

  // Thick legs
  for (const [leg, shin] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    part(leg, shared, new THREE.SphereGeometry(0.16, 8, 6), uniformDark, { outline: 1.06 });
    part(leg, shared, limbGeometry(0.135, 0.49), uniformDark, { pos: [0, -0.245, 0] });
    part(shin, shared, limbGeometry(0.115, 0.47), uniformDark, { pos: [0, -0.235, 0] });
    part(shin, shared, new THREE.SphereGeometry(0.13, 8, 6), shoe, {
      pos: [0, -0.485, 0.075],
      scale: [1.0, 0.62, 1.65],
      outline: 1.08,
    });
  }

  // Head
  part(head, shared, new THREE.SphereGeometry(0.17, 16, 12), skin, {
    pos: [0, 0.16, 0],
    scale: [0.98, 1.08, 0.95],
    outline: 1.075,
  });
  // Jaw shadow
  part(head, shared, new THREE.SphereGeometry(0.13, 10, 8), skinShade, {
    pos: [0, 0.065, 0.035],
    scale: [1.0, 0.62, 0.9],
    outline: 0,
  });
  // Hair cap + topknot
  part(
    head,
    shared,
    new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    hair,
    { pos: [0, 0.195, -0.015], rot: [-0.12, 0, 0], outline: 1.075 }
  );
  part(head, shared, new THREE.CylinderGeometry(0.048, 0.06, 0.055, 7), gold, {
    pos: [0, 0.39, -0.075],
    rot: [-0.25, 0, 0],
    outline: 0.0,
  });
  part(head, shared, new THREE.SphereGeometry(0.09, 10, 8), hair, {
    pos: [0, 0.47, -0.095],
    scale: [1.0, 1.1, 1.0],
    outline: 1.1,
  });
  addSpikes(
    shared,
    head,
    [hair, hairDark],
    [
      { pos: [0, 0.37, -0.075], rot: [-0.38, 0, 0], scale: 0.85 },
      { pos: [0.11, 0.34, -0.03], rot: [-0.2, 0, -0.55], scale: 0.66 },
      { pos: [-0.11, 0.34, -0.03], rot: [-0.2, 0, 0.55], scale: 0.66 },
    ]
  );
  for (const side of [-1, 1]) {
    part(head, shared, new THREE.SphereGeometry(0.05, 7, 6), skinShade, {
      pos: [side * 0.158, 0.155, -0.01],
      scale: [0.6, 1.0, 0.8],
      outline: 0,
    });
  }

  addFace(shared, head, {
    eyeY: 0.17,
    eyeX: 0.066,
    eyeZ: 0.157,
    eyeColor: '#f4ead8',
    browColor: '#0f0c14',
    browAngle: 0.3,
    mouthY: 0.075,
    mouthColor: '#5d242c',
  });

  // Scar on the character's left side of the face (+X, viewer's right).
  const scar = flat('#921f24');
  part(head, shared, new THREE.BoxGeometry(0.028, 0.16, 0.022), scar, {
    pos: [0.112, 0.14, 0.128],
    rot: [0, 0.55, 0.22],
    outline: 0,
  });
  part(head, shared, new THREE.BoxGeometry(0.05, 0.02, 0.02), scar, {
    pos: [0.118, 0.17, 0.128],
    rot: [0, 0.55, 0.35],
    outline: 0,
  });
  part(head, shared, new THREE.BoxGeometry(0.046, 0.02, 0.02), scar, {
    pos: [0.112, 0.115, 0.134],
    rot: [0, 0.55, -0.3],
    outline: 0,
  });

  return rig;
}

/** Hanami: tall cursed spirit, bark body, wooden mask, antlers, green accents. */
export function buildHanami(shared: SharedAssets): CharacterRig {
  const rig = buildFrame({
    hipHeight: 1.18,
    shoulderX: 0.43,
    shoulderY: 0.66,
    upperArm: 0.4,
    forearm: 0.36,
    legX: 0.2,
    thigh: 0.54,
    shin: 0.54,
    neckY: 0.9,
  });

  const { hips, torso, head, armL, armR, foreL, foreR, legL, legR, shinL, shinR } = rig;

  const body = toon(shared, '#151c1d');
  const bodyDark = toon(shared, '#0a0f11');
  const bark = toon(shared, '#7a6042');
  const barkDark = toon(shared, '#4d3b28');
  const maskMat = toon(shared, '#d8c49a');
  const maskShade = toon(shared, '#b79e72');
  const moss = toon(shared, '#2f6b49');
  const glowGreen = flat('#6bff9f');
  const glowDim = flat('#2bd071');
  const eyeGlow = flat('#ffd36b');
  const ink = flat('#120d0a');

  // Hips + torso
  part(hips, shared, new THREE.CylinderGeometry(0.3, 0.34, 0.28, 7), bodyDark, {
    pos: [0, -0.02, 0],
    scale: [1, 1, 0.78],
  });
  part(torso, shared, new THREE.CylinderGeometry(0.42, 0.29, 0.82, 7), body, {
    pos: [0, 0.42, 0],
    scale: [1, 1, 0.7],
    outline: 1.06,
  });

  // Bark ribcage strips
  for (const [y, w, rot] of [
    [0.64, 0.56, 0.08],
    [0.5, 0.62, -0.06],
    [0.35, 0.52, 0.05],
  ] as const) {
    part(torso, shared, new THREE.BoxGeometry(w, 0.085, 0.17), bark, {
      pos: [0, y, 0.21],
      rot: [0.05, 0, rot],
      outline: 1.08,
    });
  }
  // Glowing cursed core + ring
  part(torso, shared, new THREE.SphereGeometry(0.1, 12, 10), glowGreen, {
    pos: [0, 0.5, 0.3],
    outline: 0,
  });
  part(torso, shared, new THREE.TorusGeometry(0.15, 0.025, 6, 20), glowDim, {
    pos: [0, 0.5, 0.29],
    outline: 0,
  });
  // dark crack seams with green glow
  for (const [x, y, len, rot] of [
    [0.17, 0.64, 0.22, 0.35],
    [-0.19, 0.4, 0.26, -0.3],
    [0.08, 0.25, 0.2, 0.1],
  ] as const) {
    part(torso, shared, new THREE.BoxGeometry(0.03, len, 0.02), glowDim, {
      pos: [x, y, 0.262],
      rot: [0, 0, rot],
      outline: 0,
    });
  }

  // Neck + head
  part(torso, shared, new THREE.CylinderGeometry(0.1, 0.14, 0.16, 7), bodyDark, {
    pos: [0, 0.88, 0],
  });
  part(head, shared, new THREE.SphereGeometry(0.26, 16, 12), body, {
    pos: [0, 0.28, 0],
    scale: [0.92, 1.06, 0.86],
    outline: 1.065,
  });

  // Mossy shoulders + branch spikes
  for (const side of [-1, 1]) {
    part(torso, shared, new THREE.IcosahedronGeometry(0.2, 0), moss, {
      pos: [side * 0.47, 0.64, 0],
      scale: [1.05, 0.8, 0.9],
      outline: 1.08,
    });
    part(torso, shared, new THREE.ConeGeometry(0.1, 0.36, 5), bark, {
      pos: [side * 0.55, 0.81, -0.02],
      rot: [0.1, 0, side * -0.75],
      outline: 1.12,
    });
    part(torso, shared, new THREE.ConeGeometry(0.065, 0.26, 5), barkDark, {
      pos: [side * 0.6, 0.72, -0.12],
      rot: [-0.2, 0, side * -1.05],
      outline: 1.12,
    });
  }

  // Wooden mask (flattened hex column on the face)
  part(head, shared, new THREE.CylinderGeometry(0.25, 0.185, 0.52, 6), maskMat, {
    pos: [0, 0.28, 0.195],
    rot: [0, Math.PI / 6, 0],
    scale: [1, 1, 0.34],
    outline: 1.075,
  });
  // lower jaw shading plate
  part(head, shared, new THREE.CylinderGeometry(0.19, 0.15, 0.16, 6), maskShade, {
    pos: [0, 0.09, 0.2],
    rot: [0, Math.PI / 6, 0],
    scale: [1, 1, 0.34],
    outline: 0,
  });
  // Eye sockets + glowing eyes
  for (const side of [-1, 1]) {
    part(head, shared, new THREE.BoxGeometry(0.115, 0.048, 0.025), ink, {
      pos: [side * 0.088, 0.335, 0.295],
      rot: [0, side * 0.08, side * -0.2],
      outline: 0,
    });
    part(head, shared, new THREE.BoxGeometry(0.056, 0.022, 0.03), eyeGlow, {
      pos: [side * 0.082, 0.333, 0.305],
      rot: [0, 0, side * -0.2],
      outline: 0,
    });
  }
  // Mask cracks
  part(head, shared, new THREE.BoxGeometry(0.022, 0.12, 0.02), ink, {
    pos: [0.055, 0.41, 0.29],
    rot: [0, 0, -0.5],
    outline: 0,
  });
  part(head, shared, new THREE.BoxGeometry(0.032, 0.08, 0.02), ink, {
    pos: [0, 0.22, 0.3],
    rot: [0, 0, 0.25],
    outline: 0,
  });
  // Mouth slit + teeth gaps
  part(head, shared, new THREE.BoxGeometry(0.2, 0.032, 0.025), ink, {
    pos: [0, 0.14, 0.288],
    outline: 0,
  });
  for (let i = 0; i < 5; i++) {
    part(head, shared, new THREE.BoxGeometry(0.032, 0.095, 0.028), ink, {
      pos: [-0.08 + i * 0.04, 0.125, 0.29],
      outline: 0,
    });
  }

  // Branch/antler helper
  const addBranch = (
    parent: THREE.Object3D,
    base: [number, number, number],
    rot: [number, number, number],
    length: number,
    radius: number,
    material: THREE.Material = bark
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(...base);
    g.rotation.set(...rot);
    parent.add(g);
    part(g, shared, new THREE.CylinderGeometry(radius * 0.5, radius, length, 5), material, {
      pos: [0, length / 2, 0],
      outline: 1.13,
    });
    return g;
  };

  // Antlers: each side branches upward/outward
  for (const side of [-1, 1]) {
    const main = addBranch(head, [side * 0.12, 0.47, -0.02], [0.05, 0, side * -0.36], 0.48, 0.06);
    addBranch(main, [0, 0.4, 0], [0.1, 0, side * 0.72], 0.34, 0.04);
    addBranch(main, [0, 0.27, 0], [0.25, 0, side * -0.55], 0.3, 0.035, barkDark);
    addBranch(main, [0, 0.15, 0.02], [0.5, 0, side * 0.4], 0.2, 0.028, barkDark);
    addBranch(head, [side * 0.19, 0.42, -0.05], [-0.15, 0, side * -0.95], 0.34, 0.042, barkDark);
  }

  // Arms (dark limbs + bark bracers)
  for (const [arm, fore] of [
    [armL, foreL],
    [armR, foreR],
  ] as const) {
    part(arm, shared, limbGeometry(0.115, 0.4), body, { pos: [0, -0.2, 0] });
    part(fore, shared, limbGeometry(0.098, 0.36), body, { pos: [0, -0.18, 0] });
    part(fore, shared, new THREE.TorusGeometry(0.105, 0.03, 6, 14), bark, {
      pos: [0, -0.1, 0],
      rot: [Math.PI / 2, 0, 0],
      outline: 1.09,
    });
  }

  // Left hand: bark claw
  part(foreL, shared, new THREE.IcosahedronGeometry(0.13, 0), bark, {
    pos: [0, -0.38, 0],
    outline: 1.1,
  });
  for (const [x, rot] of [
    [-0.07, -0.35],
    [0, 0],
    [0.07, 0.35],
  ] as const) {
    part(foreL, shared, new THREE.ConeGeometry(0.038, 0.24, 5), barkDark, {
      pos: [x, -0.48, 0.05],
      rot: [2.65, 0, rot],
      outline: 1.14,
    });
  }
  // green glow accents on left shoulder/arm
  part(armL, shared, new THREE.SphereGeometry(0.07, 8, 6), glowDim, {
    pos: [0.05, -0.1, 0.08],
    outline: 0,
  });

  // Right arm: branch blade
  part(foreR, shared, new THREE.TorusGeometry(0.12, 0.035, 6, 14), barkDark, {
    pos: [0, -0.3, 0],
    rot: [Math.PI / 2, 0, 0],
    outline: 1.09,
  });
  const blade = new THREE.Group();
  blade.position.set(0, -0.36, 0);
  blade.rotation.set(0.08, 0, 0.05);
  foreR.add(blade);
  part(blade, shared, new THREE.CylinderGeometry(0.165, 0.02, 1.34, 5), bark, {
    pos: [0, -0.67, 0],
    scale: [1, 1, 0.42],
    outline: 1.075,
  });
  part(blade, shared, new THREE.CylinderGeometry(0.06, 0.006, 1.16, 5), glowGreen, {
    pos: [0, -0.64, 0.055],
    scale: [1, 1, 0.3],
    outline: 0,
  });
  part(blade, shared, new THREE.CylinderGeometry(0.08, 0.06, 0.2, 6), barkDark, {
    pos: [0, -0.1, 0],
    outline: 1.12,
  });
  part(blade, shared, new THREE.CylinderGeometry(0.075, 0.055, 0.14, 6), barkDark, {
    pos: [0.02, -0.44, 0],
    rot: [0, 0, 0.1],
    outline: 1.12,
  });

  // Legs with bark greaves and claws
  for (const [leg, shin, side] of [
    [legL, shinL, -1],
    [legR, shinR, 1],
  ] as const) {
    part(leg, shared, limbGeometry(0.15, 0.54), body, { pos: [0, -0.27, 0] });
    part(shin, shared, limbGeometry(0.115, 0.54), bodyDark, { pos: [0, -0.27, 0] });
    part(shin, shared, new THREE.BoxGeometry(0.18, 0.34, 0.1), bark, {
      pos: [0, -0.22, 0.1],
      outline: 1.09,
    });
    part(shin, shared, new THREE.IcosahedronGeometry(0.11, 0), moss, {
      pos: [side * 0.05, -0.03, 0.05],
      outline: 1.08,
    });
    for (const cx of [-0.08, 0, 0.08]) {
      part(shin, shared, new THREE.ConeGeometry(0.045, 0.24, 5), barkDark, {
        pos: [cx, -0.56, 0.13],
        rot: [2.35, 0, 0],
        outline: 1.14,
      });
    }
  }

  return rig;
}
