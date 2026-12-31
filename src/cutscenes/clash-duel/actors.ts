// Fighter actors: loads the CC0 Broadside GLBs, converts them to banded toon
// shading with a fresnel rim light, adds wobbling ink outline hulls and drives
// clips + root motion + custom posed keyframes from the timeline.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  evalRoot,
  evalClip,
  evalPoses,
  type RootKey,
  type ClipSeg,
  type PoseSeg,
  type RootPose,
} from './timeline';

export interface ActorConfig {
  id: 'gojo' | 'sukuna';
  file: string; // file name inside the models folder
  rootKeys: RootKey[];
  clips: ClipSeg[];
  poses: PoseSeg[];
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
    this.holder.removeFromParent();
    this.holder.clear();
  }
}
