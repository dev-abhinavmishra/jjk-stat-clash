import * as THREE from 'three';
import { flat, limbGeometry, part, toon, type ToonAssets } from './assets';
import type { PoseRig } from './motion';

/**
 * Generic cel-shaded sorcerer rig for the cutscene roster.
 * Built only from Three.js primitives with ink outlines and a toon ramp.
 */

export type HairStyle = 'spiky' | 'topknot' | 'bob' | 'slick' | 'wild';

export interface FighterOptions {
  hairStyle: HairStyle;
  hairColor: string;
  hairDark?: string;
  skin?: string;
  skinShade?: string;
  outfit?: string;
  outfitDark?: string;
  accent: string;
  accentDark?: string;
  trim?: string;
  eyeColor?: string;
  browColor?: string;
  bulk?: number;
  size?: number;
  blindfold?: boolean;
  marks?: boolean;
  hood?: boolean;
  cape?: boolean;
  blade?: boolean;
}

export interface FighterRig extends PoseRig {
  root: THREE.Group;
  hips: THREE.Group;
  fistL: THREE.Object3D;
  fistR: THREE.Object3D;
  chest: THREE.Object3D;
  blade: THREE.Group | null;
  cape: THREE.Group | null;
  /** Approximate world height of the head, useful for camera targets. */
  height: number;
}

function shade(hex: string, amount = 0.7): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(amount);
  return `#${c.getHexString()}`;
}

function addFace(
  assets: ToonAssets,
  head: THREE.Group,
  options: {
    eyeY: number;
    eyeX: number;
    eyeZ: number;
    eyeColor: string;
    browColor: string;
    browAngle: number;
    mouthY: number;
    mouthColor: string;
  }
): void {
  const eyeWhite = flat(options.eyeColor);
  const dark = flat('#140b12');
  const brow = flat(options.browColor);
  const mouth = flat(options.mouthColor);
  const glint = flat('#ffffff');

  for (const side of [-1, 1]) {
    part(head, assets, new THREE.BoxGeometry(0.072, 0.028, 0.018), eyeWhite, {
      pos: [side * options.eyeX, options.eyeY, options.eyeZ],
      rot: [0, 0, side * 0.17],
      outline: 0,
    });
    part(head, assets, new THREE.BoxGeometry(0.034, 0.033, 0.02), dark, {
      pos: [side * (options.eyeX - 0.002), options.eyeY, options.eyeZ + 0.007],
      outline: 0,
    });
    part(head, assets, new THREE.BoxGeometry(0.011, 0.013, 0.016), glint, {
      pos: [side * (options.eyeX - 0.013), options.eyeY + 0.009, options.eyeZ + 0.016],
      outline: 0,
    });
    part(head, assets, new THREE.BoxGeometry(0.084, 0.014, 0.018), dark, {
      pos: [side * options.eyeX, options.eyeY + 0.025, options.eyeZ + 0.006],
      rot: [0, 0, side * 0.21],
      outline: 0,
    });
    part(head, assets, new THREE.BoxGeometry(0.082, 0.022, 0.016), brow, {
      pos: [side * options.eyeX, options.eyeY + 0.06, options.eyeZ + 0.006],
      rot: [0, 0, side * options.browAngle],
      outline: 0,
    });
  }

  part(head, assets, new THREE.BoxGeometry(0.064, 0.012, 0.016), mouth, {
    pos: [0, options.mouthY, options.eyeZ + 0.002],
    outline: 0,
  });
}

function addSpikes(
  assets: ToonAssets,
  head: THREE.Group,
  materials: THREE.Material[],
  spikes: ReadonlyArray<{
    pos: readonly [number, number, number];
    rot: readonly [number, number, number];
    scale: number;
  }>
): void {
  spikes.forEach((spike, index) => {
    part(
      head,
      assets,
      new THREE.ConeGeometry(0.072, 0.22, 5),
      materials[index % materials.length],
      {
        pos: [...spike.pos] as [number, number, number],
        rot: [...spike.rot] as [number, number, number],
        scale: [spike.scale, spike.scale * 1.08, spike.scale],
        outline: 1.1,
      }
    );
  });
}

export function buildFighter(assets: ToonAssets, options: FighterOptions): FighterRig {
  const bulk = options.bulk ?? 1;
  const size = options.size ?? 1;
  const skinHex = options.skin ?? '#f2c6a0';
  const skinShadeHex = options.skinShade ?? shade(skinHex, 0.84);
  const outfitHex = options.outfit ?? '#141827';
  const outfitDarkHex = options.outfitDark ?? shade(outfitHex, 0.55);
  const accentHex = options.accent;
  const accentDarkHex = options.accentDark ?? shade(accentHex, 0.62);
  const hairHex = options.hairColor;
  const hairDarkHex = options.hairDark ?? shade(hairHex, 0.72);
  const trimHex = options.trim ?? accentHex;

  const skin = toon(assets, skinHex);
  const skinShade = toon(assets, skinShadeHex);
  const outfit = toon(assets, outfitHex);
  const outfitDark = toon(assets, outfitDarkHex);
  const accent = toon(assets, accentHex);
  const accentDark = toon(assets, accentDarkHex);
  const hair = toon(assets, hairHex);
  const hairDark = toon(assets, hairDarkHex);
  const trim = toon(assets, trimHex);
  const shoe = toon(assets, '#1d2030');
  const ink = toon(assets, hairDarkHex);

  const hipHeight = 0.94;
  const shoulderX = 0.31 * bulk;
  const shoulderY = 0.52;
  const upperArm = 0.3;
  const forearm = 0.28;
  const legX = 0.135 + (bulk - 1) * 0.06;
  const thigh = 0.44;
  const neckY = 0.67;

  const root = new THREE.Group();
  root.scale.setScalar(size);
  const rig = new THREE.Group();
  root.add(rig);

  const hips = new THREE.Group();
  hips.position.y = hipHeight;
  rig.add(hips);
  const torso = new THREE.Group();
  hips.add(torso);

  const armL = new THREE.Group();
  armL.position.set(shoulderX, shoulderY, 0);
  torso.add(armL);
  const armR = new THREE.Group();
  armR.position.set(-shoulderX, shoulderY, 0);
  torso.add(armR);

  const foreL = new THREE.Group();
  foreL.position.set(0, -upperArm, 0);
  armL.add(foreL);
  const foreR = new THREE.Group();
  foreR.position.set(0, -upperArm, 0);
  armR.add(foreR);

  const fistL = new THREE.Object3D();
  fistL.position.set(0, -forearm - 0.02, 0);
  foreL.add(fistL);
  const fistR = new THREE.Object3D();
  fistR.position.set(0, -forearm - 0.02, 0);
  foreR.add(fistR);

  const legL = new THREE.Group();
  legL.position.set(legX, -0.03, 0);
  hips.add(legL);
  const legR = new THREE.Group();
  legR.position.set(-legX, -0.03, 0);
  hips.add(legR);

  const shinL = new THREE.Group();
  shinL.position.set(0, -thigh, 0);
  legL.add(shinL);
  const shinR = new THREE.Group();
  shinR.position.set(0, -thigh, 0);
  legR.add(shinR);

  const head = new THREE.Group();
  head.position.set(0, neckY, 0);
  torso.add(head);
  const chest = new THREE.Object3D();
  chest.position.set(0, 0.34, 0.1);
  torso.add(chest);

  // Hips / trousers
  part(hips, assets, new THREE.CylinderGeometry(0.21 * bulk, 0.235 * bulk, 0.22, 6), outfitDark, {
    pos: [0, -0.02, 0],
    scale: [1, 1, 0.82],
  });

  // Jacket torso + shoulders + accent belt
  part(torso, assets, new THREE.CylinderGeometry(0.295 * bulk, 0.225 * bulk, 0.56, 6), outfit, {
    pos: [0, 0.28, 0],
    scale: [1, 1, 0.76],
    outline: 1.055,
  });
  part(torso, assets, new THREE.SphereGeometry(0.29 * bulk, 10, 8), outfit, {
    pos: [0, 0.47, 0],
    scale: [1.04, 0.7, 0.8],
  });
  part(torso, assets, new THREE.CylinderGeometry(0.232 * bulk, 0.238 * bulk, 0.07, 8), accent, {
    pos: [0, 0.03, 0],
    scale: [1, 1, 0.8],
    outline: 1.07,
  });

  // Front trim
  part(torso, assets, new THREE.BoxGeometry(0.026, 0.4, 0.02), trim, {
    pos: [0, 0.28, 0.218 * bulk],
    outline: 0,
  });
  for (const y of [0.42, 0.3, 0.18]) {
    part(torso, assets, new THREE.SphereGeometry(0.018, 6, 5), trim, {
      pos: [0.13 * bulk, y, 0.2 * bulk],
      outline: 0,
    });
  }

  // Collar + optional hood
  part(torso, assets, new THREE.TorusGeometry(0.165 * bulk, 0.058, 8, 18), accent, {
    pos: [0, 0.62, 0],
    rot: [Math.PI / 2, 0, 0],
    scale: [1, 1, 0.82],
    outline: 1.08,
  });
  if (options.hood) {
    part(torso, assets, new THREE.SphereGeometry(0.2, 12, 8), accent, {
      pos: [0, 0.49, -0.2],
      scale: [1.05, 1.0, 0.62],
    });
    for (const side of [-1, 1]) {
      part(torso, assets, new THREE.BoxGeometry(0.075, 0.17, 0.045), accentDark, {
        pos: [side * 0.15 * bulk, 0.54, 0.12],
        rot: [0.2, 0, side * -0.35],
        outline: 1.07,
      });
    }
  }

  // Optional cape behind the torso and hips
  let cape: THREE.Group | null = null;
  if (options.cape) {
    cape = new THREE.Group();
    cape.position.set(0, 0.55, -0.13);
    torso.add(cape);
    for (const side of [-1, 1]) {
      part(
        cape,
        assets,
        new THREE.BoxGeometry(0.25 * bulk, 0.95, 0.035),
        side === 0 ? accent : accentDark,
        {
          pos: [side * 0.13 * bulk, -0.43, -0.08],
          rot: [0.16, 0, side * 0.08],
          outline: 1.045,
        }
      );
    }
  }

  // Neck
  part(torso, assets, new THREE.CylinderGeometry(0.078 * bulk, 0.088 * bulk, 0.1, 8), skinShade, {
    pos: [0, 0.65, 0],
  });

  // Arms: sleeves + cuffs + hands
  const armRadius = 0.078 * Math.sqrt(bulk);
  for (const [arm, fore] of [
    [armL, foreL],
    [armR, foreR],
  ] as const) {
    part(arm, assets, new THREE.SphereGeometry(0.105 * bulk, 8, 7), outfit, { outline: 1.08 });
    part(arm, assets, limbGeometry(armRadius, upperArm), outfit, { pos: [0, -upperArm / 2, 0] });
    part(fore, assets, limbGeometry(armRadius * 0.9, forearm), outfit, {
      pos: [0, -forearm / 2, 0],
    });
    part(fore, assets, new THREE.TorusGeometry(armRadius * 0.94, 0.022, 6, 14), accent, {
      pos: [0, -forearm + 0.03, 0],
      rot: [Math.PI / 2, 0, 0],
      outline: 1.07,
    });
    part(fore, assets, new THREE.SphereGeometry(0.095 * Math.sqrt(bulk), 10, 8), skin, {
      pos: [0, -forearm - 0.03, 0],
      scale: [0.95, 1.05, 1.0],
      outline: 1.09,
    });
  }

  // Optional blade held in the right hand
  let blade: THREE.Group | null = null;
  if (options.blade) {
    blade = new THREE.Group();
    blade.position.set(0, -forearm - 0.06, 0.02);
    blade.rotation.set(-1.22, 0, 0);
    foreR.add(blade);
    const steel = toon(assets, '#dfe5f2');
    part(blade, assets, new THREE.CylinderGeometry(0.028, 0.03, 0.24, 6), accentDark, {
      pos: [0, -0.08, 0],
      outline: 1.08,
    });
    part(blade, assets, new THREE.CylinderGeometry(0.06, 0.06, 0.035, 8), accent, {
      pos: [0, -0.21, 0],
      rot: [0, 0, Math.PI / 2],
      outline: 1.08,
    });
    part(blade, assets, new THREE.CylinderGeometry(0.012, 0.068, 1.05, 4), steel, {
      pos: [0, -0.75, 0],
      scale: [1, 1, 0.32],
      outline: 1.07,
    });
  }

  // Legs + shoes
  const legRadius = 0.1 * Math.sqrt(bulk);
  for (const [leg, shin] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    part(leg, assets, new THREE.SphereGeometry(0.115 * bulk, 8, 6), outfitDark, {
      outline: 1.06,
    });
    part(leg, assets, limbGeometry(legRadius, thigh), outfitDark, { pos: [0, -thigh / 2, 0] });
    part(shin, assets, limbGeometry(legRadius * 0.88, 0.44), outfitDark, { pos: [0, -0.22, 0] });
    part(shin, assets, new THREE.SphereGeometry(0.1, 8, 6), shoe, {
      pos: [0, -0.455, 0.055],
      scale: [1.0, 0.62, 1.65],
      outline: 1.08,
    });
  }

  // Head
  part(head, assets, new THREE.SphereGeometry(0.175, 16, 12), skin, {
    pos: [0, 0.16, 0],
    scale: [0.95, 1.05, 0.94],
    outline: 1.075,
  });
  for (const side of [-1, 1]) {
    part(head, assets, new THREE.SphereGeometry(0.045, 7, 6), skinShade, {
      pos: [side * 0.162, 0.155, -0.01],
      scale: [0.6, 1.0, 0.8],
      outline: 0,
    });
  }

  // Hair
  if (options.hairStyle === 'spiky' || options.hairStyle === 'wild') {
    const big = options.hairStyle === 'wild' ? 1.16 : 1;
    part(
      head,
      assets,
      new THREE.SphereGeometry(0.192, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hair,
      { pos: [0, 0.19, -0.02], rot: [-0.14, 0, 0], scale: [1.02, 1.0, 1.0], outline: 1.075 }
    );
    part(head, assets, new THREE.SphereGeometry(0.17, 10, 8), hairDark, {
      pos: [0, 0.15, -0.11],
      scale: [1.0, 0.75, 0.75],
      outline: 1.06,
    });
    addSpikes(
      assets,
      head,
      [hair, hairDark],
      [
        { pos: [0, 0.365, 0.015], rot: [-0.26, 0, 0], scale: 1.15 * big },
        { pos: [0.105, 0.35, -0.01], rot: [-0.2, 0, -0.55], scale: 1.02 * big },
        { pos: [-0.105, 0.35, -0.01], rot: [-0.2, 0, 0.55], scale: 1.02 * big },
        { pos: [0.16, 0.3, -0.04], rot: [-0.12, 0, -0.98], scale: 0.86 * big },
        { pos: [-0.16, 0.3, -0.04], rot: [-0.12, 0, 0.98], scale: 0.86 * big },
        { pos: [0.07, 0.34, -0.12], rot: [-0.78, 0, -0.35], scale: 0.9 * big },
        { pos: [-0.07, 0.34, -0.12], rot: [-0.78, 0, 0.35], scale: 0.9 * big },
        { pos: [0.06, 0.32, 0.09], rot: [0.55, 0, -0.3], scale: 0.76 * big },
        { pos: [-0.06, 0.32, 0.09], rot: [0.55, 0, 0.3], scale: 0.76 * big },
        ...(options.hairStyle === 'wild'
          ? [
              { pos: [0, 0.4, -0.08], rot: [-0.75, 0, 0], scale: 1.0 * big } as const,
              { pos: [0.13, 0.36, -0.09], rot: [-0.55, 0, -0.7], scale: 0.86 * big } as const,
              { pos: [-0.13, 0.36, -0.09], rot: [-0.55, 0, 0.7], scale: 0.86 * big } as const,
            ]
          : []),
      ]
    );
  } else if (options.hairStyle === 'topknot') {
    // Shaved sides with a tight cap and a high knot.
    part(
      head,
      assets,
      new THREE.SphereGeometry(0.178, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.38),
      hairDark,
      {
        pos: [0, 0.245, -0.01],
        scale: [1.02, 0.85, 1.0],
        outline: 1.065,
      }
    );
    part(head, assets, new THREE.SphereGeometry(0.088, 12, 10), hair, {
      pos: [0, 0.39, -0.03],
      outline: 1.09,
    });
    part(head, assets, new THREE.TorusGeometry(0.075, 0.022, 6, 14), accent, {
      pos: [0, 0.335, -0.03],
      rot: [Math.PI / 2, 0, 0],
      outline: 1.09,
    });
  } else if (options.hairStyle === 'bob') {
    part(head, assets, new THREE.SphereGeometry(0.2, 14, 10), hair, {
      pos: [0, 0.19, -0.03],
      scale: [1.06, 0.98, 1.0],
      outline: 1.075,
    });
    for (const side of [-1, 1]) {
      part(head, assets, new THREE.BoxGeometry(0.085, 0.26, 0.16), hair, {
        pos: [side * 0.155, 0.06, -0.01],
        rot: [0, 0, side * 0.06],
        outline: 1.08,
      });
      part(head, assets, new THREE.ConeGeometry(0.06, 0.18, 4), hair, {
        pos: [side * 0.15, -0.06, 0.015],
        rot: [Math.PI, 0, 0],
        outline: 1.09,
      });
    }
    part(head, assets, new THREE.BoxGeometry(0.27, 0.11, 0.07), hairDark, {
      pos: [0, 0.29, 0.12],
      rot: [0.28, 0, 0],
      outline: 1.07,
    });
  } else {
    // slick: swept-back hair with a low tail
    part(
      head,
      assets,
      new THREE.SphereGeometry(0.193, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hair,
      {
        pos: [0, 0.2, -0.025],
        rot: [-0.2, 0, 0],
        scale: [1.0, 0.96, 1.04],
        outline: 1.07,
      }
    );
    part(head, assets, new THREE.SphereGeometry(0.15, 12, 9), hairDark, {
      pos: [0, 0.11, -0.15],
      scale: [0.95, 1.25, 0.78],
      outline: 1.07,
    });
    for (const side of [-1, 1]) {
      part(head, assets, new THREE.ConeGeometry(0.045, 0.2, 4), hair, {
        pos: [side * 0.09, 0.25, 0.13],
        rot: [0.85, 0, side * 0.18],
        outline: 1.08,
      });
    }
  }

  // Face
  addFace(assets, head, {
    eyeY: 0.165,
    eyeX: 0.066,
    eyeZ: 0.158,
    eyeColor: options.eyeColor ?? '#f8f0e2',
    browColor: options.browColor ?? shade(hairHex, 0.45),
    browAngle: 0.18,
    mouthY: 0.075,
    mouthColor: '#6f2a34',
  });

  if (options.blindfold) {
    part(head, assets, new THREE.BoxGeometry(0.345, 0.092, 0.05), toon(assets, '#1c1d2b'), {
      pos: [0, 0.175, 0.142],
      rot: [0, 0, 0],
      outline: 1.08,
    });
    part(head, assets, new THREE.BoxGeometry(0.36, 0.016, 0.056), accentDark, {
      pos: [0, 0.175, 0.148],
      outline: 0,
    });
  }

  if (options.marks) {
    const mark = flat('#160b12');
    for (const side of [-1, 1]) {
      part(head, assets, new THREE.BoxGeometry(0.03, 0.085, 0.012), mark, {
        pos: [side * 0.116, 0.085, 0.142],
        rot: [0, 0, side * 0.2],
        outline: 0,
      });
      part(head, assets, new THREE.BoxGeometry(0.07, 0.022, 0.012), mark, {
        pos: [side * 0.075, 0.245, 0.155],
        rot: [0, 0, side * 0.45],
        outline: 0,
      });
    }
    part(head, assets, new THREE.BoxGeometry(0.05, 0.022, 0.012), mark, {
      pos: [0, 0.27, 0.16],
      outline: 0,
    });
  }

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
    fistL,
    fistR,
    chest,
    blade,
    cape,
    height: (hipHeight + neckY + 0.2) * size,
  };
}

/** Look presets used by the preview pickers and in-game triggers. */
export const FIGHTER_PRESETS: Record<string, FighterOptions> = {
  yuji: {
    hairStyle: 'spiky',
    hairColor: '#ff65ad',
    hairDark: '#d63e85',
    outfit: '#141827',
    outfitDark: '#0a0c15',
    accent: '#d7262e',
    accentDark: '#8e1720',
    trim: '#f4b63c',
    hood: true,
  },
  todo: {
    hairStyle: 'topknot',
    hairColor: '#17121a',
    hairDark: '#0e0b11',
    outfit: '#131622',
    outfitDark: '#090b12',
    accent: '#f4b63c',
    accentDark: '#a86f14',
    trim: '#f4b63c',
    bulk: 1.16,
    size: 1.07,
  },
  gojo: {
    hairStyle: 'spiky',
    hairColor: '#eef2ff',
    hairDark: '#c7d2fe',
    outfit: '#101a33',
    outfitDark: '#070c1a',
    accent: '#3b82f6',
    accentDark: '#1d4ed8',
    trim: '#93c5fd',
    browColor: '#93a4c8',
    blindfold: true,
  },
  sukuna: {
    hairStyle: 'wild',
    hairColor: '#ff7aa2',
    hairDark: '#c93d68',
    outfit: '#190d14',
    outfitDark: '#0d060a',
    accent: '#ef3340',
    accentDark: '#941722',
    trim: '#f5c451',
    bulk: 1.1,
    size: 1.05,
    marks: true,
  },
  megumi: {
    hairStyle: 'spiky',
    hairColor: '#1c2338',
    hairDark: '#0e1322',
    outfit: '#0f1424',
    outfitDark: '#070a13',
    accent: '#6366f1',
    accentDark: '#3730a3',
    trim: '#a5b4fc',
  },
  yuta: {
    hairStyle: 'slick',
    hairColor: '#15111c',
    hairDark: '#0a0810',
    outfit: '#ebe7df',
    outfitDark: '#b9b3a8',
    accent: '#2563eb',
    accentDark: '#1e3a8a',
    trim: '#60a5fa',
    blade: true,
  },
  hakari: {
    hairStyle: 'wild',
    hairColor: '#f5c451',
    hairDark: '#c18b1e',
    outfit: '#2a1606',
    outfitDark: '#140b03',
    accent: '#f5c451',
    accentDark: '#a86f14',
    trim: '#4ade80',
    browColor: '#8a6a1e',
  },
};
