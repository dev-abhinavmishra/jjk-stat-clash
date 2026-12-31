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
  evalIk,
  type RootKey,
  type ClipSeg,
  type PoseSeg,
  type ArmsKey,
  type IkSeg,
  type IkState,
  type RootPose,
  type ActiveClip,
  type PoseState,
} from './timeline';
import { CATCH_ARMS } from './timeline';

// Reused scratch objects for the four-arm rig and the lock IK (no per-frame allocations).
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _v5 = new THREE.Vector3();
const _v6 = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _q3 = new THREE.Quaternion();
const _q4 = new THREE.Quaternion();
const _q5 = new THREE.Quaternion();
const _q6 = new THREE.Quaternion();
const _e1 = new THREE.Euler();
const _e2 = new THREE.Euler();
const _ikTarget = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const clampAbs = (v: number, m: number) => Math.max(-m, Math.min(m, v));
const _m1 = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const _m3 = new THREE.Matrix4();
const _m4 = new THREE.Matrix4();
const _armMats = [
  new THREE.Matrix4(),
  new THREE.Matrix4(),
  new THREE.Matrix4(),
  new THREE.Matrix4(),
];

export interface ActorConfig {
  id: 'gojo' | 'sukuna';
  file: string; // file name inside the models folder
  rootKeys: RootKey[];
  clips: ClipSeg[];
  poses: PoseSeg[];
  /** Optional four-arm rig parented to the spine (Sukuna). */
  arms?: ArmsKey[];
  /** Optional two-bone IK arm targets (clash lock). */
  ik?: IkSeg[];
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
  private ikStates: IkState[] = [];
  private armsState = { w: 0, raise: 0, spread: 0, swing: 0, reach: 0, clamp: 0 };
  private clipState: ActiveClip = { index: 0, seg: { t: 0, clip: '' }, local: 0 };
  private poseStates: PoseState[] = [];
  private baseOutline = 0;
  private outlineBoost = 1;
  private armsRoot: THREE.Group | null = null;
  private armRigs: {
    shoulder: THREE.Group;
    elbow: THREE.Group;
    wrist: THREE.Group;
    fingers: THREE.Group[];
    thumb: THREE.Group;
    top: boolean;
    sgn: number;
  }[] = [];
  private armDisposables: { dispose?: () => void }[] = [];
  private armMeshes: {
    mesh: THREE.InstancedMesh;
    joints: THREE.Object3D[];
    armOf: number[];
  }[] = [];
  private armsShown = false;
  private nudgeX = 0;
  private nudgeZ = 0;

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

  // Four-arm rig for Sukuna. Parented to the Spine2 bone, but re-anchored every frame:
  // the rig follows the chest's world position while its frame stays aligned to the
  // holder's yaw with the spine's tilt/twist damped and clamped. That stops hard torso
  // twists from swinging or shearing the four shoulder pivots, and the computed local
  // scale cancels the bone's scale so the arms never inherit non-uniform shear.
  private buildArms() {
    const spine = this.bones.get('Spine2');
    if (!spine) return;
    const root = new THREE.Group();
    root.name = 'sukuna-extra-arms';
    spine.add(root);
    this.armsRoot = root;

    const inkMat = this.outlines[1].mat;
    const skin = new THREE.MeshBasicMaterial({ color: 0x5a1822 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x1c070c });
    const palm = new THREE.MeshBasicMaterial({ color: 0x8a2431 });
    this.armDisposables.push(skin, dark, palm);

    // Round 5: the rig is drawn with InstancedMesh parts shared across the four arms -
    // 7 parts x (fill + ink outline) = 14 draws instead of 72 separate meshes. The joint
    // groups still drive the motion; each instance matrix copies its joint's world matrix.
    const shoulders: THREE.Group[] = [];
    const elbows: THREE.Group[] = [];
    const wrists: THREE.Group[] = [];
    const fingersAll: THREE.Group[] = [];
    const fingerArm: number[] = [];
    const thumbs: THREE.Group[] = [];
    for (const top of [true, false]) {
      for (const sgn of [-1, 1]) {
        const ri = shoulders.length;
        const shoulder = new THREE.Group();
        shoulder.position.set(sgn * (top ? 0.29 : 0.27), top ? 0.08 : -0.05, top ? -0.14 : -0.16);
        root.add(shoulder);
        shoulders.push(shoulder);
        const elbow = new THREE.Group();
        elbow.position.set(0, -0.3, 0);
        shoulder.add(elbow);
        elbows.push(elbow);
        // wrist pivot: palm box, three clawed fingers and a thumb, each hinged at its knuckle
        const wrist = new THREE.Group();
        wrist.position.set(0, -0.29, 0);
        elbow.add(wrist);
        wrists.push(wrist);
        const fingers: THREE.Group[] = [];
        for (const fx of [-0.036, 0, 0.036]) {
          const fg = new THREE.Group();
          fg.position.set(fx, -0.105, 0.008);
          wrist.add(fg);
          fingers.push(fg);
          fingersAll.push(fg);
          fingerArm.push(ri);
        }
        const thumb = new THREE.Group();
        thumb.position.set(sgn * 0.058, -0.05, 0.02);
        thumb.rotation.z = sgn * 0.6;
        wrist.add(thumb);
        thumbs.push(thumb);
        this.armRigs.push({ shoulder, elbow, wrist, fingers, thumb, top, sgn });
      }
    }
    const inst = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      joints: THREE.Object3D[],
      armOf: number[]
    ) => {
      this.armDisposables.push(geo);
      const mats = mat === inkMat ? [mat] : [mat, inkMat];
      for (let mi = 0; mi < mats.length; mi++) {
        const im = new THREE.InstancedMesh(geo, mats[mi], joints.length);
        im.frustumCulled = false;
        im.matrixAutoUpdate = false;
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if (mats[mi] === inkMat) im.renderOrder = -1;
        im.visible = false;
        this.holder.add(im);
        this.armMeshes.push({ mesh: im, joints, armOf });
      }
    };
    const armOf = (arr: THREE.Object3D[]) => arr.map((_, i) => i);
    // upper arm hangs along -Y from the shoulder pivot
    inst(
      new THREE.CylinderGeometry(0.052, 0.068, 0.3, 7).translate(0, -0.15, 0),
      skin,
      shoulders,
      armOf(shoulders)
    );
    inst(
      new THREE.CylinderGeometry(0.073, 0.073, 0.034, 7).translate(0, -0.19, 0),
      dark,
      shoulders,
      armOf(shoulders)
    );
    inst(
      new THREE.CylinderGeometry(0.042, 0.056, 0.28, 7).translate(0, -0.14, 0),
      skin,
      elbows,
      armOf(elbows)
    );
    inst(
      new THREE.CylinderGeometry(0.06, 0.06, 0.028, 7).translate(0, -0.085, 0),
      dark,
      elbows,
      armOf(elbows)
    );
    inst(
      new THREE.BoxGeometry(0.1, 0.1, 0.055).translate(0, -0.055, 0.004),
      palm,
      wrists,
      armOf(wrists)
    );
    const claw = new THREE.ConeGeometry(0.017, 0.135, 4);
    claw.rotateX(Math.PI);
    claw.translate(0, -0.0675, 0);
    inst(claw, dark, fingersAll, fingerArm);
    const tg = new THREE.ConeGeometry(0.018, 0.12, 4);
    tg.rotateX(Math.PI);
    tg.translate(0, -0.06, 0.006);
    inst(tg, dark, thumbs, armOf(thumbs));
    root.visible = false;
  }

  // Root nudge used by the lock distance hold (metres, world x/z). Reset to 0 every frame
  // in `applyRuntime` before sampling, then set once if the hold solver pulls the roots in.
  setRootNudge(x: number, z: number) {
    this.nudgeX = x;
    this.nudgeZ = z;
  }

  private poseArms(T: number) {
    if (!this.armsRoot) return;
    const st = evalArms(this.cfg.arms ?? [], T, this.armsState);
    if (!st) {
      if (this.armsShown) {
        for (let pi = 0; pi < this.armMeshes.length; pi++) this.armMeshes[pi].mesh.visible = false;
        this.armsShown = false;
      }
      if (this.armsRoot.visible) this.armsRoot.visible = false;
      return;
    }
    this.armsRoot.visible = true;
    const { w, raise, spread, swing, reach, clamp } = st;
    const root = this.armsRoot;
    const spine = this.bones.get('Spine2');
    if (spine) {
      // Re-anchor the rig: chest position, holder yaw, damped/clamped spine tilt + twist.
      // Scratch objects (_v1.., _q1..) are reused every frame - no allocations here.
      const spWorld = _v1;
      const scWorld = _v2;
      const sqWorld = _q1;
      spine.matrixWorld.decompose(spWorld, sqWorld, scWorld);
      _e1.set(0, this.holder.rotation.y, 0);
      const holderYawQ = _q2.setFromEuler(_e1);
      const rel = _q3.copy(holderYawQ).invert().multiply(sqWorld);
      const e = _e2.setFromQuaternion(rel, 'YXZ');
      // Reuse _e1 for the clamped Euler and _v3 for the world position.
      const tilt = _q4.setFromEuler(
        _e1.set(
          clampAbs(e.x, 0.35) * 0.45,
          clampAbs(e.y, 0.5) * 0.35,
          clampAbs(e.z, 0.35) * 0.45,
          'YXZ'
        )
      );
      const worldQ = holderYawQ.multiply(tilt);
      const worldP = _v3.copy(spWorld);
      worldP.y += 0.015 + 0.05 * raise * w;
      const invQ = _q5.copy(sqWorld).invert();
      // invS reuses scWorld in place (inverse scale cancels the bone scale).
      scWorld.set(1 / (scWorld.x || 1), 1 / (scWorld.y || 1), 1 / (scWorld.z || 1));
      root.position.copy(worldP).sub(spWorld).applyQuaternion(invQ).multiply(scWorld);
      root.quaternion.copy(invQ).multiply(worldQ);
      root.scale.copy(scWorld);
    }
    if (reach > 0.001) root.updateMatrixWorld(true);
    for (let ri = 0; ri < this.armRigs.length; ri++) {
      const rig = this.armRigs[ri];
      const { shoulder, elbow, wrist, fingers, thumb, top, sgn } = rig;
      const side = top ? 0 : 1.25;
      // top pair rises up and out behind the shoulders, bottom pair spreads wide (X silhouette)
      const base = top
        ? 0.42 + 1.42 * raise + 0.22 * spread * raise
        : 0.5 + 0.82 * raise + 0.42 * spread * raise;
      const sway = Math.sin(T * 1.9 + sgn * 0.9 + side) * 0.055;
      const osc = T * 15.5 + sgn * 1.6 + side + (top ? 0 : 0.8);
      const sw = swing * 0.9 * Math.sin(osc);
      shoulder.rotation.set(
        -(0.1 * spread * raise) + sw * 0.5 + sway * 0.6,
        sgn * (-0.2 * spread * raise + (top ? 0 : -0.1 * raise)),
        sgn * (base + sway + sw * 0.35)
      );
      elbow.rotation.set(-(0.22 + 0.4 * spread * raise) + swing * 0.8 * Math.sin(osc + 2.0), 0, 0);
      // wrist: snaps with every rake, rolls lazily otherwise
      wrist.rotation.set(
        0.26 * Math.sin(osc * 0.93 + ri * 0.7) * (0.35 + 0.65 * swing) + 0.16 * spread * raise,
        0,
        sgn * 0.22 * Math.sin(osc * 0.71 + side + 1.3) * (0.4 + 0.6 * swing)
      );
      // fingers: flare open on the wind-up, rake shut on the swing
      const open = 0.5 + 0.5 * Math.sin(osc + 0.6) * (0.35 + 0.65 * Math.min(1, swing + 0.35));
      for (let fi = 0; fi < fingers.length; fi++) {
        const curl = 0.35 + 0.85 * open + 0.12 * Math.sin(T * 3.1 + fi * 1.3 + ri);
        fingers[fi].rotation.x = -curl;
        fingers[fi].rotation.z = sgn * 0.06 * (fi - 1) * (1 - open);
      }
      thumb.rotation.x = -0.25 - 0.55 * open;

      // Round 15b: kick catch. The top pair (the two extra arms) shoots forward through analytic
      // two-bone IK to the shin of Gojo's frozen kick (CATCH_ARMS), claws open on the reach,
      // then closes and locks around the leg at contact; the lower pair holds the four-arm
      // silhouette and pulls back as a counterweight.
      if (reach > 0.001) {
        if (top) {
          const spec = CATCH_ARMS.find((c) => c.sgn === sgn);
          if (spec) {
            _v4.set(
              spec.open[0] + (spec.clamp[0] - spec.open[0]) * clamp,
              spec.open[1] + (spec.clamp[1] - spec.open[1]) * clamp,
              spec.open[2] + (spec.clamp[2] - spec.open[2]) * clamp
            );
            _m2.copy(root.matrixWorld).invert();
            _v4.applyMatrix4(_m2); // target in arm-root space
            _vA.set(_v4.x - sgn * 0.29, _v4.y - 0.08, _v4.z + 0.14);
            const L = Math.min(0.585, Math.max(0.14, _vA.length()));
            _vB.copy(_vA).normalize(); // shoulder -> target direction (w)
            const a = 0.3;
            const b = 0.29;
            const cosA = Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L)));
            const angA = Math.acos(cosA);
            const cosB = Math.max(-1, Math.min(1, (L * L - a * a - b * b) / (2 * a * b)));
            const bend = Math.acos(cosB);
            // elbow pole: flare out to this arm's own side and down, in arm-root space
            _vC.set(0.2, -0.85, -sgn * 0.7);
            _vC.addScaledVector(_vB, -_vC.dot(_vB));
            if (_vC.lengthSq() < 1e-6) _vC.set(0, -1, 0);
            _vC.normalize();
            // upper-arm direction (clamped L may be shorter than the raw target distance)
            _vD.copy(_vB).multiplyScalar(Math.cos(angA)).addScaledVector(_vC, Math.sin(angA));
            // forearm direction: (target - shoulder) - (elbow - shoulder), both shoulder-relative
            _v5.copy(_vB).multiplyScalar(L);
            _v3.copy(_vD).multiplyScalar(a);
            _v6.copy(_v5).sub(_v3).normalize();
            // shoulder frame: local -Y -> _vD, local -Z -> bend side (forearm off the upper arm)
            const yAxis = _vA.copy(_vD).multiplyScalar(-1);
            const zAxis = _v5.copy(_v6).addScaledVector(_vD, -_v6.dot(_vD));
            if (zAxis.lengthSq() < 1e-6) zAxis.set(0, 0, -1);
            zAxis.normalize().multiplyScalar(-1);
            const xAxis = _v4.crossVectors(yAxis, zAxis);
            _m3.makeBasis(xAxis, yAxis, zAxis);
            _q1.setFromRotationMatrix(_m3);
            _q2.setFromEuler(shoulder.rotation);
            shoulder.quaternion.copy(_q2.slerp(_q1, reach));
            elbow.rotation.x += (bend - elbow.rotation.x) * reach;
            elbow.rotation.y = 0;
            elbow.rotation.z = 0;
            wrist.rotation.x += (0.2 + 0.7 * clamp - wrist.rotation.x) * reach;
            wrist.rotation.y = 0;
            wrist.rotation.z += (-sgn * 0.2 - wrist.rotation.z) * reach;
            for (let fi = 0; fi < fingers.length; fi++) {
              const curl = 0.3 + 1.05 * clamp + 0.05 * Math.sin(T * 18 + fi * 1.3 + ri);
              fingers[fi].rotation.x += (-curl - fingers[fi].rotation.x) * reach;
              fingers[fi].rotation.z = sgn * 0.05 * (fi - 1);
            }
            thumb.rotation.x += (-0.25 - 0.8 * clamp - thumb.rotation.x) * reach;
          }
        } else {
          shoulder.rotation.x += (0.38 - shoulder.rotation.x) * reach;
          shoulder.rotation.z += (sgn * (base + 0.32) - shoulder.rotation.z) * reach;
          elbow.rotation.x += (-0.5 - elbow.rotation.x) * reach;
        }
      }
    }
    // Bake the joint transforms into the instanced parts. Each arm's parts are scaled about
    // its shoulder by (0.3 + 0.7 * w), the same grow-in the old shoulder.scale gave them.
    this.holder.updateMatrixWorld(true);
    _m1.copy(this.holder.matrixWorld).invert();
    const sc = 0.3 + 0.7 * w;
    for (let ri = 0; ri < this.armRigs.length; ri++) {
      const sh = this.armRigs[ri].shoulder;
      _m2.copy(sh.matrixWorld).invert();
      _armMats[ri]
        .copy(_m1)
        .multiply(sh.matrixWorld)
        .multiply(_m3.makeScale(sc, sc, sc))
        .multiply(_m2);
    }
    for (let pi = 0; pi < this.armMeshes.length; pi++) {
      const part = this.armMeshes[pi];
      part.mesh.visible = true;
      for (let i = 0; i < part.joints.length; i++) {
        _m4.multiplyMatrices(_armMats[part.armOf[i]], part.joints[i].matrixWorld);
        part.mesh.setMatrixAt(i, _m4);
      }
      part.mesh.instanceMatrix.needsUpdate = true;
    }
    this.armsShown = true;
  }

  // Analytic two-bone IK on an arm chain (upper arm -> forearm), solved in world space
  // and blended onto the current local rotations by `w`. The hand bone keeps its pose.
  private solveIkArm(arm: 'left' | 'right', target: THREE.Vector3, pole: THREE.Vector3, w: number) {
    const side = arm === 'left' ? 'Left' : 'Right';
    const upper = this.bones.get(`${side}Arm`);
    const fore = this.bones.get(`${side}ForeArm`);
    const hand = this.bones.get(`${side}Hand`);
    if (!upper || !fore || !hand || !upper.parent || !fore.parent) return;
    // All vectors/quaternions below are module-level scratch objects reused every call.
    const S = _v1;
    const E = _v2;
    const W = _v3;
    upper.getWorldPosition(S);
    fore.getWorldPosition(E);
    hand.getWorldPosition(W);
    const L1 = S.distanceTo(E);
    const L2 = E.distanceTo(W);
    if (L1 < 1e-4 || L2 < 1e-4) return;
    const n = _v4.copy(target).sub(S);
    const rawD = n.length();
    if (rawD < 1e-5) return;
    n.divideScalar(rawD);
    const d = Math.max(Math.abs(L1 - L2) + 0.02, Math.min(L1 + L2 - 0.008, rawD));
    const reach = _v5.copy(S).addScaledVector(n, d);
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const perp = _v6.copy(pole).sub(S);
    perp.sub(_vA.copy(n).multiplyScalar(perp.dot(n)));
    if (perp.lengthSq() < 1e-6) perp.set(0, -1, 0);
    perp.normalize();
    const E2 = _vB.copy(S).addScaledVector(n, a).addScaledVector(perp, h);

    const qp = _q1;
    upper.parent.getWorldQuaternion(qp);
    const q1 = _q2.setFromUnitVectors(
      _vC.copy(E).sub(S).normalize(),
      _vD.copy(E2).sub(S).normalize()
    );
    const qLocal = _q3.copy(qp).invert().multiply(q1).multiply(qp).multiply(upper.quaternion);
    upper.quaternion.slerp(qLocal, w);
    upper.updateWorldMatrix(false, true);

    fore.getWorldPosition(E);
    hand.getWorldPosition(W);
    const qp2 = _q4;
    fore.parent.getWorldQuaternion(qp2);
    const q2 = _q5.setFromUnitVectors(
      _vC.copy(W).sub(E).normalize(),
      _vD.copy(reach).sub(E).normalize()
    );
    const qLocal2 = _q6.copy(qp2).invert().multiply(q2).multiply(qp2).multiply(fore.quaternion);
    fore.quaternion.slerp(qLocal2, w);
    fore.updateWorldMatrix(false, true);
  }

  private solveIk(arms: IkState[]) {
    for (let i = 0; i < arms.length; i++) {
      const a = arms[i];
      _ikTarget.set(a.target[0], a.target[1], a.target[2]);
      _ikPole.set(a.pole[0], a.pole[1], a.pole[2]);
      this.solveIkArm(a.arm, _ikTarget, _ikPole, a.w);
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
    const rp = evalRoot(this.cfg.rootKeys, T, this.rootPose);
    this.rootPose = rp;
    this.holder.position.set(rp.x + this.nudgeX, rp.y, rp.z + this.nudgeZ);
    this.holder.rotation.y = rp.yaw;

    const clipInfo = evalClip(this.cfg.clips, T, this.durations, this.clipState);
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
    const poses = evalPoses(this.cfg.poses, T, this.poseStates);
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i];
      const bone = this.bones.get(p.bone);
      if (!bone) continue;
      this.tmpEuler.set(p.e[0], p.e[1], p.e[2], 'XYZ');
      this.tmpQuat.setFromEuler(this.tmpEuler);
      bone.quaternion.slerp(this.tmpQuat, p.w);
    }
    this.holder.updateMatrixWorld(true);
    // IK arm solve (clash lock): pins wrists to the world contact points on top of the
    // clip + posed torso, so forearms stay in contact whatever the root motion does.
    if (this.cfg.ik && this.cfg.ik.length) {
      const active = evalIk(this.cfg.ik, T, this.ikStates);
      if (active.length) this.solveIk(active);
    }
    this.poseArms(T);
    this.holder.updateMatrixWorld(true);
  }

  private anchor(name: string, out: THREE.Vector3, hx: number, hy: number, hz: number) {
    const b = this.bones.get(name);
    if (b) b.getWorldPosition(out);
    else out.set(hx, hy, hz);
  }

  // World positions of hands/head/chest from the evaluated pose.
  updateAnchors() {
    const hx = this.holder.position.x;
    const hy = this.holder.position.y + 1.2;
    const hz = this.holder.position.z;
    this.anchor('RightHand', this.hand.right, hx, hy, hz);
    this.anchor('LeftHand', this.hand.left, hx, hy, hz);
    this.anchor('Head', this.hand.head, hx, hy, hz);
    this.anchor('Spine2', this.hand.chest, hx, hy, hz);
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
    for (const p of this.armMeshes) p.mesh.removeFromParent();
    this.armMeshes = [];
    this.armsShown = false;
    for (const d of this.armDisposables) d.dispose?.();
    this.armDisposables = [];
    this.armRigs = [];
    this.holder.removeFromParent();
    this.holder.clear();
  }
}
