// Full-screen clip cutscene player.
//
// Plays a data-driven shot list of real anime clips. Every shot gets its own
// <video> layer, loaded and parked on its in-point frame before the first shot
// starts (two loading at once); during playback only the active layer plays and
// cuts switch layers with no load or seek. If a layer still is not ready at a
// cut, the last frame holds; a clip that cannot play exits cleanly through
// onError (the gate skips to the next state).
//
// Every effect is compositor-friendly: video layers, feathered soft brand
// masks, a static grain tile, pre-baked transparent speed-line / ink-streak
// images, solid flash/fade layers and title cards. Per frame only transform
// and opacity change. No video pixels are copied to a canvas, no CSS filters
// or blend modes run, and no canvas is redrawn during playback.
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
  type TimedShot,
} from './shotList';
import type { BlurPatch, ClipShot, ShotEffect, TitleCard } from './types';

export interface ClashClipOptions {
  onDone?: (reason: 'complete' | 'skip') => void;
  onError?: (err: unknown) => void;
  onBeat?: (id: string, label: string) => void;
  /** auto = step down on low-end devices; high = always full effects; low = phone profile. */
  quality?: 'auto' | 'high' | 'low';
  /** Max time to hold a frame at a cut while the next shot is prepared. */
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
  /** DOM layer for speed lines / streaks (impact flashes use the shared div). */
  el: HTMLDivElement | null;
  visible: boolean;
  lastOpacity: string;
  lastTransform: string;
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
  visible: boolean;
  lastTransform: string;
  lastOpacity: string;
  lastClip: string;
  lastAch: string;
}

interface PatchNode {
  el: HTMLDivElement;
  visible: boolean;
  lastLeft: string;
  lastTop: string;
  lastW: string;
  lastH: string;
  lastOpacity: string;
}

interface VideoLayer {
  clip: string | null;
  layer: HTMLDivElement;
  video: HTMLVideoElement;
  /** Id of the shot this video is parked on (paused on its in-point frame). */
  positionedFor: string | null;
  /** True while a load/seek is running on this element. */
  busy: boolean;
  token: number;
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

const DEFAULT_EFFECT_DURATION: Record<ShotEffect['kind'], number> = {
  'impact-flash': 0.3,
  'speed-lines': 1.0,
  'red-streaks': 0.9,
  'black-streaks': 0.9,
};

const PRELOAD_CONCURRENCY = 2;
const DEFAULT_LOAD_TIMEOUT_MS = 12000;
/** Resolution of the pre-baked effect images relative to the viewport. */
const FX_BAKE_SCALE_LOW = 0.3;
const FX_BAKE_SCALE_HIGH = 0.4;
/** Environment value baked into the speed-line / streak images. */
const BAKE_ENV_LINES = 0.85;
const BAKE_ENV_STREAKS = 0.8;
/** Essential-luma stand-in for luma; black ink stays off bright frames without readback. */
const FRAME_LUMA = 0.5;
const GRAIN_TILE_ALPHA = 30;
const GRAIN_OPACITY_HIGH = 0.26;
const GRAIN_OPACITY_LOW = 0.16;

// ------------------------------------------------------------------ baking

/** 128x128 film-grain tile: half light and half dark specks on transparent. */
function paintGrainTileUrl(): string | null {
  try {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 128;
    // CPU-backed canvas: toDataURL on a GPU canvas forces a slow readback.
    const g = tile.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    const img = g.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = hash(i * 0.37) > 0.5 ? 255 : 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = GRAIN_TILE_ALPHA;
    }
    g.putImageData(img, 0, 0);
    return tile.toDataURL('image/png');
  } catch {
    return null;
  }
}

/** Radial or horizontal speed lines drawn once at full-viewport coordinates. */
function paintSpeedLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fx: TimedEffect,
  env: number,
  low: boolean
): void {
  const color = fx.color ?? '255,255,255';
  const radial = (fx.style ?? 'radial') === 'radial';
  const boil = Math.floor((fx.t0 + (fx.t1 - fx.t0) * 0.35) * 24);
  const density = Math.max(0.35, Math.min(1, (fx.strength ?? 0.6) + 0.25));
  const n = Math.floor((low ? 34 : 64) * density);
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
      const phase = hash(i * 3.1 + seed);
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

/** Tapered brush stroke: curved centreline, pointed ends, feathered outer pass. */
function paintInkStroke(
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
    // Feathered edge without shadowBlur: a wider, low-alpha copy of the shape.
    ctx.save();
    ctx.fillStyle = `rgba(${rgb},${clamp01(alpha * 0.28).toFixed(3)})`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = blur * 0.8;
    ctx.strokeStyle = `rgba(${rgb},${clamp01(alpha * 0.28).toFixed(3)})`;
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/** Red or black ink streaks drawn once at full-viewport coordinates. */
function paintStreaks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fx: TimedEffect,
  env: number,
  red: boolean,
  low: boolean
): void {
  const T = fx.t0 + (fx.t1 - fx.t0) * 0.35;
  const boil = Math.floor(T * 24);
  const n = low ? 6 : 9;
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
      paintInkStroke(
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
      paintInkStroke(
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
      paintInkStroke(ctx, x0, y0, x1, y1, curve, width * 0.3, alpha * 0.9, '255,226,196', 0);
    } else {
      paintInkStroke(ctx, x0, y0, x1, y1, curve, width * 1.9, alpha * 0.22, '10,5,14', width * 0.3);
      paintInkStroke(ctx, x0, y0, x1, y1, curve, width, alpha * 0.5, '7,3,10', width * 0.12);
      paintInkStroke(ctx, x0, y0, x1, y1, curve, width * 0.42, alpha * 0.6, '4,2,7', 0);
    }
  }
  ctx.restore();
}

/** Soft feathered brand-mask blob: one translucent PNG used by every video patch. */
function paintPatchBlobUrl(): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 160;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    const grad = g.createRadialGradient(160, 80, 0, 160, 80, 160);
    grad.addColorStop(0, 'rgba(176,154,140,0.84)');
    grad.addColorStop(0.5, 'rgba(176,154,140,0.74)');
    grad.addColorStop(0.7, 'rgba(176,154,140,0.42)');
    grad.addColorStop(0.86, 'rgba(176,154,140,0.2)');
    grad.addColorStop(1, 'rgba(176,154,140,0)');
    g.save();
    g.translate(160, 80);
    g.scale(1, 0.5);
    g.translate(-160, -80);
    g.fillStyle = grad;
    g.fillRect(0, -80, 320, 320);
    g.restore();
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------- player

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
  private readonly patchLayer: HTMLDivElement;
  private readonly patchNodes: PatchNode[] = [];
  private readonly vignette: HTMLDivElement;
  private readonly grain: HTMLDivElement;
  private readonly fxLayers: HTMLDivElement;
  private readonly impact: HTMLDivElement;
  private readonly titlesLayer: HTMLDivElement;
  private readonly flash: HTMLDivElement;
  private readonly black: HTMLDivElement;
  private readonly fade: HTMLDivElement;
  private readonly effects: TimedEffect[] = [];
  private readonly titles: TimedTitle[] = [];
  private readonly titleNodes: TitleNode[] = [];
  private readonly flashCuts: TimedShot[] = [];
  private readonly blackCuts: TimedShot[] = [];
  private readonly tickBound = (now: number) => this.tick(now);
  private readonly onResize = () => this.resize();

  private width = 1;
  private height = 1;
  private coverX = 0;
  private coverY = 0;
  private coverW = 1;
  private coverH = 1;
  private baked = false;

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
  private active: VideoLayer | null = null;
  private cuePtr = 0;
  private boundaryWaiting = false;
  private boundaryWaitStart = 0;
  private lastStageTransform = '';
  private lastVignette = '';
  private lastFade = '';
  private lastFlash = '';
  private lastBlack = '';
  private lastGrainTransform = '';
  private lastImpactColor = '';
  private lastImpactOpacity = '';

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

    // One parked video element per shot: cuts never load or seek during playback.
    let maxPatches = 1;
    for (let i = 0; i < this.shots.length; i++) {
      const shot = this.shots[i];
      const layer = this.createVideoLayer();
      this.layers.push(layer);
      if ((shot.cut === 'white-flash' || shot.cut === 'black') && i > 0) {
        if (shot.cut === 'white-flash') this.flashCuts.push(shot);
        else this.blackCuts.push(shot);
      }
      maxPatches = Math.max(maxPatches, (shot.blurPatch ?? []).length);
    }
    // Brand masks: feathered soft ellipses over the video (no blur filter, no readback).
    this.patchLayer = makeEl('div', 'cc-patches');
    for (let i = 0; i < maxPatches; i++) {
      const el = makeEl('div', 'cc-patch');
      el.style.display = 'none';
      this.patchLayer.appendChild(el);
      this.patchNodes.push({
        el,
        visible: false,
        lastLeft: '',
        lastTop: '',
        lastW: '',
        lastH: '',
        lastOpacity: '',
      });
    }
    this.stage.appendChild(this.patchLayer);

    this.grain = makeEl('div', 'cc-grain');
    this.fxLayers = makeEl('div', 'cc-fx-layers');
    this.impact = makeEl('div', 'cc-impact');
    this.vignette = makeEl('div', 'cc-vignette');
    this.flash = makeEl('div', 'cc-flash');
    this.black = makeEl('div', 'cc-black');
    this.titlesLayer = makeEl('div', 'cc-titles');
    this.fade = makeEl('div', 'cc-fade');
    this.fade.style.opacity = '1';

    this.root.append(
      this.stage,
      this.grain,
      this.fxLayers,
      this.impact,
      this.vignette,
      this.flash,
      this.black,
      this.titlesLayer,
      this.fade
    );
    container.appendChild(this.root);

    let seed = 1;
    for (const shot of this.shots) {
      for (const fx of shot.effects ?? []) {
        const duration = fx.duration ?? DEFAULT_EFFECT_DURATION[fx.kind];
        let el: HTMLDivElement | null = null;
        if (fx.kind !== 'impact-flash') {
          el = makeEl('div', 'cc-fx-layer');
          el.style.display = 'none';
          this.fxLayers.appendChild(el);
        }
        this.effects.push({
          ...fx,
          duration,
          t0: shot.start + fx.at,
          t1: shot.start + fx.at + duration,
          seed: seed++,
          el,
          visible: false,
          lastOpacity: '',
          lastTransform: '',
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

  private createVideoLayer(): VideoLayer {
    const layer = makeEl('div', 'cc-layer');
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
    return { clip: null, layer, video, positionedFor: null, busy: false, token: 0 };
  }

  // ---------------------------------------------------------------- lifecycle

  /**
   * Load every shot's clip (two at a time), park each layer on its in-point
   * frame and bake the effect images, so nothing loads or rasterises for the
   * first time during playback.
   */
  async prepare(): Promise<void> {
    const queue = this.shots.map((_, i) => i);
    const timeoutMs = this.options.preloadTimeoutMs ?? DEFAULT_LOAD_TIMEOUT_MS;
    const worker = async () => {
      while (queue.length > 0) {
        if (this.disposed) throw new Error('disposed');
        const index = queue.shift() as number;
        await this.loadShot(this.layers[index], this.shots[index], timeoutMs);
      }
    };
    const loading = Promise.all(
      Array.from({ length: Math.min(PRELOAD_CONCURRENCY, queue.length) }, () => worker())
    );
    // Bake effect art while the clips are loading (CPU canvases, no readback).
    this.bakeFx();
    await loading;
    if (this.disposed) throw new Error('disposed');
    const first = this.layers[0];
    first.video.pause();
    this.activate(first);
    // The gate's opaque loading cover is still up: paint the effect layers once
    // now so image decode and layer creation do not stall the first shot.
    await this.warmFxLayers();
    if (this.disposed) throw new Error('disposed');
    this.shotIndex = 0;
    this.root.dataset.clashClips = 'ready';
    this.root.dataset.clashClipShot = this.shots[0].id;
    this.root.dataset.clashClipBeat = this.shots[0].beat;
  }

  /** Bake the grain tile and one transparent image per speed-line / streak effect. */
  private bakeFx(): void {
    if (this.baked) return;
    this.baked = true;
    const tile = paintGrainTileUrl();
    if (tile) this.grain.style.backgroundImage = `url(${tile})`;
    const blob = paintPatchBlobUrl();
    if (blob) {
      for (const node of this.patchNodes) node.el.style.backgroundImage = `url(${blob})`;
    }
    const scale = this.low ? FX_BAKE_SCALE_LOW : FX_BAKE_SCALE_HIGH;
    const w = this.width;
    const h = this.height;
    const bw = Math.max(32, Math.round(w * scale));
    const bh = Math.max(32, Math.round(h * scale));
    // Scale user-space drawing to the low-res bake canvas.
    const sx = bw / Math.max(1, w);
    const sy = bh / Math.max(1, h);
    for (const fx of this.effects) {
      if (!fx.el) continue;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = bw;
        canvas.height = bh;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) continue;
        ctx.setTransform(sx, 0, 0, sy, 0, 0);
        if (fx.kind === 'speed-lines') {
          paintSpeedLines(ctx, w, h, fx, BAKE_ENV_LINES, this.low);
        } else {
          paintStreaks(ctx, w, h, fx, BAKE_ENV_STREAKS, fx.kind === 'red-streaks', this.low);
        }
        fx.el.style.backgroundImage = `url(${canvas.toDataURL('image/png')})`;
      } catch {
        /* an effect that cannot bake is skipped; the scene still plays */
      }
    }
  }

  /** Show every effect layer for two frames during loading, then hide it again. */
  private async warmFxLayers(): Promise<void> {
    const fxShown: HTMLDivElement[] = [];
    for (const fx of this.effects) {
      if (!fx.el) continue;
      fx.el.style.display = 'block';
      fx.el.style.opacity = '0.01';
      fxShown.push(fx.el);
    }
    for (const node of this.patchNodes) {
      node.el.style.display = 'block';
      node.el.style.opacity = '0.01';
    }
    this.grain.style.opacity = '0.01';
    this.vignette.style.opacity = '0.01';
    this.impact.style.opacity = '0.01';
    this.flash.style.opacity = '0.01';
    const titlesShown: HTMLDivElement[] = [];
    for (const node of this.titleNodes) {
      node.outer.style.display = '';
      node.outer.style.opacity = '0.01';
      titlesShown.push(node.outer);
    }
    const twoFrames = () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    await twoFrames();
    for (const el of fxShown) {
      el.style.display = 'none';
      el.style.opacity = '0';
    }
    for (const node of this.patchNodes) {
      node.el.style.display = 'none';
      node.el.style.opacity = '0';
    }
    this.grain.style.opacity = '0';
    this.vignette.style.opacity = '0';
    this.impact.style.opacity = '0';
    this.flash.style.opacity = '0';
    for (const el of titlesShown) {
      el.style.display = 'none';
      el.style.opacity = '';
    }
    if (typeof requestAnimationFrame === 'function') await twoFrames();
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
    this.boundaryWaiting = false;

    const first = this.shots[0];
    const layer = this.layers[0];
    this.activate(layer);
    this.root.dataset.clashClips = 'playing';
    this.root.dataset.clashClipShot = first.id;
    this.root.dataset.clashClipBeat = first.beat;
    this.options.onBeat?.(first.id, first.beat);

    const video = layer.video;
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
    for (const { video, layer } of this.layers) {
      try {
        video.removeAttribute('src');
        video.dataset.clip = '';
        video.load();
      } catch {
        /* ignore */
      }
      layer.remove();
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

  /**
   * Load (if needed) and park a video layer for one shot. Bounded by
   * `timeoutMs`; rejects on a missing clip or seek timeout.
   */
  private async loadShot(layer: VideoLayer, shot: TimedShot, timeoutMs: number): Promise<void> {
    if (this.disposed) throw new Error('disposed');
    const { video } = layer;
    const token = ++layer.token;
    layer.busy = true;
    if (layer.positionedFor !== shot.id) layer.positionedFor = null;
    try {
      if (layer.clip !== shot.clip) {
        video.pause();
        layer.clip = shot.clip;
        video.dataset.clip = shot.clip;
        video.src = clipUrl(shot.clip);
        video.load();
      }
      await this.waitForData(video, timeoutMs);
      if (this.disposed) throw new Error('disposed');
      const rate = clampRate(shot.speed);
      video.defaultPlaybackRate = rate;
      video.playbackRate = rate;
      const maxIn = Math.max(
        0,
        (Number.isFinite(video.duration) ? video.duration : shot.out) - 0.05
      );
      const target = Math.max(0, Math.min(shot.in + 0.001, maxIn));
      if (Math.abs(video.currentTime - target) > 0.02) {
        await this.seekTo(video, target, timeoutMs);
      }
      if (this.disposed) throw new Error('disposed');
      video.pause();
      if (layer.token === token) {
        layer.positionedFor = shot.id;
      }
    } finally {
      if (layer.token === token) layer.busy = false;
    }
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

  private activate(layer: VideoLayer): void {
    if (this.active && this.active !== layer) {
      this.active.layer.classList.remove('is-active');
      this.active.layer.remove();
    }
    this.active = layer;
    if (layer.layer.parentElement !== this.stage) this.stage.appendChild(layer.layer);
    layer.layer.classList.add('is-active');
  }

  /** Try to cut to `index`. Returns false when the frame must hold. */
  private trySwitch(index: number): boolean {
    const shot = this.shots[index];
    if (!shot) return false;
    const target = this.layers[index];
    if (!target || target.busy || target.video.readyState < 2) return false;
    const prev = this.active;
    if (prev && prev !== target) {
      prev.video.pause();
      prev.layer.classList.remove('is-active');
      prev.layer.remove();
    }
    this.active = target;
    if (target.layer.parentElement !== this.stage) this.stage.appendChild(target.layer);
    target.layer.classList.add('is-active');
    this.shotIndex = index;
    this.boundaryWaiting = false;
    this.timeline = Math.max(this.timeline, shot.start);
    const rate = clampRate(shot.speed);
    const video = target.video;
    video.playbackRate = rate;
    const want = shot.in + 0.001 + Math.max(0, this.timeline - shot.start) * rate;
    const targetTime = Math.min(want, Math.max(shot.in, shot.out - 0.02));
    if (Math.abs(video.currentTime - targetTime) > 0.03) {
      try {
        video.currentTime = targetTime;
      } catch {
        /* ignore */
      }
    }
    this.startVideo(video);
    this.root.dataset.clashClipShot = shot.id;
    this.root.dataset.clashClipBeat = shot.beat;
    this.options.onBeat?.(shot.id, shot.beat);
    return true;
  }

  /** At a cut with no prepared frame: re-park that shot's layer right now. */
  private kickBoundaryLoad(index: number): void {
    const shot = this.shots[index];
    const layer = this.layers[index];
    if (!shot || !layer || layer.busy) return;
    if (layer.positionedFor === shot.id) return;
    void this.loadShot(layer, shot, this.preloadTimeoutMs).catch(() => {
      /* the wait timeout in tick() exits cleanly if this never resolves */
    });
  }

  private tick(now: number): void {
    if (!this.playing || this.disposed || this.done) return;
    try {
      // Real elapsed time (capped only against huge tab-switch jumps), so slow
      // devices keep the 36 s length and the cue/beat timing.
      const dt = Math.min(0.5, Math.max(0, (now - this.lastNow) / 1000));
      this.lastNow = now;

      if (!this.boundaryWaiting) {
        this.timeline = Math.min(this.duration, this.timeline + dt);
        while (
          this.shotIndex < this.shots.length - 1 &&
          this.timeline >= this.shots[this.shotIndex].end
        ) {
          const nextIndex = this.shotIndex + 1;
          if (this.trySwitch(nextIndex)) continue;
          // Hold the last frame across the cut until the next clip is ready.
          this.timeline = this.shots[this.shotIndex].end;
          this.active?.video.pause();
          this.boundaryWaiting = true;
          this.boundaryWaitStart = now;
          this.kickBoundaryLoad(nextIndex);
          break;
        }
        if (this.timeline >= this.duration) this.timeline = this.duration;
      } else {
        if (this.trySwitch(this.shotIndex + 1)) {
          this.boundaryWaiting = false;
        } else if (now - this.boundaryWaitStart > this.preloadTimeoutMs) {
          this.fail(new Error('clip preload timeout'));
          return;
        }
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

  private syncCurrentVideo(now: number): void {
    if (this.boundaryWaiting || !this.active) return;
    const shot = this.shots[this.shotIndex];
    const { video } = this.active;
    const rate = shot.speed ?? 1;
    const expected = shot.in + Math.max(0, this.timeline - shot.start) * rate;
    if (
      video.readyState >= 2 &&
      Math.abs(video.currentTime - expected) > 0.6 &&
      now - this.lastSync > 3000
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

  private resize(): void {
    const w = Math.max(1, this.root.clientWidth || window.innerWidth || 1);
    const h = Math.max(1, this.root.clientHeight || window.innerHeight || 1);
    this.width = w;
    this.height = h;
    // object-fit: cover mapping of the 16:9 video frame (used by the brand masks).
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

    // Camera: slow push-in, pan, and decaying shakes on hits (transform only).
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
    const stageTransform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
    if (stageTransform !== this.lastStageTransform) {
      this.lastStageTransform = stageTransform;
      this.stage.style.transform = stageTransform;
    }

    // Branding masks: soft filter-free ellipses fade in/out around their source-time window.
    const sourceT = shot.in + Math.max(0, T - shot.start) * (shot.speed ?? 1);
    let patchCount = 0;
    for (const patch of shot.blurPatch ?? []) {
      let a = 1;
      if (patch.from !== undefined) {
        a = Math.min(a, smooth(patch.from - 0.06, patch.from + 0.06, sourceT));
      }
      if (patch.to !== undefined) {
        a = Math.min(a, 1 - smooth(patch.to - 0.06, patch.to + 0.06, sourceT));
      }
      const op = a <= 0.004 ? 0 : clamp01(a * (patch.strength ?? 1));
      if (op <= 0) continue;
      if (patchCount >= this.patchNodes.length) break;
      this.positionPatch(this.patchNodes[patchCount++], patch, op);
    }
    for (let i = patchCount; i < this.patchNodes.length; i++) {
      const node = this.patchNodes[i];
      if (node.visible) {
        node.visible = false;
        node.el.style.display = 'none';
      }
    }

    const overlays = shot.overlays ?? ['grain', 'vignette'];
    const grainOn = overlays.includes('grain');
    const vignetteVal = overlays.includes('vignette') ? '0.92' : '0';
    if (vignetteVal !== this.lastVignette) {
      this.lastVignette = vignetteVal;
      this.vignette.style.opacity = vignetteVal;
    }
    const grainOpacity = grainOn
      ? this.low
        ? String(GRAIN_OPACITY_LOW)
        : String(GRAIN_OPACITY_HIGH)
      : '0';
    if (grainOpacity !== this.grain.style.opacity) this.grain.style.opacity = grainOpacity;
    if (grainOn) {
      // 12 fps grain boil by shifting the oversized tiled layer (transform only).
      const gi = Math.floor(T * 12);
      const ox = Math.floor(hash(gi * 1.7) * 128);
      const oy = Math.floor(hash(gi * 2.9 + 3) * 128);
      const gt = `translate3d(${-ox}px, ${-oy}px, 0)`;
      if (gt !== this.lastGrainTransform) {
        this.lastGrainTransform = gt;
        this.grain.style.transform = gt;
      }
    }

    // Start/end fade to black.
    const fadeIn = 1 - smooth(0, 0.4, T);
    const fadeOut = smooth(this.duration - 0.35, this.duration, T);
    const fadeVal = Math.max(fadeIn, fadeOut).toFixed(3);
    if (fadeVal !== this.lastFade) {
      this.lastFade = fadeVal;
      this.fade.style.opacity = fadeVal;
    }

    // White-flash cut: starts just before the cut, peaks at the swap, decays.
    let flashA = 0;
    for (let i = 0; i < this.flashCuts.length; i++) {
      const s = this.flashCuts[i];
      const dt = T - (s.start - 0.02);
      if (dt < 0 || dt > 0.32) continue;
      const a = dt < 0.03 ? dt / 0.03 : Math.pow(1 - (dt - 0.03) / 0.29, 1.7);
      if (a > flashA) flashA = a;
    }
    const flashVal = Math.min(1, flashA * 0.95).toFixed(3);
    if (flashVal !== this.lastFlash) {
      this.lastFlash = flashVal;
      this.flash.style.opacity = flashVal;
    }

    // Black cut: brief dip that hides the swap, then lifts.
    let blackA = 0;
    for (let i = 0; i < this.blackCuts.length; i++) {
      const s = this.blackCuts[i];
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
    const blackVal = blackA.toFixed(3);
    if (blackVal !== this.lastBlack) {
      this.lastBlack = blackVal;
      this.black.style.opacity = blackVal;
    }

    this.updateEffects(T);
    this.updateTitles(T);
  }

  /** Position one feathered soft brand mask over the video frame. */
  private positionPatch(node: PatchNode, patch: BlurPatch, opacity: number): void {
    const left = `${(this.coverX + patch.x * this.coverW).toFixed(1)}px`;
    const top = `${(this.coverY + patch.y * this.coverH).toFixed(1)}px`;
    const w = `${Math.max(2, patch.w * this.coverW).toFixed(1)}px`;
    const h = `${Math.max(2, patch.h * this.coverH).toFixed(1)}px`;
    const op = opacity.toFixed(3);
    if (!node.visible) {
      node.visible = true;
      node.el.style.display = 'block';
    }
    if (left !== node.lastLeft) {
      node.lastLeft = left;
      node.el.style.left = left;
    }
    if (top !== node.lastTop) {
      node.lastTop = top;
      node.el.style.top = top;
    }
    if (w !== node.lastW) {
      node.lastW = w;
      node.el.style.width = w;
    }
    if (h !== node.lastH) {
      node.lastH = h;
      node.el.style.height = h;
    }
    if (op !== node.lastOpacity) {
      node.lastOpacity = op;
      node.el.style.opacity = op;
    }
  }

  /** Impact flash, speed lines and red/black streaks: opacity + transform only. */
  private updateEffects(T: number): void {
    // Shared impact flash layer: show the strongest active flash colour.
    let impactA = 0;
    let impactColor = '';
    for (let i = 0; i < this.effects.length; i++) {
      const fx = this.effects[i];
      if (fx.kind !== 'impact-flash' || T < fx.t0 || T > fx.t1) continue;
      const u = clamp01((T - fx.t0) / Math.max(0.001, fx.t1 - fx.t0));
      const strength = fx.strength ?? 0.5;
      const env = Math.min(1, (T - fx.t0) / 0.025) * Math.pow(1 - u, 2.1);
      const a = clamp01(env * strength);
      if (a > impactA) {
        impactA = a;
        impactColor = fx.color ?? '#ffffff';
      }
    }
    if (impactA <= 0.004) {
      if (this.lastImpactOpacity !== '0') {
        this.lastImpactOpacity = '0';
        this.impact.style.opacity = '0';
      }
    } else {
      if (impactColor !== this.lastImpactColor) {
        this.lastImpactColor = impactColor;
        this.impact.style.backgroundColor = impactColor;
      }
      const val = impactA.toFixed(3);
      if (val !== this.lastImpactOpacity) {
        this.lastImpactOpacity = val;
        this.impact.style.opacity = val;
      }
    }

    for (let i = 0; i < this.effects.length; i++) {
      const fx = this.effects[i];
      const el = fx.el;
      if (!el) continue;
      let opacity = 0;
      let transform = '';
      if (T >= fx.t0 && T <= fx.t1) {
        const u = clamp01((T - fx.t0) / Math.max(0.001, fx.t1 - fx.t0));
        const strength = fx.strength ?? (fx.kind === 'speed-lines' ? 0.6 : 0.6);
        if (fx.kind === 'speed-lines') {
          const env = smooth(0, 0.14, u) * (1 - smooth(0.7, 1, u)) * strength;
          if (env > 0.01) {
            const flick = 0.8 + 0.2 * Math.sin(T * 46 + fx.seed);
            opacity = clamp01((env * flick) / BAKE_ENV_LINES);
            if ((fx.style ?? 'radial') === 'radial') {
              const sc = 1.08 + 0.3 * u;
              const rot = ((hash(fx.seed) - 0.5) * 5 * u).toFixed(2);
              transform = `translate3d(0, 0, 0) scale(${sc.toFixed(3)}) rotate(${rot}deg)`;
            } else {
              const px = (u - 0.5) * 20;
              transform = `translate3d(${px.toFixed(2)}%, 0, 0) scale(1.06)`;
            }
          }
        } else {
          const red = fx.kind === 'red-streaks';
          let env = smooth(0, 0.12, u) * (1 - smooth(0.68, 1, u)) * strength;
          // Black ink stays off white/bright frames (fixed luma estimate, no readback).
          if (!red) env *= 1 - smooth(0.52, 0.7, FRAME_LUMA);
          if (env > 0.01) {
            opacity = clamp01(env / BAKE_ENV_STREAKS);
            const px = (u - 0.5) * 36;
            const dir = fx.seed % 2 === 0 ? 1 : -1;
            const rot = ((u - 0.5) * 1.6 * dir).toFixed(2);
            transform = `translate3d(${px.toFixed(2)}%, 0, 0) rotate(${rot}deg) scale(1.06)`;
          }
        }
      }
      if (opacity <= 0.004) {
        if (fx.visible) {
          fx.visible = false;
          fx.lastOpacity = '';
          fx.lastTransform = '';
          el.style.display = 'none';
        }
        continue;
      }
      if (!fx.visible) {
        fx.visible = true;
        el.style.display = 'block';
      }
      const op = opacity.toFixed(3);
      if (op !== fx.lastOpacity) {
        fx.lastOpacity = op;
        el.style.opacity = op;
      }
      if (transform !== fx.lastTransform) {
        fx.lastTransform = transform;
        el.style.transform = transform;
      }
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
    return {
      card,
      outer,
      inner,
      text,
      sub,
      visible: false,
      lastTransform: '',
      lastOpacity: '',
      lastClip: '',
      lastAch: '',
    };
  }

  private updateTitles(T: number): void {
    for (let i = 0; i < this.titleNodes.length; i++) {
      const node = this.titleNodes[i];
      const card = node.card;
      if (T < card.t0 || T > card.t1) {
        if (node.visible) {
          node.visible = false;
          node.outer.style.display = 'none';
        }
        continue;
      }
      if (!node.visible) {
        node.visible = true;
        node.outer.style.display = '';
      }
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

      const opacityVal = opacity.toFixed(3);
      if (opacityVal !== node.lastOpacity) {
        node.lastOpacity = opacityVal;
        node.inner.style.opacity = opacityVal;
      }
      if (transform !== node.lastTransform) {
        node.lastTransform = transform;
        node.inner.style.transform = transform;
      }
      if (clip !== node.lastClip) {
        node.lastClip = clip;
        node.inner.style.clipPath = clip || 'none';
      }
      if (card.style === 'slam' || card.style === 'ink' || card.style === 'band') {
        const ca = (2 + Math.abs(Math.sin(age * 30)) * 3).toFixed(1);
        if (ca !== node.lastAch) {
          node.lastAch = ca;
          node.inner.style.setProperty('--cc-ca', `${ca}px`);
        }
      }
    }
  }
}
