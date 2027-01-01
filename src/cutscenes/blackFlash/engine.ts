import * as THREE from 'three';
import {
  buildBlackFlashTimeline,
  clampHits,
  type BlackFlashEvent,
  type BlackFlashOverlayState,
  type BlackFlashPhase,
  type BlackFlashShot,
  type BlackFlashTimeline,
} from './timeline';
import {
  buildHanami,
  buildTodo,
  buildYuji,
  createSharedAssets,
  disposeSharedAssets,
  updateSharedTime,
  type CharacterRig,
  type SharedAssets,
} from './characters';
import { buildStage, type StageRig } from './stage';
import { advanceCutsceneClock } from '../core/engine';
import { cutscenePixelRatio, isLowEndDevice, isSoftwareGL } from '../core/quality';
import { createGlbActor, type GlbActor, type GlbCharacterId } from '../core/glb';

type BfActor = CharacterRig & { glb: GlbActor | null };

function makeGlbSlot(): BfActor {
  const make = () => new THREE.Group();
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  return {
    root,
    rig,
    hips: make(),
    torso: make(),
    head: make(),
    armL: make(),
    armR: make(),
    foreL: make(),
    foreR: make(),
    legL: make(),
    legR: make(),
    shinL: make(),
    shinR: make(),
    fistR: new THREE.Object3D(),
    glb: null,
  };
}

const HANAMI_START_X = 2.85;
const HANAMI_ATTACK_X = 2.35;
const HANAMI_Z = -0.35;
const TODO_HOME = new THREE.Vector3(-4.35, 0, -1.45);
const YUJI_HOME = new THREE.Vector3(-2.85, 0, 0.65);
const VICTORY_SPOT = new THREE.Vector3(-1.8, 0, 0.85);
const READY_SPOTS: Array<[number, number]> = [
  [-2.8, 0.6],
  [-2.5, -0.75],
  [-2.9, 0.55],
  [-2.4, -0.65],
  [-2.75, 0.5],
];
const KNOCKBACK = 0.24;
const FINAL_LAUNCH = 1.5;
const PUNCH_DIST = 1.22;

const POSE_KEYS = [
  'rigY',
  'rigRX',
  'rigRZ',
  'torsoX',
  'torsoY',
  'torsoZ',
  'headX',
  'headY',
  'headZ',
  'armLX',
  'armLY',
  'armLZ',
  'foreLX',
  'foreLY',
  'foreLZ',
  'armRX',
  'armRY',
  'armRZ',
  'foreRX',
  'foreRY',
  'foreRZ',
  'legLX',
  'legLY',
  'legLZ',
  'shinLX',
  'legRX',
  'legRY',
  'legRZ',
  'shinRX',
] as const;

type PoseKey = (typeof POSE_KEYS)[number];
type Pose = Record<PoseKey, number>;

function makePose(partial: Partial<Pose> = {}): Pose {
  const pose = {} as Pose;
  for (const key of POSE_KEYS) pose[key] = 0;
  return { ...pose, ...partial };
}

function lerpPose(a: Pose, b: Pose, u: number): Pose {
  const out = {} as Pose;
  const k = clamp01(u);
  for (const key of POSE_KEYS) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
}

function clamped(pose: Pose, t: number, amp = 1): Pose {
  return {
    ...pose,
    rigY: pose.rigY + Math.sin(t * 2.15) * 0.011 * amp,
    torsoX: pose.torsoX + Math.sin(t * 2.15 + 0.6) * 0.013 * amp,
    headY: pose.headY + Math.sin(t * 1.1) * 0.025 * amp,
  };
}

// ---- Yuji poses ----
const YUJI_GUARD = makePose({
  rigY: -0.06,
  torsoX: 0.1,
  torsoY: -0.12,
  headY: 0.12,
  armLX: -0.85,
  armLZ: 0.12,
  foreLX: -1.45,
  armRX: -0.65,
  armRZ: -0.15,
  foreRX: -1.55,
  legLX: -0.26,
  legLZ: 0.14,
  shinLX: 0.42,
  legRX: 0.22,
  legRZ: -0.14,
  shinRX: 0.3,
});
const YUJI_COIL = makePose({
  rigY: -0.27,
  torsoX: 0.2,
  torsoY: -0.6,
  headY: 0.45,
  armRX: 0.75,
  armRZ: -0.35,
  foreRX: -1.5,
  armLX: -1.15,
  armLZ: 0.22,
  foreLX: -1.3,
  legLX: -0.42,
  legLZ: 0.18,
  shinLX: 0.78,
  legRX: 0.34,
  legRZ: -0.18,
  shinRX: 0.55,
});
const YUJI_DASH = makePose({
  rigY: -0.08,
  rigRX: 0.34,
  torsoX: 0.12,
  torsoY: 0.25,
  headY: -0.2,
  armRX: 0.55,
  armRZ: -0.25,
  foreRX: -1.55,
  armLX: -1.2,
  armLZ: 0.2,
  foreLX: -1.0,
  legLX: -0.85,
  legLZ: 0.1,
  shinLX: 0.95,
  legRX: 0.7,
  legRZ: -0.12,
  shinRX: 0.35,
});
const YUJI_PUNCH = makePose({
  rigY: -0.14,
  rigRX: 0.06,
  torsoX: 0.18,
  torsoY: 0.62,
  headY: -0.45,
  armRX: -1.58,
  armRZ: 0.06,
  foreRX: -0.04,
  armLX: 0.8,
  armLZ: 0.35,
  foreLX: -0.55,
  legLX: -0.62,
  legLZ: 0.14,
  shinLX: 0.72,
  legRX: 0.52,
  legRZ: -0.16,
  shinRX: 0.2,
});
const YUJI_DODGE = makePose({
  rigY: -0.42,
  rigRX: 0.1,
  torsoX: 0.42,
  torsoY: -0.3,
  headX: -0.2,
  headY: 0.2,
  armLX: -0.9,
  armLZ: 0.3,
  foreLX: -1.3,
  armRX: -0.5,
  armRZ: -0.3,
  foreRX: -1.3,
  legLX: -0.75,
  legLZ: 0.25,
  shinLX: 1.2,
  legRX: 0.55,
  legRZ: -0.3,
  shinRX: 0.9,
});
const YUJI_RECOIL = makePose({
  rigY: -0.06,
  torsoX: 0.02,
  torsoY: 0.2,
  headY: -0.15,
  armRX: -0.35,
  armRZ: -0.2,
  foreRX: -0.8,
  armLX: -0.5,
  armLZ: 0.25,
  foreLX: -1.1,
  legLX: -0.35,
  legLZ: 0.14,
  shinLX: 0.5,
  legRX: 0.3,
  legRZ: -0.14,
  shinRX: 0.3,
});
const YUJI_VICTORY = makePose({
  torsoX: -0.06,
  torsoY: 0.15,
  headX: -0.06,
  headY: -0.1,
  armRX: -0.22,
  armRZ: -0.3,
  foreRX: -0.35,
  armLX: 0.05,
  armLZ: 0.22,
  foreLX: -0.25,
  legLX: -0.12,
  legLZ: 0.17,
  shinLX: 0.16,
  legRX: 0.12,
  legRZ: -0.17,
  shinRX: 0.16,
});

// ---- Todo poses ----
const TODO_IDLE = makePose({
  torsoX: -0.04,
  torsoY: 0.05,
  headY: -0.05,
  armLX: 0.04,
  armLZ: 0.72,
  foreLX: -0.25,
  foreLZ: -1.05,
  armRX: 0.04,
  armRZ: -0.72,
  foreRX: -0.25,
  foreRZ: 1.05,
  legLX: -0.08,
  legLZ: 0.14,
  shinLX: 0.14,
  legRX: 0.08,
  legRZ: -0.14,
  shinRX: 0.14,
});
const TODO_CLAP_OPEN = makePose({
  rigY: -0.02,
  torsoX: 0.05,
  torsoY: 0.06,
  armLX: -1.15,
  armLZ: 0.28,
  foreLX: -1.05,
  armRX: -1.15,
  armRZ: -0.28,
  foreRX: -1.05,
  legLX: -0.1,
  legLZ: 0.14,
  shinLX: 0.16,
  legRX: 0.1,
  legRZ: -0.14,
  shinRX: 0.16,
});
const TODO_CLAP_CLOSED = makePose({
  rigY: -0.04,
  torsoX: 0.08,
  torsoY: 0.06,
  armLX: -1.22,
  armLZ: -0.22,
  foreLX: -1.15,
  armRX: -1.22,
  armRZ: 0.22,
  foreRX: -1.15,
  legLX: -0.12,
  legLZ: 0.14,
  shinLX: 0.18,
  legRX: 0.12,
  legRZ: -0.14,
  shinRX: 0.18,
});

// ---- Hanami poses ----
const HANAMI_IDLE = makePose({
  torsoX: 0.16,
  torsoY: 0.05,
  headX: 0.08,
  headY: -0.08,
  armLX: -0.15,
  armLZ: 0.18,
  foreLX: -0.45,
  armRX: 0.12,
  armRZ: -0.2,
  foreRX: -0.25,
  legLX: -0.12,
  legLZ: 0.12,
  shinLX: 0.26,
  legRX: 0.1,
  legRZ: -0.12,
  shinRX: 0.24,
});
const HANAMI_WINDUP = makePose({
  torsoX: -0.12,
  torsoY: -0.55,
  headX: -0.1,
  headY: 0.3,
  armRX: -2.3,
  armRZ: -0.25,
  foreRX: -0.55,
  armLX: -0.6,
  armLZ: 0.4,
  foreLX: -0.5,
  legLX: -0.35,
  legLZ: 0.15,
  shinLX: 0.55,
  legRX: 0.25,
  legRZ: -0.16,
  shinRX: 0.35,
});
const HANAMI_SLASH = makePose({
  rigY: -0.08,
  torsoX: 0.36,
  torsoY: 0.5,
  headX: 0.05,
  headY: -0.3,
  armRX: -0.65,
  armRZ: 0.2,
  foreRX: -0.15,
  armLX: 0.5,
  armLZ: 0.45,
  foreLX: -0.35,
  legLX: -0.65,
  legLZ: 0.16,
  shinLX: 0.7,
  legRX: 0.45,
  legRZ: -0.16,
  shinRX: 0.3,
});
const HANAMI_HIT = makePose({
  rigY: -0.06,
  torsoX: -0.38,
  torsoY: -0.2,
  headX: -0.3,
  armLX: -0.5,
  armLZ: 0.75,
  foreLX: -0.6,
  armRX: 0.25,
  armRZ: -0.65,
  foreRX: -0.5,
  legLX: -0.35,
  legLZ: 0.2,
  shinLX: 0.5,
  legRX: 0.2,
  legRZ: -0.2,
  shinRX: 0.45,
});
const HANAMI_STAGGER = makePose({
  rigY: -0.02,
  torsoX: -0.25,
  torsoY: 0.22,
  headX: -0.15,
  armLX: -0.4,
  armLZ: 0.55,
  foreLX: -0.5,
  armRX: 0.15,
  armRZ: -0.5,
  foreRX: -0.4,
  legLX: -0.25,
  legLZ: 0.18,
  shinLX: 0.4,
  legRX: 0.25,
  legRZ: -0.18,
  shinRX: 0.35,
});
const HANAMI_FALLEN = makePose({
  rigY: 0.38,
  rigRX: -1.25,
  torsoX: 0.1,
  headX: 0.2,
  armLX: -0.3,
  armLZ: 0.9,
  foreLX: -0.4,
  armRX: 0.2,
  armRZ: -0.9,
  foreRX: -0.4,
  legLX: -0.45,
  legLZ: 0.25,
  shinLX: 0.5,
  legRX: -0.25,
  legRZ: -0.25,
  shinRX: 0.35,
});

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}
function smooth(u: number): number {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
}
function easeOutCubic(u: number): number {
  const k = clamp01(u);
  return 1 - Math.pow(1 - k, 3);
}
function v3(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}
function readyVec(i: number): THREE.Vector3 {
  const spot = READY_SPOTS[Math.max(0, Math.min(READY_SPOTS.length - 1, i - 1))];
  return v3(spot[0], 0, spot[1]);
}
function attackStartVec(i: number): THREE.Vector3 {
  if (i <= 1) return YUJI_HOME.clone();
  if (i === 2) return TODO_HOME.clone();
  return readyVec(i - 2);
}
function todoPreSwapVec(i: number): THREE.Vector3 {
  if (i <= 2) return TODO_HOME.clone();
  return readyVec(i - 2);
}
function hanamiBaseX(i: number): number {
  return HANAMI_ATTACK_X + (i - 1) * KNOCKBACK;
}

export interface BlackFlashEngineOptions {
  container: HTMLElement;
  hits: number;
  /** Use the short after-first-time timing variant. */
  short?: boolean;
  onState: (state: BlackFlashOverlayState) => void;
  onFinish: () => void;
  /** Optional failure hook (WebGL loss or a frame error). */
  onError?: () => void;
  /** Called when the frame guard drops the cutscene to low quality. */
  onQuality?: (low: boolean) => void;
}

export class BlackFlashEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly shared: SharedAssets;
  private readonly stage: StageRig;
  private yuji: BfActor;
  private todo: BfActor;
  private hanami: BfActor;
  private readonly timeline: BlackFlashTimeline;
  private readonly total: number;
  private readonly onState: (state: BlackFlashOverlayState) => void;
  private readonly onFinish: () => void;
  private readonly onError?: () => void;
  private readonly onQuality?: (low: boolean) => void;
  private readonly resizeObserver: ResizeObserver | null = null;

  private lowQuality: boolean;
  private fpsTime = 0;
  private fpsFrames = 0;
  private lowReported = false;

  private elapsed = 0;
  private paused = false;
  private wallElapsed = 0;
  private lastTs = 0;
  private raf = 0;
  private running = false;
  private disposed = false;
  private failed = false;
  private lastStateKey = '';
  private readonly impactPoint = new THREE.Vector3();
  private readonly tmpVec = new THREE.Vector3();

  constructor(options: BlackFlashEngineOptions) {
    this.container = options.container;
    this.onState = options.onState;
    this.onFinish = options.onFinish;
    this.onError = options.onError;
    this.onQuality = options.onQuality;
    this.total = clampHits(options.hits);
    this.timeline = buildBlackFlashTimeline(this.total, options.short);
    this.lowQuality = isLowEndDevice() || isSoftwareGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.lowQuality,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      this.lowQuality ? cutscenePixelRatio(true) : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    this.camera.position.set(0, 1.8, 10);

    this.shared = createSharedAssets();
    this.stage = buildStage(this.shared, this.scene);

    // Real GLB actors with code-built rigs as an automatic fallback.
    this.yuji = makeGlbSlot();
    this.todo = makeGlbSlot();
    this.hanami = makeGlbSlot();
    this.scene.add(this.yuji.root, this.todo.root, this.hanami.root);
    const slots: Record<'yuji' | 'todo' | 'hanami', BfActor> = {
      yuji: this.yuji,
      todo: this.todo,
      hanami: this.hanami,
    };
    (['yuji', 'todo', 'hanami'] as Array<'yuji' | 'todo' | 'hanami'>).forEach((id) => {
      const fallback = () => {
        if (this.disposed || slots[id].glb) return;
        const rig =
          id === 'yuji'
            ? buildYuji(this.shared)
            : id === 'todo'
              ? buildTodo(this.shared)
              : buildHanami(this.shared);
        const slot = slots[id];
        slot.root.removeFromParent();
        this.scene.add(rig.root);
        const replacement: BfActor = { ...rig, glb: null };
        slots[id] = replacement;
        if (id === 'yuji') this.yuji = replacement;
        else if (id === 'todo') this.todo = replacement;
        else this.hanami = replacement;
      };
      createGlbActor(id, { glow: 0.45 })
        .then((actor) => {
          if (this.disposed || slots[id].glb) {
            actor.dispose();
            return;
          }
          const slot = slots[id];
          actor.setExpression({ angry: id === 'hanami' ? 0.85 : 0.95 });
          actor.play('fighting_idle', { loop: true, fade: 0 });
          slot.rig.add(actor.root);
          slot.glb = actor;
          const hand = actor.getBone('RightHand');
          if (hand) slot.fistR = hand;
        })
        .catch(fallback);
    });

    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }
  }

  start(): void {
    if (this.running || this.disposed || this.failed) return;
    this.running = true;
    this.lastTs = performance.now();
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    if (this.lowQuality) {
      this.lowReported = true;
      this.onQuality?.(true);
    }
    try {
      this.update(0);
      if (!this.safeRender()) {
        this.fail();
        return;
      }
    } catch (error) {
      console.warn('Black Flash cutscene failed to start:', error);
      this.fail();
      return;
    }
    this.raf = requestAnimationFrame(this.loop);
  }

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    console.warn('Black Flash WebGL context lost; continuing without 3D.');
    this.fail();
  };

  private fail(): void {
    if (this.failed || this.disposed) return;
    this.failed = true;
    this.running = false;
    cancelAnimationFrame(this.raf);
    if (this.onError) this.onError();
    else this.onFinish();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    this.paused = false;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost, false);
    this.resizeObserver?.disconnect();

    const disposeMaterial = (m: THREE.Material) => {
      if (m.userData?.cutsceneShared) return;
      const map = (m as THREE.MeshBasicMaterial).map;
      if (map && !map.userData?.cutsceneShared) map.dispose();
      m.dispose();
    };
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !mesh.geometry.userData?.cutsceneShared) mesh.geometry.dispose();
      const material = (mesh as unknown as { material?: THREE.Material | THREE.Material[] })
        .material;
      if (Array.isArray(material)) material.forEach(disposeMaterial);
      else if (material) disposeMaterial(material);
    });
    for (const slot of [this.yuji, this.todo, this.hanami]) slot.glb?.dispose();
    disposeSharedAssets(this.shared);
    this.renderer.dispose();
    // Release the GL context immediately so repeated preview plays cannot
    // exhaust the browser's WebGL context limit.
    this.renderer.forceContextLoss();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private resize(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth || 1280);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight || 720);
    this.renderer.setPixelRatio(cutscenePixelRatio(this.lowQuality));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private dropQuality(): void {
    if (this.lowQuality) return;
    this.lowQuality = true;
    this.resize();
    if (!this.lowReported) {
      this.lowReported = true;
      this.onQuality?.(true);
    }
  }

  /** Cheap frame guard: average FPS below ~40 drops effects + caps DPR at 1. */
  private guardFrame(dt: number): void {
    if (dt <= 0) return;
    // Wall-clock window, not the capped timeline dt, so the guard reacts fast.
    this.wallElapsed += dt;
    if (this.wallElapsed < 0.45) return;
    this.fpsTime += dt;
    this.fpsFrames += 1;
    if (this.fpsTime < 0.7) return;
    const fps = this.fpsFrames / this.fpsTime;
    this.fpsTime = 0;
    this.fpsFrames = 0;
    if (!this.lowQuality && fps < 40) this.dropQuality();
  }

  private safeRender(): boolean {
    try {
      this.renderer.render(this.scene, this.camera);
      return true;
    } catch (error) {
      console.warn('Black Flash cutscene render failed:', error);
      return false;
    }
  }

  private onVisibilityChange = (): void => {
    if (!this.running || this.disposed || this.failed) return;
    if (document.hidden) {
      if (this.paused) return;
      this.paused = true;
      cancelAnimationFrame(this.raf);
      return;
    }
    if (!this.paused) return;
    this.paused = false;
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  };

  private loop = (now: number): void => {
    if (!this.running || this.disposed || this.failed || this.paused) return;
    if (document.hidden) {
      this.onVisibilityChange();
      return;
    }
    const rawDt = (now - this.lastTs) / 1000;
    const guardDt = rawDt > 0 && rawDt < 0.5 ? rawDt : 0;
    this.lastTs = now;
    const step = advanceCutsceneClock(this.elapsed, rawDt, this.timeline.duration);
    this.elapsed = step.elapsed;
    const dt = step.effectDt;

    try {
      this.guardFrame(guardDt);
      if (step.finished) {
        this.running = false;
        document.removeEventListener('visibilitychange', this.onVisibilityChange);
        this.update(this.elapsed, dt);
        if (!this.safeRender()) {
          this.fail();
          return;
        }
        this.onFinish();
        return;
      }
      this.update(this.elapsed, dt);
      if (!this.safeRender()) {
        this.fail();
        return;
      }
    } catch (error) {
      console.warn('Black Flash cutscene stopped:', error);
      this.fail();
      return;
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  private emit(state: BlackFlashOverlayState): void {
    const key = `${state.phase}|${state.shot}|${state.hit}|${state.total}|${state.showTitle}`;
    if (key === this.lastStateKey) return;
    this.lastStateKey = key;
    this.onState(state);
  }

  private applyPose(rig: CharacterRig, pose: Pose): void {
    const glb = (rig as BfActor).glb;
    if (glb) {
      // Clips drive the skeleton; keep only a touch of whole-body lean/bob.
      rig.rig.position.y = pose.rigY * 0.3;
      rig.rig.rotation.set(pose.rigRX * 0.2, 0, pose.rigRZ * 0.2);
      return;
    }
    rig.rig.position.y = pose.rigY;
    rig.rig.rotation.set(pose.rigRX, 0, pose.rigRZ);
    rig.torso.rotation.set(pose.torsoX, pose.torsoY, pose.torsoZ);
    rig.head.rotation.set(pose.headX, pose.headY, pose.headZ);
    rig.armL.rotation.set(pose.armLX, pose.armLY, pose.armLZ);
    rig.foreL.rotation.set(pose.foreLX, pose.foreLY, pose.foreLZ);
    rig.armR.rotation.set(pose.armRX, pose.armRY, pose.armRZ);
    rig.foreR.rotation.set(pose.foreRX, pose.foreRY, pose.foreRZ);
    rig.legL.rotation.set(pose.legLX, pose.legLY, pose.legLZ);
    rig.shinL.rotation.set(pose.shinLX, 0, 0);
    rig.legR.rotation.set(pose.legRX, pose.legRY, pose.legRZ);
    rig.shinR.rotation.set(pose.shinRX, 0, 0);
  }

  private place(rig: CharacterRig, x: number, y: number, z: number, yaw: number): void {
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = yaw;
  }

  private faceYaw(from: THREE.Vector3, to: THREE.Vector3, cameraBias = 0): number {
    return Math.atan2(to.x - from.x, to.z - from.z + cameraBias);
  }

  private hideFx(): void {
    this.stage.slashWave.visible = false;
    this.stage.dashTrail.visible = false;
    this.stage.lightning.visible = false;
    this.stage.impactLight.intensity = 0;
    this.stage.shockRing.visible = false;
    this.stage.shockRingInner.visible = false;
    this.stage.dustRing.visible = false;
    this.stage.dustRingInner.visible = false;
    for (const ring of this.stage.swapRings) ring.visible = false;
    for (const core of this.stage.swapCores) core.visible = false;
  }

  private directClips(t: number): void {
    const tl = this.timeline;
    const y = this.yuji.glb;
    const to = this.todo.glb;
    const h = this.hanami.glb;
    if (t < tl.introEnd) {
      y?.play('fighting_idle', { loop: true });
      to?.play('idle_fold_arms', { loop: true });
      h?.play('fighting_idle', { loop: true });
      return;
    }
    if (t < tl.attackEnd) {
      const u = clamp01((t - tl.attackStart) / Math.max(0.01, tl.attackEnd - tl.attackStart));
      h?.play('sword_attack', { loop: false, fade: 0.08, timeScale: 2.0 });
      if (u < 0.3) y?.play('fighting_idle', { loop: true });
      else if (u < 0.82) y?.play('dodge_back', { loop: false, fade: 0.06, timeScale: 1.05 });
      else y?.play('fighting_idle', { loop: true, fade: 0.15 });
      to?.play('idle_fold_arms', { loop: true });
      return;
    }
    if (t < tl.outroStart) {
      const ev = tl.events.find((e) => t >= e.start && t < e.recoverEnd) as
        BlackFlashEvent | undefined;
      if (!ev) return;
      const finalHit = ev.index === tl.hits;
      if (ev.swapStart !== null && t < ev.strikeStart) {
        to?.play('two_hand_blast', { loop: false, fade: 0.05, timeScale: 1.35 });
        y?.play('fighting_idle', { loop: true, fade: 0.12 });
        h?.play('fighting_idle', { loop: true, fade: 0.12 });
        return;
      }
      if (t < ev.impactStart) {
        to?.play('idle_fold_arms', { loop: true, fade: 0.14 });
        h?.play('fighting_idle', { loop: true });
        if (t < ev.dashStart) {
          y?.play('fighting_idle', { loop: true });
        } else {
          const dashU = clamp01((t - ev.dashStart) / (ev.dashEnd - ev.dashStart));
          if (dashU < 0.6) y?.play('run_anime', { loop: true, fade: 0.06, timeScale: 1.15 });
          else y?.play('punch_cross', { loop: false, fade: 0.05, timeScale: 1.55 });
        }
        return;
      }
      if (t < ev.impactEnd) {
        y?.play('punch_cross', { loop: false, fade: 0.05, timeScale: 1.55 });
        h?.play('hit_chest', { loop: false, fade: 0.04, timeScale: 0.9 });
        to?.play('idle_fold_arms', { loop: true });
        return;
      }
      to?.play('idle_fold_arms', { loop: true });
      if (finalHit) h?.play('hit_knockback', { loop: false, fade: 0.08, timeScale: 1.2 });
      else h?.play('fighting_idle', { loop: true, fade: 0.22 });
      y?.play('fighting_idle', { loop: true, fade: 0.16 });
      return;
    }
    const u = t - tl.outroStart;
    const landDur = Math.max(0.05, (tl.duration - tl.outroStart) * 0.22);
    h?.play('hit_knockback', { loop: false, fade: 0.08, timeScale: 1.05 });
    to?.play('idle_fold_arms', { loop: true });
    if (u < landDur) y?.play('fighting_idle', { loop: true });
    else y?.play('victory', { loop: false, fade: 0.12, timeScale: 0.95 });
  }

  private update(t: number, dt = 0): void {
    updateSharedTime(this.shared, t, this.lowQuality);
    // Freeze the GLB skeletons during each impact hold (after a tiny window so
    // the hit reaction / punch clip can take its first pose).
    const frozen = this.timeline.events.some((e) => t >= e.impactStart + 0.02 && t < e.impactEnd);
    const actorDt = frozen ? 0 : dt;
    this.yuji.glb?.update(actorDt);
    this.todo.glb?.update(actorDt);
    this.hanami.glb?.update(actorDt);
    this.directClips(t);
    const tl = this.timeline;
    const stage = this.stage;
    const yuji = this.yuji;
    const todo = this.todo;
    const hanami = this.hanami;

    this.hideFx();
    stage.updateAmbient(t, this.lowQuality);

    const hitCount = tl.events.filter((e) => t >= e.impactStart).length;
    let phase: BlackFlashPhase = 'intro';
    let shot: BlackFlashShot = 'wide';
    let showTitle = false;

    const camPos = v3(0, 1.8, 10);
    const camTarget = v3(0, 1.7, 0);
    let fov = 38;
    let shake = 0;
    let roll = 0;

    // Baseline placements
    this.place(
      yuji,
      YUJI_HOME.x,
      0,
      YUJI_HOME.z,
      this.faceYaw(YUJI_HOME, v3(HANAMI_START_X, 0, HANAMI_Z), 1.5)
    );
    this.place(
      hanami,
      HANAMI_START_X,
      0,
      HANAMI_Z,
      this.faceYaw(v3(HANAMI_START_X, 0, HANAMI_Z), YUJI_HOME, 1.5)
    );
    this.place(todo, TODO_HOME.x, 0, TODO_HOME.z, 0.55);

    if (t < tl.introEnd) {
      // ---------- INTRO: wide -> Yuji -> Hanami -> duel standoff ----------
      phase = 'intro';
      this.applyPose(yuji, clamped(YUJI_GUARD, t, 1));
      this.applyPose(todo, clamped(TODO_IDLE, t + 1.3, 0.8));
      this.applyPose(hanami, clamped(HANAMI_IDLE, t + 0.6, 0.8));

      const introWide = tl.introEnd * 0.3;
      const introYuji = tl.introEnd * 0.62;
      const introHanami = tl.introEnd * 0.84;
      if (t < introWide) {
        shot = 'wide';
        const u = smooth(t / introWide);
        camPos.lerpVectors(v3(-3.8, 0.8, 10.9), v3(-2.6, 1.55, 9.7), u);
        camTarget.lerpVectors(v3(0.5, 1.85, -0.2), v3(0, 1.8, -0.2), u);
        fov = 40;
      } else if (t < introYuji) {
        shot = 'yuji';
        const u = clamp01((t - introWide) / (introYuji - introWide));
        camPos.set(YUJI_HOME.x + 1.75 + u * 0.22, 1.58, YUJI_HOME.z + 4.3 - u * 0.3);
        camTarget.set(YUJI_HOME.x + 0.08, 1.52, YUJI_HOME.z + 0.02);
        fov = 34;
        shake = 0.012;
      } else if (t < introHanami) {
        shot = 'hanami';
        const u = clamp01((t - introYuji) / (introHanami - introYuji));
        camPos.set(HANAMI_START_X - 1.72 + u * 0.25, 1.95, HANAMI_Z + 4.85 - u * 0.32);
        camTarget.set(HANAMI_START_X - 0.02, 2.24, HANAMI_Z);
        fov = 34;
        shake = 0.012;
      } else {
        shot = 'duel';
        const u = smooth((t - introHanami) / Math.max(0.01, tl.introEnd - introHanami));
        camPos.lerpVectors(v3(0, 1.55, 10.6), v3(0, 1.86, 9.9), u);
        camTarget.set(0, 1.72, -0.1);
        fov = 40;
      }
    } else if (t < tl.attackEnd) {
      // ---------- HANAMI ATTACK: windup, branch blade swing, cursed slash wave ----------
      phase = 'attack';
      shot = 'attack';
      const u = clamp01((t - tl.attackStart) / Math.max(0.01, tl.attackEnd - tl.attackStart));
      const hanamiPos = v3(HANAMI_START_X, 0, HANAMI_Z);
      const yujiPos = YUJI_HOME.clone();
      const lunge = smooth(clamp01((u - 0.12) / 0.46));
      const hx = HANAMI_START_X + (HANAMI_ATTACK_X - HANAMI_START_X) * lunge;
      this.place(hanami, hx, 0, HANAMI_Z, this.faceYaw(v3(hx, 0, HANAMI_Z), yujiPos, 0.2));

      let hPose: Pose;
      if (u < 0.45) hPose = lerpPose(HANAMI_IDLE, HANAMI_WINDUP, smooth(u / 0.45));
      else if (u < 0.64)
        hPose = lerpPose(HANAMI_WINDUP, HANAMI_SLASH, easeOutCubic((u - 0.45) / 0.19));
      else hPose = lerpPose(HANAMI_SLASH, HANAMI_IDLE, smooth((u - 0.64) / 0.36));
      this.applyPose(hanami, hPose);

      let yPose: Pose;
      if (u < 0.3) yPose = YUJI_GUARD;
      else if (u < 0.5) yPose = lerpPose(YUJI_GUARD, YUJI_DODGE, smooth((u - 0.3) / 0.2));
      else if (u < 0.82) yPose = YUJI_DODGE;
      else yPose = lerpPose(YUJI_DODGE, YUJI_GUARD, smooth((u - 0.82) / 0.18));
      this.applyPose(yuji, yPose);
      this.place(yuji, yujiPos.x, 0, yujiPos.z, this.faceYaw(yujiPos, hanamiPos, 1.5));
      this.applyPose(todo, clamped(TODO_IDLE, t + 1.3, 0.8));

      // Cursed slash wave flying across the clearing over the ducking Yuji
      if (u > 0.44 && u < 0.87) {
        const w = (u - 0.44) / 0.43;
        stage.slashWave.visible = true;
        const waveX = hx - 0.7 + (yujiPos.x - 0.55 - (hx - 0.7)) * easeOutCubic(w);
        stage.slashWave.position.set(waveX, 1.82 + Math.sin(w * Math.PI) * 0.16, 0.12);
        stage.slashWave.rotation.set(0, -0.12, -0.55 - w * 0.4);
        const scale = 1.05 + w * 0.35;
        stage.slashWave.scale.set(scale, scale, scale * 0.6);
        for (const mat of stage.slashMats) {
          (mat as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - w * 0.75) * 0.9;
        }
      }

      const uu = smooth(u);
      camPos.set(0.1 - uu * 0.1, 1.92 - uu * 0.12, 9.0 - uu * 0.62);
      camTarget.set(0.05, 1.66, -0.12);
      fov = 39;
      shake = u > 0.45 && u < 0.72 ? 0.055 * (1 - (u - 0.45) / 0.27) : 0.008;
      roll = -0.018 * Math.sin(u * Math.PI);
    } else if (t < tl.outroStart) {
      // ---------- HIT SEQUENCE ----------
      const ev = tl.events.find((e) => t >= e.start && t < e.recoverEnd) as BlackFlashEvent;
      const i = ev.index;
      const hBase = hanamiBaseX(i);
      const hPos = v3(hBase, 0, HANAMI_Z);
      const punchPos = v3(hBase - PUNCH_DIST, 0, HANAMI_Z + 0.06);
      const afterSwapTodoPos = i === 1 ? TODO_HOME.clone() : readyVec(i - 1);
      const yujiIdleYawToHanami = this.faceYaw(v3(hBase - PUNCH_DIST, 0, HANAMI_Z + 0.06), hPos, 0);

      if (ev.swapStart !== null && t < ev.strikeStart) {
        // Boogie Woogie clap + swap
        phase = 'swap';
        shot = 'swap';
        const swapDur = Math.max(0.01, (ev.swapEnd ?? ev.strikeStart) - ev.swapStart);
        const u = clamp01((t - ev.swapStart) / swapDur);
        const yujiPre = readyVec(i - 1);
        const todoPre = todoPreSwapVec(i);
        const swapped = u >= 0.62;

        this.place(
          yuji,
          swapped ? todoPre.x : yujiPre.x,
          0,
          swapped ? todoPre.z : yujiPre.z,
          this.faceYaw(swapped ? todoPre : yujiPre, hPos, 1.5)
        );
        this.place(todo, swapped ? yujiPre.x : todoPre.x, 0, swapped ? yujiPre.z : todoPre.z, 0.55);
        this.applyPose(yuji, clamped(swapped ? YUJI_COIL : YUJI_GUARD, t, 0.7));

        let tPose: Pose;
        if (u < 0.58) {
          tPose = lerpPose(TODO_CLAP_OPEN, TODO_CLAP_CLOSED, smooth(u / 0.58));
        } else {
          tPose = lerpPose(TODO_CLAP_CLOSED, TODO_IDLE, smooth((u - 0.58) / 0.42));
        }
        this.applyPose(todo, tPose);
        this.applyPose(hanami, clamped(HANAMI_IDLE, t, 0.8));
        this.place(
          hanami,
          hBase,
          0,
          HANAMI_Z,
          this.faceYaw(hPos, v3(yujiPre.x, 0, yujiPre.z), 1.2)
        );

        // Swap rings
        if (u >= 0.56) {
          const k = clamp01((u - 0.56) / 0.44);
          const flash = k < 0.2 ? k / 0.2 : Math.max(0, 1 - (k - 0.2) / 0.8);
          const applyRing = (ring: THREE.Mesh, spot: THREE.Vector3, dir: number) => {
            ring.visible = true;
            ring.position.set(spot.x, 1.2, spot.z + 0.02);
            ring.rotation.set(0, 0, t * 7 * dir);
            const sc = 0.75 + k * 1.05;
            ring.scale.setScalar(sc);
          };
          applyRing(stage.swapRings[0], yujiPre, 1);
          applyRing(stage.swapRings[1], todoPre, -1);
          (stage.swapRings[0].material as THREE.MeshBasicMaterial).opacity = flash * 0.95;
          stage.swapCores.forEach((core, index) => {
            const spot = index === 0 ? yujiPre : todoPre;
            core.visible = true;
            core.position.set(spot.x, 1.2, spot.z + 0.01);
            core.scale.setScalar(0.75 + k * 1.3);
            (core.material as THREE.MeshBasicMaterial).opacity = flash * 0.35;
          });
        }

        const mid = todoPre.clone().lerp(yujiPre, 0.5);
        camTarget.set(mid.x, 1.38, mid.z + 0.1);
        camPos.set(mid.x + 0.45, 1.85, mid.z + 5.0 - (u >= 0.58 ? 0.15 : 0));
        fov = 36;
        shake = u >= 0.58 && u < 0.76 ? 0.055 * (1 - (u - 0.58) / 0.18) : 0.008;
        roll = u >= 0.58 ? Math.sin(t * 32) * 0.012 : 0;
      } else if (t < ev.impactStart) {
        // Anticipation then explosive dash
        const startPos = attackStartVec(i);
        const isDash = t >= ev.dashStart;
        phase = isDash ? 'dash' : 'strike';
        shot = phase;
        const dashU = isDash ? clamp01((t - ev.dashStart) / (ev.dashEnd - ev.dashStart)) : 0;
        const anticU = clamp01((t - ev.strikeStart) / (ev.anticipationEnd - ev.strikeStart));

        let yPos: THREE.Vector3;
        if (!isDash) {
          yPos = startPos.clone();
          this.applyPose(yuji, lerpPose(clamped(YUJI_GUARD, t, 0.8), YUJI_COIL, smooth(anticU)));
          this.place(yuji, yPos.x, 0, yPos.z, this.faceYaw(yPos, hPos, 0.7));
        } else {
          yPos = startPos.clone().lerp(punchPos, smooth(dashU));
          yPos.y = Math.sin(dashU * Math.PI) * 0.14;
          this.applyPose(yuji, lerpPose(YUJI_COIL, YUJI_DASH, smooth(Math.min(1, dashU * 2))));
          // blend into the punch pose right before impact
          if (dashU > 0.72) {
            const k = (dashU - 0.72) / 0.28;
            this.applyPose(yuji, lerpPose(YUJI_DASH, YUJI_PUNCH, smooth(k)));
          }
          this.place(yuji, yPos.x, yPos.y, yPos.z, this.faceYaw(yPos, hPos, 0));

          // Red/black speed trail
          stage.dashTrail.visible = true;
          const dx = Math.abs(yPos.x - startPos.x);
          stage.dashTrail.position.set(
            (yPos.x + startPos.x) / 2,
            1.05 + Math.sin(dashU * Math.PI) * 0.12,
            yPos.z + 0.03
          );
          stage.dashTrail.scale.set(Math.max(0.2, dx), 0.85, 1);
          (stage.dashTrail.material as THREE.MeshBasicMaterial).opacity =
            0.6 * Math.sin(dashU * Math.PI) + 0.15;
        }

        this.place(hanami, hBase, 0, HANAMI_Z, this.faceYaw(hPos, startPos, 1.0));
        this.applyPose(hanami, clamped(HANAMI_IDLE, t, 0.8));
        this.place(todo, afterSwapTodoPos.x, 0, afterSwapTodoPos.z, 0.55);
        this.applyPose(todo, clamped(TODO_IDLE, t + 1.3, 0.8));

        if (!isDash) {
          const target = v3(startPos.x + 0.1, 1.4, startPos.z);
          camTarget.copy(target);
          camPos.set(startPos.x - 0.8, 1.42, startPos.z + 4.7 - anticU * 0.25);
          fov = 35;
          shake = 0.012;
        } else {
          const track = startPos.clone().lerp(punchPos, smooth(dashU));
          camTarget.set(track.x + 0.25, 1.34, track.z);
          camPos.set(track.x - 0.85, 1.55, track.z + 4.55);
          fov = 35;
          shake = 0.035;
          roll = -0.025;
        }
      } else if (t < ev.impactEnd) {
        // ---------- IMPACT FREEZE ----------
        phase = 'impact';
        shot = 'impact';
        const k = clamp01((t - ev.impactStart) / Math.max(0.01, ev.impactEnd - ev.impactStart));
        this.place(yuji, punchPos.x, 0, punchPos.z, yujiIdleYawToHanami);
        this.applyPose(yuji, YUJI_PUNCH);
        this.place(hanami, hBase + 0.06, 0, HANAMI_Z, this.faceYaw(hPos, punchPos, 0.2));
        this.applyPose(hanami, HANAMI_HIT);
        this.place(todo, afterSwapTodoPos.x, 0, afterSwapTodoPos.z, 0.55);
        this.applyPose(todo, TODO_IDLE);

        yuji.root.updateMatrixWorld(true);
        this.impactPoint.set(0, 0, 0);
        yuji.fistR.getWorldPosition(this.impactPoint);
        // push the burst slightly toward Hanami's chest
        this.impactPoint.x += 0.03;

        stage.lightning.visible = true;
        stage.lightning.position.copy(this.impactPoint).add(v3(0.04, 0.02, 0.36));
        const burst = 0.86 + 0.55 * easeOutCubic(Math.min(1, k * 4)) + Math.sin(t * 80) * 0.04;
        stage.lightning.scale.setScalar(burst);
        stage.lightning.rotation.z = t * 5.5;
        for (const mat of stage.lightningMats) {
          (mat as THREE.MeshBasicMaterial).opacity = Math.max(0.3, 1 - k * 0.4);
        }
        stage.impactLight.position.copy(this.impactPoint);
        stage.impactLight.intensity = 27 * (1 - k * 0.7) + Math.sin(t * 70) * 2.5;

        camPos.copy(this.impactPoint).add(v3(-2.05, 0.42, 4.55));
        camTarget.copy(this.impactPoint).add(v3(0.16, 0.16, 0));
        fov = 32;
        shake = 0.19 * (1 - k * 0.35);
        roll = Math.sin(t * 58) * 0.018;
      } else {
        // ---------- RECOVERY / STAGGER ----------
        phase = 'recover';
        shot = 'recover';
        const dur = ev.recoverEnd - ev.impactEnd;
        const u = smooth((t - ev.impactEnd) / dur);
        const finalHit = i === tl.hits;
        const yStart = punchPos.clone();
        const yEnd = finalHit ? punchPos.clone().add(v3(-0.35, 0, 0.1)) : readyVec(i);
        const yPos = yStart.clone().lerp(yEnd, u);
        if (!finalHit) yPos.y = Math.sin(u * Math.PI) * 0.16;

        this.place(yuji, yPos.x, yPos.y, yPos.z, this.faceYaw(yPos, hPos, finalHit ? 0.6 : 0.8));
        let yPose: Pose;
        if (finalHit) {
          yPose = lerpPose(YUJI_PUNCH, YUJI_RECOIL, smooth(u));
        } else {
          yPose = lerpPose(YUJI_PUNCH, YUJI_RECOIL, smooth(clamp01(u * 2)));
          yPose = lerpPose(yPose, clamped(YUJI_GUARD, t, 0.8), smooth(clamp01((u - 0.35) / 0.65)));
        }
        this.applyPose(yuji, yPose);

        const hx = hBase + 0.06 + (KNOCKBACK - 0.06) * easeOutCubic(u);
        const hz = HANAMI_Z + Math.sin(u * Math.PI) * 0.06;
        this.place(hanami, hx, 0, hz, this.faceYaw(v3(hx, 0, hz), yPos, 1.2));
        this.applyPose(hanami, lerpPose(HANAMI_HIT, HANAMI_STAGGER, smooth(u)));
        this.place(todo, afterSwapTodoPos.x, 0, afterSwapTodoPos.z, 0.55);
        this.applyPose(todo, clamped(TODO_IDLE, t + 1.3, 0.8));

        const mid = yPos.clone().lerp(v3(hx, 0, hz), 0.55);
        camTarget.set(mid.x, 1.62, mid.z);
        camPos.set(mid.x - 0.35, 2.0, mid.z + 6.5);
        fov = 37;
        shake = 0.06 * (1 - u);
        roll = Math.sin(t * 30) * 0.006 * (1 - u);
      }
    } else {
      // ---------- OUTRO: Hanami launched, hero pose, title card ----------
      phase = 'outro';
      const u = t - tl.outroStart;
      const outroDur = Math.max(0.2, tl.duration - tl.outroStart);
      const landDur = outroDur * 0.22;
      const flightDur = outroDur * 0.38;
      const heroStart = outroDur * 0.45;
      showTitle = u >= outroDur * 0.35;
      const finalBaseX = HANAMI_ATTACK_X + tl.hits * KNOCKBACK;
      const finalPunchPos = v3(hanamiBaseX(tl.hits) - PUNCH_DIST, 0, HANAMI_Z + 0.06);

      // Hanami flies backward and crashes
      const flight = clamp01(u / flightDur);
      const hx = finalBaseX + FINAL_LAUNCH * easeOutCubic(flight);
      const hy = Math.sin(flight * Math.PI) * 0.9;
      const hz = HANAMI_Z + 0.2 * flight;
      this.place(hanami, hx, hy, hz, -1.15 - flight * 0.25);
      let hPose = lerpPose(HANAMI_STAGGER, HANAMI_FALLEN, smooth(clamp01(flight * 1.15)));
      if (flight >= 1) hPose = clamped(HANAMI_FALLEN, t, 0.3);
      this.applyPose(hanami, hPose);

      // Yuji lands in hero spot and turns to camera
      const land = smooth(clamp01(u / landDur));
      const yPos = finalPunchPos.clone().lerp(VICTORY_SPOT, land);
      yPos.y = Math.sin(land * Math.PI) * 0.32;
      const yawFrom = Math.atan2(PUNCH_DIST, -0.06);
      this.place(
        yuji,
        yPos.x,
        yPos.y,
        yPos.z,
        yawFrom + (0.38 - yawFrom) * smooth(clamp01(u / 0.55))
      );
      let yPose: Pose;
      if (u < landDur) yPose = lerpPose(YUJI_RECOIL, YUJI_VICTORY, smooth(u / landDur));
      else yPose = clamped(YUJI_VICTORY, t + 0.4, 1.1);
      this.applyPose(yuji, yPose);

      const todoFinal = tl.hits === 1 ? TODO_HOME.clone() : readyVec(tl.hits - 1);
      this.place(todo, todoFinal.x, 0, todoFinal.z, 0.55);
      this.applyPose(todo, clamped(TODO_IDLE, t + 1.3, 0.8));

      if (u < heroStart) {
        shot = 'launch';
        const targetX = Math.min(finalBaseX + FINAL_LAUNCH * 0.72, hx);
        camTarget.set(targetX - 0.3, 1.72, HANAMI_Z + 0.1);
        camPos.set(1.9 - flight * 0.4, 1.76, 9.15);
        fov = 39;
        const crashAt = outroDur * 0.32;
        const crashEnd = outroDur * 0.44;
        shake =
          u > crashAt && u < crashEnd ? 0.1 * (1 - (u - crashAt) / (crashEnd - crashAt)) : 0.01;
        roll = u > crashAt && u < crashEnd ? Math.sin(t * 45) * 0.02 : 0;
      } else {
        shot = 'hero';
        const hp = smooth(clamp01((u - heroStart) / Math.max(0.05, outroDur - heroStart)));
        // Frame Yuji to the right of the title lockup instead of behind it.
        camPos.lerpVectors(v3(0.5, 1.02, 8.6), v3(0.38, 1.16, 7.5), hp);
        camTarget.set(-2.35, 1.5, 0.72);
        fov = 37;
        shake = 0;
      }
    }

    // ---------- Ground shockwave from the current impact ----------
    const shockDur = Math.min(0.55, Math.max(0.28, (tl.duration - tl.outroStart) * 0.3));
    const recentImpact = [...tl.events]
      .reverse()
      .find((e) => t >= e.impactStart && t < e.impactStart + shockDur);
    if (recentImpact) {
      const a = t - recentImpact.impactStart;
      const p = clamp01(a / shockDur);
      const rx = hanamiBaseX(recentImpact.index) - 0.16;
      const grow = 0.5 + 4.9 * easeOutCubic(p);
      stage.shockRing.visible = true;
      stage.shockRing.position.set(rx, 0.035, HANAMI_Z + 0.05);
      stage.shockRing.scale.set(grow, grow, 1);
      (stage.shockRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.95;
      stage.shockRingInner.visible = true;
      stage.shockRingInner.position.set(rx, 0.04, HANAMI_Z + 0.05);
      const growInner = 0.35 + 3.6 * easeOutCubic(p);
      stage.shockRingInner.scale.set(growInner, growInner, 1);
      (stage.shockRingInner.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8;
    }

    // Hanami crash dust ring
    if (t >= tl.outroStart) {
      const u = t - tl.outroStart;
      const outroDur = Math.max(0.2, tl.duration - tl.outroStart);
      const dustStart = outroDur * 0.32;
      const dustDur = outroDur * 0.38;
      if (u >= dustStart && u < dustStart + dustDur) {
        const p = clamp01((u - dustStart) / dustDur);
        const landX = HANAMI_ATTACK_X + tl.hits * KNOCKBACK + FINAL_LAUNCH;
        const grow = 0.5 + 4.2 * easeOutCubic(p);
        stage.dustRing.visible = true;
        stage.dustRing.position.set(landX - 0.3, 0.036, HANAMI_Z + 0.2);
        stage.dustRing.scale.set(grow, grow, 1);
        (stage.dustRing.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.9;
        stage.dustRingInner.visible = true;
        stage.dustRingInner.position.set(landX - 0.3, 0.042, HANAMI_Z + 0.2);
        const growInner = 0.3 + 3.1 * easeOutCubic(p);
        stage.dustRingInner.scale.set(growInner, growInner, 1);
        (stage.dustRingInner.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75;
      }
    }

    // ---------- Camera ----------
    const aspect = this.camera.aspect || 1;
    if (aspect < 1.35) {
      const pull = 1 + (1.35 - aspect) * 0.72;
      camPos.sub(camTarget).multiplyScalar(pull).add(camTarget);
    }
    const phaseT = t * 47;
    const sx = (Math.sin(phaseT * 1.9) + Math.sin(phaseT * 3.3 + 1.7)) * 0.5 * shake;
    const sy = (Math.sin(phaseT * 2.3 + 0.6) + Math.sin(phaseT * 4.1 + 2.1)) * 0.5 * shake;
    const sz = Math.sin(phaseT * 2.8 + 1.2) * 0.35 * shake;
    this.tmpVec.copy(camPos);
    this.tmpVec.x += sx;
    this.tmpVec.y += sy;
    this.tmpVec.z += sz;
    this.camera.position.copy(this.tmpVec);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(camTarget);
    this.camera.rotation.z += roll;

    this.emit({ phase, shot, hit: hitCount, total: this.total, showTitle });
  }
}
