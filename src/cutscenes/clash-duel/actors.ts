// Fighter actors: loads the CC0 Broadside GLBs, converts them to banded toon
// shading with a fresnel rim light, adds wobbling ink outline hulls and drives
// clips + root motion + custom posed keyframes from the timeline.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  evalRoot,
  evalClip,
  evalPoses,
  evalArms,
  type RootKey,
  type ClipSeg,
  type PoseSeg,
  type ArmsKey,
  type RootPose,
} from './timeline';

export interface ActorConfig {
  id: 'gojo' | 'sukuna';
  file: string; // file name inside the models folder
  rootKeys: RootKey[];
  clips: ClipSeg[];
  poses: PoseSeg[];
  /** Optional four-arm rig parented to the spine (Sukuna). */
  arms?: ArmsKey[];
  rimColor: number;
  inkColor: number;
  outline: number;
}

function makeGradientMap(): THREE.DataTexture {
  // 3-step toon ramp: shadow / half-tone / lit
  const steps = new Uint8Array([74, 74, 74, 168, 168, 255, 255, 255]);
  const tex = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

interface RimUniforms {
  uRimColor: { value: THREE.Color };
  uRimPower: { value: number };
  uRimStrength: { value: number };
}

function makeToonMaterial(
  src: THREE.Material,
  gradientMap: THREE.DataTexture,
  rimColor: THREE.Color
): THREE.MeshToonMaterial {
  const srcAny = src as THREE.MeshBasicMaterial;
  const mat = new THREE.MeshToonMaterial({
    map: srcAny.map ?? null,
    color: 0xffffff,
    gradientMap,
    alphaTest: srcAny.alphaTest ?? 0,
  });
  if (src.side === THREE.DoubleSide) mat.side = THREE.DoubleSide;
  const uniforms: RimUniforms = {
    uRimColor: { value: rimColor.clone() },
    uRimPower: { value: 2.4 },
    uRimStrength: { value: 0.9 },
  };
  (mat.userData as { rim?: RimUniforms }).rim = uniforms;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = uniforms.uRimColor;
    shader.uniforms.uRimPower = uniforms.uRimPower;
    shader.uniforms.uRimStrength = uniforms.uRimStrength;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'uniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimStrength;\nvoid main() {'
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 rimDir = normalize(vViewPosition);
          float rim = 1.0 - clamp(dot(normalize(normal), rimDir), 0.0, 1.0);
          outgoingLight += uRimColor * pow(rim, uRimPower) * uRimStrength;
        }
        #include <opaque_fragment>`
      );
  };
  mat.customProgramCacheKey = () => 'clash-duel-toon-rim';
  return mat;
}

interface OutlineHandle {
  mat: THREE.MeshBasicMaterial;
  thick: { value: number };
}

function makeOutline(
  baseThickness: number,
  color: number,
  sharedTime: { value: number }
): OutlineHandle {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const thick = { value: baseThickness };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedTime;
    shader.uniforms.uThick = thick;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uTime;\nuniform float uThick;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3( position );
        float inkWobble = 0.7 + 0.42 * sin(uTime * 11.0 + position.y * 27.0 + position.x * 19.0 + position.z * 13.0);
        transformed += normal * (uThick * inkWobble);`
      );
  };
  mat.customProgramCacheKey = () => 'clash-duel-outline';
  return { mat, thick };
}

export class Actor {
  readonly id: 'gojo' | 'sukuna';
  readonly holder = new THREE.Group();
  readonly hand = {
    right: new THREE.Vector3(),
    left: new THREE.Vector3(),
    head: new THREE.Vector3(),
    chest: new THREE.Vector3(),
  };
  rootPose: RootPose = { x: 0, y: 0, z: 0, yaw: 0 };

  private cfg: ActorConfig;
  private scene: THREE.Object3D;
  private mixer: THREE.AnimationMixer;
  private clips = new Map<string, THREE.AnimationClip>();
  private actions = new Map<string, THREE.AnimationAction>();
  private durations: Record<string, number> = {};
  private bones = new Map<string, THREE.Bone>();
  private skinned: THREE.SkinnedMesh[] = [];
  private rimUniforms: RimUniforms[] = [];
  private outlines: OutlineHandle[] = [];
  private outlineRoots: THREE.Object3D[] = [];
  private activeClipIndex = -1;
  private activeAction: THREE.AnimationAction | null = null;
  private sharedTime = { value: 0 };
  private tmpEuler = new THREE.Euler();
  private tmpQuat = new THREE.Quaternion();
  private baseOutline = 0;
  private outlineBoost = 1;
  private armsRoot: THREE.Group | null = null;
  private armRigs: { shoulder: THREE.Group; elbow: THREE.Group; top: boolean; sgn: number }[] = [];
  private armDisposables: { dispose?: () => void }[] = [];

  constructor(gltf: GLTF, anims: THREE.AnimationClip[], cfg: ActorConfig) {
    this.cfg = cfg;
    this.id = cfg.id;
    this.scene = gltf.scene;
    this.holder.name = `clash-${cfg.id}`;
    this.holder.add(this.scene);
    this.baseOutline = cfg.outline;

    for (const c of anims) {
      this.clips.set(c.name, c);
      this.durations[c.name] = c.duration;
    }
    this.mixer = new THREE.AnimationMixer(this.scene);

    const gradientMap = makeGradientMap();
    const rimColor = new THREE.Color(cfg.rimColor);
    const inkMatBody = makeOutline(cfg.outline, cfg.inkColor, this.sharedTime);
    const inkMatProp = makeOutline(cfg.outline * 0.5, cfg.inkColor, this.sharedTime);
    this.outlines.push(inkMatBody, inkMatProp);

    const baseMeshes: THREE.Mesh[] = [];
    this.scene.traverse((o) => {
      if (o instanceof THREE.Bone) {
        this.bones.set(o.name, o);
      }
      if ((o as THREE.Mesh).isMesh) baseMeshes.push(o as THREE.Mesh);
    });

    for (const mesh of baseMeshes) {
      // The unlit CC0 source meshes ship without normals. Lit toon shading and
      // the ink hulls both need them, so derive smooth vertex normals once.
      const geo = mesh.geometry as THREE.BufferGeometry;
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const srcMat = mesh.material as THREE.Material;
      const matName = srcMat?.name ?? '';
      const isBody = /Mat1|Mat2|Transparency/.test(matName);
      if (isBody) {
        const toon = makeToonMaterial(srcMat, gradientMap, rimColor);
        if (/Mat1_Blend|Transparency/.test(matName)) {
          toon.transparent = true;
          toon.alphaTest = 0.05;
          toon.depthWrite = false;
        }
        mesh.material = toon;
        const rim = (toon.userData as { rim?: RimUniforms }).rim;
        if (rim) this.rimUniforms.push(rim);
      }
      mesh.frustumCulled = false;

      if (mesh instanceof THREE.SkinnedMesh) {
        this.skinned.push(mesh);
        const o = new THREE.SkinnedMesh(mesh.geometry, inkMatBody.mat);
        o.name = mesh.name + '_outline';
        o.bindMode = mesh.bindMode;
        o.bind(mesh.skeleton, mesh.bindMatrix);
        o.bindMatrixInverse.copy(mesh.bindMatrixInverse);
        o.position.copy(mesh.position);
        o.quaternion.copy(mesh.quaternion);
        o.scale.copy(mesh.scale);
        o.frustumCulled = false;
        o.renderOrder = -1;
        mesh.parent?.add(o);
        this.outlineRoots.push(o);
      } else if (mesh.parent) {
        const o = new THREE.Mesh(mesh.geometry, inkMatProp.mat);
        o.position.copy(mesh.position);
        o.quaternion.copy(mesh.quaternion);
        o.scale.copy(mesh.scale);
        o.frustumCulled = false;
        o.renderOrder = -1;
        mesh.parent.add(o);
        this.outlineRoots.push(o);
      }
    }
    if (cfg.arms && cfg.arms.length) this.buildArms();
  }

  // Four-arm rig for Sukuna. Parented to the Spine2 bone with a rest-pose offset so
  // the extra arms inherit every lean, crouch and fall of the skeleton while posing
  // in holder space (+X = character's left, +Y = up, +Z = forward).
  private buildArms() {
    const spine = this.bones.get('Spine2');
    if (!spine) return;
    this.scene.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(spine.matrixWorld).invert();
    const root = new THREE.Group();
    root.name = 'sukuna-extra-arms';
    // Zero out the rest-pose translation so the rig pivots at the Spine2 joint itself;
    // keep the inverse rotation + scale so the rest frame matches holder space.
    inv.decompose(new THREE.Vector3(), root.quaternion, root.scale);
    root.position.set(0, 0, 0);
    spine.add(root);
    this.armsRoot = root;

    const inkMat = this.outlines[1].mat;
    const skin = new THREE.MeshBasicMaterial({ color: 0x5a1822 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x1c070c });
    const palm = new THREE.MeshBasicMaterial({ color: 0x8a2431 });
    this.armDisposables.push(skin, dark, palm);
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material) => {
      this.armDisposables.push(geo);
      const m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false;
      parent.add(m);
      if (mat !== inkMat) {
        const o = new THREE.Mesh(geo, inkMat);
        o.frustumCulled = false;
        o.renderOrder = -1;
        parent.add(o);
      }
      return m;
    };
    for (const top of [true, false]) {
      for (const sgn of [-1, 1]) {
        const shoulder = new THREE.Group();
        shoulder.position.set(sgn * (top ? 0.29 : 0.27), top ? 0.08 : -0.05, top ? -0.14 : -0.16);
        root.add(shoulder);
        // upper arm hangs along -Y from the shoulder pivot
        add(
          shoulder,
          new THREE.CylinderGeometry(0.052, 0.068, 0.3, 7).translate(0, -0.15, 0),
          skin
        );
        add(
          shoulder,
          new THREE.CylinderGeometry(0.073, 0.073, 0.034, 7).translate(0, -0.19, 0),
          dark
        );
        const elbow = new THREE.Group();
        elbow.position.set(0, -0.3, 0);
        shoulder.add(elbow);
        add(elbow, new THREE.CylinderGeometry(0.042, 0.056, 0.28, 7).translate(0, -0.14, 0), skin);
        add(elbow, new THREE.CylinderGeometry(0.06, 0.06, 0.028, 7).translate(0, -0.085, 0), dark);
        add(elbow, new THREE.BoxGeometry(0.1, 0.12, 0.055).translate(0, -0.33, 0.004), palm);
        for (const fx of [-0.033, 0, 0.033]) {
          const claw = new THREE.ConeGeometry(0.016, 0.13, 4);
          claw.rotateX(Math.PI);
          claw.translate(fx, -0.455, 0.01);
          add(elbow, claw, dark);
        }
        const thumb = new THREE.ConeGeometry(0.017, 0.11, 4);
        thumb.rotateX(Math.PI);
        thumb.translate(sgn * 0.062, -0.375, 0.018);
        add(elbow, thumb, dark);
        this.armRigs.push({ shoulder, elbow, top, sgn });
      }
    }
    root.visible = false;
  }

  private poseArms(T: number) {
    if (!this.armsRoot) return;
    const st = evalArms(this.cfg.arms ?? [], T);
    if (!st) {
      if (this.armsRoot.visible) this.armsRoot.visible = false;
      return;
    }
    this.armsRoot.visible = true;
    const { w, raise, spread, swing } = st;
    for (const rig of this.armRigs) {
      const { shoulder, elbow, top, sgn } = rig;
      const side = top ? 0 : 1.25;
      // top pair rises up and out behind the shoulders, bottom pair spreads wide (X silhouette)
      const base = top
        ? 0.42 + 1.42 * raise + 0.22 * spread * raise
        : 0.5 + 0.82 * raise + 0.42 * spread * raise;
      const sway = Math.sin(T * 1.9 + sgn * 0.9 + side) * 0.055;
      const osc = T * 15.5 + sgn * 1.6 + side;
      const sw = swing * 0.9 * Math.sin(osc);
      shoulder.rotation.set(
        -(0.1 * spread * raise) + sw * 0.5 + sway * 0.6,
        sgn * (-0.2 * spread * raise + (top ? 0 : -0.1 * raise)),
        sgn * (base + sway + sw * 0.35)
      );
      elbow.rotation.set(-(0.22 + 0.4 * spread * raise) + swing * 0.8 * Math.sin(osc + 2.0), 0, 0);
      shoulder.scale.setScalar(0.3 + 0.7 * w);
      shoulder.visible = w > 0.01;
    }
  }

  static async load(
    loader: GLTFLoader,
    base: string,
    cfg: ActorConfig,
    anims: THREE.AnimationClip[]
  ): Promise<Actor> {
    const gltf = await loader.loadAsync(`${base}/${cfg.file}`);
    return new Actor(gltf, anims, cfg);
  }

  get sceneObject(): THREE.Object3D {
    return this.holder;
  }

  setInkTime(time: number) {
    this.sharedTime.value = time;
  }

  // Thicker, rougher ink lines during heavy beats (clamped for perf/quality).
  setInkBoost(boost: number) {
    this.outlineBoost = boost;
    const b = this.outlines[0];
    b.thick.value = this.baseOutline * boost;
    const p = this.outlines[1];
    p.thick.value = this.baseOutline * 0.5 * boost;
  }

  setRim(color: THREE.Color, strength: number, power = 2.4) {
    for (const u of this.rimUniforms) {
      u.uRimColor.value.copy(color);
      u.uRimStrength.value = strength;
      u.uRimPower.value = power;
    }
  }

  // Deterministic pose evaluation for time T.
  sample(T: number) {
    const rp = evalRoot(this.cfg.rootKeys, T);
    this.rootPose = rp;
    this.holder.position.set(rp.x, rp.y, rp.z);
    this.holder.rotation.y = rp.yaw;

    const clipInfo = evalClip(this.cfg.clips, T, this.durations);
    if (clipInfo.index !== this.activeClipIndex) {
      this.activeClipIndex = clipInfo.index;
      let act = this.actions.get(clipInfo.seg.clip);
      if (!act) {
        const clip = this.clips.get(clipInfo.seg.clip);
        if (clip) {
          act = this.mixer.clipAction(clip);
          act.setLoop(THREE.LoopRepeat, Infinity);
          act.clampWhenFinished = true;
          this.actions.set(clipInfo.seg.clip, act);
        }
      }
      if (this.activeAction && this.activeAction !== act) this.activeAction.stop();
      if (act) {
        act.reset();
        act.enabled = true;
        act.setEffectiveWeight(1);
        act.play();
      }
      this.activeAction = act ?? null;
    }
    if (this.activeAction) {
      this.activeAction.time = clipInfo.local;
      this.mixer.update(0);
    }

    // custom posed keyframes layered on top of the clip
    const poses = evalPoses(this.cfg.poses, T);
    for (const [boneName, p] of poses) {
      const bone = this.bones.get(boneName);
      if (!bone) continue;
      this.tmpEuler.set(p.e[0], p.e[1], p.e[2], 'XYZ');
      this.tmpQuat.setFromEuler(this.tmpEuler);
      bone.quaternion.slerp(this.tmpQuat, p.w);
    }
    this.poseArms(T);
    this.holder.updateMatrixWorld(true);
  }

  // World positions of hands/head/chest from the evaluated pose.
  updateAnchors() {
    const get = (name: string, out: THREE.Vector3) => {
      const b = this.bones.get(name);
      if (b) b.getWorldPosition(out);
      else out.set(this.holder.position.x, this.holder.position.y + 1.2, this.holder.position.z);
      return out;
    };
    get('RightHand', this.hand.right);
    get('LeftHand', this.hand.left);
    get('Head', this.hand.head);
    get('Spine2', this.hand.chest);
  }

  setMorph(name: string, weight: number) {
    for (const s of this.skinned) {
      const dict = s.morphTargetDictionary;
      const inf = s.morphTargetInfluences;
      if (!dict || !inf) continue;
      const idx = dict[name];
      if (idx !== undefined) inf[idx] = weight;
    }
  }

  dispose() {
    this.mixer.stopAllAction();
    for (const a of this.actions.values()) a.stop();
    for (const o of this.outlineRoots) o.removeFromParent();
    this.outlineRoots = [];
    for (const o of this.outlines) o.mat.dispose();
    if (this.armsRoot) {
      this.armsRoot.removeFromParent();
      this.armsRoot = null;
    }
    for (const d of this.armDisposables) d.dispose?.();
    this.armDisposables = [];
    this.armRigs = [];
    this.holder.removeFromParent();
    this.holder.clear();
  }
}
