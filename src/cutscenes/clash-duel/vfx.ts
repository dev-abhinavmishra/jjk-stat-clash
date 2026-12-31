// 3D cursed-energy effects for the clash duel. Everything is evaluated
// statelessly from the timelines in fxEvents.ts so seeking stays exact.
import * as THREE from 'three';
import {
  BEAMS,
  BURSTS,
  CARVES,
  COLORS,
  DUST,
  ORBS,
  RINGS,
  SLASHES,
  TRAILS,
  type FxColor,
} from './fxEvents';
import { evalRoot, type RootPose } from './timeline';
import { GOJO_ROOT, SUKUNA_ROOT } from './timeline';

const _trailRoot: RootPose = { x: 0, y: 0, z: 0, yaw: 0 };
const _orbPos = new THREE.Vector3();
import type { Actor } from './actors';

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}
function smooth(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function makeGlowTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.28)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}
function makeSmokeTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 9; i++) {
    const x = 34 + hash(i * 3.1) * 60;
    const y = 34 + hash(i * 5.3) * 60;
    const r = 22 + hash(i * 7.7) * 26;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.42)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}
// Round 15b: jagged street carve. A white-hot cut core, crimson-hot edges and branch cracks on
// transparency; drawn additively on the asphalt so the cut path reads from the beat 3 cameras.
function makeCarveTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const n = 16;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 512;
    const taper = Math.sin((i / n) * Math.PI) * 0.65 + 0.35;
    const y = 48 + Math.sin(i * 2.7 + 1.3) * 10 * taper + (hash(i * 3.1 + 2) - 0.5) * 12 * taper;
    pts.push([x, y]);
  }
  const stroke = (width: number, color: string, blur = 0) => {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (blur > 0) {
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
  };
  stroke(36, 'rgba(255,40,40,0.34)', 18);
  stroke(21, 'rgba(255,86,60,0.72)', 8);
  stroke(9, 'rgba(255,226,208,0.95)');
  stroke(3.6, 'rgba(255,255,255,1)');
  // branch cracks off the main cut
  ctx.lineCap = 'round';
  for (let i = 2; i < n - 1; i += 2) {
    const [x, y] = pts[i];
    const dir = hash(i * 5.7) > 0.5 ? 1 : -1;
    const len = 10 + hash(i * 2.3) * 16;
    ctx.strokeStyle = 'rgba(255,96,72,0.78)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (hash(i * 1.9) - 0.5) * 26, y + dir * len);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function makeRingTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 70, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.05)');
  g.addColorStop(0.86, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.93, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
// Hand-drawn slash crescent: rough brush arc, thick in the middle, tapering tails.
function makeSlashTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.lineCap = 'round';
  const arc = (
    radius: number,
    lw: number,
    style: string,
    alpha: number,
    jitter: number,
    seed: number
  ) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = style;
    ctx.lineWidth = lw;
    // several rough passes for a dry-brush feel
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      const a0 = -0.95 + pass * 0.05;
      const a1 = 0.95 - pass * 0.04;
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const a = a0 + ((a1 - a0) * i) / steps;
        const r =
          radius +
          Math.sin(a * 3.3 + seed + pass) * jitter +
          (hash(i * 3.7 + seed + pass * 11) - 0.5) * jitter * 0.9;
        const x = 256 + Math.cos(a * 1.0) * r * 0.5;
        const y = 256 + Math.sin(a * 1.55) * r * 1.0;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = lw * (1 - pass * 0.26);
      ctx.stroke();
    }
    ctx.restore();
  };
  // outer crimson glow pass, mid body, white-hot core
  arc(205, 74, 'rgba(255,255,255,1)', 0.35, 10, 1);
  arc(200, 44, 'rgba(255,255,255,1)', 0.85, 8, 2);
  arc(196, 18, 'rgba(255,255,255,1)', 1, 6, 3);
  return new THREE.CanvasTexture(c);
}

interface PointBuf {
  points: THREE.Points;
  pos: Float32Array;
  col: Float32Array;
  alpha: Float32Array;
  size: Float32Array;
  max: number;
  count: number;
  geo: THREE.BufferGeometry;
  mat: THREE.ShaderMaterial;
}

function makePointBuf(max: number, map: THREE.Texture, additive: boolean): PointBuf {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(max * 3);
  const col = new Float32Array(max * 3);
  const alpha = new Float32Array(max);
  const size = new Float32Array(max);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uScale: { value: 800 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aAlpha; attribute float aSize;
      varying vec3 vColor; varying float vAlpha;
      uniform float uScale;
      void main() {
        vColor = aColor; vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / max(0.15, -mv.z), 1.0, 420.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap; varying vec3 vColor; varying float vAlpha;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        float a = t.a * vAlpha;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vColor * t.rgb, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, pos, col, alpha, size, max, count: 0, geo, mat };
}

class PointWriter {
  constructor(private b: PointBuf) {}
  begin() {
    this.b.count = 0;
  }
  push(x: number, y: number, z: number, r: number, g: number, bl: number, a: number, s: number) {
    const b = this.b;
    if (b.count >= b.max) return;
    const i = b.count++;
    b.pos[i * 3] = x;
    b.pos[i * 3 + 1] = y;
    b.pos[i * 3 + 2] = z;
    b.col[i * 3] = r;
    b.col[i * 3 + 1] = g;
    b.col[i * 3 + 2] = bl;
    b.alpha[i] = a;
    b.size[i] = s;
  }
  end() {
    const b = this.b;
    b.geo.setDrawRange(0, b.count);
    (b.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (b.geo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
    (b.geo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
    (b.geo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
  }
}

const _rgbCache = new Map<string, [number, number, number]>();
function cssToRgb(css: string): [number, number, number] {
  let v = _rgbCache.get(css);
  if (!v) {
    const c = new THREE.Color(css);
    v = [c.r, c.g, c.b];
    _rgbCache.set(css, v);
  }
  return v;
}

interface TrailRibbon {
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  pos: Float32Array;
  col: Float32Array;
  n: number;
}

const TRAIL_N = 16;

export class Vfx {
  readonly group = new THREE.Group();
  private sparks: PointBuf;
  private smoke: PointBuf;
  private sparkW: PointWriter;
  private smokeW: PointWriter;
  private slashPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private decalPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private carvePool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private ringPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private beamPool: {
    outer: THREE.Mesh;
    core: THREE.Mesh;
    outerMat: THREE.ShaderMaterial;
    coreMat: THREE.ShaderMaterial;
  }[] = [];
  private orbPool: {
    glow: THREE.Sprite;
    core: THREE.Sprite;
    glowMat: THREE.SpriteMaterial;
    coreMat: THREE.SpriteMaterial;
  }[] = [];
  private trails: TrailRibbon[] = [];
  private light: THREE.PointLight;
  private slashTex: THREE.Texture;
  private carveTex: THREE.Texture;
  private ringTex: THREE.Texture;
  private glowTex: THREE.Texture;
  private smokeTex: THREE.Texture;
  private tmpQ = new THREE.Quaternion();
  private tmpV = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);

  constructor() {
    this.glowTex = makeGlowTex();
    this.smokeTex = makeSmokeTex();
    this.ringTex = makeRingTex();
    this.slashTex = makeSlashTex();
    this.carveTex = makeCarveTex();

    this.sparks = makePointBuf(1100, this.glowTex, true);
    this.smoke = makePointBuf(420, this.smokeTex, false);
    this.sparkW = new PointWriter(this.sparks);
    this.smokeW = new PointWriter(this.smoke);
    this.group.add(this.smoke.points, this.sparks.points);

    // slash arc pool
    const slashGeo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.slashTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        color: 0xffffff,
      });
      const mesh = new THREE.Mesh(slashGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.slashPool.push({ mesh, mat });
    }
    // ground cut decal pool
    const decalGeo = new THREE.PlaneGeometry(1, 1);
    decalGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.slashTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        color: 0xffffff,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(decalGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.decalPool.push({ mesh, mat });
    }
    // street carve pool (round 15b)
    const carveGeo = new THREE.PlaneGeometry(1, 1);
    carveGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.carveTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        color: 0xffffff,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(carveGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.carvePool.push({ mesh, mat });
    }
    // ring pool
    const ringGeo = new THREE.PlaneGeometry(2, 2);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.ringTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        color: 0xffffff,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.ringPool.push({ mesh, mat });
    }
    // beam pool (soft energy column: fresnel tube + flowing streaks)
    const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
    beamGeo.translate(0, 0.5, 0);
    const beamVert = `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = -mv.xyz;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }`;
    const beamFrag = `
      uniform vec3 uColor; uniform float uAlpha; uniform float uTime; uniform float uSeed; uniform float uStreak;
      varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      void main() {
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float tube = pow(facing, 1.7);
        float streak = 0.66 + 0.34 * sin(vUv.y * 46.0 - uTime * 42.0 + vUv.x * 14.0 + uSeed * 3.0);
        float pulse = 0.85 + 0.15 * sin(vUv.y * 13.0 + uTime * 17.0 + uSeed);
        float ends = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float a = pow(facing, 1.1) * ends * uAlpha;
        vec3 col = uColor * (0.5 + 1.1 * tube) * mix(1.0, streak * pulse, uStreak);
        gl_FragColor = vec4(col, a);
      }`;
    const mkBeamMat = (seed: number, streak: number) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(0xffffff) },
          uAlpha: { value: 0 },
          uTime: { value: 0 },
          uSeed: { value: seed },
          uStreak: { value: streak },
        },
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
    for (let i = 0; i < 5; i++) {
      const outerMat = mkBeamMat(i * 3.7 + 1.3, 1.0);
      const coreMat = mkBeamMat(i * 5.1 + 2.7, 0.35);
      const outer = new THREE.Mesh(beamGeo, outerMat);
      const core = new THREE.Mesh(beamGeo, coreMat);
      outer.visible = core.visible = false;
      outer.frustumCulled = core.frustumCulled = false;
      this.group.add(outer, core);
      this.beamPool.push({ outer, core, outerMat, coreMat });
    }
    // orb sprites
    for (let i = 0; i < 8; i++) {
      const glowMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffffff,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      });
      const coreMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffffff,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      });
      const glow = new THREE.Sprite(glowMat);
      const core = new THREE.Sprite(coreMat);
      glow.visible = core.visible = false;
      this.group.add(glow, core);
      this.orbPool.push({ glow, core, glowMat, coreMat });
    }
    // one pooled point light that follows the dominant orb / blast
    this.light = new THREE.PointLight(0x66aaff, 0, 14, 1.6);
    this.group.add(this.light);

    // trail ribbons
    const n = TRAIL_N;
    for (let i = 0; i < TRAILS.length; i++) {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((n + 1) * 2 * 3);
      const col = new Float32Array((n + 1) * 2 * 3);
      const idx: number[] = [];
      for (let k = 0; k < n; k++) {
        const a = k * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      geo.setAttribute(
        'position',
        new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)
      );
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setIndex(idx);
      const mat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.group.add(mesh);
      this.trails.push({ mesh, geo, pos, col, n });
    }
  }

  update(
    T: number,
    time: number,
    cam: THREE.PerspectiveCamera,
    viewHeight: number,
    actors: { gojo: Actor; sukuna: Actor }
  ) {
    // ------------------------------------------------ particle buffers
    this.sparkW.begin();
    this.smokeW.begin();

    // bursts
    for (let bi = 0; bi < BURSTS.length; bi++) {
      const b = BURSTS[bi];
      const age = T - b.t;
      if (age < 0 || age > b.d) continue;
      const u = age / b.d;
      const [cr, cg, cb] = cssToRgb(COLORS[b.color].glow);
      const [wr, wg, wb] = cssToRgb(COLORS[b.color].core);
      const g = b.gravity ?? 0;
      const dir = b.dir ?? [0, 1, 0];
      const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
      const dx = dir[0] / dl,
        dy = dir[1] / dl,
        dz = dir[2] / dl;
      for (let i = 0; i < b.n; i++) {
        const s1 = hash(bi * 91.7 + i * 3.1);
        const s2 = hash(bi * 53.3 + i * 7.9 + 1);
        const s3 = hash(bi * 17.1 + i * 5.3 + 2);
        const s4 = hash(bi * 71.9 + i * 11.7 + 3);
        const sp = b.speed * (0.35 + s1 * 0.85);
        // random direction blended toward the burst direction by spread
        const theta = s2 * Math.PI * 2;
        const zc = s3 * 2 - 1;
        const rr = Math.sqrt(Math.max(0, 1 - zc * zc));
        let vx = Math.cos(theta) * rr,
          vy = zc,
          vz = Math.sin(theta) * rr;
        const spread = b.spread ?? 0.6;
        vx = vx * spread + dx * (1 - spread);
        vy = vy * spread + dy * (1 - spread);
        vz = vz * spread + dz * (1 - spread);
        const t2 = age;
        const x = b.pos[0] + vx * sp * t2 * (1 - 0.35 * u);
        const y = b.pos[1] + vy * sp * t2 * (1 - 0.35 * u) - 0.5 * g * t2 * t2;
        const z = b.pos[2] + vz * sp * t2 * (1 - 0.35 * u);
        const lifeFade = Math.pow(1 - u, 1.4);
        const warm = s4 > 0.55 ? 1 : 0;
        const r = warm ? wr : cr,
          gg = warm ? wg : cg,
          bl = warm ? wb : cb;
        this.sparkW.push(
          x,
          y,
          z,
          r * lifeFade,
          gg * lifeFade,
          bl * lifeFade,
          1,
          (b.size ?? 0.05) * (0.7 + s4 * 0.8) * (0.6 + 0.4 * (1 - u))
        );
      }
    }

    // orb charge-in particles (spiral inflow) + orb sprites + light
    let lightSet = false;
    let orbIdx = 0;
    for (const o of ORBS) {
      if (T < o.t0 || T > o.t1 + 0.28) continue;
      const k = clamp01((T - o.t0) / (o.t1 - o.t0));
      const pos = this.orbPos(o, T, actors, _orbPos);
      const orbR = o.r0 + (o.r1 - o.r0) * Math.pow(k, o.attack ?? 1.4);
      // burst at the end (blue / red / merged purple)
      let burstR = 0;
      const over = T - o.t1;
      if (over > 0 && over < 0.28) {
        const bu = over / 0.28;
        burstR = (o.burst ?? 0) * (1 - Math.pow(1 - bu, 2.2));
        orbSpriteUse(
          this.orbPool,
          orbIdx++,
          pos,
          burstR * 2.4,
          COLORS[o.color].glow,
          1 - bu,
          COLORS[o.color].core,
          1 - bu
        );
        if (o.light && !lightSet) {
          this.light.position.copy(pos);
          this.light.color.set(COLORS[o.color].glow);
          this.light.intensity = o.light * (1 - bu) * 8;
          lightSet = true;
        }
      } else if (over <= 0) {
        const fadeIn = smooth(o.t0, o.t0 + 0.12, T);
        orbSpriteUse(
          this.orbPool,
          orbIdx++,
          pos,
          orbR * 3.6,
          COLORS[o.color].glow,
          0.95 * fadeIn,
          COLORS[o.color].core,
          fadeIn
        );
        if (o.light && !lightSet) {
          this.light.position.copy(pos);
          this.light.color.set(COLORS[o.color].glow);
          this.light.intensity = o.light * (0.4 + 0.6 * k) * 8;
          lightSet = true;
        }
        this.sparkW.push(pos.x, pos.y, pos.z, 1, 1, 1, 0.9, orbR * 1.5);
      }
      if (o.particles) {
        const [cr, cg, cb] = cssToRgb(COLORS[o.color].glow);
        for (let i = 0; i < 18; i++) {
          const ph = (time * (0.55 + (i % 3) * 0.12) + i / 18) % 1;
          const ang = i * 2.399 + time * (i % 2 ? 2.2 : -1.8);
          const rad = (o.r1 * 3.2 + 0.5) * (1 - ph) + orbR * 0.5;
          const tilt = (hash(i * 3.3 + o.t0) - 0.5) * 1.4;
          const px = pos.x + Math.cos(ang) * rad * 0.55;
          const py = pos.y + Math.sin(ang) * rad * 0.35 + tilt * rad * 0.25;
          const pz = pos.z + Math.sin(ang * 1.3) * rad * 0.7;
          const a = Math.sin(ph * Math.PI);
          this.sparkW.push(px, py, pz, cr * a, cg * a, cb * a, a, 0.055 + 0.05 * (1 - ph));
        }
      }
    }
    // hide unused orb sprites
    for (let i = orbIdx; i < this.orbPool.length; i++) {
      this.orbPool[i].glow.visible = false;
      this.orbPool[i].core.visible = false;
    }
    if (!lightSet) this.light.intensity = 0;

    // ---------------------------------------------------------- slashes
    let si = 0,
      di = 0;
    for (const s of SLASHES) {
      const age = T - s.t;
      if (age < -0.02) continue;
      const u = age / s.dur;
      const [cr, cg, cb] = cssToRgb(COLORS[s.color].glow);
      const [wr, wg, wb] = cssToRgb(COLORS[s.color].core);
      const dx = s.to[0] - s.from[0],
        dy = s.to[1] - s.from[1],
        dz = s.to[2] - s.from[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      const ux = dx / len,
        uz = dz / len;
      if (u >= 0 && u <= 1.06 && si < this.slashPool.length) {
        const p = this.slashPool[si++];
        const px = s.from[0] + dx * u,
          py = s.from[1] + dy * u,
          pz = s.from[2] + dz * u;
        p.mesh.visible = true;
        p.mesh.position.set(px, py, pz);
        // billboard towards camera, then roll along the travel tilt
        p.mesh.quaternion.copy(cam.quaternion);
        const roll = s.tilt + (ux >= 0 ? 0 : Math.PI) + Math.sin(age * 22) * 0.05;
        p.mesh.rotateZ(roll);
        const sc = s.size * 2.35;
        const pop = 0.75 + 0.35 * Math.sin(clamp01(u) * Math.PI);
        p.mesh.scale.set(sc, sc, 1);
        const env = smooth(0, 0.12, u) * (1 - smooth(0.72, 1.06, u));
        p.mat.color.setRGB(
          cr * (0.75 + 0.5 * pop),
          cg * (0.75 + 0.5 * pop),
          cb * (0.75 + 0.5 * pop)
        );
        p.mat.opacity = env;
        // trailing sparks behind the crescent tip
        const nt = s.trail ? 8 : 0;
        for (let k = 0; k < nt; k++) {
          const back = (k + 1) * 0.055;
          const tu = u - back;
          if (tu < 0) continue;
          const hx = s.from[0] + dx * tu,
            hy = s.from[1] + dy * tu,
            hz = s.from[2] + dz * tu;
          const fade = (1 - k / nt) * env;
          const jitter = (hash(k * 3.3 + s.t * 17) - 0.5) * 0.35 * s.size;
          const wgt = k % 3 === 0 ? 1 : 0;
          this.sparkW.push(
            hx,
            hy + jitter,
            hz + jitter * 0.5,
            (wgt ? wr : cr) * fade,
            (wgt ? wg : cg) * fade,
            (wgt ? wb : cb) * fade,
            fade,
            0.085 * s.size
          );
        }
      }
      // glowing ground cut after the slash lands
      if (s.ground && u > 0.92 && di < this.decalPool.length) {
        const dAge = age - s.dur * 0.92;
        if (dAge >= 0 && dAge < 2.4) {
          const d = this.decalPool[di++];
          d.mesh.visible = true;
          d.mesh.position.set(s.to[0], 0.035, s.to[2]);
          d.mesh.rotation.y = Math.atan2(-dz, dx);
          const cutLen = 2.2;
          d.mesh.scale.set(cutLen * 1.35, 0.32, 1);
          const fade = Math.pow(1 - dAge / 2.4, 1.3);
          d.mat.color.setRGB(cr * fade, cg * fade, cb * fade);
          d.mat.opacity = Math.min(1, dAge / 0.05) * 0.95 * fade + 0.0001;
        }
      }
    }
    for (let i = si; i < this.slashPool.length; i++) this.slashPool[i].mesh.visible = false;
    for (let i = di; i < this.decalPool.length; i++) this.decalPool[i].mesh.visible = false;

    // ---------------------------------------------------------- street carves
    let cvi = 0;
    for (const c of CARVES) {
      const age = T - c.t;
      if (age < 0 || age > c.life) continue;
      if (cvi >= this.carvePool.length) break;
      const p = this.carvePool[cvi++];
      const dx = c.to[0] - c.from[0];
      const dz = c.to[1] - c.from[1];
      const len = Math.hypot(dx, dz) || 1;
      const grow = 1 - Math.pow(1 - Math.min(1, age / 0.16), 3);
      const hot = Math.exp(-age * 5.5);
      const fadeOut = Math.min(1, Math.max(0, (c.life - age) / 0.35));
      p.mesh.visible = true;
      // anchored at the slash entry point so the cut races toward the far end
      p.mesh.position.set(c.from[0] + dx * 0.5 * grow, 0.045, c.from[1] + dz * 0.5 * grow);
      p.mesh.rotation.set(0, -Math.atan2(dz, dx), 0);
      p.mesh.scale.set(len * (0.06 + 0.94 * grow), 1, c.width * (0.72 + 0.28 * grow));
      // white-hot flare on arrival, cools to a steady ember, then fades at the end of the beat
      p.mat.color.setRGB(1, 0.8 + 0.2 * hot, 0.72 + 0.28 * hot);
      p.mat.opacity = Math.min(1, age / 0.05) * fadeOut * (0.74 + 0.26 * hot);
    }
    for (let i = cvi; i < this.carvePool.length; i++) this.carvePool[i].mesh.visible = false;

    // ------------------------------------------------------------- rings
    let ri = 0;
    for (const r of RINGS) {
      if (T < r.t || T > r.t + r.d) continue;
      if (ri >= this.ringPool.length) break;
      const u = (T - r.t) / r.d;
      const p = this.ringPool[ri++];
      const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - u, 2.4));
      const [cr, cg, cb] = cssToRgb(COLORS[r.color].glow);
      const fade = Math.pow(1 - u, 1.5);
      p.mesh.visible = true;
      p.mesh.position.set(r.pos[0], r.pos[1], r.pos[2]);
      if (r.flat) {
        p.mesh.rotation.set(-Math.PI / 2, 0, 0);
      } else {
        p.mesh.quaternion.copy(cam.quaternion);
      }
      p.mesh.scale.set(rad, rad, 1);
      p.mat.color.setRGB(cr * fade, cg * fade, cb * fade);
      p.mat.opacity = Math.min(1, u * 12) * fade;
    }
    for (let i = ri; i < this.ringPool.length; i++) this.ringPool[i].mesh.visible = false;

    // ------------------------------------------------------------- beams
    let bi2 = 0;
    for (const b of BEAMS) {
      if (T < b.t0 || T > b.t1) continue;
      if (bi2 >= this.beamPool.length) break;
      const p = this.beamPool[bi2++];
      const age = T - b.t0;
      const span = b.t1 - b.t0;
      const u = age / span;
      const env = smooth(0, 0.08, u) * (1 - smooth(0.62, 1, u));
      const rad = (b.r0 + (b.r1 - b.r0) * Math.pow(clamp01(u * 1.6), 0.8)) * env;
      const from = this.tmpV.set(b.from[0], b.from[1], b.from[2]);
      const to = new THREE.Vector3(b.to[0], b.to[1], b.to[2]);
      const dir = to.clone().sub(from);
      const len = dir.length();
      this.tmpQ.setFromUnitVectors(this.up, dir.normalize());
      const [cr, cg, cb] = cssToRgb(COLORS[b.color].glow);
      for (const [mesh, rScale, col, op] of [
        [p.outer, 1.0, [cr, cg, cb], 0.85],
        [p.core, 0.44, [1, 1, 1], 0.95],
      ] as [THREE.Mesh, number, number[], number][]) {
        mesh.visible = true;
        mesh.position.copy(from);
        mesh.quaternion.copy(this.tmpQ);
        mesh.scale.set(rad * rScale, len, rad * rScale);
        const mat = mesh.material as THREE.ShaderMaterial;
        (mat.uniforms.uColor.value as THREE.Color).setRGB(col[0], col[1], col[2]);
        mat.uniforms.uAlpha.value = op * env;
        mat.uniforms.uTime.value = time;
      }
    }
    for (let i = bi2; i < this.beamPool.length; i++) {
      this.beamPool[i].outer.visible = false;
      this.beamPool[i].core.visible = false;
    }

    // ------------------------------------------------------ smoke / dust
    for (let di2 = 0; di2 < DUST.length; di2++) {
      const d = DUST[di2];
      const age = T - d.t;
      if (age < 0 || age > d.d) continue;
      const u = age / d.d;
      const [cr, cg, cb] = cssToRgb(d.color);
      for (let i = 0; i < d.n; i++) {
        const s1 = hash(di2 * 31.7 + i * 3.3),
          s2 = hash(di2 * 13.1 + i * 9.7 + 1),
          s3 = hash(di2 * 7.7 + i * 5.9 + 2);
        const ang = s1 * Math.PI * 2;
        const dist = (d.r0 + (d.r1 - d.r0) * Math.pow(u, 0.7)) * (0.25 + s2 * 0.85);
        const px = d.pos[0] + Math.cos(ang) * dist;
        const py = Math.max(0.2, d.pos[1] + 0.35 * (d.rise ?? 0.6) * u + (s3 - 0.3) * dist * 0.5);
        const pz = d.pos[2] + Math.sin(ang) * dist * 0.55;
        const fade = Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.5;
        const size = (0.7 + s3 * 0.9) * (0.55 + u * 1.3) * (0.6 + d.r1 * 0.35);
        this.smokeW.push(px, py, pz, cr, cg, cb, fade, size);
      }
    }

    this.sparkW.end();
    this.smokeW.end();
    const uScale = viewHeight * 0.5 * cam.projectionMatrix.elements[5];
    (this.sparks.mat.uniforms.uScale as { value: number }).value = uScale;
    (this.smoke.mat.uniforms.uScale as { value: number }).value = uScale;

    // ---------------------------------------------------------- ribbons
    for (let ti = 0; ti < TRAILS.length; ti++) {
      const tr = TRAILS[ti];
      const rib = this.trails[ti];
      if (T < tr.t0 || T > tr.t1 + 0.25) {
        rib.mesh.visible = false;
        continue;
      }
      rib.mesh.visible = true;
      const keys = tr.actor === 'gojo' ? GOJO_ROOT : SUKUNA_ROOT;
      const [cr, cg, cb] = cssToRgb(COLORS[tr.color].glow);
      const n = rib.n;
      for (let k = 0; k <= n; k++) {
        const tt = T - k * 0.022;
        const rp = evalRoot(keys, Math.max(0, tt), _trailRoot);
        const fx = Math.sin(rp.yaw);
        const fz = Math.cos(rp.yaw);
        const p0 = rp.x + fz * tr.lat;
        const p1 = rp.y + tr.h + Math.sin(time * 9 + k) * 0.05;
        const p2 = rp.z - fx * tr.lat;
        const fade =
          Math.pow(1 - k / n, 1.3) *
          smooth(tr.t0, tr.t0 + 0.08, T) *
          (1 - smooth(tr.t1, tr.t1 + 0.25, T));
        const w = tr.width * (0.35 + 0.65 * (k / n));
        rib.pos[k * 6] = p0;
        rib.pos[k * 6 + 1] = p1 - w;
        rib.pos[k * 6 + 2] = p2;
        rib.pos[k * 6 + 3] = p0;
        rib.pos[k * 6 + 4] = p1 + w;
        rib.pos[k * 6 + 5] = p2;
        rib.col[k * 6] = cr * fade;
        rib.col[k * 6 + 1] = cg * fade;
        rib.col[k * 6 + 2] = cb * fade;
        rib.col[k * 6 + 3] = cr * fade * 1.25;
        rib.col[k * 6 + 4] = cg * fade * 1.25;
        rib.col[k * 6 + 5] = cb * fade * 1.25;
      }
      (rib.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (rib.geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  private orbPos(
    o: (typeof ORBS)[number],
    T: number,
    actors: { gojo: Actor; sukuna: Actor },
    out: THREE.Vector3
  ): THREE.Vector3 {
    if (o.follow === 'world') {
      const k = clamp01((T - o.t0) / (o.t1 - o.t0));
      const e = 1 - Math.pow(1 - k, 1.7);
      out.set(
        o.pos![0] + (o.offset[0] - o.pos![0]) * e,
        o.pos![1] + (o.offset[1] - o.pos![1]) * e,
        o.pos![2] + (o.offset[2] - o.pos![2]) * e
      );
      return out;
    }
    const rp = (o.follow === 'gojo' ? actors.gojo : actors.sukuna).rootPose;
    const fx = Math.sin(rp.yaw);
    const fz = Math.cos(rp.yaw);
    out.set(
      rp.x + fx * o.offset[0] + fz * o.offset[2],
      rp.y + o.offset[1],
      rp.z + fz * o.offset[0] - fx * o.offset[2]
    );
    return out;
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose?.();
    });
    this.sparks.mat.dispose();
    this.smoke.mat.dispose();
    this.slashTex.dispose();
    this.carveTex.dispose();
    this.ringTex.dispose();
    this.glowTex.dispose();
    this.smokeTex.dispose();
    this.group.removeFromParent();
  }
}

function orbSpriteUse(
  pool: {
    glow: THREE.Sprite;
    core: THREE.Sprite;
    glowMat: THREE.SpriteMaterial;
    coreMat: THREE.SpriteMaterial;
  }[],
  idx: number,
  pos: THREE.Vector3,
  glowScale: number,
  glowColor: string,
  glowOp: number,
  coreColor: string,
  coreOp: number
) {
  if (idx >= pool.length) return;
  const p = pool[idx];
  p.glow.visible = true;
  p.glow.position.copy(pos);
  p.glow.scale.set(glowScale, glowScale, 1);
  p.glowMat.color.set(glowColor);
  p.glowMat.opacity = Math.max(0, Math.min(1, glowOp));
  p.core.visible = true;
  p.core.position.copy(pos);
  p.core.scale.set(glowScale * 0.42, glowScale * 0.42, 1);
  p.coreMat.color.set(coreColor);
  p.coreMat.opacity = Math.max(0, Math.min(1, coreOp));
}
