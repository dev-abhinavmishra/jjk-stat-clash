// Clash Duel engine: wires the arena (arena/street, arena/domain, arena/debris),
// actors, VFX, camera, 2D overlay and guards together behind a tiny
// mount/play/skip/dispose/onDone contract.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  DURATION,
  BEATS,
  GOJO_ROOT,
  GOJO_CLIPS,
  GOJO_POSES,
  SUKUNA_ROOT,
  SUKUNA_CLIPS,
  SUKUNA_POSES,
  SUKUNA_ARMS,
  GOJO_IK,
  SUKUNA_IK,
  LOCK_HOLD,
  evalLockHold,
  EVENTS,
  beatAt,
  beatT,
} from './timeline';
import type { ActorConfig } from './actors';
import { Actor } from './actors';
import { createArena, type Arena } from './arena';
import { Vfx } from './vfx';
import { DuelOverlay } from './overlay';
import { evalCamera } from './camera';
import { INVERTS } from './fxEvents';
import { cutscenePixelRatio, isLowEndDevice, isSoftwareGL } from '../core/quality';
import { loadDuelFonts } from './fonts';
import { prefersReducedMotion, hasWebGL } from './guards';

export type DoneReason = 'complete' | 'skip' | 'error';

// Reused per-frame colours (avoid allocations in the render loop).
const _gojoRim = new THREE.Color();
const _gojoRimDomain = new THREE.Color(0xff8a7a);
const _gojoRimPurple = new THREE.Color(0xc79bff);
const _sukunaRim = new THREE.Color();
const _sukunaRimDomain = new THREE.Color(0xff2a3a);
const _sukunaRimPurple = new THREE.Color(0xb678ff);

export interface ClashDuelOptions {
  /** Folder that holds gojo.glb, sukuna.glb and animations.glb. */
  assetBase?: string;
  /** Quality: auto = frame guard may drop heavy effects; high = no drop; low = start lite. */
  quality?: 'auto' | 'high' | 'low';
  /** Exposes window.__clashDuel for debugging and automated checks. */
  debug?: boolean;
  onDone?: (reason: DoneReason) => void;
  onError?: (err: unknown) => void;
  onBeat?: (id: string, label: string) => void;
  /** Space / Enter / Escape triggers skip when true (preview + in-game overlay). */
  keys?: boolean;
}

export interface ClashDuelHandle {
  play(): void;
  pause(): void;
  skip(): void;
  dispose(): void;
  readonly done: boolean;
  readonly duration: number;
}

export class ClashDuelUnsupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ClashDuelUnsupportedError';
  }
}

export interface ClashDuelDebugApi {
  seek(t: number): void;
  play(): void;
  pause(): void;
  skip(): void;
  state(): { t: number; playing: boolean; done: boolean; lite: boolean; beat: string; fps: number };
  programs(): unknown[];
  raw?: { renderer: unknown; scene: unknown; camera: unknown; gojo: unknown; sukuna: unknown };
  ready: boolean;
}

const GOJO_CFG: Omit<ActorConfig, 'rootKeys' | 'clips' | 'poses'> = {
  id: 'gojo',
  file: 'gojo.glb',
  rimColor: 0x6fb6ff,
  inkColor: 0x06070c,
  outline: 0.016,
};
const SUKUNA_CFG: Omit<ActorConfig, 'rootKeys' | 'clips' | 'poses' | 'arms'> = {
  id: 'sukuna',
  file: 'sukuna.glb',
  rimColor: 0xff5a4a,
  inkColor: 0x06070c,
  outline: 0.016,
};

export async function mountClashDuel(
  container: HTMLElement,
  options: ClashDuelOptions = {}
): Promise<ClashDuelHandle> {
  if (prefersReducedMotion()) throw new ClashDuelUnsupportedError('reduced-motion');
  if (!hasWebGL()) throw new ClashDuelUnsupportedError('no-webgl');

  const assetBase = (options.assetBase ?? '/cutscene-assets/models').replace(/\/+$/, '');
  const quality = options.quality ?? 'auto';
  // Software WebGL and low-end devices start in the lite tier: no MSAA, capped
  // pixel ratio, lighter overlays. quality 'high' keeps the full path.
  const lowTier = quality === 'low' || (quality !== 'high' && (isLowEndDevice() || isSoftwareGL()));

  // ------------------------------------------------------------ renderer + DOM
  const renderer = new THREE.WebGLRenderer({
    antialias: !lowTier,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
    depth: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x05060c, 1);
  const maxDpr = Math.min(window.devicePixelRatio || 1, 1.6);
  let pixelRatio = lowTier ? Math.min(maxDpr, cutscenePixelRatio(true)) : maxDpr;

  const root = document.createElement('div');
  root.className = 'clash-duel-root';
  const stage = document.createElement('div');
  stage.className = 'cd-stage';
  renderer.domElement.className = 'cd-gl';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.appendChild(renderer.domElement);
  const overlay = new DuelOverlay();
  root.appendChild(stage);
  root.appendChild(overlay.root);
  container.appendChild(root);

  const setSize = () => {
    const w = Math.max(320, root.clientWidth || container.clientWidth || window.innerWidth);
    const h = Math.max(200, root.clientHeight || container.clientHeight || window.innerHeight);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    overlay.resize(w, h, pixelRatio);
    return { w, h };
  };

  // ------------------------------------------------------------------- scene
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x120e22, 0.02);
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.12, 240);

  const hemi = new THREE.HemisphereLight(0xd4e2ff, 0x4a3d5c, 1.45);
  const keyLight = new THREE.DirectionalLight(0xfff2e0, 2.7);
  keyLight.position.set(2.2, 6.2, 8.5);
  const fillBlue = new THREE.DirectionalLight(0x6fa0ff, 1.0);
  fillBlue.position.set(-6, 3.0, 5.0);
  const fillRed = new THREE.DirectionalLight(0xff7a66, 0.65);
  fillRed.position.set(6, 2.2, -3.0);
  scene.add(hemi, keyLight, fillBlue, fillRed);

  let gojoDbg: Actor | null = null;
  let sukunaDbg: Actor | null = null;
  const arena: Arena = createArena();
  scene.add(arena.group);
  const vfx = new Vfx();
  scene.add(vfx.group);

  let actors: { gojo: Actor; sukuna: Actor } | null = null;
  let disposed = false;
  let failed = false;
  let raf = 0;
  let ready = false;

  // ------------------------------------------------------------------- state
  let T = 0;
  let playing = false;
  let done = false;
  let lastFrame = 0;
  let clockTime = 0;
  let lite = lowTier;
  let frameEma = 1 / 60;
  let slowFor = 0;
  let lastBeat = '';
  let lastInvert: '' | 'invert' | 'white' | 'black' = '';
  let fps = 60;
  const _lockHold = { w: 0, headGap: 0, chestGap: 0 };

  const applyRuntime = (T: number, time: number) => {
    if (!actors) return;
    actors.gojo.setRootNudge(0, 0);
    actors.sukuna.setRootNudge(0, 0);
    actors.gojo.sample(T);
    actors.sukuna.sample(T);
    actors.gojo.updateAnchors();
    actors.sukuna.updateAnchors();
    // Round 5: hold the head and chest gap through the lock the same way the wrists are
    // pinned. Both actors are sampled, the gaps are measured, the roots are nudged toward
    // each other along the head-to-head line, then both are sampled again (IK re-pins the
    // wrists to their fixed targets). Pure function of T, so seeking stays exact.
    const hold = evalLockHold(T, _lockHold);
    if (hold.w > 0) {
      const gh = actors.gojo.hand.head;
      const sh = actors.sukuna.hand.head;
      const gc = actors.gojo.hand.chest;
      const sc = actors.sukuna.hand.chest;
      const hx = gh.x - sh.x;
      const hy = gh.y - sh.y;
      const hz = gh.z - sh.z;
      const cx = gc.x - sc.x;
      const cy = gc.y - sc.y;
      const cz = gc.z - sc.z;
      const headGap = Math.sqrt(hx * hx + hy * hy + hz * hz);
      const chestGap = Math.sqrt(cx * cx + cy * cy + cz * cz);
      const excess = Math.max(headGap - hold.headGap, chestGap - hold.chestGap);
      if (excess > 0.0005) {
        const hLen = Math.sqrt(hx * hx + hz * hz) || 1e-6;
        const ux = hx / hLen;
        const uz = hz / hLen;
        const shift = Math.min(LOCK_HOLD.maxShift, excess * 0.5 * hold.w);
        actors.gojo.setRootNudge(-ux * shift, -uz * shift);
        actors.sukuna.setRootNudge(ux * shift, uz * shift);
        actors.gojo.sample(T);
        actors.sukuna.sample(T);
        actors.gojo.updateAnchors();
        actors.sukuna.updateAnchors();
      }
    }
    // subtle face acting: Sukuna scowls through the fight
    actors.sukuna.setMorph('angry', T > 1.4 && T < 35 ? 0.55 : 0.1);
    actors.gojo.setMorph('angry', T > 8.4 && T < 34.6 ? 0.35 : 0);

    arena.update(T, time);
    const mood = (arena as Arena & { mood: { domain: number; red: number; purple: number } })
      .mood ?? { domain: 0, red: 0, purple: 0 };

    // lights + fog grade with the domain / blast moods
    const dk = mood.domain;
    const pk = mood.purple;
    hemi.color.setRGB(
      0.83 - 0.45 * dk + 0.1 * pk,
      0.89 - 0.7 * dk + 0.1 * pk,
      1.0 - 0.82 * dk + 0.16 * pk
    );
    hemi.groundColor.setRGB(
      0.29 - 0.14 * dk + 0.08 * pk,
      0.24 - 0.18 * dk + 0.04 * pk,
      0.36 - 0.2 * dk + 0.16 * pk
    );
    keyLight.color.setRGB(
      1.0 - 0.1 * dk + 0.1 * pk,
      0.95 - 0.38 * dk + 0.05 * pk,
      0.88 - 0.44 * dk + 0.15 * pk
    );
    keyLight.intensity = 2.7 + 0.35 * pk - 0.3 * dk + 0.5 * mood.red;
    fillBlue.intensity = 1.0 * (1 - 0.6 * dk) + 0.5 * pk;
    fillRed.intensity = 0.65 + 0.9 * dk + 0.5 * mood.red + 0.6 * pk;
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.setRGB(
        0.07 + 0.12 * dk + 0.1 * pk,
        0.055 - 0.03 * dk + 0.02 * pk,
        0.13 - 0.09 * dk + 0.16 * pk
      );
      scene.fog.density = 0.017 + 0.012 * dk;
    }
    // rim lights: blue for Gojo, crimson for Sukuna, flaring on their signature beats
    _gojoRim.setHex(0x6fb6ff);
    if (dk > 0.01) _gojoRim.lerp(_gojoRimDomain, dk * 0.5);
    if (pk > 0.01) _gojoRim.lerp(_gojoRimPurple, pk);
    actors.gojo.setRim(_gojoRim, 0.9 + 0.5 * pk + 0.25 * Math.sin(time * 3.1) * 0.5);
    _sukunaRim.setHex(0xff5a4a);
    if (dk > 0.01) _sukunaRim.lerp(_sukunaRimDomain, dk * 0.6);
    if (pk > 0.01) _sukunaRim.lerp(_sukunaRimPurple, pk * 0.8);
    actors.sukuna.setRim(_sukunaRim, 0.9 + 0.35 * dk + 0.3 * pk);
    // ink outlines thicken in the domain / brawls / lock / final blow for a hand-drawn feel
    const fh = EVENTS.finalHot;
    const brawlHot =
      (T > beatT('brawl') && T < beatT('lock')) ||
      (T > beatT('exchange') && T < beatT('purple')) ||
      (T > fh[0] && T < fh[1])
        ? 1
        : 0;
    const lockHot = T > beatT('lock') && T < EVENTS.lockEnd ? 1 : 0;
    const inkBoost =
      1 +
      0.35 * dk +
      0.25 * brawlHot +
      0.2 * lockHot +
      0.18 * Math.sin(clockTime * 14) * Math.max(brawlHot, lockHot);
    actors.gojo.setInkBoost(inkBoost);
    actors.sukuna.setInkBoost(inkBoost);
    actors.gojo.setInkTime(time);
    actors.sukuna.setInkTime(time);

    // camera
    const cam = evalCamera(T);
    camera.position.set(cam.px, cam.py, cam.pz);
    camera.lookAt(cam.lx, cam.ly, cam.lz);
    if (cam.roll) camera.rotateZ(cam.roll);
    if (Math.abs(camera.fov - cam.fov) > 0.001) {
      camera.fov = cam.fov;
      camera.updateProjectionMatrix();
    }

    // vfx (needs the updated projection + camera orientation)
    vfx.update(T, time, camera, renderer.domElement.height / pixelRatio, actors);
  };

  const render = (T: number, time: number) => {
    applyRuntime(T, time);
    overlay.setHeavy(!lite || quality === 'high');
    const invFx = INVERTS.find((v) => T >= v.t && T <= v.t + v.d);
    const invKind = invFx ? (invFx.kind ?? 'invert') : '';
    overlay.update(T, time, !!invFx);
    if (invKind !== lastInvert) {
      lastInvert = invKind;
      stage.classList.toggle('cd-inverted', invKind === 'invert');
      stage.classList.toggle('cd-impact-white', invKind === 'white');
      stage.classList.toggle('cd-impact-black', invKind === 'black');
    }
    renderer.render(scene, camera);
    // beat callbacks
    const b = beatAt(T);
    if (b.id !== lastBeat) {
      lastBeat = b.id;
      try {
        options.onBeat?.(b.id, b.label);
      } catch {
        /* callbacks must never break the show */
      }
    }
  };

  const finish = (reason: DoneReason) => {
    if (done) return;
    done = true;
    playing = false;
    cancelAnimationFrame(raf);
    raf = 0;
    try {
      options.onDone?.(reason);
    } catch {
      /* ignore */
    }
  };

  // Any runtime failure (shader/render exception, lost WebGL context) reports
  // once through onError so the gate can dispose the duel and show the legacy
  // clash animation instead of freezing on a blank canvas.
  const fail = (err: unknown) => {
    if (failed || disposed) return;
    failed = true;
    playing = false;
    cancelAnimationFrame(raf);
    raf = 0;
    try {
      options.onError?.(err);
    } catch {
      /* callbacks must never break the show */
    }
  };
  const onContextLost = (e: Event) => {
    e.preventDefault();
    fail(new Error('webgl-context-lost'));
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  const tick = (now: number) => {
    if (disposed || failed) return;
    raf = requestAnimationFrame(tick);
    // Paused: skip all rendering work until play() is called again.
    if (!playing) {
      lastFrame = 0;
      return;
    }
    try {
      const dtRaw = lastFrame ? (now - lastFrame) / 1000 : 1 / 60;
      lastFrame = now;
      const dt = Math.min(0.06, Math.max(0.0001, dtRaw));
      clockTime += dt;

      // ------------------------------------------------------- frame guard
      if (playing && !document.hidden) {
        frameEma = frameEma * 0.92 + Math.min(0.25, dtRaw) * 0.08;
        const cur = 1 / Math.max(0.001, frameEma);
        fps = fps * 0.9 + Math.min(240, 1 / Math.max(0.001, dtRaw)) * 0.1;
        // One-way drop: after a slow window the duel stays lite for this run, so
        // borderline devices (heavy ~45 fps) never oscillate between modes.
        if (quality === 'auto' && !lite) {
          if (cur < 40) slowFor += dtRaw;
          else slowFor = Math.max(0, slowFor - dtRaw * 0.5);
          if (slowFor > 1.1) {
            // drop heavy effects + cap the duel canvas pixel ratio (never touches the game)
            lite = true;
            slowFor = 0;
            pixelRatio = Math.min(pixelRatio, 1);
            setSize();
          }
        }
        if (T < DURATION) {
          T = Math.min(DURATION, T + dt);
          if (T >= DURATION) {
            render(DURATION, clockTime);
            finish('complete');
            return;
          }
        }
      }
      render(T, clockTime);
    } catch (err) {
      fail(err);
    }
  };

  // ------------------------------------------------------------------ resize
  let ro: ResizeObserver | null = null;
  const onResize = () => {
    if (disposed) return;
    const { w, h } = setSize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(onResize);
    ro.observe(root);
  }
  window.addEventListener('resize', onResize);

  // --------------------------------------------------------------- keyboard
  const onKey = (e: KeyboardEvent) => {
    if (!options.keys || done) return;
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      skip();
    }
  };
  window.addEventListener('keydown', onKey);

  // ------------------------------------------------------------- load assets
  try {
    const loader = new GLTFLoader();
    const [animGltf, gojoGltf, sukunaGltf] = await Promise.all([
      loader.loadAsync(`${assetBase}/animations.glb`),
      loader.loadAsync(`${assetBase}/gojo.glb`),
      loader.loadAsync(`${assetBase}/sukuna.glb`),
      loadDuelFonts(),
    ]);
    if (disposed) {
      renderer.dispose();
      throw new ClashDuelUnsupportedError('disposed');
    }
    const anims = animGltf.animations;
    const gojo = new Actor(gojoGltf, anims, {
      ...GOJO_CFG,
      rootKeys: GOJO_ROOT,
      clips: GOJO_CLIPS,
      poses: GOJO_POSES,
      ik: GOJO_IK,
    });
    const sukuna = new Actor(sukunaGltf, anims, {
      ...SUKUNA_CFG,
      rootKeys: SUKUNA_ROOT,
      clips: SUKUNA_CLIPS,
      poses: SUKUNA_POSES,
      arms: SUKUNA_ARMS,
      ik: SUKUNA_IK,
    });
    gojoDbg = gojo;
    sukunaDbg = sukuna;
    scene.add(gojo.holder, sukuna.holder);
    actors = { gojo, sukuna };

    setSize();
    const { w, h } = {
      w: root.clientWidth || window.innerWidth,
      h: root.clientHeight || window.innerHeight,
    };
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render(0, 0); // poster frame
    ready = true;
    lastFrame = 0;
    if (!raf) raf = requestAnimationFrame(tick);
  } catch (err) {
    // clean up partial state and bubble the failure so the caller can fall back
    disposed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    ro?.disconnect();
    try {
      actors?.gojo.dispose();
      actors?.sukuna.dispose();
      arena.dispose();
      vfx.dispose();
      overlay.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    } catch {
      /* best-effort cleanup */
    }
    root.remove();
    throw err;
  }

  const play = () => {
    if (disposed) return;
    if (done) {
      // replay from the top
      done = false;
      T = 0;
      lastBeat = '';
      lastInvert = '';
      stage.classList.remove('cd-inverted', 'cd-impact-white', 'cd-impact-black');
    }
    if (!playing) {
      playing = true;
      lastFrame = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    }
  };

  const pause = () => {
    playing = false;
  };

  const skip = () => {
    if (done) return;
    finish('skip');
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    raf = 0;
    ro?.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    try {
      actors?.gojo.dispose();
      actors?.sukuna.dispose();
      arena.dispose();
      vfx.dispose();
      overlay.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    } catch {
      /* best-effort cleanup */
    }
    root.remove();
    actors = null;
    if (
      debugApi &&
      (window as unknown as { __clashDuel?: ClashDuelDebugApi }).__clashDuel === debugApi
    ) {
      delete (window as unknown as { __clashDuel?: ClashDuelDebugApi }).__clashDuel;
    }
  };

  const debugApi: ClashDuelDebugApi | null = options.debug
    ? {
        seek(t: number) {
          T = Math.min(DURATION, Math.max(0, t));
          playing = false;
          lastBeat = '';
          render(T, T);
        },
        play,
        pause,
        skip,
        state: () => ({ t: T, playing, done, lite, beat: beatAt(T).id, fps }),
        programs: () => {
          const gl = renderer.getContext();
          const list = (renderer.info.programs ?? []) as unknown as Array<{
            program: WebGLProgram;
            vertexShader: WebGLShader;
            fragmentShader: WebGLShader;
            cacheKey: string;
          }>;
          const bad: unknown[] = [];
          for (const pr of list) {
            if (gl.getProgramParameter(pr.program, gl.LINK_STATUS)) continue;
            bad.push({
              key: String(pr.cacheKey).slice(0, 80),
              vsOk: gl.getShaderParameter(pr.vertexShader, gl.COMPILE_STATUS),
              fsOk: gl.getShaderParameter(pr.fragmentShader, gl.COMPILE_STATUS),
              vs: gl.getShaderInfoLog(pr.vertexShader),
              fs: gl.getShaderInfoLog(pr.fragmentShader),
              prog: gl.getProgramInfoLog(pr.program),
            });
          }
          return bad;
        },
        raw: { renderer, scene, camera, gojo: gojoDbg, sukuna: sukunaDbg },
        ready,
      }
    : null;
  if (debugApi) {
    debugApi.ready = true;
    (window as unknown as { __clashDuel?: ClashDuelDebugApi }).__clashDuel = debugApi;
  }

  return {
    play,
    pause,
    skip,
    dispose,
    get done() {
      return done;
    },
    duration: DURATION,
  };
}

export { DURATION, BEATS };
