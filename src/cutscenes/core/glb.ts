import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export type GlbCharacterId = 'yuji' | 'todo' | 'hanami';

const BASE = '/cutscene-assets/models';
const LOOP_CLIPS = new Set([
  'idle',
  'idle_subtle',
  'idle_talking',
  'idle_fold_arms',
  'idle_hurt',
  'fighting_idle',
  'idle_sword',
  'spell_idle',
  'run_anime',
  'jog',
  'sprint',
  'walk',
  'strafe_left',
  'strafe_right',
  'jump_air',
  'ninja_jump_idle',
]);
const BODY_NAMES: Record<GlbCharacterId, string> = {
  yuji: 'Yuji_Body',
  todo: 'Todo_Body',
  hanami: 'Hanami_Body',
};
const ROOT_LIFT: Record<GlbCharacterId, number> = { yuji: 0, todo: 0.06, hanami: 0 };

const loader = new GLTFLoader();
const characterCache = new Map<GlbCharacterId, Promise<THREE.Object3D>>();
let clipCache: Promise<Map<string, THREE.AnimationClip>> | null = null;

function markShared(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.userData.cutsceneShared = true;
    const material = (mesh as unknown as { material?: THREE.Material | THREE.Material[] }).material;
    const list = Array.isArray(material) ? material : material ? [material] : [];
    for (const m of list) {
      m.userData.cutsceneShared = true;
      const map = (m as THREE.MeshBasicMaterial).map;
      if (map) map.userData.cutsceneShared = true;
    }
  });
}

export function loadGlbClips(): Promise<Map<string, THREE.AnimationClip>> {
  if (!clipCache) {
    clipCache = loader
      .loadAsync(`${BASE}/animations.glb`)
      .then((gltf) => {
        const map = new Map<string, THREE.AnimationClip>();
        for (const clip of gltf.animations) map.set(clip.name, clip);
        return map;
      })
      .catch((error) => {
        clipCache = null;
        throw error;
      });
  }
  return clipCache;
}

function loadCharacterSource(id: GlbCharacterId): Promise<THREE.Object3D> {
  let entry = characterCache.get(id);
  if (!entry) {
    entry = loader
      .loadAsync(`${BASE}/${id}.glb`)
      .then((gltf) => {
        gltf.scene.updateMatrixWorld(true);
        markShared(gltf.scene);
        return gltf.scene;
      })
      .catch((error) => {
        characterCache.delete(id);
        throw error;
      });
    characterCache.set(id, entry);
  }
  return entry;
}

export interface GlbPlayOptions {
  loop?: boolean;
  fade?: number;
  timeScale?: number;
  /** Start the clip from a given time in seconds. */
  offset?: number;
  /** Restart the clip even when it is already the active one. */
  restart?: boolean;
}

export interface GlbActor {
  id: GlbCharacterId;
  /** Wrapper placed by the scene; add this to your scene root. */
  root: THREE.Group;
  /** AnimationMixer bound to this actor's cloned rig. */
  mixer: THREE.AnimationMixer;
  play: (clip: string, options?: GlbPlayOptions) => void;
  update: (dt: number) => void;
  setFace: (name: string, value: number) => void;
  setExpression: (values: Record<string, number>) => void;
  getBone: (name: string) => THREE.Object3D | null;
  currentClip: () => string | null;
  setTimeScale: (scale: number) => void;
}

function toLitMaterial(src: THREE.Material, owned: THREE.Material[], glow = 0): THREE.Material {
  const basic = src as THREE.MeshBasicMaterial;
  if (!basic.map) return src;
  const lit = new THREE.MeshStandardMaterial({
    map: basic.map,
    color: basic.color ? basic.color.clone() : new THREE.Color('#ffffff'),
    alphaTest: basic.alphaTest ?? 0.5,
    transparent: basic.transparent,
    opacity: basic.opacity,
    side: basic.side,
    roughness: 0.86,
    metalness: 0,
    depthWrite: basic.depthWrite,
    emissive: glow > 0 ? new THREE.Color('#ffffff') : new THREE.Color('#000000'),
    emissiveMap: glow > 0 ? basic.map : null,
    emissiveIntensity: glow,
  });
  lit.name = `${src.name}_Lit`;
  owned.push(lit);
  return lit;
}

async function createGlbActorUncached(
  id: GlbCharacterId,
  options: { lit?: boolean; glow?: number } = {}
): Promise<GlbActor> {
  const [source, clips] = await Promise.all([loadCharacterSource(id), loadGlbClips()]);
  const model = cloneSkinned(source) as THREE.Object3D;
  const ownedMaterials: THREE.Material[] = [];
  const lit = options.lit !== false;
  const glow = options.glow ?? 0;
  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    if (lit) {
      const material = (mesh as unknown as { material?: THREE.Material | THREE.Material[] })
        .material;
      if (Array.isArray(material)) {
        mesh.material = material.map((m) => toLitMaterial(m, ownedMaterials, glow));
      } else if (material) {
        mesh.material = toLitMaterial(material, ownedMaterials, glow);
      }
    }
  });

  const root = new THREE.Group();
  root.name = `glb-${id}`;
  model.position.y = ROOT_LIFT[id];
  root.add(model);

  const mixer = new THREE.AnimationMixer(model);
  const actions = new Map<string, THREE.AnimationAction>();
  let current: THREE.AnimationAction | null = null;
  let currentName: string | null = null;
  const body = model.getObjectByName(BODY_NAMES[id]) as THREE.Mesh | null;

  const resolveClipName = (clip: string): string => {
    if (clips.has(clip)) return clip;
    return LOOP_CLIPS.has(clip) ? 'idle' : 'idle';
  };

  const actor: GlbActor = {
    id,
    root,
    mixer,
    play(clip, opts = {}) {
      const name = resolveClipName(clip);
      const source = clips.get(name);
      if (!source) return;
      let action = actions.get(name);
      if (!action) {
        action = mixer.clipAction(source);
        actions.set(name, action);
      }
      if (action === current && !opts.restart) {
        action.timeScale = opts.timeScale ?? 1;
        return;
      }
      const loop = opts.loop ?? LOOP_CLIPS.has(name);
      const fade = opts.fade ?? 0.18;
      action.reset();
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop;
      action.timeScale = opts.timeScale ?? 1;
      action.enabled = true;
      if (opts.offset) action.time = opts.offset;
      action.play();
      if (current && current !== action) {
        if (fade > 0) action.crossFadeFrom(current, fade, false);
        else current.stop();
      }
      current = action;
      currentName = name;
    },
    update(dt) {
      if (dt > 0) mixer.update(dt);
    },
    setFace(name, value) {
      if (!body || !body.morphTargetDictionary || !body.morphTargetInfluences) return;
      const index = body.morphTargetDictionary[name];
      if (index !== undefined) body.morphTargetInfluences[index] = value;
    },
    setExpression(values) {
      for (const [name, value] of Object.entries(values)) actor.setFace(name, value);
    },
    getBone(name) {
      return model.getObjectByName(name) || null;
    },
    currentClip() {
      return currentName;
    },
    setTimeScale(scale) {
      if (current) current.timeScale = scale;
    },
  };

  return actor;
}

/** Loads the shared clip library + character GLB and returns one independent actor. */
export async function createGlbActor(
  id: GlbCharacterId,
  options: { lit?: boolean; glow?: number } = {}
): Promise<GlbActor> {
  return createGlbActorUncached(id, options);
}

/** Preloads the GLBs so later cutscenes open instantly. Failures are ignored. */
export function preloadGlbCast(ids: GlbCharacterId[] = ['yuji', 'todo', 'hanami']) {
  for (const id of ids) loadCharacterSource(id).catch(() => undefined);
  loadGlbClips().catch(() => undefined);
}
