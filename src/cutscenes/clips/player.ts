// Full-screen clip cutscene player.
//
// Plays a data-driven shot list of real anime clips in two pooled <video>
// elements: the next shot is preloaded and seeked on the hidden layer before
// the cut; if it is not ready, the current clip holds its last frame at the
// cut point until it is (or the preload timeout fails over to the 3D duel).
// The canvas draws impact flashes, speed lines, red/black streaks and film
// grain; CSS adds vignette, title cards and the cut flash/black masks.
// Every clip is muted: the game's cue table supplies all sound.
import { playCutsceneCue, type CutsceneCueId } from '../core/audio';
import { isLowEndDevice } from '../core/quality';
import {
  CLASH_CLIP_CUES,
  CLASH_CLIP_DURATION,
  CLASH_CLIP_SHORT_CUES,
  CLASH_CLIP_SHORT_DURATION,
  CLASH_CLIP_SHORT_TIMELINE,
  CLASH_CLIP_TIMELINE,
  clipUrl,
  type ClipCueEvent,
} from './shotList';
import type { TimedShot } from './shotList';
import type { BlurPatch, ClipShot, ShotEffect, TitleCard } from './types';

export interface ClashClipOptions {
  onDone?: (reason: 'complete' | 'skip') => void;
  onError?: (err: unknown) => void;
  onBeat?: (id: string, label: string) => void;
  /** auto = step down on low-end devices; high = always full effects; low = phone profile. */
  quality?: 'auto' | 'high' | 'low';
  /** Max time to hold a frame at a cut while the next clip finishes preparing. */
  preloadTimeoutMs?: number;
  /** Repeat-viewing cut: play the shorter subset of shots. */
  short?: boolean;
}

export interface ClashClipHandle {
  play(): void;
  pause(): void;
  skip(): void;
  dispose(): void;
  readonly duration: number;
  state(): {
    time: number;
    shot: number;
    shotId: string;
    playing: boolean;
    done: boolean;
    low: boolean;
    videos: number;
  };
}

interface TimedEffect extends ShotEffect {
  t0: number;
  t1: number;
  seed: number;
}

interface TimedTitle extends TitleCard {
  t0: number;
  t1: number;
}

interface TitleNode {
  card: TimedTitle;
  outer: HTMLDivElement;
  inner: HTMLDivElement;
  text: HTMLSpanElement;
  sub: HTMLDivElement | null;
}

interface VideoLayer {
  layer: HTMLDivElement;
  video: HTMLVideoElement;
}

function makeEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smooth(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0 || 1e-6));
  return t * t * (3 - 2 * t);
}

function clampRate(speed: number | undefined): number {
  return Math.min(2, Math.max(0.25, speed ?? 1));
}

const SVG_NS = 'http://www.w3.org/2000/svg';
// Light unsharp mask: blur radius 0.6 px, amount 0.8 (1.8 * src - 0.8 * blur).
// Runs far faster than feConvolveMatrix on software-rendered browsers.
const UNSHARP_SVG =
  '<feGaussianBlur in="SourceGraphic" stdDeviation="0.6" result="ccBlur"/>' +
  '<feComposite in="SourceGraphic" in2="ccBlur" operator="arithmetic" k1="0" k2="1.8" k3="-0.8" k4="0"/>';

const DEFAULT_EFFECT_DURATION: Record<ShotEffect['kind'], number> = {
  'impact-flash': 0.3,
  'speed-lines': 1.0,
  'red-streaks': 0.9,
  'black-streaks': 0.9,
};

export class ClashClipPlayer implements ClashClipHandle {
  readonly duration: number;

  private readonly shots: TimedShot[];
  private readonly cues: ClipCueEvent[];
  private readonly options: ClashClipOptions;
  private readonly low: boolean;
  private readonly preloadTimeoutMs: number;
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly layers: VideoLayer[] = [];
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly vignette: HTMLDivElement;
  private readonly titlesLayer: HTMLDivElement;
  private readonly flash: HTMLDivElement;
  private readonly black: HTMLDivElement;
  private readonly fade: HTMLDivElement;
  private readonly effects: TimedEffect[] = [];
  private readonly titles: TimedTitle[] = [];
  private readonly titleNodes: TitleNode[] = [];
  private readonly tickBound = (now: number) => this.tick(now);
  private readonly onResize = () => this.resize();

  private width = 1;
  private height = 1;
  private dpr = 1;
  private grainTile: HTMLCanvasElement | null = null;
  private grainPattern: CanvasPattern | null = null;
  private readonly lumaCanvas: HTMLCanvasElement;
  private readonly lumaCtx: CanvasRenderingContext2D | null;
  private readonly patchCanvas: HTMLCanvasElement;
  private frameLuma = 0.5;
  private lastLumaAt = -1;
  private coverX = 0;
  private coverY = 0;
  private coverW = 1;
  private coverH = 1;
  private camTx = 0;
  private camTy = 0;
  private camScale = 1;
  private camRot = 0;
  private readonly patchDrawList: { patch: BlurPatch; alpha: number }[] = [];

  private playing = false;
  private done = false;
  private failed = false;
  private disposed = false;
  private rafId = 0;
  private timeline = 0;
  private lastNow = 0;
  private lastSync = 0;
  private lastPlayKick = 0;
  private shotIndex = 0;
  private currentLayer = 0;
  private cuePtr = 0;
  private nextPrepared = false;
  private preloadToken = 0;
  private boundaryWaiting = false;
  private boundaryWaitStart = 0;

  constructor(container: HTMLElement, options: ClashClipOptions = {}) {
    this.options = options;
    this.shots = options.short ? CLASH_CLIP_SHORT_TIMELINE : CLASH_CLIP_TIMELINE;
    this.cues = options.short ? CLASH_CLIP_SHORT_CUES : CLASH_CLIP_CUES;
    this.duration = options.short ? CLASH_CLIP_SHORT_DURATION : CLASH_CLIP_DURATION;
    this.low = options.quality === 'low' || (options.quality !== 'high' && isLowEndDevice());
    this.preloadTimeoutMs = Math.max(1000, options.preloadTimeoutMs ?? 5000);

    this.root = makeEl('div', 'cc-root');
    this.root.dataset.clashClips = 'idle';
    this.root.setAttribute('aria-hidden', 'true');
    this.stage = makeEl('div', 'cc-stage');

    for (let i = 0; i < 2; i++) {
      const layer = makeEl('div', `cc-layer cc-layer-${i === 0 ? 'a' : 'b'}`);
      const video = document.createElement('video');
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.preload = 'auto';
      video.controls = false;
      video.disablePictureInPicture = true;
      video.tabIndex = -1;
      video.setAttribute('aria-hidden', 'true');
      layer.appendChild(video);
      this.stage.appendChild(layer);
      this.layers.push({ layer, video });
    }

    this.canvas = makeEl('canvas', 'cc-fx');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('clip overlay canvas unavailable');
    this.ctx = ctx;
    this.lumaCanvas = document.createElement('canvas');
    this.lumaCanvas.width = 32;
    this.lumaCanvas.height = 18;
    this.lumaCtx = this.lumaCanvas.getContext('2d', { willReadFrequently: true });
    this.patchCanvas = document.createElement('canvas');

    this.vignette = makeEl('div', 'cc-vignette');
    this.titlesLayer = makeEl('div', 'cc-titles');
    this.flash = makeEl('div', 'cc-flash');
    this.black = makeEl('div', 'cc-black');
    this.fade = makeEl('div', 'cc-fade');
    this.fade.style.opacity = '1';

    this.root.append(
      this.stage,
      this.canvas,
      this.vignette,
      this.flash,
      this.black,
      this.titlesLayer,
      this.fade,
      this.createFilterDefs()
    );
    container.appendChild(this.root);

    let seed = 1;
    for (const shot of this.shots) {
      for (const fx of shot.effects ?? []) {
        const duration = fx.duration ?? DEFAULT_EFFECT_DURATION[fx.kind];
        this.effects.push({
          ...fx,
          duration,
          t0: shot.start + fx.at,
          t1: shot.start + fx.at + duration,
          seed: seed++,
        });
      }
      for (const card of shot.titles ?? []) {
        const t0 = shot.start + card.at;
        const timed: TimedTitle = { ...card, t0, t1: t0 + card.duration };
        this.titles.push(timed);
        this.titleNodes.push(this.createTitleNode(timed));
      }
    }

    this.resize();
    window.addEventListener('resize', this.onResize);
  }

  // ---------------------------------------------------------------- lifecycle

  /** Load the first clip and park it on its in-point frame. */
  async prepare(): Promise<void> {
    await this.prepareShot(0, this.shots[0], 8000);
    this.layers[0].layer.classList.add('is-active');
    this.currentLayer = 0;
    this.shotIndex = 0;
    this.root.dataset.clashClips = 'ready';
    this.root.dataset.clashClipShot = this.shots[0].id;
    this.root.dataset.clashClipBeat = this.shots[0].beat;
  }

  play(): void {
    if (this.disposed || this.done || this.failed || this.playing) return;
    this.playing = true;
    this.timeline = 0;
    this.lastNow = performance.now();
    this.lastSync = 0;
    this.lastPlayKick = 0;
    this.cuePtr = 0;
    this.shotIndex = 0;
    this.currentLayer = 0;
    this.boundaryWaiting = false;
    this.nextPrepared = false;
    this.lastLumaAt = -1;
    this.frameLuma = 0.5;

    const first = this.shots[0];
    this.layers[0].layer.classList.add('is-active');
    this.layers[1].layer.classList.remove('is-active');
    this.root.dataset.clashClips = 'playing';
    this.root.dataset.clashClipShot = first.id;
    this.root.dataset.clashClipBeat = first.beat;
    this.options.onBeat?.(first.id, first.beat);

    const video = this.layers[0].video;
    video.playbackRate = clampRate(first.speed);
    const target = first.in + 0.001;
    if (Math.abs(video.currentTime - target) > 0.03) {
      try {
        video.currentTime = target;
      } catch {
        /* ignore */
      }
    }
    this.startVideo(video);
    this.kickPreload(1);
    this.updateDom();
    this.rafId = requestAnimationFrame(this.tickBound);
  }

  pause(): void {
    if (!this.playing || this.done || this.disposed) return;
    this.playing = false;
    cancelAnimationFrame(this.rafId);
    this.pauseAll();
  }

  skip(): void {
    this.finish('skip');
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.playing = false;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.pauseAll();
    for (const { video } of this.layers) {
      try {
        video.removeAttribute('src');
        video.dataset.clip = '';
        video.load();
      } catch {
        /* ignore */
      }
    }
    this.root.remove();
  }

  state() {
    return {
      time: this.timeline,
      shot: this.shotIndex,
      shotId: this.shots[this.shotIndex]?.id ?? '',
      playing: this.playing,
      done: this.done,
      low: this.low,
      videos: this.layers.length,
    };
  }

  // ------------------------------------------------------------------ loading

  private async prepareShot(layerIndex: number, shot: TimedShot, timeoutMs: number): Promise<void> {
    if (this.disposed) throw new Error('disposed');
    const { video } = this.layers[layerIndex];
    if (video.dataset.clip !== shot.clip) {
      video.pause();
      video.dataset.clip = shot.clip;
      video.src = clipUrl(shot.clip);
      video.load();
    }
    await this.waitForData(video, timeoutMs);
    if (this.disposed) throw new Error('disposed');
    const rate = clampRate(shot.speed);
    video.defaultPlaybackRate = rate;
    video.playbackRate = rate;
    const maxIn = Math.max(0, (Number.isFinite(video.duration) ? video.duration : shot.out) - 0.05);
    const target = Math.max(0, Math.min(shot.in + 0.001, maxIn));
    if (Math.abs(video.currentTime - target) > 0.02) {
      await this.seekTo(video, target, timeoutMs);
    }
    if (this.disposed) throw new Error('disposed');
    video.pause();
    video.style.filter = this.videoFilter(shot);
    video.style.transform = shot.zoom && shot.zoom !== 1 ? `scale(${shot.zoom})` : '';
  }

  private kickPreload(index: number): void {
    this.nextPrepared = false;
    if (this.disposed || index >= this.shots.length) return;
    const layerIndex = 1 - this.currentLayer;
    const token = ++this.preloadToken;
    void this.prepareShot(layerIndex, this.shots[index], this.preloadTimeoutMs)
      .then(() => {
        if (this.disposed || token !== this.preloadToken) return;
        if (layerIndex === 1 - this.currentLayer) this.nextPrepared = true;
      })
      .catch((err) => {
        if (this.disposed || token !== this.preloadToken) return;
        this.fail(err);
      });
  }

  private waitForData(video: HTMLVideoElement, timeoutMs: number): Promise<void> {
    if (video.readyState >= 2) return Promise.resolve();
    if (video.error) return Promise.reject(new Error('clip load failed'));
    return new Promise((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const cleanup = () => {
        if (timer) clearTimeout(timer);
        video.removeEventListener('loadeddata', check);
        video.removeEventListener('canplay', check);
        video.removeEventListener('error', onError);
      };
      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (err) reject(err);
        else resolve();
      };
      const check = () => {
        if (video.readyState >= 2) finish();
      };
      const onError = () => finish(new Error('clip load failed'));
      timer = setTimeout(() => finish(new Error('clip load timeout')), timeoutMs);
      video.addEventListener('loadeddata', check);
      video.addEventListener('canplay', check);
      video.addEventListener('error', onError);
      if (video.error) onError();
      else check();
    });
  }

  private seekTo(video: HTMLVideoElement, target: number, timeoutMs: number): Promise<void> {
    return new Promise((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const cleanup = () => {
        if (timer) clearTimeout(timer);
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('error', onError);
      };
      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (err) reject(err);
        else resolve();
      };
      const onSeeked = () => finish();
      const onError = () => finish(new Error('clip seek failed'));
      timer = setTimeout(() => finish(new Error('clip seek timeout')), timeoutMs);
      video.addEventListener('seeked', onSeeked);
      video.addEventListener('error', onError);
      try {
        video.currentTime = target;
      } catch {
        finish(new Error('clip seek failed'));
      }
    });
  }

  // ----------------------------------------------------------------- playback

  private tick(now: number): void {
    if (!this.playing || this.disposed || this.done) return;
    try {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastNow) / 1000));
      this.lastNow = now;

      if (!this.boundaryWaiting) {
        this.timeline = Math.min(this.duration, this.timeline + dt);
        while (
          this.shotIndex < this.shots.length - 1 &&
          this.timeline >= this.shots[this.shotIndex].end
        ) {
          if (this.nextPrepared) {
            this.switchTo(this.shotIndex + 1);
          } else {
            // Hold the last frame across the cut until the next clip is ready.
            this.timeline = this.shots[this.shotIndex].end;
            this.layers[this.currentLayer].video.pause();
            this.boundaryWaiting = true;
            this.boundaryWaitStart = now;
            break;
          }
        }
        if (this.timeline >= this.duration) this.timeline = this.duration;
      } else if (this.nextPrepared) {
        this.switchTo(this.shotIndex + 1);
      } else if (now - this.boundaryWaitStart > this.preloadTimeoutMs) {
        this.fail(new Error('clip preload timeout'));
        return;
      }

      this.syncCurrentVideo(now);
      this.fireCues();
      this.updateDom();

      if (this.timeline >= this.duration - 1e-6) {
        this.finish('complete');
        return;
      }
      this.rafId = requestAnimationFrame(this.tickBound);
    } catch (err) {
      this.fail(err);
    }
  }

  private switchTo(index: number): void {
    const shot = this.shots[index];
    const prev = this.layers[this.currentLayer];
    this.currentLayer = 1 - this.currentLayer;
    const cur = this.layers[this.currentLayer];
    prev.video.pause();
    prev.layer.classList.remove('is-active');
    cur.layer.classList.add('is-active');
    this.shotIndex = index;
    this.boundaryWaiting = false;
    this.nextPrepared = false;
    this.timeline = Math.max(this.timeline, shot.start);
    const rate = clampRate(shot.speed);
    cur.video.playbackRate = rate;
    const target = shot.in + 0.001 + Math.max(0, this.timeline - shot.start) * rate;
    if (Math.abs(cur.video.currentTime - target) > 0.03) {
      try {
        cur.video.currentTime = target;
      } catch {
        /* ignore */
      }
    }
    this.startVideo(cur.video);
    this.root.dataset.clashClipShot = shot.id;
    this.root.dataset.clashClipBeat = shot.beat;
    this.options.onBeat?.(shot.id, shot.beat);
    this.kickPreload(index + 1);
    this.updateDom();
  }

  private syncCurrentVideo(now: number): void {
    if (this.boundaryWaiting) return;
    const shot = this.shots[this.shotIndex];
    const { video } = this.layers[this.currentLayer];
    const rate = shot.speed ?? 1;
    const expected = shot.in + Math.max(0, this.timeline - shot.start) * rate;
    if (
      video.readyState >= 2 &&
      Math.abs(video.currentTime - expected) > 0.12 &&
      now - this.lastSync > 500
    ) {
      this.lastSync = now;
      try {
        video.currentTime = Math.min(expected, Math.max(shot.in, shot.out - 0.02));
      } catch {
        /* ignore */
      }
    }
    if (video.paused && !video.ended && now - this.lastPlayKick > 400) {
      this.lastPlayKick = now;
      this.startVideo(video);
    }
  }

  private startVideo(video: HTMLVideoElement): void {
    let result: Promise<void> | undefined;
    try {
      result = video.play();
    } catch (err) {
      this.handleVideoError(err);
      return;
    }
    if (result && typeof result.catch === 'function') {
      result.catch((err: unknown) => {
        const name = (err as { name?: string } | null)?.name;
        if (name === 'AbortError') return;
        this.handleVideoError(err);
      });
    }
  }

  private fireCues(): void {
    while (this.cuePtr < this.cues.length && this.cues[this.cuePtr].t <= this.timeline + 0.02) {
      const ev = this.cues[this.cuePtr++];
      try {
        playCutsceneCue(ev.cue as CutsceneCueId);
      } catch {
        /* audio must never break the cutscene */
      }
    }
  }

  private pauseAll(): void {
    for (const { video } of this.layers) {
      try {
        video.pause();
      } catch {
        /* ignore */
      }
    }
  }

  private handleVideoError(err: unknown): void {
    if (this.disposed || this.done || this.failed) return;
    this.fail(err);
  }

  private fail(err: unknown): void {
    if (this.disposed || this.done || this.failed) return;
    this.failed = true;
    this.playing = false;
    cancelAnimationFrame(this.rafId);
    this.pauseAll();
    this.root.dataset.clashClips = 'error';
    try {
      this.options.onError?.(err);
    } catch {
      /* ignore */
    }
  }

  private finish(reason: 'complete' | 'skip'): void {
    if (this.done || this.disposed) return;
    this.done = true;
    this.playing = false;
    cancelAnimationFrame(this.rafId);
    this.pauseAll();
    this.root.dataset.clashClips = reason;
    try {
      this.options.onDone?.(reason);
    } catch {
      /* ignore */
    }
  }

  // ------------------------------------------------------------------ visuals

  /** CSS filter chain for the video layer. Sharpening + contrast only on the high profile. */
  private videoFilter(shot: ClipShot): string {
    const parts: string[] = [];
    if (!this.low) parts.push('url(#cc-unsharp)');
    if (shot.grade === 'warm') {
      parts.push('sepia(0.68)', 'saturate(2.25)', 'contrast(1.3)', 'hue-rotate(-8deg)');
    } else if (!this.low) {
      parts.push('contrast(1.05)', 'saturate(1.04)');
    }
    return parts.length ? parts.join(' ') : 'none';
  }

  private createFilterDefs(): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'cc-defs');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.innerHTML = `<defs><filter id="cc-unsharp" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">${UNSHARP_SVG}</filter></defs>`;
    return svg;
  }

  /** Mean luma (0..1) of the current video frame, sampled a few times a second. */
  private sampleLuma(T: number): void {
    if (T - this.lastLumaAt < 0.09) return;
    this.lastLumaAt = T;
    const ctx = this.lumaCtx;
    const { video } = this.layers[this.currentLayer];
    if (!ctx || video.readyState < 2 || video.videoWidth === 0) return;
    try {
      ctx.drawImage(video, 0, 0, this.lumaCanvas.width, this.lumaCanvas.height);
      const data = ctx.getImageData(0, 0, this.lumaCanvas.width, this.lumaCanvas.height).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      }
      this.frameLuma = sum / ((data.length / 4) * 255);
    } catch {
      /* keep the previous sample */
    }
  }

  private resize(): void {
    const w = Math.max(1, this.root.clientWidth || window.innerWidth || 1);
    const h = Math.max(1, this.root.clientHeight || window.innerHeight || 1);
    this.width = w;
    this.height = h;
    this.dpr = this.low ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.max(1, Math.floor(w * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(h * this.dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.grainPattern = null;
    // object-fit: cover mapping of the 16:9 video frame (used by the blur patches).
    const aspect = 16 / 9;
    let bw = w;
    let bh = w / aspect;
    if (bh < h) {
      bh = h;
      bw = h * aspect;
    }
    this.coverW = bw;
    this.coverH = bh;
    this.coverX = (w - bw) / 2;
    this.coverY = (h - bh) / 2;
    if (this.playing) this.updateDom();
  }

  private updateDom(): void {
    const T = this.timeline;
    const shot = this.shots[this.shotIndex];
    if (!shot) return;

    // Camera: slow push-in, pan, and decaying shakes on hits.
    const cam = shot.camera ?? {};
    const progress = clamp01((T - shot.start) / shot.duration);
    let scale = 1 + (cam.push ?? 0) * progress;
    let tx = 0;
    let ty = 0;
    if (cam.pan) {
      const [fx, fy] = cam.pan.from;
      const [txp, typ] = cam.pan.to;
      tx = ((fx + (txp - fx) * progress) / 100) * this.width;
      ty = ((fy + (typ - fy) * progress) / 100) * this.height;
      scale = Math.max(scale, cam.pan.scale ?? 1.06);
    }
    let rot = 0;
    const shakes = cam.shake ?? [];
    for (let i = 0; i < shakes.length; i++) {
      const s = shakes[i];
      const dur = s.duration ?? 0.45;
      const dt = T - shot.start - s.at;
      if (dt < 0 || dt > dur) continue;
      const k = 1 - dt / dur;
      const amp = s.strength * k * k * (this.height * 0.024);
      tx += Math.sin(dt * 73 + i * 1.7) * amp;
      ty += Math.cos(dt * 91 + i * 2.3) * amp * 0.75;
      rot += Math.sin(dt * 57 + i) * s.strength * k * k * 0.45;
    }
    this.stage.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
    this.camTx = tx;
    this.camTy = ty;
    this.camScale = scale;
    this.camRot = rot;

    // Branding masks: fade each ellipse in/out around its source-time window.
    const sourceT = shot.in + Math.max(0, T - shot.start) * (shot.speed ?? 1);
    this.patchDrawList.length = 0;
    for (const patch of shot.blurPatch ?? []) {
      let a = 1;
      if (patch.from !== undefined) {
        a = Math.min(a, smooth(patch.from - 0.06, patch.from + 0.06, sourceT));
      }
      if (patch.to !== undefined) {
        a = Math.min(a, 1 - smooth(patch.to - 0.06, patch.to + 0.06, sourceT));
      }
      const op = a <= 0.004 ? 0 : clamp01(a * (patch.strength ?? 1));
      if (op > 0) this.patchDrawList.push({ patch, alpha: op });
    }

    const overlays = shot.overlays ?? ['grain', 'vignette'];
    const grain = overlays.includes('grain');
    const vignette = overlays.includes('vignette');
    this.vignette.style.opacity = vignette ? '0.92' : '0';

    // Start/end fade to black.
    const fadeIn = 1 - smooth(0, 0.4, T);
    const fadeOut = smooth(this.duration - 0.35, this.duration, T);
    this.fade.style.opacity = Math.max(fadeIn, fadeOut).toFixed(3);

    // White-flash cut: starts just before the cut, peaks at the swap, decays.
    let flashA = 0;
    for (let i = 1; i < this.shots.length; i++) {
      const s = this.shots[i];
      if (s.cut !== 'white-flash') continue;
      const dt = T - (s.start - 0.02);
      if (dt < 0 || dt > 0.32) continue;
      const a = dt < 0.03 ? dt / 0.03 : Math.pow(1 - (dt - 0.03) / 0.29, 1.7);
      if (a > flashA) flashA = a;
    }
    this.flash.style.opacity = Math.min(1, flashA * 0.95).toFixed(3);

    // Black cut: brief dip that hides the swap, then lifts.
    let blackA = 0;
    for (let i = 1; i < this.shots.length; i++) {
      const s = this.shots[i];
      if (s.cut !== 'black') continue;
      const dt = T - s.start;
      const hold = Math.max(0, s.cutHold ?? 0);
      if (dt < -0.07 || dt > hold + 0.3) continue;
      const a =
        dt < 0.02
          ? Math.min(1, (dt + 0.07) / 0.07)
          : dt < hold + 0.02
            ? 1
            : Math.max(0, 1 - (dt - hold - 0.02) / 0.28);
      if (a > blackA) blackA = a;
    }
    this.black.style.opacity = blackA.toFixed(3);

    this.sampleLuma(T);
    this.drawFx(T, grain);
    this.updateTitles(T);
  }

  private buildGrainTile(): void {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 128;
    const g = tile.getContext('2d');
    if (!g) return;
    const img = g.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 80 + Math.floor(hash(i * 0.37) * 170);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.grainTile = tile;
    this.grainPattern = null;
  }

  private drawFx(T: number, grain: boolean): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Branding masks sit under the effects: feathered, blurred and darkened ellipses
    // over the live video frame (canvas filter, no backdrop-filter mask bugs).
    this.drawBlurPatches(w, h);

    // Film grain (overlay blend, 24 fps boil).
    if (grain) {
      if (!this.grainTile) this.buildGrainTile();
      if (this.grainTile) {
        if (!this.grainPattern) this.grainPattern = ctx.createPattern(this.grainTile, 'repeat');
        const pat = this.grainPattern;
        if (pat) {
          const gi = Math.floor(T * 24);
          const ox = Math.floor(hash(gi * 1.7) * 128);
          const oy = Math.floor(hash(gi * 2.9 + 3) * 128);
          ctx.save();
          ctx.globalCompositeOperation = 'overlay';
          ctx.globalAlpha = this.low ? 0.035 : 0.06;
          ctx.translate(-ox, -oy);
          ctx.fillStyle = pat;
          ctx.fillRect(ox, oy, w, h);
          ctx.restore();
        }
      }
    }

    for (let i = 0; i < this.effects.length; i++) {
      const fx = this.effects[i];
      if (T < fx.t0 || T > fx.t1) continue;
      const span = Math.max(0.001, fx.t1 - fx.t0);
      const u = clamp01((T - fx.t0) / span);
      if (fx.kind === 'impact-flash') {
        const strength = fx.strength ?? 0.5;
        const env = Math.min(1, (T - fx.t0) / 0.025) * Math.pow(1 - u, 2.1);
        const a = clamp01(env * strength);
        if (a <= 0.004) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = a;
        ctx.fillStyle = fx.color ?? '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else if (fx.kind === 'speed-lines') {
        const strength = fx.strength ?? 0.6;
        const env = smooth(0, 0.14, u) * (1 - smooth(0.7, 1, u)) * strength;
        if (env <= 0.01) continue;
        const flick = 0.8 + 0.2 * Math.sin(T * 46 + fx.seed);
        this.drawSpeedLines(ctx, w, h, fx, env * flick);
      } else {
        const red = fx.kind === 'red-streaks';
        const strength = fx.strength ?? 0.6;
        let env = smooth(0, 0.12, u) * (1 - smooth(0.68, 1, u)) * strength;
        // Black ink stays off white/bright frames (white flashes, washed-out skies).
        if (!red) env *= 1 - smooth(0.52, 0.7, this.frameLuma);
        if (env <= 0.01) continue;
        this.drawStreaks(ctx, w, h, fx, env, red, T);
      }
    }
  }

  private drawBlurPatches(w: number, h: number): void {
    if (this.patchDrawList.length === 0) return;
    const { video } = this.layers[this.currentLayer];
    if (video.readyState < 2 || video.videoWidth === 0) return;
    const ctx = this.ctx;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const bx = this.coverX;
    const by = this.coverY;
    const bw = this.coverW;
    const bh = this.coverH;
    const blur = this.low ? 7.5 : 8.5;
    const bright = 0.82;
    const sat = 0.87;
    const dark = 0.17;
    const rs = this.low ? 0.5 : 1;
    ctx.save();
    // Mirror the camera transform on the stage so patches follow push/pan/shake.
    ctx.translate(w / 2 + this.camTx, h / 2 + this.camTy);
    ctx.rotate((this.camRot * Math.PI) / 180);
    ctx.scale(this.camScale, this.camScale);
    ctx.translate(-w / 2, -h / 2);
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();
    for (const { patch: p, alpha } of this.patchDrawList) {
      const rx = bx + p.x * bw;
      const ry = by + p.y * bh;
      const rw = p.w * bw;
      const rh = p.h * bh;
      if (rw < 2 || rh < 2) continue;
      const pad = Math.ceil(blur * 2.4);
      const cw = Math.max(1, Math.ceil((rw + 2 * pad) * rs));
      const ch = Math.max(1, Math.ceil((rh + 2 * pad) * rs));
      const tmp = this.patchCanvas;
      if (tmp.width < cw) tmp.width = cw;
      if (tmp.height < ch) tmp.height = ch;
      const tc = tmp.getContext('2d');
      if (!tc) continue;
      tc.setTransform(1, 0, 0, 1, 0, 0);
      tc.clearRect(0, 0, cw, ch);
      tc.save();
      tc.scale(rs, rs);
      // Source rectangle in video pixels for the padded patch box, clamped to the frame.
      let sx = ((rx - pad - bx) / bw) * vw;
      let sy = ((ry - pad - by) / bh) * vh;
      let sw = ((rw + 2 * pad) / bw) * vw;
      let sh = ((rh + 2 * pad) / bh) * vh;
      const dx = 0;
      let dy = 0;
      let dw = rw + 2 * pad;
      let dh = rh + 2 * pad;
      let ddx = dx;
      if (sx < 0) {
        const k = -sx;
        sx = 0;
        ddx += (k / sw) * dw;
        dw -= (k / sw) * dw;
      }
      if (sy < 0) {
        const k = -sy;
        sy = 0;
        dy += (k / sh) * dh;
        dh -= (k / sh) * dh;
      }
      if (sx + sw > vw) {
        const cut = ((sx + sw - vw) / sw) * dw;
        sw = vw - sx;
        dw -= cut;
      }
      if (sy + sh > vh) {
        const cut = ((sy + sh - vh) / sh) * dh;
        sh = vh - sy;
        dh -= cut;
      }
      if (sw > 0 && sh > 0 && dw > 0 && dh > 0) {
        tc.filter = `blur(${blur}px) brightness(${bright}) saturate(${sat})`;
        tc.drawImage(video, sx, sy, sw, sh, ddx, dy, dw, dh);
      }
      tc.filter = 'none';
      const cx = pad + rw / 2;
      const cy = pad + rh / 2;
      // Gentle darkening inside the ellipse (only where blurred pixels exist).
      tc.globalCompositeOperation = 'source-atop';
      tc.save();
      tc.translate(cx, cy);
      tc.scale(rw / 2, rh / 2);
      const g = tc.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(5,3,10,${dark})`);
      g.addColorStop(0.5, `rgba(5,3,10,${dark * 0.85})`);
      g.addColorStop(1, 'rgba(5,3,10,0)');
      tc.fillStyle = g;
      tc.beginPath();
      tc.arc(0, 0, 1, 0, Math.PI * 2);
      tc.fill();
      tc.restore();
      // Feathered elliptical alpha mask.
      tc.globalCompositeOperation = 'destination-in';
      tc.save();
      tc.translate(cx, cy);
      tc.scale(rw / 2, rh / 2);
      const m = tc.createRadialGradient(0, 0, 0, 0, 0, 1);
      m.addColorStop(0, 'rgba(0,0,0,1)');
      m.addColorStop(0.5, 'rgba(0,0,0,1)');
      m.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      m.addColorStop(0.86, 'rgba(0,0,0,0.4)');
      m.addColorStop(1, 'rgba(0,0,0,0)');
      tc.fillStyle = m;
      tc.beginPath();
      tc.arc(0, 0, 1, 0, Math.PI * 2);
      tc.fill();
      tc.restore();
      tc.globalCompositeOperation = 'source-over';
      tc.restore();
      ctx.globalAlpha = alpha;
      ctx.drawImage(tmp, 0, 0, cw, ch, rx - pad, ry - pad, rw + 2 * pad, rh + 2 * pad);
    }
    ctx.restore();
  }

  private drawSpeedLines(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    fx: TimedEffect,
    env: number
  ): void {
    const color = fx.color ?? '255,255,255';
    const radial = (fx.style ?? 'radial') === 'radial';
    const boil = Math.floor(this.timeline * 24);
    const density = Math.max(0.35, Math.min(1, (fx.strength ?? 0.6) + 0.25));
    const n = Math.floor((this.low ? 34 : 64) * density);
    const seed = fx.seed;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    if (radial) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.62;
      for (let i = 0; i < n; i++) {
        const s1 = hash(i * 7.3 + seed * 13.1);
        const s2 = hash(i * 3.9 + boil * 0.71 + seed * 5.7);
        const s3 = hash(i * 1.7 + seed * 9.3 + boil * 0.13);
        const ang = (i / n) * Math.PI * 2 + (s1 - 0.5) * 0.12;
        const inner = maxR * (0.28 + s2 * 0.34);
        const outer = maxR * (0.92 + s3 * 0.25);
        ctx.strokeStyle = `rgba(${color},${clamp01(env * (0.45 + s2 * 0.55)).toFixed(3)})`;
        ctx.lineWidth = 0.8 + s3 * 3.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner * 0.84);
        ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer * 0.84);
        ctx.stroke();
      }
    } else {
      const count = Math.max(12, Math.floor(n * 0.72));
      for (let i = 0; i < count; i++) {
        const c = hash(i * 5.1 + seed * 3.3 + boil * 0.37) * h;
        const len = w * (0.14 + hash(i * 2.3 + boil * 0.11 + seed) * 0.42);
        const dir = hash(i * 9.1 + seed) > 0.5 ? 1 : -1;
        const phase = (this.timeline * (1.7 + hash(i + seed) * 2.2) + hash(i * 3.1 + seed)) % 1;
        const pos = phase * (w + len) - len;
        const x0 = dir > 0 ? pos : w - pos;
        const x1 = x0 + dir * len;
        const lw = 1 + hash(i * 4.4 + boil * 0.07 + seed) * 3.0;
        const a = env * (0.32 + hash(i * 6.7 + boil * 0.21 + seed) * 0.68);
        ctx.strokeStyle = `rgba(${color},${clamp01(a).toFixed(3)})`;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, c);
        ctx.lineTo(x1, c + (hash(i * 8.8 + boil) - 0.5) * 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawStreaks(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    fx: TimedEffect,
    env: number,
    red: boolean,
    T: number
  ): void {
    const boil = Math.floor(T * 24);
    const n = this.low ? 6 : 9;
    ctx.save();
    ctx.globalCompositeOperation = red ? 'lighter' : 'source-over';
    for (let i = 0; i < n; i++) {
      const h1 = hash(i * 4.7 + fx.seed * 9.1);
      const h2 = hash(i * 7.9 + fx.seed * 3.3 + boil * 0.19);
      const h3 = hash(i * 2.3 + fx.seed * 5.7);
      const h4 = hash(i * 6.1 + fx.seed * 2.9);
      const speed = 1.1 + h1 * 1.3;
      const phase = (((T - fx.t0) * speed * 0.4 + h3) % 1.35) - 0.15;
      const diag = (h2 > 0.5 ? 1 : -1) * (0.22 + h1 * 0.26);
      const len = (0.24 + h3 * 0.36) * w;
      const x0 = phase * w;
      const y0 = (h4 * 1.4 - 0.2) * h;
      const x1 = x0 + len;
      const y1 = y0 - len * diag;
      const curve = (h4 - 0.5) * len * 0.35;
      const width = red ? 16 + h1 * 30 : 18 + h1 * 44;
      const alpha = clamp01(env * (0.52 + h3 * 0.48));
      if (red) {
        this.inkStroke(
          ctx,
          x0,
          y0,
          x1,
          y1,
          curve,
          width * 2.0,
          alpha * 0.18,
          '255,44,28',
          width * 0.3
        );
        this.inkStroke(
          ctx,
          x0,
          y0,
          x1,
          y1,
          curve,
          width * 1.05,
          alpha * 0.5,
          '255,72,38',
          width * 0.12
        );
        this.inkStroke(ctx, x0, y0, x1, y1, curve, width * 0.3, alpha * 0.9, '255,226,196', 0);
      } else {
        this.inkStroke(
          ctx,
          x0,
          y0,
          x1,
          y1,
          curve,
          width * 1.9,
          alpha * 0.22,
          '10,5,14',
          width * 0.3
        );
        this.inkStroke(ctx, x0, y0, x1, y1, curve, width, alpha * 0.5, '7,3,10', width * 0.12);
        this.inkStroke(ctx, x0, y0, x1, y1, curve, width * 0.42, alpha * 0.6, '4,2,7', 0);
      }
    }
    ctx.restore();
  }

  /** Tapered brush stroke: curved centreline, pointed ends, feathered outer pass. */
  private inkStroke(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    curve: number,
    width: number,
    alpha: number,
    rgb: string,
    blur: number
  ): void {
    if (alpha <= 0.003 || width <= 0.2) return;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const cx = (x0 + x1) / 2 + nx * curve;
    const cy = (y0 + y1) / 2 + ny * curve;
    const steps = 16;
    const left: [number, number][] = [];
    const right: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      let tx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
      let ty = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      // Quick swell, long taper, pointed ends: brush pressure profile.
      const prof =
        Math.pow(Math.sin(Math.PI * t), 0.62) *
        (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, t * 1.25)));
      const half = width * 0.5 * prof;
      left.push([px - ty * half, py + tx * half]);
      right.push([px + ty * half, py - tx * half]);
    }
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1]);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    const fill = `rgba(${rgb},${clamp01(alpha).toFixed(3)})`;
    if (blur > 0) {
      ctx.save();
      ctx.shadowColor = fill;
      ctx.shadowBlur = blur;
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }

  private createTitleNode(card: TimedTitle): TitleNode {
    const outer = makeEl(
      'div',
      `cc-kanji cc-pos-${card.pos} cc-style-${card.style} cc-size-${card.size} cc-color-${card.color}`
    );
    const inner = makeEl('div', 'cc-kanji-inner');
    const text = makeEl('span', 'cc-kanji-text');
    if (card.style === 'vertical') text.style.writingMode = 'vertical-rl';
    if (card.style === 'brush' || card.style === 'vertical') {
      text.style.fontFamily = 'var(--cc-font-brush)';
    } else if (card.style === 'tag' || card.style === 'band') {
      text.style.fontFamily = 'var(--cc-font-sans)';
    }
    text.textContent = card.text;
    inner.appendChild(text);
    let sub: HTMLDivElement | null = null;
    if (card.sub) {
      sub = makeEl('div', 'cc-kanji-sub');
      sub.textContent = card.sub;
      inner.appendChild(sub);
    }
    outer.appendChild(inner);
    outer.style.display = 'none';
    this.titlesLayer.appendChild(outer);
    return { card, outer, inner, text, sub };
  }

  private updateTitles(T: number): void {
    for (let i = 0; i < this.titleNodes.length; i++) {
      const node = this.titleNodes[i];
      const card = node.card;
      if (T < card.t0 || T > card.t1) {
        if (node.outer.style.display !== 'none') node.outer.style.display = 'none';
        continue;
      }
      node.outer.style.display = '';
      const span = Math.max(0.001, card.t1 - card.t0);
      const age = T - card.t0;
      const u = clamp01(age / span);
      const rot = card.rot ?? 0;
      let opacity = 1;
      let transform = '';
      let clip = '';

      switch (card.style) {
        case 'slam': {
          const inP = clamp01(age / 0.11);
          const over = 1 - Math.pow(1 - inP, 3);
          const scale = 2.6 - 1.6 * over + 0.1 * Math.sin(age * 28) * (1 - inP);
          const wobble = 1 + 0.012 * Math.sin(age * 21);
          const outP = smooth(0.86, 1, u);
          opacity = Math.min(1, age * 26) * (1 - outP);
          transform = `rotate(${rot}deg) skewX(-6deg) scale(${(scale * wobble + outP * 0.35).toFixed(3)}) translateY(${(-outP * 10).toFixed(1)}px)`;
          break;
        }
        case 'brush': {
          const inP = clamp01(age / 0.14);
          const outP = smooth(0.8, 1, u);
          opacity = Math.min(1, age * 16) * (1 - outP);
          const sc = 0.7 + 0.4 * (1 - Math.pow(1 - inP, 2.4)) + outP * 0.25;
          transform = `rotate(${rot + (1 - inP) * -14}deg) scale(${sc.toFixed(3)}) skewX(-8deg)`;
          break;
        }
        case 'ink': {
          const inP = clamp01(age / 0.2);
          const outP = smooth(0.84, 1, u);
          clip = `inset(0 ${(outP * 100).toFixed(1)}% 0 ${((1 - inP) * 100).toFixed(1)}%)`;
          opacity = 1;
          transform = `rotate(${rot - 2.5}deg) scale(${(1 + 0.05 * Math.sin(age * 9) * (1 - outP)).toFixed(3)})`;
          break;
        }
        case 'vertical': {
          const inP = clamp01(age / 0.22);
          const outP = smooth(0.82, 1, u);
          clip = `inset(${((1 - inP) * 100).toFixed(1)}% 0 ${(outP * 100).toFixed(1)}% 0)`;
          opacity = 1;
          transform = `rotate(${rot}deg) translateY(${((1 - inP) * -18).toFixed(1)}px)`;
          break;
        }
        case 'tag': {
          const inP = clamp01(age / 0.16);
          const outP = smooth(0.86, 1, u);
          const left = card.pos === 'mid-left' || card.pos === 'left' || card.pos === 'center';
          const off = (Math.pow(1 - inP, 2.5) + outP) * 46;
          opacity = Math.min(1, age * 14) * (1 - outP);
          transform = `translateX(${(left ? -off : off).toFixed(1)}px) skewX(-8deg)`;
          break;
        }
        case 'band': {
          const inP = clamp01(age / 0.16);
          const outP = smooth(0.86, 1, u);
          const sc = inP < 1 ? 0.6 + 0.4 * (1 - Math.pow(1 - inP, 3)) : 1;
          opacity = (1 - outP) * Math.min(1, age * 16);
          transform = `scaleX(${sc.toFixed(3)}) skewX(-8deg)`;
          break;
        }
        case 'name':
        default: {
          const inP = clamp01(age / 0.2);
          const outP = smooth(0.86, 1, u);
          const left = card.pos === 'left';
          const off = (Math.pow(1 - inP, 3) + outP) * 56;
          opacity = Math.min(1, age * 12) * (1 - outP);
          transform = `translateX(${(left ? -off : off).toFixed(1)}px) skewX(-8deg)`;
          break;
        }
      }

      node.inner.style.opacity = opacity.toFixed(3);
      node.inner.style.transform = transform;
      node.inner.style.clipPath = clip || 'none';
      if (card.style === 'slam' || card.style === 'ink' || card.style === 'band') {
        const ca = 2 + Math.abs(Math.sin(age * 30)) * 3;
        node.inner.style.setProperty('--cc-ca', `${ca.toFixed(1)}px`);
      }
    }
  }
}
