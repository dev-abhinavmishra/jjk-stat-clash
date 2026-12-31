// Procedural ruined-Shibuya arena: night street, broken buildings, hanging signs,
// toppled cars, debris, moon, haze, Malevolent Shrine, barrier and mood grading.
// Everything is generated in code with canvas textures; nothing is loaded externally.
import * as THREE from 'three';
import { duelFont } from './fonts';
import { CAR_TOSSES, CHUNKS } from './fxEvents';
import { EVENTS } from './timeline';

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function canvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeToonRamp(): THREE.DataTexture {
  // 3-step toon ramp (shadow / half-tone / lit) for the bone field.
  const steps = new Uint8Array([72, 72, 72, 160, 160, 255, 255, 255]);
  const tex = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

// Ink outline material for instanced meshes: pushes vertices out along their normal.
function makeInkOutlineMat(thick: number, color: number): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const uThick = { value: thick };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInkThick = uThick;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uInkThick;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = vec3( position ) + normal * uInkThick;'
      );
  };
  mat.customProgramCacheKey = () => 'clash-duel-arena-ink';
  return mat;
}

// Merge simple convex parts (position + normal only) into one non-indexed buffer geometry.
function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  for (const g of parts) {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    const p = ng.attributes.position;
    const n = ng.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    if (ng !== g) ng.dispose();
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

// Stylised human skull (cranium, brow, cheekbones, maxilla, mandible, teeth) facing +Z.
function makeSkullGeometry(): { skull: THREE.BufferGeometry; sockets: THREE.BufferGeometry } {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(
    new THREE.SphereGeometry(0.185, 10, 8).scale(1.0, 1.02, 1.12).translate(0, 0.09, -0.03)
  );
  parts.push(new THREE.BoxGeometry(0.27, 0.05, 0.09).translate(0, 0.052, 0.125));
  for (const s of [-1, 1]) {
    parts.push(new THREE.BoxGeometry(0.055, 0.055, 0.14).translate(s * 0.108, -0.012, 0.075));
    parts.push(new THREE.BoxGeometry(0.045, 0.12, 0.06).translate(s * 0.118, -0.1, 0.03));
  }
  parts.push(new THREE.BoxGeometry(0.15, 0.11, 0.11).translate(0, -0.075, 0.115));
  for (let i = -2; i <= 2; i++) {
    parts.push(
      new THREE.ConeGeometry(0.021, 0.07, 4).rotateX(Math.PI).translate(i * 0.033, -0.158, 0.15)
    );
  }
  parts.push(new THREE.BoxGeometry(0.19, 0.085, 0.12).translate(0, -0.235, 0.06));
  for (let i = -2; i <= 2; i++) {
    parts.push(new THREE.ConeGeometry(0.018, 0.055, 4).translate(i * 0.03, -0.185, 0.132));
  }
  const skull = mergeParts(parts);
  const sock: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    sock.push(
      new THREE.SphereGeometry(0.068, 8, 6).scale(1.05, 0.95, 0.6).translate(s * 0.084, 0.014, 0.15)
    );
  }
  sock.push(new THREE.ConeGeometry(0.034, 0.085, 3).rotateX(Math.PI).translate(0, -0.07, 0.172));
  return { skull, sockets: mergeParts(sock) };
}

// Long bone with knuckled ends, lying along its local X axis.
function makeBoneGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(new THREE.CylinderGeometry(0.03, 0.036, 0.44, 6).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    parts.push(
      new THREE.SphereGeometry(0.052, 7, 5).scale(1.2, 0.95, 1.0).translate(s * 0.225, 0, 0)
    );
    parts.push(new THREE.SphereGeometry(0.034, 6, 4).translate(s * 0.172, 0.026, 0.012));
  }
  return mergeParts(parts);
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

function makeGlowTexture(
  inner = 'rgba(255,255,255,1)',
  mid = 'rgba(255,255,255,0.35)'
): THREE.CanvasTexture {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.35, mid);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeSmokeTexture(): THREE.CanvasTexture {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // lumpy cloud look
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 44 + (i % 3) * 6;
      const gg = ctx.createRadialGradient(
        w / 2 + Math.cos(a) * r,
        h / 2 + Math.sin(a) * r,
        2,
        w / 2 + Math.cos(a) * r,
        h / 2 + Math.sin(a) * r,
        26
      );
      gg.addColorStop(0, 'rgba(0,0,0,0.55)');
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(0, 0, w, h);
    }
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
function makeCar(color: number, flipped: boolean, burnt = false): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshBasicMaterial({ color: burnt ? 0x18171c : color });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x0c0d13 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x1a2436 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.62, 1.5), bodyMat);
  body.position.y = 0.62;
  g.add(body);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.2, 1.38), bodyMat);
  hood.position.set(0, 0.98, 0);
  g.add(hood);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.56, 1.32), glassMat);
  cabin.position.set(-0.15, 1.28, 0);
  g.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 1.36), bodyMat);
  roof.position.set(-0.15, 1.58, 0);
  g.add(roof);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10);
  wheelGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.12, 0.74],
    [1.12, 0.74],
    [-1.12, -0.74],
    [1.12, -0.74],
  ]) {
    const wheel = new THREE.Mesh(wheelGeo, darkMat);
    wheel.position.set(wx, 0.34, wz);
    g.add(wheel);
  }
  // headlights / tail lights
  const hl = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.16, 0.34),
    new THREE.MeshBasicMaterial({ color: burnt ? 0x2a2a30 : 0xffe9b0 })
  );
  hl.position.set(1.71, 0.68, 0.44);
  g.add(hl);
  const hl2 = hl.clone();
  hl2.position.z = -0.44;
  g.add(hl2);
  if (flipped) {
    g.rotation.z = Math.PI * 0.96;
    g.rotation.y = 0.5;
    g.position.y = 1.45;
  }
  return g;
}

function makeLamp(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshBasicMaterial({ color: 0x181a24 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 6), poleMat);
  pole.position.y = 2.6;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), poleMat);
  arm.position.set(0.65, 5.15, 0);
  g.add(arm);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.14, 0.26),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8 })
  );
  head.position.set(1.25, 5.06, 0);
  g.add(head);
  return g;
}

function makeShrine(): { group: THREE.Group; glowParts: THREE.Mesh[] } {
  const g = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x160a10 });
  const darker = new THREE.MeshBasicMaterial({ color: 0x0a0508 });
  const crimson = new THREE.MeshBasicMaterial({ color: 0x8f0d24 });
  const bone = new THREE.MeshBasicMaterial({ color: 0xd9cdbf });
  const boneShade = new THREE.MeshBasicMaterial({ color: 0x8f8378 });
  const glowParts: THREE.Mesh[] = [];

  // platform
  const base = new THREE.Mesh(new THREE.BoxGeometry(11, 1.2, 7), dark);
  base.position.y = 0.6;
  g.add(base);
  const steps = new THREE.Mesh(new THREE.BoxGeometry(5, 0.6, 1.6), darker);
  steps.position.set(0, 0.3, 4.1);
  g.add(steps);

  // pillars
  for (const [px, pz, ph] of [
    [-4.6, 2.6, 6.2],
    [4.6, 2.6, 6.2],
    [-4.6, -2.4, 7.4],
    [4.6, -2.4, 7.4],
    [-2.4, 2.9, 5.6],
    [2.4, 2.9, 5.6],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, ph, 8), crimson);
    p.position.set(px, 1.2 + ph / 2, pz);
    g.add(p);
  }

  // tiered pagoda-style roof (three shrinking curved-ish slabs)
  const roofTiers: [number, number, number, number][] = [
    [12.4, 0.7, 7.6, 6.9],
    [8.6, 0.65, 5.8, 8.6],
    [5.4, 0.6, 4.2, 10.1],
  ];
  for (const [rw, rh, rd, ry] of roofTiers) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), darker);
    r.position.set(0, ry, -0.2);
    g.add(r);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.94, 0.14, rd * 0.94), crimson);
    trim.position.set(0, ry - rh / 2 - 0.07, -0.2);
    g.add(trim);
    // upturned eave tips
    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.0), darker);
      tip.position.set(s * (rw / 2 + 0.5), ry + 0.22, 0.9);
      tip.rotation.z = s * 0.42;
      g.add(tip);
      const tip2 = tip.clone();
      tip2.position.z = -1.3;
      g.add(tip2);
    }
  }
  // spire
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 2.6, 6), crimson);
  spire.position.set(0, 12.2, -0.2);
  g.add(spire);

  // giant horned skull facade
  const skull = new THREE.Group();
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(2.35, 18, 14), bone);
  cranium.scale.set(1, 1.05, 0.82);
  skull.add(cranium);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 1.2), bone);
  brow.position.set(0, 0.55, 1.55);
  brow.rotation.x = 0.18;
  skull.add(brow);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.25, 1.6), boneShade);
  jaw.position.set(0, -1.85, 0.9);
  skull.add(jaw);
  // teeth
  for (let i = -4; i <= 4; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.62, 4), bone);
    tooth.position.set(i * 0.3, -1.12 + (i % 2) * 0.04, 1.62 + (i % 2) * 0.05);
    tooth.rotation.x = Math.PI;
    skull.add(tooth);
    const low = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 4), boneShade);
    low.position.set(i * 0.3, -1.42, 1.66);
    skull.add(low);
  }
  // eye sockets + burning pupils
  const glowTex = makeGlowTexture('rgba(255,240,220,1)', 'rgba(255,80,60,0.5)');
  for (const s of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), darker);
    socket.position.set(s * 0.95, 0.22, 1.82);
    socket.scale.set(1.05, 0.8, 0.55);
    skull.add(socket);
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff3a2a })
    );
    pupil.position.set(s * 0.95, 0.22, 2.12);
    skull.add(pupil);
    glowParts.push(pupil);
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff4a30,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.9,
      })
    );
    spr.position.set(s * 0.95, 0.22, 2.2);
    spr.scale.set(1.7, 1.7, 1);
    skull.add(spr);
  }
  // nose hollow
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.66, 3), darker);
  nose.position.set(0, -0.42, 2.16);
  nose.rotation.x = Math.PI;
  skull.add(nose);
  // horns
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.42 - k * 0.08, 1.5, 6), crimson);
      horn.position.set(s * (2.0 + k * 0.35), 1.9 + k * 0.72, 0.2 - k * 0.1);
      horn.rotation.z = s * (-0.5 - k * 0.22);
      skull.add(horn);
    }
  }
  skull.position.set(0, 3.9, 2.55);
  skull.scale.set(1.0, 1.0, 1.0);
  g.add(skull);

  // crimson halo behind the shrine
  const haloTex = makeGlowTexture('rgba(255,70,50,0.85)', 'rgba(160,10,30,0.45)');
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xff3b2a,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.75,
    })
  );
  halo.position.set(0, 5.5, -2.2);
  halo.scale.set(26, 20, 1);
  g.add(halo);
  g.userData.halo = halo;
  return { group: g, glowParts };
}

// ------------------------------------------------------------------ arena build
export interface Arena {
  group: THREE.Group;
  update(T: number, time: number): void;
  dispose(): void;
  mood: { domain: number; red: number; purple: number };
}

export function createArena(): Arena {
  const group = new THREE.Group();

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
  const moonCrater = new THREE.MeshBasicMaterial({ color: 0xb9b1a0, fog: false });
  for (const [cx, cy, cr] of [
    [-1.4, 1.2, 0.9],
    [1.2, -0.4, 0.6],
    [-0.4, -1.8, 0.5],
    [1.9, 1.7, 0.4],
  ]) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(cr, 18), moonCrater);
    c.position.set(cx, cy, 0.02);
    moonGroup.add(c);
  }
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
  const skyline = new THREE.Mesh(new THREE.PlaneGeometry(110, 26), skylineMat);
  skyline.position.set(0, 11, -44);
  group.add(skyline);
  const skyline2 = new THREE.Mesh(new THREE.PlaneGeometry(80, 17), skylineMat);
  skyline2.position.set(-48, 7, -6);
  skyline2.rotation.y = Math.PI / 2;
  group.add(skyline2);
  const skyline3 = new THREE.Mesh(new THREE.PlaneGeometry(80, 17), skylineMat);
  skyline3.position.set(48, 7, -6);
  skyline3.rotation.y = -Math.PI / 2;
  group.add(skyline3);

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
    // neon glow border behind
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 1.25, h * 1.25),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(fg),
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.position.set(pos[0], pos[1], pos[2] - 0.05);
    glow.rotation.y = rotY;
    group.add(glow);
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
  // street-level storefront glow strips (far side, dim shop lights)
  const stripCols = [0xff3d55, 0xffa23d, 0x37b6d6, 0xd64d6a, 0xff8a3d, 0x49c4b0];
  for (let i = 0; i < 7; i++) {
    const x = -19.5 + i * 6.0 + (i % 2) * 0.9;
    const col = stripCols[i % stripCols.length];
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.34),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5 })
    );
    strip.position.set(x, 2.55 + (i % 3) * 0.45, -8.44);
    group.add(strip);
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.9),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.075,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.02, -7.3);
    group.add(pool);
  }

  // ---- street lamps + traffic light + cables
  const lampGlowTex = makeGlowTexture('rgba(255,244,214,0.95)', 'rgba(255,210,140,0.35)');
  for (const [lx, lz, flip] of [
    [-13.5, -7.2, 1],
    [-4.6, -7.4, 1],
    [5.0, -7.2, 1],
    [14.2, -7.4, 1],
    [-8.5, 7.8, -1],
    [8.5, 7.8, -1],
  ]) {
    const lamp = makeLamp();
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = flip > 0 ? 0 : Math.PI;
    group.add(lamp);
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
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 4),
        new THREE.MeshBasicMaterial({
          map: makeGlowTexture('rgba(255,226,170,0.55)', 'rgba(255,200,140,0.2)'),
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lx + 1.25, 0.03, lz);
      group.add(pool);
    }
  }
  // traffic light hanging over the road
  const tlight = new THREE.Group();
  const tlBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.36, 0.3),
    new THREE.MeshBasicMaterial({ color: 0x13141c })
  );
  tlight.add(tlBox);
  const tlColors = [0xff3b30, 0xffd60a, 0x30d158];
  tlColors.forEach((c, i) => {
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.1, 10),
      new THREE.MeshBasicMaterial({ color: c })
    );
    dot.position.set(-0.34 + i * 0.34, 0, 0.16);
    tlight.add(dot);
  });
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
  const chunkMat2 = new THREE.MeshBasicMaterial({ color: 0x3a3543 });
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
  // rebar / broken pillars
  for (let i = 0; i < 8; i++) {
    const x = -16 + i * 4.6 + hash(i * 4.4) * 2.2;
    const z = i % 2 === 0 ? -8.0 : 8.0;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5 + hash(i) * 1.6, 0.5), chunkMat2);
    pil.position.set(x, 0.7, z);
    pil.rotation.set((hash(i * 2.2) - 0.5) * 0.5, hash(i * 3.3) * 2, (hash(i * 5.5) - 0.5) * 0.6);
    group.add(pil);
  }

  // ---- cars
  const cars: THREE.Group[] = [
    makeCar(0x9a1e28, false), // 0: near Sukuna's crash zone
    makeCar(0x17395c, false), // 1: behind Gojo (slashed)
    makeCar(0xc9a227, false), // 2: near the shrine
    makeCar(0x1c1c22, true, true), // 3: burnt wreck, flipped
  ];
  const carBase: { p: [number, number, number]; ry: number; rz: number }[] = [
    { p: [-5.5, 0, -3.3], ry: 0.5, rz: 0 },
    { p: [5.4, 0, -3.6], ry: 0.42, rz: 0 },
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

  // ---- Malevolent Shrine
  const shrine = makeShrine();
  shrine.group.position.set(EVENTS.shrinePos[0], EVENTS.shrinePos[1], EVENTS.shrinePos[2]);
  shrine.group.visible = false;
  group.add(shrine.group);
  // domain ground seal (dark crimson energy pool + ring)
  const sealTex = canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(70,4,14,0.85)');
    g.addColorStop(0.55, 'rgba(40,2,10,0.6)');
    g.addColorStop(0.8, 'rgba(120,10,26,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,60,60,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  });
  const sealMat = new THREE.MeshBasicMaterial({
    map: sealTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0,
  });
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), sealMat);
  seal.rotation.x = -Math.PI / 2;
  seal.position.set(-5.4, 0.05, -0.6);
  group.add(seal);

  // ---- Gojo's barrier (hex shield tint): holds during the domain barrage (23.04 - 24.5)
  const barrierMat = new THREE.MeshBasicMaterial({
    color: 0x49a6ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const barrier = new THREE.Mesh(new THREE.CircleGeometry(1.25, 6), barrierMat);
  barrier.rotation.y = Math.PI / 2;
  barrier.position.set(0.86, 1.28, 0.56);
  group.add(barrier);
  const barrierRingMat = new THREE.MeshBasicMaterial({
    color: 0xbfe6ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const barrierRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.32, 24), barrierRingMat);
  barrierRing.rotation.y = Math.PI / 2;
  barrierRing.position.set(0.84, 1.28, 0.56);
  group.add(barrierRing);

  // ---- Domain interior: rib-arch tunnel, skull + bone field, blood water, red sun, mist
  const interior = new THREE.Group();
  interior.visible = false;
  group.add(interior);
  const boneMat = new THREE.MeshBasicMaterial({ color: 0x94796c });
  const boneDark = new THREE.MeshBasicMaterial({ color: 0x5e4a44 });
  const ribSeed = (() => {
    let s = 987654321;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  })();
  {
    // rib tunnel: P0 (behind the dolly start) → P1 (overlooking the bone field and shrine)
    const p0 = new THREE.Vector3(1.8, 0, 9.0);
    const p1 = new THREE.Vector3(-2.6, 0, 4.4);
    const dir = p1.clone().sub(p0);
    const len = dir.length();
    dir.normalize();
    const tunnel = new THREE.Group();
    tunnel.position.copy(p0);
    tunnel.rotation.y = Math.atan2(dir.x, dir.z);
    const archSegs = 9;
    const archCount = 5;
    const ribsMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.2, 1, 6),
      boneMat,
      archSegs * archCount
    );
    ribsMesh.frustumCulled = false;
    const spikesMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.02, 0.21, 1.4, 5),
      boneDark,
      archCount * 2
    );
    spikesMesh.frustumCulled = false;
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const archZ = (a: number) => 0.9 + (a * 3.4) / (archCount - 1);
    const archH = (a: number) => 4.25 + (a % 2) * 0.4;
    let idx = 0;
    for (let a = 0; a < archCount; a++) {
      const z = archZ(a);
      const ah = archH(a);
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= archSegs; s++) {
        const th = (s / archSegs) * Math.PI;
        pts.push(new THREE.Vector3(-Math.cos(th) * 2.2, Math.sin(th) * ah + 0.12, z));
      }
      for (let s = 0; s < archSegs; s++) {
        const pA = pts[s];
        const pB = pts[s + 1];
        const mid = pA.clone().add(pB).multiplyScalar(0.5);
        const seg = pB.clone().sub(pA);
        const L = seg.length();
        q.setFromUnitVectors(up, seg.clone().normalize());
        m4.compose(mid, q, new THREE.Vector3(1, L * 1.04, 1));
        ribsMesh.setMatrixAt(idx++, m4);
      }
      for (let sgn = -1; sgn <= 1; sgn += 2) {
        q.setFromUnitVectors(up, new THREE.Vector3(sgn * 0.85, 0.55, 0).normalize());
        m4.compose(new THREE.Vector3(sgn * 2.2, ah * 0.74, z), q, new THREE.Vector3(1, 1.1, 1));
        spikesMesh.setMatrixAt(a * 2 + (sgn < 0 ? 0 : 1), m4);
      }
    }
    ribsMesh.instanceMatrix.needsUpdate = true;
    spikesMesh.instanceMatrix.needsUpdate = true;
    tunnel.add(ribsMesh, spikesMesh);
    interior.add(tunnel);
  }
  {
    // skull field + long bones: instanced, toon-shaded, inked, varied in size and tilt.
    // Five instanced draws cover the whole field (skull, sockets, skull ink, bone, bone ink).
    const ramp = makeToonRamp();
    const skullToon = new THREE.MeshToonMaterial({
      color: 0xcdb8a4,
      gradientMap: ramp,
      emissive: 0x1c0607,
    });
    const boneToon = new THREE.MeshToonMaterial({
      color: 0xc0a892,
      gradientMap: ramp,
      emissive: 0x160607,
    });
    const sockMat = new THREE.MeshBasicMaterial({ color: 0x120406 });
    const skullInk = makeInkOutlineMat(0.013, 0x140609);
    const boneInk = makeInkOutlineMat(0.009, 0x140609);
    const { skull: skullGeo, sockets: sockGeo } = makeSkullGeometry();
    const boneGeo = makeBoneGeometry();
    const N = 31;
    const skullMesh = new THREE.InstancedMesh(skullGeo, skullToon, N);
    const sockMesh = new THREE.InstancedMesh(sockGeo, sockMat, N);
    const skullInkMesh = new THREE.InstancedMesh(skullGeo, skullInk, N);
    skullMesh.frustumCulled = sockMesh.frustumCulled = skullInkMesh.frustumCulled = false;
    skullInkMesh.renderOrder = -1;
    const d = new THREE.Object3D();
    const placeSkull = (
      i: number,
      x: number,
      z: number,
      sc: number,
      yaw: number,
      tiltX: number,
      tiltZ: number
    ) => {
      const y = (0.19 + Math.abs(Math.sin(tiltZ)) * 0.12) * sc + 0.03;
      d.position.set(x, y, z);
      d.rotation.set(tiltX, yaw, tiltZ, 'YXZ');
      d.scale.set(sc, sc * (0.92 + ribSeed() * 0.16), sc * (0.86 + ribSeed() * 0.24));
      d.updateMatrix();
      skullMesh.setMatrixAt(i, d.matrix);
      sockMesh.setMatrixAt(i, d.matrix);
      skullInkMesh.setMatrixAt(i, d.matrix);
    };
    // hero skulls: a legible row on the right foreground bank facing the tunnel dolly and two
    // on the far-left bank; the centre stays open water so reflection, ripples and foam read
    const heroX = [-2.9, -2.0, -1.1, -0.2, 0.7, -10.1, -9.4];
    for (let i = 0; i < 7; i++) {
      const right = i < 5;
      const x = heroX[i] + (ribSeed() - 0.5) * 0.18;
      const z = (right ? 3.35 : 2.75) + ribSeed() * 0.55;
      const sc = 1.04 + ribSeed() * 0.34;
      placeSkull(
        i,
        x,
        z,
        sc,
        (ribSeed() - 0.5) * 0.9 + (right ? 0 : 0.5),
        (ribSeed() - 0.5) * 0.2,
        (ribSeed() - 0.5) * 0.45
      );
    }
    for (let i = 7; i < N; i++) {
      const x = -10.1 + ribSeed() * 10.6;
      const z = 1.5 + ribSeed() * 1.25;
      const sc = 0.6 + ribSeed() * 0.5;
      placeSkull(
        i,
        x,
        z,
        sc,
        ribSeed() * Math.PI * 2,
        (ribSeed() - 0.5) * 0.6,
        (ribSeed() - 0.5) * 1.0
      );
    }
    skullMesh.instanceMatrix.needsUpdate = true;
    sockMesh.instanceMatrix.needsUpdate = true;
    skullInkMesh.instanceMatrix.needsUpdate = true;
    interior.add(skullInkMesh, skullMesh, sockMesh);

    const NB = 84;
    const bonesMesh = new THREE.InstancedMesh(boneGeo, boneToon, NB);
    const bonesInkMesh = new THREE.InstancedMesh(boneGeo, boneInk, NB);
    bonesMesh.frustumCulled = bonesInkMesh.frustumCulled = false;
    bonesInkMesh.renderOrder = -1;
    for (let i = 0; i < NB; i++) {
      const x = -10.4 + ribSeed() * 11.0;
      const z = 1.45 + ribSeed() * 2.9;
      const sc = 0.72 + ribSeed() * 0.95;
      d.position.set(x, 0.035 + ribSeed() * 0.055 + Math.abs(Math.sin(i * 4.3)) * 0.07, z);
      d.rotation.set((ribSeed() - 0.5) * 0.5, ribSeed() * Math.PI * 2, (ribSeed() - 0.5) * 0.45);
      d.scale.set(sc * (0.85 + ribSeed() * 0.35), sc, sc);
      d.updateMatrix();
      bonesMesh.setMatrixAt(i, d.matrix);
      bonesInkMesh.setMatrixAt(i, d.matrix);
    }
    bonesMesh.instanceMatrix.needsUpdate = true;
    bonesInkMesh.instanceMatrix.needsUpdate = true;
    interior.add(bonesInkMesh, bonesMesh);
  }
  // dark crimson water: depth-graded base, sun reflection strips, two scrolling ripple-line
  // layers and foam strips lapping at the shrine base. All static canvas textures; per-frame
  // work is only UV offsets and opacities.
  const waterTex = canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a060e');
    g.addColorStop(0.3, '#24050b');
    g.addColorStop(0.62, '#180409');
    g.addColorStop(1, '#070104');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // broad wave bands (value variation reads as slow swell)
    for (let i = 0; i < 22; i++) {
      const y = (i / 22) * h + (hash(i * 2.1) - 0.5) * 14;
      ctx.fillStyle = `rgba(${90 + Math.floor(hash(i) * 70)},${12 + Math.floor(hash(i + 1) * 20)},${22 + Math.floor(hash(i + 2) * 18)},${0.07 + hash(i + 3) * 0.09})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.03 + i * 1.7) * 5);
      }
      ctx.lineTo(w, y + 9);
      ctx.lineTo(0, y + 9);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const cx = hash(i * 3.7) * w;
      const cy = hash(i * 5.3 + 1) * h;
      for (let r = 0; r < 3; r++) {
        ctx.strokeStyle = `rgba(${180 + Math.floor(hash(i + r) * 60)},${40 + Math.floor(hash(i * 2 + r) * 40)},${44 + Math.floor(hash(i * 3 + r) * 30)},${0.16 - r * 0.04})`;
        ctx.lineWidth = 2.0 - r * 0.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 14 + r * 16, 6 + r * 7, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = `rgba(255,${120 + Math.floor(hash(i) * 60)},${100 + Math.floor(hash(i + 1) * 50)},${0.06 + hash(i + 2) * 0.1})`;
      ctx.lineWidth = 1.5 + hash(i + 3) * 2.4;
      const y = hash(i * 7.1) * h;
      const x0 = hash(i * 2.3) * w;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo(x0 + 24, y - 6, x0 + 30 + hash(i) * 60, y);
      ctx.stroke();
    }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  const waterMat = new THREE.MeshBasicMaterial({
    map: waterTex,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 7.6), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(-4.6, 0.045, 2.6);
  water.renderOrder = 1;
  interior.add(water);

  // sun / shrine reflection strip: a broken shimmering column on the water surface
  const reflectTex = canvasTex(128, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // soft glow column underneath the streaks
    for (let i = 0; i < 26; i++) {
      const y = (i / 26) * h + 4;
      const t = y / h;
      const half = w * (0.2 + 0.16 * Math.sin(t * Math.PI)) * (0.8 + 0.2 * hash(i * 1.3));
      ctx.fillStyle = `rgba(255,110,70,${0.13 + 0.1 * (1 - t)})`;
      ctx.fillRect(w / 2 - half, y - 4, half * 2, 8);
    }
    for (let i = 0; i < 44; i++) {
      const t = hash(i * 3.7);
      const y = t * h;
      const spread = 0.18 + 0.3 * Math.sin(Math.min(1, t * 1.15) * Math.PI);
      const half = w * spread * (0.35 + 0.65 * hash(i * 1.9));
      const cx = w * 0.5 + (hash(i * 2.3) - 0.5) * w * 0.16;
      ctx.strokeStyle = `rgba(255,${170 + Math.floor(hash(i) * 60)},${110 + Math.floor(hash(i + 2) * 60)},${0.4 + 0.55 * (1 - t) * (0.5 + 0.5 * hash(i + 4))})`;
      ctx.lineWidth = 3 + hash(i * 4.9) * 7;
      ctx.beginPath();
      ctx.moveTo(cx - half, y);
      ctx.lineTo(cx + half, y + (hash(i + 5) - 0.5) * 4);
      ctx.stroke();
    }
  });
  reflectTex.wrapS = reflectTex.wrapT = THREE.RepeatWrapping;
  const reflectMatA = new THREE.MeshBasicMaterial({
    map: reflectTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const reflectA = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.4), reflectMatA);
  reflectA.rotation.set(-Math.PI / 2, 0, 0.04);
  reflectA.position.set(-6.3, 0.056, 2.15);
  reflectA.renderOrder = 3;
  interior.add(reflectA);
  const reflectTexB = reflectTex.clone();
  reflectTexB.needsUpdate = true;
  const reflectMatB = new THREE.MeshBasicMaterial({
    map: reflectTexB,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const reflectB = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.6), reflectMatB);
  reflectB.rotation.set(-Math.PI / 2, 0, 0.09);
  reflectB.position.set(-7.9, 0.058, 1.95);
  reflectB.renderOrder = 3;
  interior.add(reflectB);

  // scrolling ripple-line layers (bold arcs so they read at camera distance)
  const rippleTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const cx = ((i % 3) * 0.34 + 0.14 + hash(i * 2.3) * 0.12) * w;
      const cy = (Math.floor(i / 3) * 0.33 + 0.12 + hash(i * 4.1 + 1) * 0.14) * h;
      const rx = 26 + hash(i * 1.7) * 22;
      const ry = rx * (0.34 + hash(i * 3.3) * 0.2);
      const start = hash(i * 5.9) * Math.PI * 2;
      for (let k = 0; k < 2; k++) {
        ctx.strokeStyle = `rgba(255,${168 + Math.floor(hash(i + k) * 60)},${120 + Math.floor(hash(i * 2 + k) * 60)},${k === 0 ? 0.72 : 0.42})`;
        ctx.lineWidth = k === 0 ? 5 : 3;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          rx + k * 12,
          ry + k * 6,
          0.15,
          start,
          start + Math.PI * (0.65 + 0.3 * hash(i + k))
        );
        ctx.stroke();
      }
    }
    for (let i = 0; i < 12; i++) {
      const y = hash(i * 6.7) * h;
      const x0 = hash(i * 2.9) * w;
      ctx.strokeStyle = `rgba(255,206,170,${0.24 + hash(i + 3) * 0.28})`;
      ctx.lineWidth = 3 + hash(i + 1) * 3;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + 18, y - 8, x0 + 36, y + 8, x0 + 56, y);
      ctx.stroke();
    }
  });
  rippleTex.wrapS = rippleTex.wrapT = THREE.RepeatWrapping;
  rippleTex.repeat.set(1.7, 1.7);
  const rippleMatA = new THREE.MeshBasicMaterial({
    map: rippleTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rippleA = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 7.6), rippleMatA);
  rippleA.rotation.x = -Math.PI / 2;
  rippleA.position.set(-4.6, 0.06, 2.6);
  rippleA.renderOrder = 4;
  interior.add(rippleA);
  const rippleTexB = rippleTex.clone();
  rippleTexB.needsUpdate = true;
  rippleTexB.repeat.set(2.6, 2.2);
  const rippleMatB = new THREE.MeshBasicMaterial({
    map: rippleTexB,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rippleB = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 7.6), rippleMatB);
  rippleB.rotation.x = -Math.PI / 2;
  rippleB.position.set(-4.6, 0.063, 2.6);
  rippleB.renderOrder = 4;
  interior.add(rippleB);

  // foam lapping at the shrine base (two strips, scrolling opposite ways)
  const foamTex = canvasTex(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      const x = (i / 48) * w + (hash(i * 1.7) - 0.5) * 12;
      const r = 10 + hash(i * 2.9) * 21;
      const y = h * 0.56 + (hash(i * 4.3) - 0.5) * 22;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,236,226,0.86)');
      g.addColorStop(0.55, 'rgba(255,172,152,0.42)');
      g.addColorStop(1, 'rgba(255,120,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = `rgba(255,226,216,${0.24 + hash(i * 3.1) * 0.5})`;
      const x = hash(i * 5.3) * w;
      const y = h * (0.24 + hash(i * 2.1) * 0.62);
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + hash(i + 1) * 12, 1.4 + hash(i + 2) * 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  foamTex.wrapS = THREE.RepeatWrapping;
  foamTex.wrapT = THREE.ClampToEdgeWrapping;
  const foamMatA = new THREE.MeshBasicMaterial({
    map: foamTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const foamA = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.85), foamMatA);
  foamA.rotation.x = -Math.PI / 2;
  foamA.position.set(EVENTS.shrinePos[0] + 3.1, 0.066, 1.05);
  foamA.renderOrder = 5;
  interior.add(foamA);
  const foamTexB = foamTex.clone();
  foamTexB.needsUpdate = true;
  foamTexB.wrapS = THREE.RepeatWrapping;
  foamTexB.repeat.set(1.75, 1);
  const foamMatB = new THREE.MeshBasicMaterial({
    map: foamTexB,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const foamB = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.55), foamMatB);
  foamB.rotation.x = -Math.PI / 2;
  foamB.position.set(EVENTS.shrinePos[0] + 3.05, 0.07, 1.58);
  foamB.renderOrder = 5;
  interior.add(foamB);
  // red sun disc + halo low behind the shrine
  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xff5a3a,
    fog: false,
    transparent: true,
    opacity: 0,
  });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(3.6, 30), sunMat);
  sun.position.set(-14.5, 7.0, -4.2);
  sun.lookAt(-4.4, 1.6, 4.4);
  interior.add(sun);
  const sunHaloMat = new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(255,120,80,0.85)', 'rgba(190,24,30,0.4)'),
    color: 0xff4a30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.position.set(-14.5, 7.0, -4.3);
  sunHalo.scale.set(30, 26, 1);
  interior.add(sunHalo);
  // drifting red mist banks over the water
  const mistMat = new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(230,70,60,0.5)', 'rgba(150,20,30,0.22)'),
    color: 0xc4122c,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  });
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(mistMat);
    const bx = -11 + hash(i * 3.1) * 8.5;
    sp.position.set(bx, 0.5 + hash(i * 4.7) * 1.1, 0.2 + hash(i * 6.3 + 1) * 4.8);
    const sc = 4.5 + hash(i * 2.2) * 4.5;
    sp.scale.set(sc * 1.6, sc * 0.6, 1);
    sp.userData.baseX = bx;
    sp.userData.phase = hash(i * 9.1) * 6.28;
    mists.push(sp);
    interior.add(sp);
  }
  // crimson haze wall that hides the night street while the camera is inside the domain
  const backdropTex = canvasTex(512, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a060d');
    g.addColorStop(0.28, '#7c1019');
    g.addColorStop(0.52, '#c0281d');
    g.addColorStop(0.66, '#6a0b14');
    g.addColorStop(1, '#1c0307');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const y = hash(i * 2.9) * h * 0.72;
      const bw = 60 + hash(i * 1.7) * 190;
      const bx0 = hash(i * 4.3) * (w + 80) - 80;
      const bh = 5 + hash(i * 3.7) * 16;
      const grd = ctx.createLinearGradient(0, y - bh, 0, y + bh);
      grd.addColorStop(0, 'rgba(20,2,6,0)');
      grd.addColorStop(
        0.5,
        `rgba(${hash(i) > 0.5 ? '255,120,70' : '30,3,8'},${0.1 + hash(i + 2) * 0.16})`
      );
      grd.addColorStop(1, 'rgba(20,2,6,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.ellipse(bx0 + bw / 2, y, bw, bh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const backdropMat = new THREE.MeshBasicMaterial({
    map: backdropTex,
    fog: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), backdropMat);
  backdrop.position.set(-8, 12, -7.6);
  backdrop.lookAt(-1.6, 1.6, 5.2);
  interior.add(backdrop);

  // ---- dust particles floating in the air (ambient haze motes)
  const moteGeo = new THREE.BufferGeometry();
  const MOTE_N = 110;
  const motePos = new Float32Array(MOTE_N * 3);
  const moteSeed = new Float32Array(MOTE_N);
  for (let i = 0; i < MOTE_N; i++) {
    motePos[i * 3] = -16 + hash(i * 1.3) * 32;
    motePos[i * 3 + 1] = 0.3 + hash(i * 2.7) * 6.5;
    motePos[i * 3 + 2] = -7 + hash(i * 4.1) * 9;
    moteSeed[i] = hash(i * 6.3) * 10;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xbdb4e6,
    size: 0.09,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  // dynamic thrown chunks (instanced, reused from CHUNKS table)
  const dynN = 64;
  const dynDebris = new THREE.InstancedMesh(chunkGeo, chunkMat, dynN);
  dynDebris.frustumCulled = false;
  group.add(dynDebris);

  // glow sprite for red / purple pooled light on the street
  const lightPoolMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lightPool = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), lightPoolMat);
  lightPool.rotation.x = -Math.PI / 2;
  lightPool.position.set(-2.5, 0.04, -0.3);
  group.add(lightPool);

  // ------------------------------------------------------------------ update
  function update(T: number, time: number) {
    // domain grade (0..1): rises, holds, falls; the street hides while the camera is inside the Domain
    const dk = Math.min(
      smooth(EVENTS.domainGrade[0], EVENTS.domainGrade[1], T),
      1 - smooth(EVENTS.domainGradeOut[0], EVENTS.domainGradeOut[1], T)
    );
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
    // floating motes
    const mp = moteGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < MOTE_N; i++) {
      const sd = moteSeed[i];
      mp.setY(i, 0.3 + ((hash(i * 2.7) * 6.5 + time * (0.1 + (i % 5) * 0.03)) % 6.8));
      mp.setX(i, -16 + ((((hash(i * 1.3) * 32 + time * 0.22 * Math.sin(sd)) % 32) + 32) % 32));
    }
    mp.needsUpdate = true;
    moteMat.color.setRGB(0.74 - 0.6 * dk, 0.7 - 0.55 * dk, 0.9 - 0.62 * dk);
    moteMat.opacity = 0.5 + 0.2 * dk;

    // shrine rise / shatter
    const rise = smooth(EVENTS.shrineRise[0], EVENTS.shrineRise[1], T);
    const shatter = smooth(EVENTS.shrineShatter[0], EVENTS.shrineShatter[1], T);
    const shrineVisible = T > EVENTS.domainCast && T < EVENTS.shrineEnd;
    shrine.group.visible = shrineVisible;
    if (shrineVisible) {
      const riseEase = 1 - Math.pow(1 - rise, 3);
      const y = -14 + 14.15 * riseEase + Math.sin(time * 0.8) * 0.08 * rise;
      shrine.group.position.y = y - shatter * 2.4;
      shrine.group.scale.setScalar(1 - shatter * 0.55);
      shrine.group.rotation.y = (1 - rise) * 0.5 + shatter * 0.35;
      shrine.group.rotation.z =
        Math.sin(time * 16) * 0.03 * shatter + Math.sin(time * 1.1) * 0.012 * rise;
      const halo = shrine.group.userData.halo as THREE.Sprite;
      halo.material.opacity = 0.72 * rise * (1 - shatter);
      for (const g of shrine.glowParts) {
        const m = g.material as THREE.MeshBasicMaterial;
        m.color.setRGB(1, 0.23 + 0.18 * Math.sin(time * 9), 0.16);
      }
    }
    // domain interior: rib tunnel, skull field, blood water, red sun, mist
    // hard cut back to the street: the interior never lingers in the street shots
    const interiorVisible = T > EVENTS.domainCast && T < EVENTS.interiorEnd;
    interior.visible = interiorVisible;
    if (interiorVisible) {
      const iRise = 1 - Math.pow(1 - smooth(EVENTS.interiorRise[0], EVENTS.interiorRise[1], T), 3);
      const iSink = smooth(EVENTS.interiorSink[0], EVENTS.interiorSink[1], T);
      interior.position.y = -6 + 6 * iRise - 3.2 * iSink;
      const iIn = Math.min(1, smooth(EVENTS.interiorIn[0], EVENTS.interiorIn[1], T));
      const iOut = 1 - iSink;
      const wet = iIn * iOut;
      waterMat.opacity = 0.94 * wet;
      waterTex.offset.set(T * 0.05, T * 0.032 + Math.sin(T * 0.7) * 0.02);
      // moving ripple lines (two layers scrolling across each other)
      rippleTex.offset.set(T * 0.042, T * 0.13 + Math.sin(T * 0.6) * 0.015);
      rippleTexB.offset.set(-T * 0.05, T * 0.19 + Math.cos(T * 0.5) * 0.02);
      rippleMatA.opacity = 0.8 * wet * (0.82 + 0.18 * Math.sin(T * 1.3));
      rippleMatB.opacity = 0.52 * wet * (0.78 + 0.22 * Math.sin(T * 1.7 + 1.0));
      // reflection strips: broken column of sun/shrine light shimmering toward the camera
      reflectTex.offset.set(Math.sin(T * 1.1) * 0.02, T * 0.24);
      reflectTexB.offset.set(Math.cos(T * 0.9) * 0.03, T * 0.31 + 0.2);
      reflectMatA.opacity = 1.0 * wet * (0.85 + 0.15 * Math.sin(T * 2.6));
      reflectMatB.opacity = 0.62 * wet * (0.8 + 0.2 * Math.sin(T * 3.1 + 1.4));
      reflectA.scale.x = 1 + 0.1 * Math.sin(T * 1.9);
      reflectB.scale.x = 1 + 0.14 * Math.sin(T * 2.3 + 0.7);
      // foam lapping at the shrine base
      foamTex.offset.x = T * 0.032;
      foamTexB.offset.x = -T * 0.052 + 0.3;
      foamMatA.opacity = 0.96 * wet * (0.78 + 0.22 * Math.sin(T * 1.6));
      foamMatB.opacity = 0.72 * wet * (0.7 + 0.3 * Math.sin(T * 2.2 + 1.1));
      foamA.position.z = 1.05 + 0.05 * Math.sin(T * 1.6 + 0.4);
      foamA.scale.y = 1 + 0.16 * Math.sin(T * 1.6 + 0.4);
      foamB.position.z = 1.58 + 0.07 * Math.sin(T * 2.2);
      foamB.scale.y = 1 + 0.2 * Math.sin(T * 2.2 + 0.9);
      sunMat.opacity = 0.92 * iIn * iOut;
      sunHaloMat.opacity = 0.62 * iIn * iOut;
      mistMat.opacity = 0.3 * iIn * iOut * (0.75 + 0.25 * Math.sin(T * 0.9));
      backdropMat.opacity = 0.96 * iIn * iOut;
      for (let i = 0; i < mists.length; i++) {
        const sp = mists[i];
        sp.position.x =
          (sp.userData.baseX as number) + Math.sin(T * 0.45 + (sp.userData.phase as number)) * 0.9;
      }
    }
    // pooled ground light: domain glow, Red blast, Purple burst, final Blue blow
    const rg = EVENTS.redGlow;
    const pg = EVENTS.purpleGlow;
    const bf = EVENTS.blueFinal;
    const red = smooth(rg[0], rg[1], T) * (1 - smooth(rg[2], rg[3], T));
    const purple = Math.min(smooth(pg[0], pg[1], T), 1 - smooth(pg[2], pg[3], T));
    const blueFin = Math.min(smooth(bf[0], bf[1], T), 1 - smooth(bf[2], bf[3], T));
    if (dk > 0.01) {
      lightPoolMat.color.setRGB(1, 0.1, 0.12);
      lightPoolMat.opacity = 0.16 * dk;
      lightPool.position.set(-5.4, 0.04, -0.8);
    } else if (purple > 0.001) {
      lightPoolMat.color.setRGB(0.62, 0.24, 1.0);
      lightPoolMat.opacity = 0.4 * purple;
      lightPool.position.set(-2.4, 0.04, -0.4);
    } else if (blueFin > 0.001) {
      lightPoolMat.color.setRGB(0.35, 0.62, 1.0);
      lightPoolMat.opacity = 0.42 * blueFin;
      lightPool.position.set(-5.0, 0.04, -0.1);
    } else if (red > 0.001) {
      lightPoolMat.color.setRGB(1, 0.18, 0.12);
      lightPoolMat.opacity = 0.34 * red;
      lightPool.position.set(-1.8, 0.04, -0.2);
    } else {
      lightPoolMat.opacity = 0;
    }
    mood.domain = dk;
    const rm = EVENTS.redMood;
    const pm = EVENTS.purpleMood;
    mood.red = smooth(rm[0], rm[1], T) * (1 - smooth(rm[2], rm[3], T));
    mood.purple = Math.min(smooth(pm[0], pm[1], T), 1 - smooth(pm[2], pm[3], T));
    sealMat.opacity = 0.95 * dk;
    seal.rotation.z = time * 0.12;

    // barrier: on/off windows and every block pulse come from the shared EVENTS table
    const bo =
      smooth(EVENTS.barrierOn[0], EVENTS.barrierOn[1], T) *
      (1 - smooth(EVENTS.barrierOff[0], EVENTS.barrierOff[1], T));
    let hitPulse = 0;
    for (const ht of EVENTS.barrierHits) {
      const k = T - ht;
      if (k >= 0 && k < 0.22) hitPulse = Math.max(hitPulse, Math.exp(-k * 14));
    }
    const bDrop = smooth(EVENTS.barrierOff[0], EVENTS.barrierOff[1], T);
    barrierMat.opacity = Math.min(1, (0.28 + 0.3 * hitPulse) * bo);
    barrierRingMat.opacity = Math.min(1, (0.75 + 0.25 * hitPulse) * bo);
    barrier.visible = barrierRing.visible = bo > 0.01;
    barrier.scale.setScalar(0.9 + 0.12 * hitPulse + 0.2 * bDrop);
    barrierRing.scale.setScalar(0.95 + 0.18 * hitPulse + 0.35 * bDrop);

    // cars: tossed transforms + slash wobble on car 1
    cars.forEach((car, i) => {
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
        // sliced by Sukuna's opening slash
        const k = T - EVENTS.cutCar;
        if (k > 0) {
          const j = Math.exp(-k * 4) * Math.min(1, k * 14);
          car.position.x += 0.5 * Math.min(1, k) + j * 0.15;
          car.rotation.z += j * 0.14 + Math.min(1, k * 0.4) * 0.22;
          car.position.y += j * 0.12;
        }
      }
    });

    // dynamic debris chunks
    let di = 0;
    for (const c of CHUNKS) {
      if (di >= dynN) break;
      const k = T - c.t;
      if (k < 0 || k > c.life) continue;
      const u = k;
      const y = c.pos[1] + c.vel[1] * u - 0.5 * 12.5 * u * u * 0.5;
      if (y < 0.05) continue;
      dummy.position.set(c.pos[0] + c.vel[0] * u, y, c.pos[2] + c.vel[2] * u);
      dummy.rotation.set(c.spin * u, c.spin * 0.7 * u, c.spin * 0.4 * u);
      const sc = c.size * (1 - Math.max(0, (u - c.life * 0.8) / (c.life * 0.2)));
      dummy.scale.setScalar(Math.max(0.001, sc));
      dummy.updateMatrix();
      dynDebris.setMatrixAt(di++, dummy.matrix);
    }
    for (let i = di; i < dynN; i++) {
      dummy.position.set(0, -50, 0);
      dummy.scale.setScalar(0.001);
      dummy.updateMatrix();
      dynDebris.setMatrixAt(i, dummy.matrix);
    }
    dynDebris.instanceMatrix.needsUpdate = true;
  }
  const mood = { domain: 0, red: 0, purple: 0 };

  return {
    group,
    update,
    mood,
    dispose() {
      skyGeo.dispose();
      starGeo.dispose();
      cableGeo.dispose();
      chunkGeo.dispose();
      bx.dispose();
      const texKeys = ['map', 'alphaMap', 'emissiveMap', 'gradientMap'] as const;
      const texDone = new Set<THREE.Texture>();
      const freeTex = (x: unknown) => {
        const tx = x as THREE.Texture | null | undefined;
        if (tx && tx.isTexture && !texDone.has(tx)) {
          texDone.add(tx);
          tx.dispose();
        }
      };
      group.traverse((o) => {
        const anyO = o as THREE.Mesh;
        if (anyO.geometry) anyO.geometry.dispose?.();
        const m = anyO.material as THREE.Material | THREE.Material[] | undefined;
        const mats = Array.isArray(m) ? m : m ? [m] : [];
        for (const x of mats) {
          for (const k of texKeys) freeTex((x as unknown as Record<string, unknown>)[k]);
          x.dispose();
        }
      });
      freeTex(waterTex);
      freeTex(reflectTex);
      freeTex(rippleTex);
      freeTex(rippleTexB);
      freeTex(foamTex);
    },
  };
}
