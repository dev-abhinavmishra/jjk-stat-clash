// 2D overlay: hand-drawn speed lines, sakuga smear frames, impact bursts,
// film grain, flashes, chromatic aberration pulses, letterbox + kanji typography.
// Every value is a pure function of T (seek-safe) and inline-styled per frame.
import {
  FLASHES,
  IMPACT_MARKS,
  INVERTS,
  KANJI,
  SMEARS,
  COLORS,
  type FxColor,
  type KanjiFx,
} from './fxEvents';
import { EVENTS, beatT } from './timeline';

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

interface SpeedWindow {
  t0: number;
  t1: number;
  kind: 'radial' | 'horiz' | 'vert';
  color: string;
  density: number; // lines count factor 0..1
  focus?: [number, number]; // fractional screen coords for radial
  seed?: number;
  alpha?: number;
}
const sp = (
  t0: number,
  t1: number,
  kind: SpeedWindow['kind'],
  color: string,
  density: number,
  alpha: number,
  focus?: [number, number],
  seed?: number
): SpeedWindow => ({ t0, t1, kind, color, density, alpha, focus, seed });
const SPEED: SpeedWindow[] = [
  sp(3.2, 3.88, 'horiz', '160,210,255', 0.9, 0.55),
  sp(3.8, 4.14, 'radial', '255,255,255', 0.9, 0.7, [0.36, 0.5], 1),
  sp(4.7, 5.02, 'horiz', '255,120,130', 0.5, 0.45),
  sp(5.36, 5.66, 'horiz', '255,140,140', 0.5, 0.45),
  sp(5.96, 6.26, 'horiz', '255,140,140', 0.5, 0.45),
  sp(7.46, 7.78, 'radial', '255,255,255', 0.45, 0.42, [0.5, 0.5], 20),
  sp(8.46, 8.8, 'radial', '255,255,255', 0.85, 0.8, [0.4, 0.5], 2),
  // round 15b: light lines only on the kick wind-up, then a thin strain burst during the hold
  // so the kick, the entering extra arms and the clamp stay readable
  sp(9.1, 9.42, 'radial', '255,236,190', 0.4, 0.34, [0.44, 0.55], 21),
  sp(EVENTS.throwCatch, 9.82, 'radial', '255,236,190', 0.34, 0.26, [0.45, 0.5], 3),
  // throw across the street
  sp(9.84, 10.1, 'horiz', '255,210,190', 0.5, 0.4),
  sp(EVENTS.throwRelease, 10.36, 'horiz', '255,170,150', 0.55, 0.42),
  sp(
    EVENTS.throwLand - 0.06,
    EVENTS.throwLand + 0.3,
    'radial',
    '255,255,255',
    0.8,
    0.7,
    [0.6, 0.56],
    27
  ),
  // Clash lock: short impact lines at contact, light strain lines during the hold (the gap and
  // forearms stay clear), then the break-apart burst
  sp(EVENTS.lockContact - 0.04, 11.08, 'radial', '255,255,255', 0.55, 0.46, [0.5, 0.5], 10),
  sp(11.08, 11.94, 'radial', '255,225,210', 0.3, 0.24, [0.5, 0.48], 11),
  sp(EVENTS.lockBreak - 0.04, 12.4, 'radial', '255,255,255', 1.0, 0.9, [0.5, 0.5], 12),
  sp(11.95, 12.35, 'horiz', '255,150,150', 0.6, 0.4),
  // Taunt: dark pressure lines, then Gojo's glare
  sp(12.62, 13.3, 'radial', '255,60,70', 0.35, 0.3, [0.42, 0.45], 13),
  sp(13.55, 14.0, 'radial', '255,255,255', 0.4, 0.35, [0.42, 0.5], 14),
  // Dismantle barrage
  sp(14.54, 16.14, 'horiz', '255,150,150', 0.55, 0.38),
  sp(15.82, 16.16, 'radial', '150,210,255', 0.8, 0.8, [0.62, 0.5], 4),
  // Red
  sp(17.5, 17.9, 'radial', '255,120,90', 1.0, 0.9, [0.38, 0.5], 5),
  sp(17.8, 18.42, 'horiz', '255,170,150', 0.95, 0.42),
  // Domain
  sp(
    EVENTS.domainCast + 0.02,
    EVENTS.domainCut + 0.04,
    'radial',
    '20,8,12',
    1.0,
    0.8,
    [0.46, 0.52],
    6
  ),
  sp(
    EVENTS.domainCut + 0.04,
    EVENTS.domainHeroEnd - 0.1,
    'radial',
    '255,70,70',
    0.32,
    0.26,
    [0.56, 0.36],
    7
  ),
  sp(EVENTS.domainHeroEnd, EVENTS.barrierBreak, 'horiz', '255,120,120', 0.45, 0.3),
  sp(
    EVENTS.barrierBreak,
    EVENTS.barrierBreak + 0.44,
    'radial',
    '150,210,255',
    0.9,
    0.8,
    [0.42, 0.5],
    16
  ),
  sp(EVENTS.barrierBreak2, EVENTS.barrierBreak2 + 0.64, 'horiz', '180,205,255', 0.5, 0.35),
  sp(
    EVENTS.shots.escapeEnd + 0.1,
    EVENTS.interiorEnd - 0.04,
    'radial',
    '150,200,255',
    0.5,
    0.42,
    [0.45, 0.5],
    22
  ),
  // Domain shatter
  sp(
    EVENTS.domainStreetBack + 0.02,
    EVENTS.shots.shatterEnd + 0.05,
    'horiz',
    '255,160,160',
    0.4,
    0.35
  ),
  // Final exchange
  sp(27.72, 28.32, 'radial', '255,140,140', 0.5, 0.42, [0.5, 0.5], 18),
  sp(28.44, 28.9, 'radial', '255,240,210', 0.95, 0.85, [0.42, 0.5], 17),
  // Hollow Purple
  sp(29.46, 30.36, 'radial', '190,140,255', 0.5, 0.45, [0.5, 0.5], 23),
  sp(30.36, 30.8, 'radial', '205,160,255', 1.0, 0.85, [0.44, 0.5], 8),
  sp(30.42, 31.6, 'horiz', '220,180,255', 1.0, 0.5),
  sp(30.72, 31.36, 'radial', '255,255,255', 1.0, 0.9, [0.42, 0.5], 9),
  // Final blow
  sp(32.1, 32.8, 'radial', '200,225,255', 0.35, 0.28, [0.46, 0.48], 24),
  sp(33.46, 33.82, 'radial', '255,120,110', 0.6, 0.5, [0.42, 0.5], 25),
  sp(33.64, 34.14, 'radial', '150,205,255', 0.95, 0.85, [0.42, 0.5], 19),
  sp(33.84, 34.3, 'horiz', '160,210,255', 0.8, 0.5),
];

const POS_CLASS: Record<KanjiFx['pos'], string> = {
  center: 'cd-pos-center',
  left: 'cd-pos-left',
  right: 'cd-pos-right',
  top: 'cd-pos-top',
  bottom: 'cd-pos-bottom',
  'mid-left': 'cd-pos-mid-left',
  'mid-right': 'cd-pos-mid-right',
};

interface KanjiNode {
  fx: KanjiFx;
  outer: HTMLDivElement;
  inner: HTMLDivElement;
  textEl: HTMLSpanElement;
  subEl: HTMLDivElement | null;
}

export interface OverlayFrame {
  invert: boolean;
  ca: number;
}

export class DuelOverlay {
  readonly root: HTMLDivElement;
  private fxCanvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private kanjiLayer: HTMLDivElement;
  private kanji: KanjiNode[] = [];
  private barTop: HTMLDivElement;
  private barBottom: HTMLDivElement;
  private caRed: HTMLDivElement;
  private caCyan: HTMLDivElement;
  private fade: HTMLDivElement;
  private w = 1280;
  private h = 720;
  private dpr = 1;
  private grainTile: HTMLCanvasElement;
  private heavyOk = true;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'cd-overlay';
    this.root.setAttribute('aria-hidden', 'true');

    // chromatic aberration edge layers
    this.caRed = document.createElement('div');
    this.caRed.className = 'cd-ca cd-ca-red';
    this.caCyan = document.createElement('div');
    this.caCyan.className = 'cd-ca cd-ca-cyan';
    this.fxCanvas = document.createElement('canvas');
    this.fxCanvas.className = 'cd-fx';
    this.ctx = this.fxCanvas.getContext('2d')!;
    this.kanjiLayer = document.createElement('div');
    this.kanjiLayer.className = 'cd-kanji-layer';
    this.barTop = document.createElement('div');
    this.barTop.className = 'cd-bar cd-bar-top';
    this.barBottom = document.createElement('div');
    this.barBottom.className = 'cd-bar cd-bar-bottom';
    this.fade = document.createElement('div');
    this.fade.className = 'cd-fade';

    this.root.append(
      this.caRed,
      this.caCyan,
      this.fxCanvas,
      this.kanjiLayer,
      this.barTop,
      this.barBottom,
      this.fade
    );

    for (const fx of KANJI) {
      const outer = document.createElement('div');
      outer.className = `cd-kanji ${POS_CLASS[fx.pos]} cd-style-${fx.style} cd-size-${fx.size ?? 'md'} cd-color-${fx.color}`;
      const inner = document.createElement('div');
      inner.className = 'cd-kanji-inner';
      const textEl = document.createElement('span');
      textEl.className = 'cd-kanji-text';
      const vertical =
        fx.style === 'vertical' || (fx.style === 'brush' && fx.text.length <= 1 && false);
      if (vertical) textEl.style.writingMode = 'vertical-rl';
      if (fx.style === 'brush') textEl.style.fontFamily = 'var(--cd-font-brush)';
      else if (fx.style === 'vertical') textEl.style.fontFamily = 'var(--cd-font-brush)';
      else if (fx.style === 'tag' || fx.style === 'band')
        textEl.style.fontFamily = 'var(--cd-font-sans)';
      textEl.textContent = fx.text;
      inner.appendChild(textEl);
      let subEl: HTMLDivElement | null = null;
      if (fx.sub) {
        subEl = document.createElement('div');
        subEl.className = 'cd-kanji-sub';
        subEl.textContent = fx.sub;
        inner.appendChild(subEl);
      }
      outer.appendChild(inner);
      outer.style.display = 'none';
      this.kanjiLayer.appendChild(outer);
      this.kanji.push({ fx, outer, inner, textEl, subEl });
    }

    // film grain tile (pre-rendered noise)
    this.grainTile = document.createElement('canvas');
    this.grainTile.width = this.grainTile.height = 160;
    const gctx = this.grainTile.getContext('2d')!;
    const img = gctx.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 90 + Math.floor(hash(i * 0.37) * 165);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gctx.putImageData(img, 0, 0);
  }

  resize(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.dpr = Math.min(1.5, dpr);
    this.fxCanvas.width = Math.max(1, Math.floor(w * this.dpr));
    this.fxCanvas.height = Math.max(1, Math.floor(h * this.dpr));
    this.fxCanvas.style.width = `${w}px`;
    this.fxCanvas.style.height = `${h}px`;
  }

  setHeavy(ok: boolean) {
    this.heavyOk = ok;
  }

  update(T: number, time: number, invertActive: boolean): OverlayFrame {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const heavy = this.heavyOk;

    // ---------------------------------------------------------- speed lines
    for (let wi = 0; wi < SPEED.length; wi++) {
      const sw = SPEED[wi];
      if (T < sw.t0 || T > sw.t1) continue;
      const u = (T - sw.t0) / (sw.t1 - sw.t0);
      // intensity envelope: fast attack, slight flicker, out
      const env = smooth(0, 0.12, u) * (1 - smooth(0.72, 1, u)) * (sw.alpha ?? 0.7);
      const flick = 0.78 + 0.22 * Math.sin(T * 46 + wi);
      this.drawSpeed(ctx, w, h, sw, env * flick, wi, heavy, T);
    }

    // ------------------------------------------------------------- smears
    for (let i = 0; i < SMEARS.length; i++) {
      const s = SMEARS[i];
      if (T < s.t || T > s.t + s.d) continue;
      const u = (T - s.t) / s.d;
      const env = Math.sin(Math.min(1, u * 1.25) * Math.PI);
      this.drawSmear(ctx, w, h, s, env, i);
    }

    // -------------------------------------------------------- impact marks
    for (let i = 0; i < IMPACT_MARKS.length; i++) {
      const m = IMPACT_MARKS[i];
      if (T < m.t || T > m.t + m.d) continue;
      const u = (T - m.t) / m.d;
      const env = Math.pow(1 - u, 1.3) * Math.min(1, u * 14);
      this.drawImpact(ctx, w, h, m, env, i, T);
    }

    // ------------------------------------------------------------- flashes
    for (const f of FLASHES) {
      if (T < f.t || T > f.t + f.d) continue;
      const u = (T - f.t) / f.d;
      const a = Math.pow(1 - u, 2.2) * f.peak;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = f.color;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    // --------------------------------------------------------------- grain
    if (heavy) {
      const gi = Math.floor(T * 24);
      const ox = Math.floor(hash(gi * 1.7) * 160);
      const oy = Math.floor(hash(gi * 2.9 + 3) * 160);
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.16;
      const pat = ctx.createPattern(this.grainTile, 'repeat');
      if (pat) {
        ctx.save();
        ctx.translate(-ox, -oy);
        ctx.fillStyle = pat;
        ctx.fillRect(ox, oy, w, h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    // soft vignette baked into the overlay every frame (cheap)
    ctx.globalCompositeOperation = 'source-over';
    const vg = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.34,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(2,2,8,0.62)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // -------------------------------------------------------- letterbox bars
    const fin = beatT('finish');
    const bar =
      (T < 2.42 ? 0.085 : 0) +
      (T > fin ? 0.085 : 0) +
      (T > EVENTS.domainCast && T < fin ? 0.03 : 0);
    const barPx = Math.round(bar * h);
    this.barTop.style.height = `${barPx}px`;
    this.barBottom.style.height = `${barPx}px`;
    this.barTop.style.opacity = '1';
    this.barBottom.style.opacity = '1';

    // --------------------------------------------------------------- fade
    const fadeIn = 1 - smooth(0.0, 0.45, T);
    const fadeOut = smooth(36.55, 37.1, T);
    const black = Math.max(fadeIn, fadeOut);
    this.fade.style.opacity = black > 0.002 ? String(black) : '0';
    this.fade.style.background = '#030308';

    // ------------------------------------------------------------- kanji DOM
    for (const k of this.kanji) this.updateKanji(k, T);

    // -------------------------------------------------- chromatic aberration
    let ca = 0;
    for (const inv of INVERTS) {
      if (T >= inv.t - 0.02 && T <= inv.t + inv.d + 0.06) {
        const k = (T - inv.t) / (inv.d + 0.08);
        ca = Math.max(ca, Math.sin(clamp01(k) * Math.PI) * 1.0);
      }
    }
    // extra CA on the largest flashes
    for (const f of FLASHES) {
      if (T >= f.t && T <= f.t + f.d) ca = Math.max(ca, (1 - (T - f.t) / f.d) * 0.85);
    }
    for (const sw of SPEED) {
      if (sw.kind === 'radial' && T >= sw.t0 && T <= sw.t1) {
        const u = (T - sw.t0) / (sw.t1 - sw.t0);
        ca = Math.max(ca, Math.sin(clamp01(u) * Math.PI) * 0.55);
      }
    }
    const caPx = ca * 9;
    this.caRed.style.opacity = ca > 0.02 ? String(Math.min(0.8, ca * 0.75)) : '0';
    this.caCyan.style.opacity = ca > 0.02 ? String(Math.min(0.75, ca * 0.7)) : '0';
    this.caRed.style.transform = `translate(${(-caPx).toFixed(1)}px, ${(caPx * 0.3).toFixed(1)}px)`;
    this.caCyan.style.transform = `translate(${caPx.toFixed(1)}px, ${(-caPx * 0.3).toFixed(1)}px)`;

    // ------------------------------------------------------------- inversion
    const invert = invertActive;

    return { invert, ca };
  }

  private drawSpeed(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    sw: SpeedWindow,
    env: number,
    wi: number,
    heavy: boolean,
    T: number
  ) {
    if (env <= 0.01) return;
    const boil = Math.floor(T * 24);
    ctx.save();
    ctx.globalCompositeOperation =
      sw.kind === 'radial' && sw.color.startsWith('20,') ? 'source-over' : 'lighter';
    ctx.lineCap = 'round';
    if (sw.kind === 'radial') {
      const fx = (sw.focus?.[0] ?? 0.5) * w;
      const fy = (sw.focus?.[1] ?? 0.5) * h;
      const maxR = Math.hypot(w, h) * 0.64;
      const n = Math.floor((heavy ? 86 : 54) * sw.density);
      for (let i = 0; i < n; i++) {
        const seed = sw.seed ?? 1;
        const s1 = hash(i * 7.3 + seed * 13.1);
        const s2 = hash(i * 3.9 + boil * 0.71 + seed * 5.7);
        const s3 = hash(i * 1.7 + seed * 9.3 + boil * 0.13);
        const ang = (i / n) * Math.PI * 2 + (s1 - 0.5) * 0.12;
        const inner = maxR * (0.26 + s2 * 0.34);
        const outer = maxR * (0.92 + s3 * 0.25);
        const x0 = fx + Math.cos(ang) * inner;
        const y0 = fy + Math.sin(ang) * inner * 0.82;
        const x1 = fx + Math.cos(ang + (s2 - 0.5) * 0.05) * outer;
        const y1 = fy + Math.sin(ang + (s2 - 0.5) * 0.05) * outer * 0.82;
        const lw = (0.8 + s3 * 3.2) * (0.6 + 0.5 * sw.density);
        ctx.strokeStyle = `rgba(${sw.color},${(env * (0.55 + s2 * 0.45)).toFixed(3)})`;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      // focal clear halo ring
      ctx.globalCompositeOperation = 'source-over';
    } else {
      // horizontal/vertical rush streaks
      const horizontal = sw.kind === 'horiz';
      const span = horizontal ? w : h;
      const cross = horizontal ? h : w;
      const n = Math.floor((heavy ? 44 : 26) * sw.density);
      for (let i = 0; i < n; i++) {
        const c = hash(i * 5.1 + wi * 3.3 + Math.floor(T * 30) * 0.37) * cross;
        const len = span * (0.12 + hash(i * 2.3 + boil * 0.11 + wi) * 0.42);
        const speed =
          (hash(i * 9.1 + wi) > 0.5 ? 1 : -1) *
          ((T * (2.2 + hash(i + wi) * 2.4) + hash(i * 3.1 + wi)) % 1);
        const pos = speed * (span + len) - len;
        const lw = 1 + hash(i * 4.4 + boil * 0.07 + wi) * 3.2;
        const a = env * (0.35 + hash(i * 6.7 + boil * 0.21 + wi) * 0.65);
        ctx.strokeStyle = `rgba(${sw.color},${a.toFixed(3)})`;
        ctx.lineWidth = lw;
        ctx.beginPath();
        if (horizontal) {
          ctx.moveTo(pos, c);
          ctx.lineTo(pos + len, c + (hash(i * 8.8 + boil) - 0.5) * 6);
        } else {
          ctx.moveTo(c, pos);
          ctx.lineTo(c + (hash(i * 8.8 + boil) - 0.5) * 6, pos + len);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawSmear(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    s: (typeof SMEARS)[number],
    env: number,
    idx: number
  ) {
    const cx = s.x * w;
    const cy = s.y * h;
    const R = Math.min(w, h) * 0.55 * s.scale;
    const col = COLORS[s.color as FxColor];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const passes: [number, number, number][] = [
      [1.0, 20, 0.28],
      [0.9, 10, 0.7],
      [0.72, 4.5, 1.0],
    ];
    for (let p = 0; p < passes.length; p++) {
      const [rm, lw, base] = passes[p];
      ctx.strokeStyle = p === 2 ? col.core : col.glow;
      ctx.globalAlpha = Math.min(1, env * base);
      ctx.lineWidth = lw * (0.5 + env * 0.7);
      for (let pass = 0; pass < 3; pass++) {
        ctx.beginPath();
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const a = (t - 0.5) * 2.3 * s.dir;
          const rad =
            R *
            rm *
            (1 + s.curve * Math.cos(a * 0.9) * 0.35) *
            (0.85 + 0.15 * Math.sin(t * Math.PI));
          const x = cx + Math.sin(a) * rad * 0.92;
          const y = cy + (Math.cos(a * 0.5) - 0.72) * rad * 0.78 * -1 + Math.sin(t * 3) * 6;
          const jx = (hash(idx * 3.1 + i * 7.7 + pass * 13 + Math.floor(env * 6)) - 0.5) * 14;
          const jy = (hash(idx * 5.3 + i * 3.9 + pass * 17 + Math.floor(env * 6)) - 0.5) * 14;
          if (i === 0) ctx.moveTo(x + jx, y + jy);
          else ctx.lineTo(x + jx, y + jy);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawImpact(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    m: (typeof IMPACT_MARKS)[number],
    env: number,
    idx: number,
    T: number
  ) {
    const cx = m.x * w;
    const cy = m.y * h;
    const R = Math.min(w, h) * 0.2 * m.scale * (0.55 + 0.55 * (1 - env));
    const col = COLORS[m.color as FxColor];
    const kind = m.kind ?? 'burst';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (kind === 'ring') {
      // clean shock rings + radial tick marks (used for ground slams / domain)
      for (let k = 0; k < 2; k++) {
        const rr = R * (k ? 1.22 : 1.62) + (1 - env) * R * (k ? 0.5 : 0.95);
        ctx.strokeStyle = `rgba(${hexRgbStr(k ? col.core : col.glow)},${(env * (k ? 0.9 : 0.55)).toFixed(3)})`;
        ctx.lineWidth = (k ? 2.5 : 6) + env * 5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rr * 1.12, rr * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(255,255,255,${(env * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2 + env * 2.5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + idx * 0.37;
        const r0 = R * 0.55;
        const r1 = R * (0.9 + 0.28 * (i % 2));
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0 * 1.1, cy + Math.sin(a) * r0 * 0.9);
        ctx.lineTo(cx + Math.cos(a) * r1 * 1.1, cy + Math.sin(a) * r1 * 0.9);
        ctx.stroke();
      }
    } else if (kind === 'slash') {
      // diagonal cut ticks (kick / blade impacts)
      const ang = -0.62 + ((idx % 3) - 1) * 0.16;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const nx = -dy;
      const ny = dx;
      for (let k = 0; k < 3; k++) {
        const off = (k - 1) * R * 0.46;
        const len = R * (1.5 - 0.2 * Math.abs(k - 1));
        const ox = cx + nx * off;
        const oy = cy + ny * off * 0.85;
        ctx.strokeStyle = `rgba(${hexRgbStr(k === 1 ? col.core : col.glow)},${(env * (k === 1 ? 0.95 : 0.6)).toFixed(3)})`;
        ctx.lineWidth = (k === 1 ? 5 : 11) * env + 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox - dx * len, oy - dy * len * 0.85);
        ctx.lineTo(ox + dx * len, oy + dy * len * 0.85);
        ctx.stroke();
      }
    } else {
      // spiky manga impact star ('star' = single 10-spike, 'burst' = double 14-spike)
      const spikes = kind === 'star' ? 10 : 14;
      const layers = kind === 'star' ? 1 : 2;
      for (let layer = 0; layer < layers; layer++) {
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
          const a = (i / (spikes * 2)) * Math.PI * 2 + 0.2 * idx + layer * 0.17;
          const outer = i % 2 === 0;
          const rr = outer
            ? R * (0.62 + 0.5 * hash(i * 3.7 + idx * 11 + layer * 5))
            : R * (0.16 + 0.12 * hash(i * 5.1 + idx + layer * 9));
          const x = cx + Math.cos(a) * rr * 1.1;
          const y = cy + Math.sin(a) * rr * 0.9;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        if (layer === 0) {
          ctx.fillStyle = `rgba(${hexRgbStr(col.glow)},${(env * (kind === 'star' ? 0.75 : 0.55)).toFixed(3)})`;
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255,255,255,${(env * 0.9).toFixed(3)})`;
          ctx.fill();
        }
      }
      // shock ring (thin for star, bold for burst)
      ctx.strokeStyle = `rgba(${hexRgbStr(col.core)},${(env * (kind === 'star' ? 0.7 : 0.85)).toFixed(3)})`;
      ctx.lineWidth = (kind === 'star' ? 2 : 3) + env * (kind === 'star' ? 3 : 6);
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy,
        R * (1.15 + (1 - env) * 0.7),
        R * (0.95 + (1 - env) * 0.55),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    void T;
    ctx.restore();
  }

  private updateKanji(k: KanjiNode, T: number) {
    const f = k.fx;
    if (T < f.t0 || T > f.t1) {
      if (k.outer.style.display !== 'none') k.outer.style.display = 'none';
      return;
    }
    const span = f.t1 - f.t0;
    const u = clamp01((T - f.t0) / span);
    const age = T - f.t0;
    k.outer.style.display = '';
    let opacity = 1;
    let transform = '';
    let clip = '';
    const rot = f.rot ?? 0;

    switch (f.style) {
      case 'slam': {
        // slam in large → punch to 1 with overshoot, hold, slight exit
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
        // white paper wipe, black brush text
        const inP = clamp01(age / 0.2);
        const outP = smooth(0.84, 1, u);
        const clipPct = (1 - inP) * 100;
        const outClip = outP * 100;
        clip = `inset(0 ${outClip.toFixed(1)}% 0 ${clipPct.toFixed(1)}%)`;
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
        const left = f.pos === 'mid-left' || f.pos === 'left' || f.pos === 'center';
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
        const left = f.pos === 'left';
        const off = (Math.pow(1 - inP, 3) + outP) * 56;
        opacity = Math.min(1, age * 12) * (1 - outP);
        transform = `translateX(${(left ? -off : off).toFixed(1)}px) skewX(-8deg)`;
        break;
      }
    }
    k.inner.style.opacity = opacity.toFixed(3);
    k.inner.style.transform = transform;
    k.inner.style.clipPath = clip || 'none';
    // red/cyan chromatic text-shadow offset pulsing on the big slams
    if (f.style === 'slam' || f.style === 'ink' || f.style === 'band') {
      const ca = 2 + Math.abs(Math.sin(age * 30)) * 3;
      k.inner.style.setProperty('--cd-ca', `${ca.toFixed(1)}px`);
    }
  }

  dispose() {
    this.root.remove();
  }
}

function hexRgbStr(hex: string): string {
  const h = hex.replace('#', '');
  const n = parseInt(
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h,
    16
  );
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
