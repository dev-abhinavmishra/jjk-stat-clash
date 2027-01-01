// Round 21 /clash-duel frame-measurement harness (3D Gojo vs Sukuna duel).
// Opens /clash-duel?autoplay=1 in headless Chromium (software WebGL), waits for
// the duel to start playing and records rAF frame gaps for a fixed wall-clock
// window (default 15 s). Also saves stills when --stills <dir> is passed.
//
// Usage:
//   node measure-duel.mjs --base http://127.0.0.1:4175 --viewport 1440x900 --out logs/before-1440-duel.json
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';

const require = createRequire(
  process.env.PW_CORE_PATH ||
    '/workspace/homes/abe49b1a209a0c470556a554/.npm/_npx/01413e48729762bd/node_modules/'
);
const { chromium } = require('playwright-core');

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((a, i, all) => (a.startsWith('--') ? [a.slice(2), all[i + 1]] : null))
    .filter(Boolean)
);
const base = args.base || 'http://127.0.0.1:4175';
const [width, height] = (args.viewport || '1440x900').split('x').map(Number);
const out = args.out || `/tmp/r21/duel-${width}.json`;
const stillsDir = args.stills || '';
const holdMs = Number(args.hold || 15000);
const LOWEND = args.lowend === '1';

const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: 'no-preference',
});
await context.addInitScript(({ hostile }) => {
  if (!hostile) {
    try {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
    } catch {}
  }
  const R = (window.__r21 = { frames: [], start: performance.now(), log: [] });
  const loop = (n) => {
    R.frames.push(Math.round(n * 10) / 10);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}, { hostile: LOWEND });
const page = await context.newPage();
const consoleErrors = [];
const pageErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
});
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

const marks = [];
const mark = (name) => {
  marks.push({ name, t: Date.now() });
  console.error('[mark]', name, new Date().toISOString().slice(11, 19));
};
let status = 'timeout';
try {
  mark('goto');
  await page.goto(`${base}/clash-duel?autoplay=1&quality=auto`, {
    waitUntil: 'domcontentloaded',
    timeout: 45000,
  });
  await page.waitForSelector('.clash-duel-root canvas, .clash-duel-root', {
    state: 'attached',
    timeout: 60000,
  });
  mark('duel-root');
  // Wait until the preview reports playing and the beat text exists.
  await page
    .waitForFunction(
      () => {
        const root = document.querySelector('.clash-duel-root');
        return !!root && !document.querySelector('.clash-preview-center');
      },
      null,
      { timeout: 60000, polling: 50 }
    )
    .catch(() => {});
  status = 'playing';
  mark('playing');
  const t0 = Date.now();
  if (stillsDir) {
    mkdirSync(stillsDir, { recursive: true });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${stillsDir}/${width}-duel-01.png` });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${stillsDir}/${width}-duel-02.png` });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${stillsDir}/${width}-duel-03.png` });
  }
  const elapsed = Date.now() - t0;
  if (elapsed < holdMs) await page.waitForTimeout(holdMs - elapsed);
  const data = await page.evaluate(() => {
    const R = window.__r21;
    const api = window.__clashDuel;
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const canvas = document.querySelector('.clash-duel-root canvas');
    return {
      frames: R.frames,
      now: performance.now(),
      state: api
        ? {
            t: +Number(api.state().t).toFixed(2),
            beat: api.state().beat,
            lite: api.state().lite,
            fps: api.state().fps,
            done: api.state().done,
          }
        : null,
      renderer: gl
        ? ext
          ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
          : gl.getParameter(gl.RENDERER)
        : 'no-webgl',
      canvas: canvas ? `${canvas.width}x${canvas.height}` : null,
    };
  });
  const t1 = JSON.parse(JSON.stringify(marks)).find((m) => m.name === 'playing').t;
  // Convert wall marks to page-clock relative to navigation.
  const playMark = marks.find((m) => m.name === 'playing');
  const endPage = data.now;
  const playOffsetFromMarks = Date.now() - playMark.t;
  const startPage = endPage - playOffsetFromMarks;
  const endWin = Math.min(endPage, startPage + 5000);
  const frames = data.frames.filter((f) => f >= startPage && f <= endPage);
  const gaps = [];
  for (let i = 1; i < frames.length; i++) gaps.push(frames[i] - frames[i - 1]);
  const sorted = [...gaps].sort((a, b) => a - b);
  const p = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
  const sum = gaps.reduce((a, b) => a + b, 0);
  const metrics = {
    frames: frames.length,
    durationMs: Math.round(endPage - startPage),
    avgFps: gaps.length ? +(1000 / (sum / gaps.length)).toFixed(1) : null,
    avgGapMs: gaps.length ? +(sum / gaps.length).toFixed(1) : null,
    medianGapMs: gaps.length ? +p(0.5).toFixed(1) : null,
    p95GapMs: gaps.length ? +p(0.95).toFixed(1) : null,
    longestStallMs: gaps.length ? +Math.max(...gaps).toFixed(1) : null,
    gapsOver50: gaps.filter((g) => g > 50).length,
    gapsOver100: gaps.filter((g) => g > 100).length,
  };
  const result = {
    base,
    viewport: `${width}x${height}`,
    kind: 'clash-duel',
    lowEndSimulated: LOWEND,
    status,
    marks: marks.map((m) => ({ name: m.name, t: m.t - marks[0].t })),
    metrics,
    state: data.state,
    renderer: data.renderer,
    canvas: data.canvas,
    consoleErrors,
    pageErrors,
  };
  writeFileSync(out, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 1));
} catch (err) {
  console.error('DUEL ERROR:', String(err).slice(0, 400));
  try {
    await page.screenshot({ path: `/tmp/r21/duel-error-${width}.png` });
  } catch {}
  writeFileSync(
    out,
    JSON.stringify({ base, viewport: `${width}x${height}`, status: 'error', error: String(err), marks, consoleErrors, pageErrors }, null, 2)
  );
}
await browser.close();
