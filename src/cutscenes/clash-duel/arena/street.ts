// Street half of the arena: night sky, stars, blood moon, skyline, ground, ruined
// facades, hanging signs, lamps, cables, static debris, cars and the street lights.
import * as THREE from 'three';
import { duelFont } from '../fonts';
import { CAR_TOSSES } from '../fxEvents';
import { EVENTS } from '../timeline';
import { smooth, hash, canvasTex, makeGlowTexture } from './shared';

// ------------------------------------------------------------------ merged props
// Round 6: static street props share a few vertex-coloured basic materials instead of one
// material per colour. mergeColored bakes boxes/cylinders/planes with one flat colour per
// part into a single BufferGeometry, so cars (10 parts -> 1 draw), lamps (18 -> 1), neon
// glows (8 -> 1), storefront strips/pools (14 -> 2), moon craters (4 -> 1), traffic light
// (4 -> 1) and rebar (8 -> 1) each draw in one call with the same colours and layout.
interface ColoredPart {
  geo: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  color: THREE.ColorRepresentation;
}
const _partPos = new THREE.Vector3();
const _partQuat = new THREE.Quaternion();
const _partScale = new THREE.Vector3();
const _partEuler = new THREE.Euler();
const _partColor = new THREE.Color();
function partMatrix(
  px: number,
  py: number,
  pz: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1
): THREE.Matrix4 {
  _partPos.set(px, py, pz);
  _partEuler.set(rx, ry, rz, 'XYZ');
  _partQuat.setFromEuler(_partEuler);
  _partScale.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_partPos, _partQuat, _partScale);
}
function mergeColored(parts: ColoredPart[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  let hasUv = true;
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    g.applyMatrix4(p.matrix);
    _partColor.set(p.color);
    const pa = g.getAttribute('position');
    const ua = g.getAttribute('uv');
    if (!ua) hasUv = false;
    for (let i = 0; i < pa.count; i++) {
      pos.push(pa.getX(i), pa.getY(i), pa.getZ(i));
      col.push(_partColor.r, _partColor.g, _partColor.b);
      if (ua) uv.push(ua.getX(i), ua.getY(i));
    }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (hasUv && uv.length) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// ------------------------------------------------------------------ textures
function makeAsphaltTexture(): THREE.CanvasTexture {
  return canvasTex(2048, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#14141c');
    g.addColorStop(0.5, '#1c1c26');
    g.addColorStop(1, '#111119');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // asphalt grain
    for (let i = 0; i < 16000; i++) {
      const x = hash(i * 3.1) * w;
      const y = hash(i * 7.7 + 5) * h;
      const v = 24 + Math.floor(hash(i * 1.3 + 9) * 42);
      ctx.fillStyle = `rgba(${v},${v},${v + 8},${0.25 + hash(i) * 0.35})`;
      ctx.fillRect(x, y, 2 + hash(i + 2) * 2, 2);
    }
    // lane markings along X (street runs left-right)
    ctx.fillStyle = 'rgba(214,206,170,0.5)';
    for (const y of [h * 0.42, h * 0.42 + 12]) ctx.fillRect(0, y, w, 5);
    ctx.fillStyle = 'rgba(220,214,180,0.42)';
    for (let x = 40; x < w; x += 210) ctx.fillRect(x, h * 0.585, 110, 9);
    // crosswalk near right side
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = 'rgba(224,218,188,0.32)';
      ctx.fillRect(w * 0.72 + i * 34, h * 0.2, 18, h * 0.6);
    }
    // cracks
    let seed = 11;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let k = 0; k < 46; k++) {
      let x = rnd() * w;
      let y = h * (0.16 + rnd() * 0.68);
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 5 + Math.floor(rnd() * 10);
      for (let s = 0; s < segs; s++) {
        x += (rnd() - 0.5) * 90;
        y += (rnd() - 0.5) * 46;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rnd() > 0.4 ? 'rgba(4,4,8,0.9)' : 'rgba(60,60,76,0.55)';
      ctx.lineWidth = 1.5 + rnd() * 3.5;
      ctx.stroke();
    }
    // crater near the middle-left where Sukuna crashed
    const cr = ctx.createRadialGradient(w * 0.34, h * 0.52, 4, w * 0.34, h * 0.52, 90);
    cr.addColorStop(0, 'rgba(4,3,6,0.95)');
    cr.addColorStop(0.55, 'rgba(10,8,14,0.75)');
    cr.addColorStop(1, 'rgba(10,8,14,0)');
    ctx.fillStyle = cr;
    ctx.fillRect(w * 0.34 - 100, h * 0.52 - 100, 200, 200);
    // debris dust patches
    for (let k = 0; k < 26; k++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 20 + rnd() * 70;
      const d = ctx.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, 'rgba(48,42,52,0.35)');
      d.addColorStop(1, 'rgba(48,42,52,0)');
      ctx.fillStyle = d;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
}

function makeFacadeTexture(variant: number): THREE.CanvasTexture {
  // Dark, grimy Shibuya concrete with small, mostly unlit windows and a handful
  // of warm/cool lit panes. Variants 4-5 are ruined slabs: torn floors and
  // shattered glass with almost no lights.
  const ruined = variant >= 4;
  const bases = ['#0f111a', '#12111b', '#0d1018', '#13111c', '#0c0b11', '#100d13'];
  const base = bases[variant % 6];
  return canvasTex(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    // concrete tone patches
    for (let i = 0; i < 110; i++) {
      const gx = hash(i * 1.7 + variant * 13) * w;
      const gy = hash(i * 2.9 + variant * 7) * h;
      const gw = 24 + hash(i * 3.3) * 110;
      const gh = 30 + hash(i * 4.7) * 150;
      const v = 6 + Math.floor(hash(i * 5.1) * 22);
      ctx.fillStyle = `rgba(${v},${v + 1},${v + 10},${0.2 + hash(i * 7) * 0.22})`;
      ctx.fillRect(gx, gy, gw, gh);
    }
    // floor slab seams + rain streaks
    const bandTop = 20;
    const groundY = ruined ? h - 40 : h - 156;
    const rows = 13;
    const cols = 6;
    const ch = (groundY - bandTop) / rows;
    const cw = (w - 36) / cols;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    for (let r = 0; r <= rows; r++) ctx.fillRect(0, bandTop + r * ch - 1, w, 2);
    for (let i = 0; i < 14; i++) {
      const sx = hash(i * 8.1 + variant * 3) * w;
      const sy = hash(i * 5.3 + variant) * groundY * 0.6;
      const sh = 60 + hash(i * 2.7) * 180;
      const sg = ctx.createLinearGradient(0, sy, 0, sy + sh);
      sg.addColorStop(0, 'rgba(2,3,6,0.45)');
      sg.addColorStop(1, 'rgba(2,3,6,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx, sy, 3 + hash(i) * 7, sh);
    }
    // roof parapet
    ctx.fillStyle = '#080910';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = 'rgba(130,140,170,0.16)';
    ctx.fillRect(0, 18, w, 2);

    const warm = ['#f2b25c', '#e9994a', '#ffd08a', '#e8bd78'];
    const cool = ['#a7c6ec', '#c9dcf5'];
    const accent = ['#ff7d70', '#7fd6f5'];
    if (!ruined) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cellX = 18 + c * cw;
          const cellY = bandTop + r * ch;
          const ww = 44;
          const wh = 32;
          const x = cellX + (cw - ww) / 2;
          const y = cellY + (ch - wh) / 2 + 3;
          const rv = hash(c * 13.1 + r * 7.3 + variant * 31);
          const rl = hash(c * 3.7 + r * 11.9 + variant * 17 + 5);
          // recessed frame
          ctx.fillStyle = 'rgba(3,4,8,0.9)';
          ctx.fillRect(x - 4, y - 4, ww + 8, wh + 8);
          ctx.fillStyle = 'rgba(70,78,104,0.28)';
          ctx.fillRect(x - 4, y + wh + 4, ww + 8, 2);
          if (rl < 0.11) {
            // shattered pane
            ctx.fillStyle = '#04050a';
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + ww, y);
            ctx.lineTo(x + ww, y + wh * 0.55);
            ctx.lineTo(x + ww * 0.58, y + wh);
            ctx.lineTo(x + ww * 0.2, y + wh * 0.7);
            ctx.lineTo(x, y + wh * 0.9);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(110,130,170,0.25)';
            ctx.beginPath();
            ctx.moveTo(x + ww * 0.3, y + wh * 0.1);
            ctx.lineTo(x + ww * 0.75, y + wh * 0.62);
            ctx.lineTo(x + ww * 0.52, y + wh * 0.8);
            ctx.closePath();
            ctx.fill();
            continue;
          }
          // dark glass
          const gg = ctx.createLinearGradient(x, y, x, y + wh);
          gg.addColorStop(0, '#0b101c');
          gg.addColorStop(1, '#060810');
          ctx.fillStyle = gg;
          ctx.fillRect(x, y, ww, wh);
          if (rv < 0.155) {
            // lit window
            const pick = hash(c * 5.9 + r * 2.3 + variant * 41);
            const pool = pick < 0.7 ? warm : pick < 0.9 ? cool : accent;
            const col = pool[Math.floor(hash(c * 1.7 + r * 9.1) * pool.length)];
            ctx.globalAlpha = 0.62 + hash(rv * 37 + c) * 0.32;
            ctx.fillStyle = col;
            ctx.fillRect(x + 1, y + 1, ww - 2, wh - 2);
            ctx.globalAlpha = 1;
            // blinds / curtain silhouette
            ctx.fillStyle = 'rgba(14,10,8,0.34)';
            for (let k = 1; k < 5; k++) ctx.fillRect(x + 1, y + (wh * k) / 5, ww - 2, 2);
            if (hash(c * 7.3 + r * 3.1 + variant) > 0.55) {
              ctx.fillStyle = 'rgba(10,8,12,0.42)';
              ctx.fillRect(x + ww * 0.16, y + wh * 0.4, ww * 0.26, wh * 0.6);
            }
          } else {
            // faint glass sheen
            ctx.fillStyle = 'rgba(120,140,190,0.07)';
            ctx.beginPath();
            ctx.moveTo(x + ww * 0.15, y);
            ctx.lineTo(x + ww * 0.45, y);
            ctx.lineTo(x + ww * 0.1, y + wh);
            ctx.lineTo(x, y + wh);
            ctx.lineTo(x, y + wh * 0.4);
            ctx.closePath();
            ctx.fill();
          }
          // mullions
          ctx.fillStyle = 'rgba(7,8,13,0.85)';
          ctx.fillRect(x + ww / 2 - 1, y, 2, wh);
          ctx.fillRect(x, y + wh * 0.44, ww, 2);
        }
      }
      // ground floor: shuttered storefronts with dim sign strips
      ctx.fillStyle = '#07080e';
      ctx.fillRect(0, h - 156, w, 156);
      ctx.fillStyle = 'rgba(120,130,160,0.14)';
      ctx.fillRect(0, h - 156, w, 3);
      const signCols = ['#c64a43', '#d08b45', '#3f95b0', '#b04a63', '#c9a35a'];
      for (let bx = 0; bx < w; bx += 128) {
        ctx.fillStyle = 'rgba(26,29,42,0.85)';
        ctx.fillRect(bx + 8, h - 122, 112, 116);
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        for (let k = 0; k < 13; k++) ctx.fillRect(bx + 8 + k * 9, h - 122, 2, 116);
        const sr = hash(bx * 1.3 + variant * 7);
        if (sr > 0.38) {
          ctx.globalAlpha = 0.5 + sr * 0.2;
          ctx.fillStyle = signCols[Math.floor(hash(bx * 2.1 + variant) * signCols.length)];
          ctx.fillRect(bx + 12, h - 142, 100, 12);
          ctx.globalAlpha = 1;
        }
      }
    } else {
      // ruined slab: exposed floor plates, torn openings, rebar
      for (let r = 0; r < rows; r++) {
        const y = bandTop + r * ch;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, y - 2, w, 4);
        for (let c = 0; c < cols; c++) {
          const x = 18 + c * cw + 10;
          const ww = cw - 20;
          const wh = ch - 10;
          const rv = hash(c * 9.7 + r * 4.1 + variant * 19);
          if (rv < 0.42) continue; // collapsed bay
          ctx.fillStyle = '#05060b';
          ctx.fillRect(x, y + 8, ww, wh);
          ctx.strokeStyle = 'rgba(64,68,88,0.35)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 10, ww - 4, wh - 4);
          if (rv > 0.94) {
            ctx.fillStyle = 'rgba(240,170,90,0.4)';
            ctx.fillRect(x + 4, y + 14, ww - 8, wh - 12);
          }
        }
      }
      // jagged broken edge + cracks
      ctx.fillStyle = '#04050a';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.22, 0);
      ctx.lineTo(w * 0.16, 70);
      ctx.lineTo(w * 0.3, 150);
      ctx.lineTo(w * 0.12, 230);
      ctx.lineTo(0, 280);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 4;
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        let cx = hash(k * 3.1 + variant) * w;
        let cy = hash(k * 5.7 + variant) * h * 0.7;
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 6; s++) {
          cx += (hash(k * 7 + s) - 0.5) * 110;
          cy += 30 + hash(k * 11 + s) * 46;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
    }
  });
}

function makeSignTexture(
  text: string,
  sub: string,
  fg: string,
  bg: string,
  vertical: boolean
): THREE.CanvasTexture {
  const w = vertical ? 160 : 512;
  const h = vertical ? 512 : 160;
  return canvasTex(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (vertical) {
      const chars = [...text];
      const step = (h - 60) / chars.length;
      ctx.font = `800 ${Math.min(84, step * 0.82)}px ${duelFont('display')}`;
      chars.forEach((ch, i) => ctx.fillText(ch, w / 2, 36 + step * (i + 0.5)));
    } else {
      ctx.font = `800 86px ${duelFont('display')}`;
      ctx.fillText(text, w / 2, h * 0.44);
      ctx.font = `700 22px ${duelFont('sans')}`;
      ctx.fillText(sub, w / 2, h * 0.82);
    }
  });
}

function makeSkyTexture(domain: boolean): THREE.CanvasTexture {
  return canvasTex(domain ? 512 : 64, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (domain) {
      g.addColorStop(0, '#050106');
      g.addColorStop(0.26, '#1a0208');
      g.addColorStop(0.48, '#5a0713');
      g.addColorStop(0.62, '#b0151f');
      g.addColorStop(0.72, '#e2362a');
      g.addColorStop(0.8, '#5a0812');
      g.addColorStop(0.9, '#1c0308');
      g.addColorStop(1, '#050106');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // blood-red sun haze on the horizon
      const rg = ctx.createRadialGradient(w * 0.5, h * 0.71, 4, w * 0.5, h * 0.71, w * 0.6);
      rg.addColorStop(0, 'rgba(255,150,90,0.6)');
      rg.addColorStop(0.35, 'rgba(230,50,34,0.34)');
      rg.addColorStop(1, 'rgba(70,0,10,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
      // heavy cloud bands drifting across the crimson sky
      for (let i = 0; i < 34; i++) {
        const y = h * (0.28 + hash(i * 3.3) * 0.48);
        const cw = 50 + hash(i * 2.2) * 170;
        ctx.fillStyle = `rgba(${14 + Math.floor(hash(i) * 46)},${2 + Math.floor(hash(i + 2) * 10)},${6 + Math.floor(hash(i + 4) * 12)},${0.2 + hash(i + 6) * 0.32})`;
        ctx.beginPath();
        ctx.ellipse(hash(i * 5.1) * w, y, cw, 5 + hash(i * 1.7) * 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    g.addColorStop(0, '#05060f');
    g.addColorStop(0.34, '#0d1024');
    g.addColorStop(0.58, '#241943');
    g.addColorStop(0.74, '#4b2a63');
    g.addColorStop(0.84, '#1a1530');
    g.addColorStop(1, '#05060c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeSkylineTexture(): THREE.CanvasTexture {
  return canvasTex(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // silhouette towers
    let x = 0;
    let seed = 5;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    while (x < w) {
      const bw = 26 + rnd() * 64;
      const bh = 60 + rnd() * 170;
      ctx.fillStyle = rnd() > 0.5 ? '#070810' : '#0b0b17';
      ctx.fillRect(x, h - bh, bw, bh);
      // a few lit windows
      for (let k = 0; k < 10; k++) {
        if (rnd() > 0.72) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,214,140,0.65)' : 'rgba(140,206,255,0.55)';
          ctx.fillRect(x + 4 + rnd() * (bw - 10), h - bh + 8 + rnd() * (bh - 16), 3, 4);
        }
      }
      // broken tops on some towers
      if (rnd() > 0.6) {
        ctx.fillStyle = '#070810';
        ctx.beginPath();
        ctx.moveTo(x, h - bh);
        ctx.lineTo(x + bw * 0.3, h - bh - 14 - rnd() * 20);
        ctx.lineTo(x + bw * 0.55, h - bh + 4);
        ctx.lineTo(x + bw, h - bh - 8);
        ctx.lineTo(x + bw, h - bh + 2);
        ctx.lineTo(x, h - bh + 2);
        ctx.fill();
      }
      x += bw + 2 + rnd() * 10;
    }
  });
}

// ------------------------------------------------------------------ low-poly props
// One car = one vertex-coloured mesh (body, hood, cabin, roof, four wheels, two lights).
// The old per-car groups were 10 meshes each; the wreck's flipped flag was overwritten by the
// base transform before, so the merged geometry keeps the same upright wreck pose.
// Round 15b: `half` builds the front (x >= 0) or back (x <= 0) slice of the same car, with closed
// cut faces at x = 0, so the slashed car can split in two along the cut plane.
function buildCarGeometry(
  color: number,
  burnt = false,
  half?: 'front' | 'back'
): THREE.BufferGeometry {
  const body = burnt ? 0x18171c : color;
  const light = burnt ? 0x2a2a30 : 0xffe9b0;
  const parts: ColoredPart[] = [];
  const addBox = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    col: number
  ) => {
    let x0 = cx - w / 2;
    let x1 = cx + w / 2;
    if (half === 'front') x0 = Math.max(x0, 0);
    else if (half === 'back') x1 = Math.min(x1, 0);
    if (x1 - x0 < 1e-4) return;
    parts.push({
      geo: new THREE.BoxGeometry(x1 - x0, h, d),
      matrix: partMatrix((x0 + x1) / 2, cy, cz),
      color: col,
    });
  };
  addBox(0, 0.62, 0, 3.4, 0.62, 1.5, body);
  addBox(0, 0.98, 0, 3.0, 0.2, 1.38, body);
  addBox(-0.15, 1.28, 0, 1.7, 0.56, 1.32, 0x1a2436);
  addBox(-0.15, 1.58, 0, 1.5, 0.1, 1.36, body);
  addBox(1.71, 0.68, 0.44, 0.08, 0.16, 0.34, light);
  addBox(1.71, 0.68, -0.44, 0.08, 0.16, 0.34, light);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10);
  for (const [wx, wz] of [
    [-1.12, 0.74],
    [1.12, 0.74],
    [-1.12, -0.74],
    [1.12, -0.74],
  ]) {
    if (half === 'front' && wx < 0) continue;
    if (half === 'back' && wx > 0) continue;
    parts.push({
      geo: wheelGeo,
      matrix: partMatrix(wx, 0.34, wz, Math.PI / 2, 0, 0),
      color: 0x0c0d13,
    });
  }
  const out = mergeColored(parts);
  wheelGeo.dispose();
  for (const p of parts) p.geo.dispose();
  return out;
}

export interface Street {
  update(T: number, time: number, dk: number): void;
}

export function createStreet(group: THREE.Group): Street {
  // ---- sky domes (night + domain)
  const nightSkyTex = makeSkyTexture(false);
  const domainSkyTex = makeSkyTexture(true);
  const skyMatNight = new THREE.MeshBasicMaterial({
    map: nightSkyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyMatDomain = new THREE.MeshBasicMaterial({
    map: domainSkyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    transparent: true,
    opacity: 0,
  });
  const skyGeo = new THREE.SphereGeometry(90, 24, 16);
  const skyNight = new THREE.Mesh(skyGeo, skyMatNight);
  const skyDomain = new THREE.Mesh(skyGeo, skyMatDomain);
  group.add(skyNight, skyDomain);

  // stars (night only)
  const starGeo = new THREE.BufferGeometry();
  {
    const pts: number[] = [];
    for (let i = 0; i < 220; i++) {
      const a = hash(i * 1.7) * Math.PI * 2;
      const b = 0.15 + hash(i * 2.9 + 3) * 1.15;
      const r = 78;
      pts.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r + 8, Math.sin(a) * Math.cos(b) * r);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }
  const starMat = new THREE.PointsMaterial({
    color: 0xbdd2ff,
    size: 0.42,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    fog: false,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // ---- moon
  const moonGroup = new THREE.Group();
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xd6cec0, fog: false });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4.6, 36), moonMat);
  moonGroup.add(moon);
  const moonHaloTex = makeGlowTexture('rgba(230,220,255,0.6)', 'rgba(150,140,220,0.25)');
  const moonHaloMat = new THREE.SpriteMaterial({
    map: moonHaloTex,
    color: 0xcfc4ff,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.8,
    fog: false,
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(15, 15, 1);
  moonHalo.position.set(0, 0, -1);
  moonGroup.add(moonHalo);
  // craters merged into one mesh (4 draws -> 1); the moon disc stays separate so the blood-moon
  // colour tint in update() does not tint the craters
  const craterParts: ColoredPart[] = [
    [-1.4, 1.2, 0.9],
    [1.2, -0.4, 0.6],
    [-0.4, -1.8, 0.5],
    [1.9, 1.7, 0.4],
  ].map(([cx, cy, cr]) => ({
    geo: new THREE.CircleGeometry(cr, 18),
    matrix: partMatrix(cx, cy, 0.02),
    color: 0xb9b1a0,
  }));
  const moonCraters = new THREE.Mesh(
    mergeColored(craterParts),
    new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })
  );
  moonGroup.add(moonCraters);
  for (const p of craterParts) p.geo.dispose();
  moonGroup.position.set(0.4, 14.4, -40);
  moonGroup.lookAt(0, 1.6, 4);
  moonGroup.scale.setScalar(0.66);
  group.add(moonGroup);

  // ---- skyline backdrop + far towers
  const skylineTex = makeSkylineTexture();
  const skylineMat = new THREE.MeshBasicMaterial({
    map: skylineTex,
    transparent: true,
    depthWrite: false,
    fog: false,
    opacity: 0.95,
  });
  // three skyline planes share one material: merged into one mesh (3 draws -> 1)
  const skylineParts: ColoredPart[] = [
    { geo: new THREE.PlaneGeometry(110, 26), matrix: partMatrix(0, 11, -44), color: 0xffffff },
    {
      geo: new THREE.PlaneGeometry(80, 17),
      matrix: partMatrix(-48, 7, -6, 0, Math.PI / 2, 0),
      color: 0xffffff,
    },
    {
      geo: new THREE.PlaneGeometry(80, 17),
      matrix: partMatrix(48, 7, -6, 0, -Math.PI / 2, 0),
      color: 0xffffff,
    },
  ];
  group.add(new THREE.Mesh(mergeColored(skylineParts), skylineMat));
  for (const p of skylineParts) p.geo.dispose();

  // ---- ground
  const asphalt = makeAsphaltTexture();
  const groundMat = new THREE.MeshBasicMaterial({ map: asphalt });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 34), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -2.5);
  group.add(ground);
  // outer darker apron
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshBasicMaterial({ color: 0x0a0a12 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.02;
  group.add(apron);

  // ---- buildings (instanced boxes with facade textures)
  const facadeTexs = [0, 1, 2, 3, 4, 5].map((v) => makeFacadeTexture(v));
  const bx = new THREE.BoxGeometry(1, 1, 1);
  type BSpec = {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rot: number;
    v: number;
    tx: number;
    ty: number;
  };
  const specs: BSpec[] = [];
  // far side row (z ≈ -12), visible behind the fighters. The gap around
  // x ≈ 0.5 opens a view down the street to the moon and skyline.
  const farRow: [number, number, number, number][] = [
    [-21.4, 9.0, 6.4, 12.5],
    [-13.4, 8.4, 7.0, 16.0],
    [-5.8, 6.4, 6.2, 10.8],
    [5.7, 4.6, 6.2, 9.8],
    [12.2, 7.4, 6.6, 14.5],
    [19.2, 7.6, 7.0, 11.5],
    [26.0, 7.2, 6.8, 15.0],
  ];
  farRow.forEach(([x, w, d, h], i) =>
    specs.push({
      x,
      z: -12.4,
      w,
      h,
      d,
      rot: i === 2 ? 0.05 : i === 4 ? -0.04 : 0,
      v: i % 4,
      tx: 1,
      ty: 2,
    })
  );
  // near side row (z ≈ +12) mostly seen when camera looks back / for ambience
  const nearRow: [number, number, number, number][] = [
    [-15, 7, 6, 12],
    [-7.5, 6.4, 6, 9.5],
    [0.5, 7, 6, 14],
    [8.5, 6.6, 6, 10.5],
    [16, 7, 6, 13],
  ];
  nearRow.forEach(([x, w, d, h], i) =>
    specs.push({ x, z: 12.6, w, h, d, rot: 0, v: (i + 1) % 4, tx: 0, ty: 1 })
  );
  // street-end blocks
  specs.push({ x: -23.5, z: -2.5, w: 8, h: 15, d: 16, rot: 0.03, v: 2, tx: 0, ty: 1 });
  specs.push({ x: 24.0, z: -2.8, w: 8, h: 13, d: 16, rot: -0.04, v: 0, tx: 0, ty: 1 });
  const byVariant: BSpec[][] = [[], [], [], []];
  for (const s of specs) byVariant[s.v].push(s);
  const facades: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  byVariant.forEach((list, v) => {
    const mat = new THREE.MeshBasicMaterial({ map: facadeTexs[v] });
    const im = new THREE.InstancedMesh(bx, mat, list.length);
    list.forEach((s, i) => {
      dummy.position.set(s.x, s.h / 2, s.z);
      dummy.rotation.set(0, s.rot, 0);
      dummy.scale.set(s.w, s.h, s.d);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    facades.push(im);
    group.add(im);
  });
  // tilted broken slabs: dark ruined concrete leaning near the far row
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 7.5, 4.4),
    new THREE.MeshBasicMaterial({ map: facadeTexs[4] })
  );
  slab.position.set(-9.6, 3.0, -10.6);
  slab.rotation.set(0.12, 0.25, 0.24);
  group.add(slab);
  const slab2 = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 5.6, 3.8),
    new THREE.MeshBasicMaterial({ map: facadeTexs[5] })
  );
  slab2.position.set(9.8, 2.2, -10.4);
  slab2.rotation.set(-0.1, -0.3, -0.3);
  group.add(slab2);

  // ---- hanging & wall signs (neon)
  const signs: { mesh: THREE.Mesh; baseRot: number; sway: number; phase: number }[] = [];
  const signGlowParts: ColoredPart[] = [];
  const addSign = (
    text: string,
    sub: string,
    fg: string,
    bg: string,
    vertical: boolean,
    pos: [number, number, number],
    w: number,
    h: number,
    sway = 0,
    rotY = 0
  ) => {
    const tex = makeSignTexture(text, sub, fg, bg, vertical);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: false, fog: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos);
    m.rotation.y = rotY;
    group.add(m);
    // neon glow border behind: merged into one additive mesh after the sign loop
    signGlowParts.push({
      geo: new THREE.PlaneGeometry(w * 1.25, h * 1.25),
      matrix: partMatrix(pos[0], pos[1], pos[2] - 0.05, 0, rotY, 0),
      color: fg,
    });
    signs.push({ mesh: m, baseRot: rotY, sway, phase: hash(pos[0] * 3.3) * 6 });
  };
  addSign('渋谷', 'SHIBUYA', '#ff4d6d', '#180a12', false, [-10.6, 7.6, -8.5], 5.2, 1.7);
  addSign('カラオケ', 'KARAOKE 24H', '#4de1ff', '#07131c', true, [7.4, 7.4, -8.35], 1.5, 4.6, 0.09);
  addSign('呪術高専', 'JUJUTSU HIGH', '#ffe066', '#1a1306', true, [-0.6, 6.4, -8.3], 1.4, 4.8);
  addSign('ラーメン', 'RAMEN', '#ff8a3d', '#1c0c05', true, [11.4, 6.2, -8.35], 1.35, 4.4, 0.12);
  addSign('危険', 'DANGER', '#ff2d2d', '#1a0507', false, [15.2, 8.4, -8.4], 3.4, 2.2);
  addSign('閉鎖中', 'STREET CLOSED', '#f3f0e6', '#14131a', false, [-16.2, 5.4, -8.4], 4.2, 1.4);
  addSign('呪', 'CURSE', '#c77dff', '#12081c', true, [20.2, 7.2, -8.3], 1.5, 2.6);
  addSign('薬', 'PHARMACY', '#5fd6c8', '#07120f', false, [-4.6, 10.4, -8.4], 2.1, 2.1);
  const signGlow = new THREE.Mesh(
    mergeColored(signGlowParts),
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(signGlow);
  for (const p of signGlowParts) p.geo.dispose();
  // street-level storefront glow strips (far side, dim shop lights): 7 strips and 7 floor
  // pools merged into two vertex-coloured meshes (14 draws -> 2)
  const stripCols = [0xff3d55, 0xffa23d, 0x37b6d6, 0xd64d6a, 0xff8a3d, 0x49c4b0];
  const stripParts: ColoredPart[] = [];
  const stripPoolParts: ColoredPart[] = [];
  for (let i = 0; i < 7; i++) {
    const x = -19.5 + i * 6.0 + (i % 2) * 0.9;
    const col = stripCols[i % stripCols.length];
    stripParts.push({
      geo: new THREE.PlaneGeometry(2.1, 0.34),
      matrix: partMatrix(x, 2.55 + (i % 3) * 0.45, -8.44),
      color: col,
    });
    stripPoolParts.push({
      geo: new THREE.PlaneGeometry(3.2, 1.9),
      matrix: partMatrix(x, 0.02, -7.3, -Math.PI / 2, 0, 0),
      color: col,
    });
  }
  const stripMesh = new THREE.Mesh(
    mergeColored(stripParts),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5 })
  );
  group.add(stripMesh);
  for (const p of stripParts) p.geo.dispose();
  const stripPoolMesh = new THREE.Mesh(
    mergeColored(stripPoolParts),
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(stripPoolMesh);
  for (const p of stripPoolParts) p.geo.dispose();

  // ---- street lamps + traffic light + cables
  // all six lamps (pole, arm, head) merge into one mesh; their four floor pools merge into one
  const lampGlowTex = makeGlowTexture('rgba(255,244,214,0.95)', 'rgba(255,210,140,0.35)');
  const lampParts: ColoredPart[] = [];
  const lampPoolParts: ColoredPart[] = [];
  for (const [lx, lz, flip] of [
    [-13.5, -7.2, 1],
    [-4.6, -7.4, 1],
    [5.0, -7.2, 1],
    [14.2, -7.4, 1],
    [-8.5, 7.8, -1],
    [8.5, 7.8, -1],
  ]) {
    const sgn = flip > 0 ? 1 : -1;
    const ry = flip > 0 ? 0 : Math.PI;
    lampParts.push({
      geo: new THREE.CylinderGeometry(0.07, 0.1, 5.2, 6),
      matrix: partMatrix(lx, 2.6, lz),
      color: 0x181a24,
    });
    lampParts.push({
      geo: new THREE.BoxGeometry(1.4, 0.08, 0.08),
      matrix: partMatrix(lx + sgn * 0.65, 5.15, lz, 0, ry, 0),
      color: 0x181a24,
    });
    lampParts.push({
      geo: new THREE.BoxGeometry(0.5, 0.14, 0.26),
      matrix: partMatrix(lx + sgn * 1.25, 5.06, lz, 0, ry, 0),
      color: 0xfff0c8,
    });
    if (flip > 0) {
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: lampGlowTex,
          color: 0xffe2a8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: 0.8,
        })
      );
      spr.position.set(lx + 1.25, 5.02, lz);
      spr.scale.set(3.4, 3.4, 1);
      group.add(spr);
      lampPoolParts.push({
        geo: new THREE.PlaneGeometry(6, 4),
        matrix: partMatrix(lx + 1.25, 0.03, lz, -Math.PI / 2, 0, 0),
        color: 0xffffff,
      });
    }
  }
  const lampMesh = new THREE.Mesh(
    mergeColored(lampParts),
    new THREE.MeshBasicMaterial({ vertexColors: true })
  );
  group.add(lampMesh);
  for (const p of lampParts) p.geo.dispose();
  const lampPoolMesh = new THREE.Mesh(
    mergeColored(lampPoolParts),
    new THREE.MeshBasicMaterial({
      map: makeGlowTexture('rgba(255,226,170,0.55)', 'rgba(255,200,140,0.2)'),
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(lampPoolMesh);
  for (const p of lampPoolParts) p.geo.dispose();
  // traffic light hanging over the road: box + three dots in one vertex-coloured mesh
  const tlightParts: ColoredPart[] = [
    { geo: new THREE.BoxGeometry(1.1, 0.36, 0.3), matrix: partMatrix(0, 0, 0), color: 0x13141c },
  ];
  [0xff3b30, 0xffd60a, 0x30d158].forEach((c, i) => {
    tlightParts.push({
      geo: new THREE.CircleGeometry(0.1, 10),
      matrix: partMatrix(-0.34 + i * 0.34, 0, 0.16),
      color: c,
    });
  });
  const tlight = new THREE.Group();
  tlight.add(
    new THREE.Mesh(mergeColored(tlightParts), new THREE.MeshBasicMaterial({ vertexColors: true }))
  );
  for (const p of tlightParts) p.geo.dispose();
  tlight.position.set(2.6, 6.2, -3.4);
  tlight.rotation.z = 0.08;
  group.add(tlight);
  const cablePts: number[] = [];
  for (const [x0, y0, x1, y1, z] of [
    [-14, 6.4, 14, 6.9, -3.4],
    [-14, 7.2, 14, 7.5, -5.2],
    [-12, 6.8, 12, 7.1, -6.4],
  ]) {
    for (let i = 0; i < 16; i++) {
      const a = i / 16;
      const b = (i + 1) / 16;
      cablePts.push(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a - Math.sin(a * Math.PI) * 1.1, z);
      cablePts.push(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b - Math.sin(b * Math.PI) * 1.1, z);
    }
  }
  const cableGeo = new THREE.BufferGeometry();
  cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(cablePts, 3));
  const cables = new THREE.LineSegments(cableGeo, new THREE.LineBasicMaterial({ color: 0x090a10 }));
  group.add(cables);

  // ---- static debris chunks + broken barricades (instanced)
  const chunkGeo = new THREE.BoxGeometry(1, 1, 1);
  const chunkMat = new THREE.MeshBasicMaterial({ color: 0x2c2b38 });
  const staticN = 64;
  const staticDebris = new THREE.InstancedMesh(chunkGeo, chunkMat, staticN);
  for (let i = 0; i < staticN; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -22 + hash(i * 3.1) * 44;
    const z = side < 0 ? -7.4 - hash(i * 1.7) * 2.2 : 7.6 + hash(i * 1.9) * 2.2;
    const s = 0.14 + hash(i * 2.3) * 0.5;
    dummy.position.set(x, s * 0.4, z);
    dummy.rotation.set(hash(i * 5.1) * 3, hash(i * 7.7) * 6, hash(i * 9.3) * 3);
    dummy.scale.set(
      s * (0.8 + hash(i + 1) * 0.9),
      s * (0.5 + hash(i + 2) * 0.6),
      s * (0.8 + hash(i + 3) * 0.8)
    );
    dummy.updateMatrix();
    staticDebris.setMatrixAt(i, dummy.matrix);
  }
  staticDebris.instanceMatrix.needsUpdate = true;
  group.add(staticDebris);
  // rebar / broken pillars: 8 separate boxes merged into one mesh
  const pillarParts: ColoredPart[] = [];
  for (let i = 0; i < 8; i++) {
    const x = -16 + i * 4.6 + hash(i * 4.4) * 2.2;
    const z = i % 2 === 0 ? -8.0 : 8.0;
    pillarParts.push({
      geo: new THREE.BoxGeometry(0.5, 1.5 + hash(i) * 1.6, 0.5),
      matrix: partMatrix(
        x,
        0.7,
        z,
        (hash(i * 2.2) - 0.5) * 0.5,
        hash(i * 3.3) * 2,
        (hash(i * 5.5) - 0.5) * 0.6
      ),
      color: 0x3a3543,
    });
  }
  const pillars = new THREE.Mesh(
    mergeColored(pillarParts),
    new THREE.MeshBasicMaterial({ vertexColors: true })
  );
  group.add(pillars);
  for (const p of pillarParts) p.geo.dispose();

  // ---- cars (one vertex-coloured mesh each; car 1 is a group so it can split in two)
  const carMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const cutGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfff0d8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const cutWhole = new THREE.Mesh(buildCarGeometry(0x17395c), carMat);
  const cutFront = new THREE.Mesh(buildCarGeometry(0x17395c, false, 'front'), carMat);
  const cutBack = new THREE.Mesh(buildCarGeometry(0x17395c, false, 'back'), carMat);
  const cutGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.78, 1.56), cutGlowMat);
  cutGlow.position.set(0, 0.88, 0);
  cutFront.visible = false;
  cutBack.visible = false;
  cutGlow.visible = false;
  const cutCar = new THREE.Group();
  cutCar.add(cutWhole, cutFront, cutBack, cutGlow);
  cutCar.userData.cut = {
    whole: cutWhole,
    front: cutFront,
    back: cutBack,
    glow: cutGlow,
    glowMat: cutGlowMat,
  };
  const cars: THREE.Object3D[] = [
    new THREE.Mesh(buildCarGeometry(0x9a1e28), carMat), // 0: near Sukuna's crash zone
    cutCar, // 1: cut in two by Sukuna's opening slash (round 15b)
    new THREE.Mesh(buildCarGeometry(0xc9a227), carMat), // 2: near the shrine
    new THREE.Mesh(buildCarGeometry(0x1c1c22, true), carMat), // 3: burnt wreck
  ];
  const carBase: { p: [number, number, number]; ry: number; rz: number }[] = [
    { p: [-5.5, 0, -3.3], ry: 0.5, rz: 0 },
    { p: [4.05, 0, -0.95], ry: -0.3, rz: 0 }, // in the beat 3 frame so the cut path reads
    { p: [-7.6, 0, 0.9], ry: -0.4, rz: 0 },
    { p: [7.4, 0, -2.4], ry: 0.9, rz: 0 },
  ];
  cars.forEach((c, i) => {
    const b = carBase[i];
    c.position.set(...b.p);
    c.rotation.set(0, b.ry, b.rz, 'YXZ');
    c.userData.base = b;
    group.add(c);
  });

  // Group every street prop built so far so the Domain interior shots can hide the city.
  const streetRoot = new THREE.Group();
  while (group.children.length) streetRoot.add(group.children[0]);
  group.add(streetRoot);

  // ------------------------------------------------------------------ update
  function update(T: number, time: number, dk: number) {
    streetRoot.visible = !(T > EVENTS.domainStreetHide[0] && T < EVENTS.domainStreetHide[1]);
    skyMatDomain.opacity = dk;
    skyDomain.visible = dk > 0.002;
    skyNight.visible = dk < 0.998;
    starMat.opacity = 0.85 * (1 - dk);
    // moon: blood moon during the domain
    moonMat.color.setRGB(0.95 - 0.35 * dk, 0.92 - 0.8 * dk, 0.85 - 0.72 * dk);
    moonHaloMat.color.setRGB(0.81 + 0.19 * dk, 0.77 - 0.55 * dk, 1.0 - 0.7 * dk);
    moonHaloMat.opacity = 0.55 + 0.4 * dk;
    moonGroup.scale.setScalar(0.66 * (1 + 0.35 * dk));
    skylineMat.opacity = 0.95 - 0.35 * dk;
    // drifting stars/shake not needed; signs sway
    for (const s of signs) {
      s.mesh.rotation.y =
        s.baseRot +
        Math.sin(time * 1.3 + s.phase) * s.sway * (0.6 + 0.4 * Math.sin(time * 0.37 + s.phase));
    }

    // cars: tossed transforms + slash wobble on car 1
    for (let ci = 0; ci < cars.length; ci++) {
      const car = cars[ci];
      const i = ci;
      const b = car.userData.base as { p: [number, number, number]; ry: number; rz: number };
      car.position.set(b.p[0], b.p[1], b.p[2]);
      car.rotation.set(0, b.ry, b.rz, 'YXZ');
      for (const toss of CAR_TOSSES) {
        if (toss.car !== i) continue;
        const k = T - toss.t;
        if (k <= 0) continue;
        const u = Math.min(k, toss.dur);
        const g = 5.2;
        car.position.x = b.p[0] + toss.vel[0] * u;
        car.position.y = Math.max(0.1, b.p[1] + toss.vel[1] * u - 0.5 * g * u * u);
        car.position.z = b.p[2] + toss.vel[2] * u;
        const decay = 1 - Math.min(1, k / toss.dur);
        car.rotation.z = b.rz + toss.spin[2] * u * (0.35 + 0.65 * decay);
        car.rotation.x = toss.spin[0] * u * (0.35 + 0.65 * decay);
        car.rotation.y = b.ry + toss.spin[1] * u * (0.35 + 0.65 * decay);
      }
      if (i === 1) {
        // round 15b: sliced by Sukuna's opening slash at EVENTS.cutCar. The whole mesh hides,
        // the front and back halves slide apart and tip, and a white-hot seam flares in the gap.
        const k = T - EVENTS.cutCar;
        const cut = car.userData.cut as
          | {
              whole: THREE.Mesh;
              front: THREE.Mesh;
              back: THREE.Mesh;
              glow: THREE.Mesh;
              glowMat: THREE.MeshBasicMaterial;
            }
          | undefined;
        if (cut) {
          if (k <= 0) {
            cut.whole.visible = true;
            cut.front.visible = false;
            cut.back.visible = false;
            cut.glow.visible = false;
            cut.glowMat.opacity = 0;
            cut.front.position.set(0, 0, 0);
            cut.front.rotation.set(0, 0, 0);
            cut.back.position.set(0, 0, 0);
            cut.back.rotation.set(0, 0, 0);
          } else {
            const settle = 1 - Math.pow(1 - Math.min(1, k / 0.24), 3);
            cut.whole.visible = false;
            cut.front.visible = true;
            cut.back.visible = true;
            // nose half kicks forward and dips; back half rocks back on its wheels
            cut.front.position.set(0.32 * settle, -0.05 * settle, 0.05 * settle);
            cut.front.rotation.set(0, 0, -0.26 * settle);
            cut.back.position.set(-0.16 * settle, 0, -0.02 * settle);
            cut.back.rotation.set(0, 0, 0.1 * settle);
            const glowLife = Math.max(0, 1 - k / 0.5);
            cut.glow.visible = glowLife > 0.01;
            cut.glowMat.opacity =
              glowLife > 0 ? Math.min(1, k / 0.04) * 0.95 * glowLife * glowLife : 0;
            cut.glow.position.set(0.04, 0.88, 0);
          }
        }
      }
    }
  }

  return { update };
}
