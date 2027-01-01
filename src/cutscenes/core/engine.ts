import * as THREE from 'three';
import { cutscenePixelRatio, isLowEndDevice, isSoftwareGL } from './quality';

export interface CutsceneOverlayState {
  phase: string;
  shot: string;
  step: number;
  showTitle: boolean;
}

export interface CutsceneEngineCallbacks {
  onState: (state: CutsceneOverlayState) => void;
  onFinish: () => void;
  /** Optional failure hook (WebGL loss or a frame error). */
  onError?: () => void;
  onQuality?: (low: boolean) => void;
  /** Called with the real-time timeline position on every frame. */
  onTime?: (elapsed: number) => void;
}

export interface CutsceneClockStep {
  /** Real elapsed time on the timeline (seconds), clamped to duration. */
  elapsed: number;
  /** Frame delta for particles/effects, capped at 0.2s. */
  effectDt: number;
  finished: boolean;
}

/**
 * Advances a cutscene timeline from real elapsed time. Only the effects delta
 * is capped, so slow devices stay at real speed.
 */
export function advanceCutsceneClock(
  elapsed: number,
  rawDt: number,
  duration: number
): CutsceneClockStep {
  const dt = Number.isFinite(rawDt) && rawDt > 0 ? rawDt : 0;
  const limit = Math.max(0, duration);
  const next = Math.min(limit, Math.max(0, elapsed + dt));
  return {
    elapsed: next,
    effectDt: Math.min(0.2, dt),
    finished: next >= limit,
  };
}

export interface CutsceneSetupContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sceneRoot: THREE.Group;
  /** True when the device started in (or dropped to) low quality. */
  isLow: () => boolean;
  /** Pushes the overlay beat; repeated identical states are ignored. */
  emit: (phase: string, shot: string, step: number, showTitle?: boolean) => void;
}

export interface CutsceneHooks {
  update: (t: number, dt: number, low: boolean) => void;
  dispose?: () => void;
}

export interface CutsceneEngineOptions {
  container: HTMLElement;
  duration: number;
  callbacks: CutsceneEngineCallbacks;
  setup: (ctx: CutsceneSetupContext) => CutsceneHooks;
  /** Starting timeline position (seconds), used when 3D attaches after a DOM clock. */
  startAt?: number;
}

export interface ManagedCutsceneEngine {
  start(): void;
  dispose(): void;
}

/**
 * Managed renderer + loop for every cutscene:
 * - capped pixel ratio and forced context release on dispose
 * - stops requestAnimationFrame when the timeline ends
 * - cheap frame guard: if average frame rate falls below ~40fps, it asks the
 *   overlay/effects to drop to low quality and caps the cutscene pixel ratio at 1
 */
export class CutsceneEngine implements ManagedCutsceneEngine {
  private readonly container: HTMLElement;
  private readonly duration: number;
  private readonly callbacks: CutsceneEngineCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly sceneRoot = new THREE.Group();
  private readonly hooks: CutsceneHooks;
  private readonly resizeObserver: ResizeObserver | null = null;

  private raf = 0;
  private running = false;
  private paused = false;
  private disposed = false;
  private failed = false;
  private elapsed = 0;
  private wallElapsed = 0;
  private lastTs = 0;
  private lastStateKey = '';

  private lowQuality: boolean;
  private fpsTime = 0;
  private fpsFrames = 0;
  private qualityChecked = 0;
  private lowReported = false;

  constructor(options: CutsceneEngineOptions) {
    this.container = options.container;
    this.duration = Math.max(0.2, options.duration);
    this.callbacks = options.callbacks;
    this.lowQuality = isLowEndDevice() || isSoftwareGL();
    this.elapsed = Math.min(this.duration, Math.max(0, options.startAt ?? 0));

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.lowQuality,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x020104, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    const canvas = this.renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    this.container.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', this.onContextLost, false);

    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 140);
    this.camera.position.set(0, 1.6, 9);
    this.scene.add(this.sceneRoot);

    this.resize();
    this.hooks = options.setup({
      scene: this.scene,
      camera: this.camera,
      sceneRoot: this.sceneRoot,
      isLow: () => this.lowQuality,
      emit: (phase, shot, step, showTitle = false) => this.emit(phase, shot, step, showTitle),
    });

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
      this.callbacks.onQuality?.(true);
    }
    try {
      this.hooks.update(this.elapsed, 0, this.lowQuality);
      if (!this.safeRender()) {
        this.fail();
        return;
      }
    } catch (error) {
      console.warn('Cutscene start failed:', error);
      this.fail();
      return;
    }
    this.raf = requestAnimationFrame(this.loop);
  }

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    console.warn('Cutscene WebGL context lost; continuing without 3D.');
    this.fail();
  };

  /** Pause the timeline while the tab is hidden; resume with no time jump. */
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

  private fail(): void {
    if (this.failed || this.disposed) return;
    this.failed = true;
    this.running = false;
    cancelAnimationFrame(this.raf);
    if (this.callbacks.onError) this.callbacks.onError();
    else this.callbacks.onFinish();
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
      // Shared GLB materials/textures stay cached for the next cutscene.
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
    try {
      this.hooks.dispose?.();
    } catch {
      // Ignore cleanup errors.
    }
    this.renderer.dispose();
    try {
      this.renderer.forceContextLoss();
    } catch {
      // Some browsers do not expose context loss.
    }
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

  private safeRender(): boolean {
    try {
      this.renderer.render(this.scene, this.camera);
      return true;
    } catch (error) {
      console.warn('Cutscene render failed:', error);
      return false;
    }
  }

  private dropQuality(): void {
    if (this.lowQuality) return;
    this.lowQuality = true;
    this.resize();
    if (!this.lowReported) {
      this.lowReported = true;
      this.callbacks.onQuality?.(true);
    }
  }

  /** Checks average FPS over short windows; drops effects below ~40fps. */
  private guardFrame(dt: number): void {
    if (dt <= 0) return;
    // Measure wall-clock time (not the timeline's capped dt) so slow devices
    // trip the guard within ~1s instead of several seconds.
    this.wallElapsed += dt;
    if (this.wallElapsed < 0.45) return;
    this.fpsTime += dt;
    this.fpsFrames += 1;
    if (this.fpsTime < 0.7) return;
    const fps = this.fpsFrames / this.fpsTime;
    this.fpsTime = 0;
    this.fpsFrames = 0;
    this.qualityChecked += 1;
    if (!this.lowQuality && fps < 40) {
      this.dropQuality();
    }
    // Keep watching briefly in case quality drops to low-end later.
    if (this.qualityChecked > 4) {
      this.fpsTime = 0;
      this.fpsFrames = 0;
    }
  }

  private emit(phase: string, shot: string, step: number, showTitle = false): void {
    const key = `${phase}|${shot}|${step}|${showTitle ? 1 : 0}`;
    if (key === this.lastStateKey) return;
    this.lastStateKey = key;
    this.callbacks.onState({ phase, shot, step, showTitle });
  }

  private loop = (now: number): void => {
    if (!this.running || this.disposed || this.failed || this.paused) return;
    if (document.hidden) {
      this.onVisibilityChange();
      return;
    }
    const rawDt = (now - this.lastTs) / 1000;
    const guardDt = rawDt > 0 && rawDt < 0.5 ? rawDt : 0;
    this.lastTs = now;
    const step = advanceCutsceneClock(this.elapsed, rawDt, this.duration);
    this.elapsed = step.elapsed;
    const dt = step.effectDt;

    try {
      this.guardFrame(guardDt);
      this.callbacks.onTime?.(this.elapsed);
      if (step.finished) {
        this.running = false;
        document.removeEventListener('visibilitychange', this.onVisibilityChange);
        this.hooks.update(this.elapsed, dt, this.lowQuality);
        if (!this.safeRender()) {
          this.fail();
          return;
        }
        this.callbacks.onFinish();
        return;
      }
      this.hooks.update(this.elapsed, dt, this.lowQuality);
      if (!this.safeRender()) {
        this.fail();
        return;
      }
    } catch (error) {
      console.warn('Cutscene stopped after an error:', error);
      this.fail();
      return;
    }
    this.raf = requestAnimationFrame(this.loop);
  };
}
